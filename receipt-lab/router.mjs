// Constrained tool adapter for the competition engine. Each agent's choice
// comes from a new CPU model evaluation on its first turn, never a lookup.
import {randomUUID} from "node:crypto";
import {questions} from "./advice.mjs";
const valid=t=>typeof t==="string"&&Object.hasOwn(questions,t);
export async function route(req,res,oracle,origin,model,session){
 const stop=code=>{res.writeHead(code);res.end();};
 if(req.method!=="POST")return stop(405);
 if(req.headers.origin!==origin)return stop(403);
 if(!/^application\/json(?:;|$)/i.test(req.headers["content-type"]||""))return stop(415);
 let raw="",bytes=0;
 for await(const chunk of req){if((bytes+=chunk.length)>49152)return stop(413);raw+=chunk.toString();}
 let body;
 try{body=JSON.parse(raw);}catch{return stop(400);}
 if(!Array.isArray(body?.messages)||body.messages.length>12||body.stream!==true||
    !Array.isArray(body.tools)||body.tools.length>6)return stop(400);
 const user=body.messages.filter(m=>m?.role==="user");
 if(user.length!==1||typeof user[0].content!=="string")return stop(400);
 const input=user[0].content;
 const names=body.tools.map(x=>x?.function?.name);
 const reviewer=!names.includes("reviewer");
 const next=reviewer?"website_compare_evidence":"reviewer";
 if(!names.includes(next))return stop(422);
 let scenario=input,forward;
 if(reviewer){
  let data;
  try{data=JSON.parse(input);}catch{return stop(422);}
  if(!data||Object.keys(data).length!==2||!valid(data.forward))return stop(422);
  ({scenario,forward}=data);
 }
 if(typeof scenario!=="string"||!Object.hasOwn(oracle,scenario))return stop(422);
 const history=body.messages.filter(m=>m?.role==="tool");
 if(history.length>1||history.some(m=>m.name!==next))return stop(422);
 const phase=history.length?(reviewer?2:3):(reviewer?1:0);
 if(session.id!==scenario||session.phase!==phase||reviewer&&session.forward!==forward)return stop(409);
 session.phase=-1;
 let args;
 if(!history.length){
  if(!model)return stop(503);
  let result;
  try{result=await model.ask(scenario,reviewer);}catch{return stop(503);}
  if(result?.id!==scenario||result.reverse!==reviewer||!valid(result.topic)||
    !Number.isInteger(result.tokens)||result.tokens<1||result.tokens>1024||
    !Number.isInteger(result.ms)||result.ms<0)return stop(503);
  args=reviewer?{scenario,forward,reverse:result.topic}:{scenario,forward:result.topic};
  res.setHeader("X-Receipt-Ranker","ridge-v2-18463ee77feb");
  res.setHeader("X-Receipt-Inference",reviewer?"reversed":"forward");
  res.setHeader("X-Receipt-Tokens",String(result.tokens));
  res.setHeader("Server-Timing","onnx;dur="+result.ms);
  res.setHeader("X-Receipt-Run",randomUUID());
 }
 if(phase===0)session.forward=args.forward;
 session.phase=phase+1;
 res.writeHead(200,{"Content-Type":"text/event-stream","X-Nsdeploy-LLM-Route":"local-onnx","Cache-Control":"no-store"});
 const emit=(delta,finish_reason=null)=>res.write("data: "+JSON.stringify({object:"chat.completion.chunk",model:"SmolLM2-135M-Instruct-int8",choices:[{index:0,delta,finish_reason}]})+"\n\n");
 emit({role:"assistant"});
 if(args){
  emit({tool_calls:[{index:0,id:"call_"+randomUUID(),type:"function",function:{name:next,arguments:""}}]});
  emit({tool_calls:[{index:0,function:{arguments:JSON.stringify(args)}}]});
  emit({},"tool_calls");
 }else{
  // Finalize the read-only tool protocol without letting text authorize payment.
  emit({content:"Review returned for "});emit({content:scenario});emit({},"stop");
 }
 res.end("data: [DONE]\n\n");
}
