// Execute the published graph through the pinned, unmodified competition engine.
// Each agent obtains a constrained model score before calling the next tool. Decisions come from
// the registered action, never from generated text or a truncated trace.
import {AgentNetwork,validateNetwork} from "./runtime/kernel.js";
import {Engine} from "./runtime/engine.js";
import {matches,observeCalls} from "./site-actions.mjs";
export async function replayReference(answer,notify=()=>{}) {
 // One session, one fixture, four steps. No visitor key or provider secret.
 const session=await fetch("/session",{method:"POST",headers:{"X-Receipt-Case":answer.id},credentials:"omit",redirect:"error",signal:AbortSignal.timeout(12000)});
 if(!session.ok)throw Error("Review session unavailable.");
 const {token}=await session.json();
 if(!/^[a-f0-9]{48}$/.test(token))throw Error("No inference session.");
 const engine=new Engine({originUrl:location.origin,byokKey:token,routerOverride:location.origin+"/v1"});
 const calls=new Map();
 const detach=observeCalls((requestId,value)=>calls.set(requestId,value));
 const received=[];
 let timer;
 try{
  const execute=async()=>{
   const compiled=await engine.loadTop();
   if(compiled.validation.errors.length || compiled.network.findFrontMan()!=="triage" ||
       compiled.manifest.llm_router?.base_url!==location.origin+"/v1" ||
       compiled.manifest.llm_router?.mock!==false)throw Error("Invalid reference network.");
   // Instantiate exactly the graph retrieved in this review. In peer mode the
   // primary keeps its own execution environment, model and read-only action.
   const selected=new AgentNetwork(structuredClone(answer.graph),"review");
   if(validateNetwork(selected).errors.length||selected.findFrontMan()!=="triage")throw Error("Graph could not be instantiated.");
   engine.top.network=selected;
   const catalog=engine.actions.catalog({base:location.origin,network:"review"});
   if(catalog.length!==1||catalog[0].name!=="compare_evidence"||catalog[0].effect!=="read"||
      catalog[0].availability!=="local-only")throw Error("Read-only action unavailable.");
   engine.trace.addEventListener("event",event=>{
     const v=event.detail;
     if(v.phase==="update" && v.kind==="model_call" && v.streamChunk)received.push(v.id);
   });
   await engine.run(answer.id);
   const spans=[...engine.trace.spans.values()];
   const one=(kind,key,name)=>{
    const all=spans.filter(x=>x.kind===kind&&x[key]===name);
    if(all.length!==1||all[0].status!=="ok")throw Error("Reference step incomplete.");
    return all[0];
   };
   const front=one("agent","agent","triage");
   const delegate=one("tool","tool","reviewer");
   const reviewer=one("agent","agent","reviewer");
   const tool=one("tool","tool","website_compare_evidence");
   if(delegate.parent!==front.id||reviewer.parent!==delegate.id||tool.parent!==reviewer.id||
      tool.args?.scenario!==answer.id||delegate.args?.scenario!==answer.id||
      spans.some(s=>s.status==="error"||s.kind==="model_call"&&s.verifiedReal!==true)||spans.filter(s=>s.kind==="tool").length!==2||
      spans.filter(s=>s.kind==="model_call"&&s.status==="ok").length!==4||
      new Set(received).size!==2)throw Error("Reference sequence incomplete.");
   // This runtime records a prefix of the action receipt. Only use it to
   // locate the full in-memory result of this invocation.
   const id=/"requestId":"([0-9a-f-]+:0)"/i.exec(tool.resultPreview||"")?.[1];
   const output=calls.get(id);
   if(!output || output.ranks?.forward!==tool.args?.forward || output.ranks?.reverse!==tool.args?.reverse || output.scenario!==answer.id||!matches(output.decisions,answer.decisions))
     throw Error("Reference action disagrees. Review required.");
   return {ranks:output.ranks,scenario:output.scenario,streams:2,decisions:output.decisions};
  };
  const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("Reference timed out. No result.")),45000);});
  const verified=await Promise.race([execute(),timeout]);
  notify("Both agents ran inference and the reference action matched");
  return verified;
 }finally{clearTimeout(timer);detach();calls.clear();}
}
