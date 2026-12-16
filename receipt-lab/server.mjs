import {randomBytes} from "node:crypto";
import {localModel} from "./local-model.mjs";
import {route} from "./router.mjs";
import http from "node:http";
import {readFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
const text=path=>readFile(new URL(path,import.meta.url),"utf8");
const oracle=JSON.parse(await text("expected.json"));
const manifest=JSON.parse(await text("agent-manifest.json"));
const version="2025-11-25";
const tool={name:"expected_decisions",description:"Read expected decisions for a public synthetic example from the pinned v0.1.0 contract.",
 inputSchema:{type:"object",properties:{scenario:{type:"string",enum:Object.keys(oracle)}},required:["scenario"],additionalProperties:false},
 annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false}};
const publicFiles=["review.network.json","agent-manifest.json","links.json"];
const referenceFiles=["runtime/LICENSE.txt","runtime/README.md","runtime/action-bridge.js","runtime/action-transport.js","runtime/actions.js","runtime/cruse.js","runtime/discovered-actions.js","runtime/engine.js","runtime/execution-stream.js","runtime/form-actions.js","runtime/generated/graph.gen.mjs","runtime/generated/sly_data.gen.mjs","runtime/generated/validation.gen.mjs","runtime/hocon.js","runtime/kernel.js","runtime/llm.js","runtime/mcp.js","runtime/model.js","runtime/remote.js","runtime/runner.js","runtime/sandbox-worker.js","runtime/sandbox.js","runtime/trace.js","runtime/turn-control.js","runtime/web-crypto.js"];
const mainFiles=["matrix.mjs","matrix-ui.mjs","matrix.css","compare.html","work.html","work-ko.html","work.mjs","work.css","walkthrough.json",...referenceFiles,...publicFiles,"advice.mjs","guide.mjs","practice-ui.mjs","practice.mjs","practice.html","crosscheck.mjs","NOTICE.txt","app.mjs","case-file.mjs","style.css","index.html","model.mjs","site-actions.mjs","cases.mjs","decide.mjs","runtime.mjs","LICENSE"];
const send=(res,status,x,type="application/json")=>{
 res.writeHead(status,{"Content-Type":type+"; charset=utf-8"});
 res.end(x===undefined?undefined:typeof x==="string"?x:JSON.stringify(x));
};
async function mcp(req,res){
 if(req.method!=="POST"){res.setHeader("Allow","POST");return send(res,405);}
 if(!/^application\/json(?:;|$)/i.test(req.headers["content-type"]||"")) return send(res,415);
 if(req.headers["mcp-protocol-version"] && req.headers["mcp-protocol-version"]!==version) return send(res,400);
 let bytes=0,body="";
 for await(const c of req){bytes+=c.length;if(bytes>4096)return send(res,413);body+=c.toString();}
 let msg;
 try{msg=JSON.parse(body);}catch{return send(res,400,{jsonrpc:"2.0",id:null,error:{code:-32700,message:"Parse error"}});}
 const id=msg?.id;
 const invalid=(code,message,status=200)=>send(res,status,{jsonrpc:"2.0",id:id??null,error:{code,message}});
 if(msg?.jsonrpc!=="2.0"||typeof msg.method!=="string")return invalid(-32600,"Invalid request",400);
 if(msg.method==="notifications/initialized"&&id===undefined)return send(res,202);
 if(!(typeof id==="string"||Number.isInteger(id)))return invalid(-32600,"Invalid id",400);
 const ok=result=>send(res,200,{jsonrpc:"2.0",id,result});
 if(msg.method==="initialize")return ok({protocolVersion:version,capabilities:{tools:{listChanged:false}},serverInfo:{name:"receipt-lab-fixtures",version:"0.1.0"}});
 if(msg.method==="ping")return ok({});
 if(msg.method==="tools/list")return ok({tools:[tool]});
 if(msg.method!=="tools/call")return invalid(-32601,"Method not found");
 const {name,arguments:args}=msg.params||{};
 if(name!==tool.name||typeof args?.scenario!=="string"||Object.keys(args).length!==1||!Object.hasOwn(oracle,args.scenario))return invalid(-32602,"Use one listed public scenario");
 const value={scenario:args.scenario,decisions:oracle[args.scenario]};
 return ok({content:[{type:"text",text:JSON.stringify(value)}],structuredContent:value,isError:false});
}
function checked(s){
 const u=new URL(s);
 if(s!==u.origin||!(u.protocol==="https:"||(u.protocol==="http:"&&u.hostname==="127.0.0.1")))throw Error("Use a literal HTTPS origin or loopback");
 return s;
}
export function serve({role,primary,peer,port,host="127.0.0.1",worker,trace=()=>{}}){
 checked(primary);checked(peer);
 if(primary===peer||!["main","peer"].includes(role))throw Error("Two distinct origins required");
 const main=role==="main",here=main?primary:peer;
 const model=main?(worker??(process.env.LAB_MODEL_DIR?localModel(process.env.LAB_MODEL_DIR):null)):null;
 const sessions=new Map();
 const service=http.createServer(async(req,res)=>{
  try{
   const path=req.url==="/"?"index.html":req.url.slice(1);
   res.setHeader("Cache-Control","no-store");
   res.setHeader("X-Content-Type-Options","nosniff");
   res.setHeader("Referrer-Policy","no-referrer");
   if(req.url==="/health"&&req.method==="GET")return send(res,200,{ok:true});
   if(req.headers.host!==new URL(here).host)return send(res,421);
   trace({role,path,method:req.method,privateHeaders:Boolean(req.headers.cookie||req.headers.authorization||req.headers.referer)});
   if(publicFiles.includes(path)) res.setHeader("Access-Control-Allow-Origin","*");
   if(path==="session"&&main){
     if(req.method!=="POST"||req.headers.origin!==primary||req.headers.authorization)return send(res,403);
     const id=req.headers["x-receipt-case"];
     if(typeof id!=="string"||!Object.hasOwn(oracle,id))return send(res,422);
     const now=Date.now();
     for(const [key,entry] of sessions)if(entry.until<=now)sessions.delete(key);
     if(sessions.size>=256)return send(res,429);
     const token=randomBytes(24).toString("hex");
     sessions.set("Bearer "+token,{until:now+65000,id,phase:0});
     return send(res,200,{token});
   }
   if(path==="v1/chat/completions"&&main){
     const key=req.headers.authorization,session=sessions.get(key);
     if(req.headers.origin!==primary||!session||session.until<=Date.now())return send(res,403);
     try{return await route(req,res,oracle,primary,model,session);}
     finally{if(session.phase>=4||res.statusCode>=400)sessions.delete(key);}
   }
   if(path==="mcp"&&main){
     if(req.headers.origin!==undefined&&req.headers.origin!==primary)return send(res,403);
     return await mcp(req,res);
   }
   if(req.method!=="GET"||!(main?mainFiles:publicFiles).includes(path))return send(res,404);
   if(path==="agent-manifest.json")return send(res,200,main?{...manifest,llm_router:{...manifest.llm_router,base_url:primary+"/v1"},allowed_peers:[peer],peer_policy:{...manifest.peer_policy,mode:"allowlist"}}:{networks:manifest.networks,brand:manifest.brand,peer_policy:manifest.peer_policy});
   if(["index.html","work.html","work-ko.html","practice.html","compare.html"].includes(path)){
     res.setHeader("Content-Security-Policy",path==="compare.html"?"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'":"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self' "+peer+"; base-uri 'none'; form-action 'none'; frame-ancestors 'none'");
     return send(res,200,(await text(path)).replace("{{PEER}}",peer).replace("{{MODEL}}",model?"live":"saved"),"text/html");
   }
   return send(res,200,await text(path),/\.m?js$/.test(path)?"text/javascript":path.endsWith(".css")?"text/css":path.endsWith(".json")?"application/json":"text/plain");
  }catch{if(!res.headersSent)send(res,500);else res.end();}
 }).listen(port,host);
 service.on("close",()=>model?.close?.());
 return service;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const {LAB_ROLE:role,LAB_PRIMARY:primary,LAB_PEER:peer,PORT}=process.env;
 if(role || PORT){
   if(role==="main"&&!process.env.LAB_MODEL_DIR)throw Error("No model directory");
   serve({role,primary,peer,port:Number(PORT),host:"0.0.0.0"});
 }
 else {
   for(const role of ["main","peer"])serve({role,primary:"http://127.0.0.1:41765",peer:"http://127.0.0.1:41766",port:role==="main"?41765:41766});
   console.log("Receipt Lab at http://127.0.0.1:41765/");
 }
}
