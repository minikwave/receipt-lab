import {classify} from "./model.mjs";
import {compare_evidence,matches} from "./site-actions.mjs";
import {cases} from "./cases.mjs";
const known=new Set(cases.map(c=>c.id));
const protocol="2025-11-25";
export function validate(m,g){
 const n=m?.networks;
 if(!Array.isArray(n)||n.length!==1||n[0]?.name!=="review"||n[0].front_man!=="triage"||n[0].hocon!=="./review.network.json") throw Error("Network not found");
 if(g.name!=="review"||!Array.isArray(g.tools)||g.tools.length!==2||g.max_steps!==3||
   Object.keys(g).some(k=>!["name","metadata","max_steps","llm_config","tools"].includes(k)))throw Error("Invalid definition");
 const agents=new Map();
 for(const a of g.tools){
  if(!a||!["triage","reviewer"].includes(a.name)||agents.has(a.name)||!Array.isArray(a.tools)||a.tools.length>1||
     Object.keys(a).some(k=>!["name","tools","instructions","function"].includes(k))||
     a.function?.parameters?.properties?.scenario?.type!=="string"||a.function.parameters.additionalProperties!==false||
     typeof a.function.description!=="string"||typeof a.instructions!=="string")throw Error("Invalid agent");
  agents.set(a.name,a);
 }
 let key=n[0].front_man;
 const path=[];
 while(key!==undefined){
  if(path.includes(key))throw Error("Cycle in network");
  if(!agents.has(key))throw Error("Unknown agent");
  path.push(key);
  key=agents.get(key).tools[0];
 }
 if(path.join("/")!=="triage/reviewer") throw Error("Missing reviewer");
 return path;
}
async function read(response,signal,limit=24000){
 if(!response.ok)throw Error("Service unavailable");
 const type=response.headers.get("content-type")||"";
 if(!/^application\/json\b|^text\/event-stream\b/.test(type))throw Error("Invalid response type");
 const reader=response.body.getReader(),decoder=new TextDecoder();
 let bytes=0,data="";
 try{
  for(;;){
   signal.throwIfAborted();
   const {value,done}=await reader.read();
   if(done)break;
   if((bytes+=value.length)>limit)throw Error("Response too large");
   data+=decoder.decode(value,{stream:true});
   if(type.startsWith("text/event-stream")&&/\r?\n\r?\n/.test(data)){
    const parts=data.split(/\r?\n\r?\n/);data=parts.pop();
    for(const p of parts){
     const s=p.split(/\r?\n/).filter(l=>l.startsWith("data:")).map(l=>l.slice(5).trim()).join("\n");
     if(s){const msg=JSON.parse(s);if(msg.id!==undefined)return msg;}
    }
   }
  }
  return JSON.parse(data+decoder.decode());
 }finally{await reader.cancel().catch(()=>{});}
}
export async function review({primary,peer,mode="local",consent=false,query="",scenario,notify=()=>{},get=fetch,budget=6}){
 if(!["local","peer"].includes(mode))throw Error("Unknown destination");
 if(mode==="peer"&&consent!==true)throw Error("Peer declined. No connection made.");
 if(!Number.isInteger(budget)||budget<6||budget>6)throw Error("Network budget exceeded");
 const signal=AbortSignal.timeout(24000);
 const request=async(url,options={})=>{
  if(--budget<0)throw Error("Budget exhausted");
  return get(url,{...options,credentials:"omit",referrerPolicy:"no-referrer",redirect:"error",cache:"no-store",signal});
 };
 const site=mode==="peer"?peer:primary;
 const target=new URL(site);
 if(target.search||target.hash||!["/","/review"].includes(target.pathname))throw Error("Unknown network name");
 const from=async name=>read(await request(new URL(name,site)),signal);
 notify("Checking "+mode+" definitions");
 const manifest=await from("/agent-manifest.json");
 if(manifest?.networks?.length!==1||manifest.networks[0].name!=="review"||
    manifest.networks[0].hocon!=="./review.network.json") throw Error("Network not found");
 const graph=await from(manifest.networks[0].hocon);
 const path=validate(manifest,graph);
 // Bind all instructions, private context, schemas and model hints. Unknown sites
 // and graph revisions are outside this one-network demo.
 const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(graph)));
 const hex=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
 if(hex!=="4215e6a8c891a9165e654f953882c958b8737afe3cdff08b5f3cc912f775ca82")throw Error("Unrecognized review definition.");
 // Only pinned, local handlers are executable. Never accept peer code, a peer
 // inference router, a tool endpoint or any request for a private field.
 let id,decisions;
 for(const name of path){
  if(name==="triage"){
   id=query?classify(query):scenario;
   if(!known.has(id))throw Error("Unknown example");
   notify("Triage selected "+id);
  }else{
   decisions=compare_evidence({scenario:id});
   notify("Reviewer computed both decisions");
  }
 }
 let count=0;
 async function rpc(method,params={},notification=false){
  const body={jsonrpc:"2.0",method,params};
  if(!notification)body.id=++count;
  const headers={"Content-Type":"application/json",Accept:"application/json, text/event-stream"};
  if(method!=="initialize")headers["MCP-Protocol-Version"]=protocol;
  const res=await request(new URL("/mcp",primary),{method:"POST",headers,body:JSON.stringify(body)});
  if(notification){if(res.status!==202)throw Error("Handshake failed");return;}
  const msg=await read(res,signal);
  if(msg.jsonrpc!=="2.0"||msg.id!==count||!msg.result||msg.error)throw Error("MCP response mismatch");
  return msg.result;
 }
 const start=await rpc("initialize",{protocolVersion:protocol,capabilities:{},clientInfo:{name:"receipt-lab",version:"0.1.0"}});
 if(start.protocolVersion!==protocol||!start.capabilities?.tools)throw Error("Incompatible MCP service");
 await rpc("notifications/initialized",{},true);
 const {tools}=await rpc("tools/list");
 if(!Array.isArray(tools)||tools.length!==1||tools[0].name!=="expected_decisions"||
    tools[0].annotations?.readOnlyHint!==true||!tools[0].inputSchema?.properties?.scenario?.enum?.includes(id))throw Error("Expected tool unavailable");
 const result=await rpc("tools/call",{name:"expected_decisions",arguments:{scenario:id}});
 const reference=result.structuredContent;
 if(result.isError||reference?.scenario!==id||!matches(decisions,reference.decisions))throw Error("Reference differs. Stop for review.");
 signal.throwIfAborted();
 notify("MCP matched the published fixture");
 return {id,path,decisions,graph};
}
