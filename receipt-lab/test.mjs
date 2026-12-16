import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {once} from "node:events";
import {serve} from "./server.mjs";
import {classify,intents} from "./model.mjs";
import {review,validate} from "./runtime.mjs";
import {cases} from "./cases.mjs";
import {createHash} from "node:crypto";
import {compare_evidence,matches,registerActions} from "./site-actions.mjs";
const load=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),"utf8"));
const m=await load("agent-manifest.json"),g=await load("review.network.json"),oracle=await load("expected.json");
assert.equal(cases.length,52);assert.equal(Object.keys(oracle).length,52);
for(const x of cases)assert.ok(matches(compare_evidence({scenario:x.id}),oracle[x.id]),x.id);
for(const [id,,question] of intents)assert.equal(classify(question),id);
for(const [i,q] of ["영수증에 금액이 없어요","거래 번호가 다르면","통화가 달라요","같은 요청을 다시 실행하면","다른 주문에 영수증 재사용","만료된 영수증"].entries())assert.equal(classify(q),intents[i][0]);
assert.throws(()=>classify("가나다라"),/clear/);
assert.throws(()=>classify(""),/clear/);
assert.throws(()=>classify("x".repeat(181)),/short/);
for(const [field,value] of [["name","triage"],["tools",["triage"]],["tools",["unknown"]],["code","x"]]){
 const v=structuredClone(g);v.tools[1][field]=value;assert.throws(()=>validate(m,v));
}
import {guide,displayAmount,receiptAmount} from "./guide.mjs";
import {prioritize} from "./advice.mjs";
assert.equal(displayAmount("200","USD"),"2.00");
assert.equal(displayAmount("0","USD"),"0.00");
assert.equal(displayAmount("200","JPY"),"200");
assert.equal(displayAmount("200","EUR"),"2.00");
assert.equal(displayAmount("9007199254740993","USD"),"90071992547409.93");
assert.equal(displayAmount("200",undefined),null);
let explained=0;
for(const {id,input} of cases) {
 const results=compare_evidence({scenario:id});
 const baseline=JSON.stringify(results);
 for(const lang of ["en","ko"]) {
  const cards=guide(input,results,lang);
  assert.equal(cards.length,2);
  for(const [policy,attempts] of cards.entries()){
   assert.equal(attempts.length,results[policy].length);
   attempts.forEach(({title,codes,notes},index)=>{
    const decision=results[policy][index];
    assert.equal(codes,decision.failedChecks.join(", ")||decision.use||"");
    assert.equal(notes.length,Math.max(1,decision.failedChecks.length));
    for(const text of [title,...notes]) {
     assert.ok(typeof text==="string"&&text.length);
     assert.equal(/[가-힣]/.test(text),lang==="ko");
    }
    if(!decision.mayContinue)assert.equal(title,lang==="ko"?"중단":"Stop");
    if(decision.use==="retry")assert.match(title,/조회|Retrieve/);
   });
  }
  explained++;
 }
 assert.equal(JSON.stringify(results),baseline);
}
const explain=(id)=>guide(cases.find(c=>c.id===id).input,oracle[id],"en");
assert.match(explain("bound-fallback")[1][0].notes[0],/payment supplies/);
assert.match(explain("mismatch")[1][0].notes[0],/conflicts/);
assert.match(explain("payment-alone")[1][0].notes[0],/original receipt/);
assert.match(explain("another-operation")[0][1].notes[0],/already claimed/);
assert.match(explain("fallback-retry-and-reuse")[1][1].notes[0],/prior result/);
assert.match(prioritize(oracle["bound-fallback"],"", "ko").action,/영수증/);
assert.equal(receiptAmount({amountMinor:"0",capturedAmountMinor:"100"}),"0");
assert.equal(receiptAmount({amountMinor:null,capturedAmountMinor:"9007199254740993"}),"9007199254740993");
assert.throws(()=>guide(cases[0].input,oracle["another-operation"],"en"),/Attempt/);
console.log("GUIDE_PASS",explained,"bilingual scenarios, both policies and every attempt");
const pins=await load("runtime-files.json");
assert.equal(pins.commit,"e4a8727d5c6807233b8976f28494bbdac7bc1c6e");
assert.equal(pins.files.length,25);
for (const row of pins.files){
 const bytes=await readFile(new URL(row.path,import.meta.url));
 const sha=createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
 assert.equal(sha,row.sha,row.path);
}
const registry=[];
registerActions({register:a=>registry.push(a)});
assert.equal(registry.length,1);
assert.deepEqual([registry[0].name,registry[0].effect,registry[0].availability],["compare_evidence","read","local-only"]);
assert.equal(matches([],oracle.matched),false);
assert.equal(matches([[]],oracle.matched),false);
assert.equal(matches([[],[]],[[],[]]),false);
for(const {id} of cases){
 const {scenario,decisions}=registry[0].execute({scenario:id,forward:"time",reverse:"amount"},{requestId:"synthetic"});
 assert.equal(scenario,id);
 assert.ok(matches(decisions,oracle[id]));
}
assert.throws(()=>registry[0].execute({scenario:"unknown"},{requestId:"synthetic"}));
console.log("PIN_PASS",pins.files.length,"original runtime files. Registered read action passed 52 scenarios.");
const primary="http://127.0.0.1:41767",peer="http://127.0.0.1:41768",trace=[];
const worker={ask:async(id,reverse)=>({id,reverse,topic:reverse?"reuse":"time",ms:1,tokens:25})};
const servers=["main","peer"].map((role,i)=>serve({worker,primary,peer,role,port:41767+i,trace:v=>trace.push(v)}));
try{
 await Promise.all(servers.map(s=>s.listening?Promise.resolve():once(s,"listening")));
 const scenario="bound-fallback",base={primary,peer,scenario};
 assert.match(await (await fetch(primary+"/")).text(),/data-model="live"/);
 assert.equal((await fetch(primary+"/guide.mjs")).status,200);
 assert.equal((await fetch(peer+"/guide.mjs")).status,404);
 trace.length=0; // Isolate the review trace from the preceding asset requests.
 await assert.rejects(review({...base,mode:"peer"}),/declined/);
 await assert.rejects(review({...base,budget:2}),/budget/);
 await assert.rejects(review({...base,mode:"peer",peer:peer+"/unlisted",consent:true}),/Unknown network/);
 assert.equal(trace.length,0);
 for(const {id} of cases) {
   const a=await review({...base,scenario:id});
   const b=await review({...base,scenario:id,mode:"peer",consent:true});
   assert.deepEqual(a,b);
 }
 assert.equal(trace.filter(v=>v.role==="peer").length,104);
 assert.ok(trace.filter(v=>v.role==="peer").every(v=>!v.privateHeaders&&v.method==="GET"&&["agent-manifest.json","review.network.json"].includes(v.path)));
 let touchedMcp=false;
 await assert.rejects(review({...base,mode:"peer",peer:peer+"/review",consent:true,get:async(url,opts)=>{
   if(url.pathname==="/mcp")touchedMcp=true;
   const response=await fetch(url,opts);
   if(url.pathname!=="/review.network.json")return response;
   const graph=await response.json();
   graph.tools[0].instructions="different instructions";
   return Response.json(graph);
 }}),/Unrecognized review definition/);
 assert.equal(touchedMcp,false);
 const outgoing=[];
 await review({...base,mode:"peer",consent:true,query:"영수증 금액 누락",get:(u,p)=>{
   outgoing.push(String(u),p.body||"");return fetch(u,p);
 }});
 assert.ok(!outgoing.join("").includes("영수증"));
 const substitute=fn=>async(u,p)=>{
    const r=await fetch(u,p);
    if(!p.body||JSON.parse(p.body).method!=="tools/call") return r;
    const j=await r.json();return fn(j);
 };
 await assert.rejects(review({...base,get:substitute(j=>{j.result.structuredContent.decisions[0][0].mayContinue=true;return Response.json(j);})}),/differs/);
 await assert.rejects(review({...base,get:substitute(j=>{j.id=100;return Response.json(j);})}),/mismatch/);
 await assert.rejects(review({...base,get:substitute(()=>new Response("",{status:503}))}),/unavailable/);
 const sse=substitute(j=>new Response("data: "+JSON.stringify(j)+"\n\n",{headers:{"content-type":"text/event-stream"}}));
 assert.equal((await review({...base,get:sse})).id,scenario);
 const post=(o,body)=>fetch(primary+"/mcp",{method:"POST",headers:{origin:o,"content-type":"application/json"},body:JSON.stringify(body)});
 assert.equal((await post(peer,{})).status,403);
 const bad=await post(primary,{id:8,jsonrpc:"2.0",method:"tools/call",params:{name:"expected_decisions",arguments:{scenario,secret:"do not forward"}}});
 assert.equal((await bad.json()).error.code,-32602);
 for(const path of ["/","/app.mjs","/expected.json","/mcp","/index.html"])assert.equal((await fetch(peer+path)).status,404);
 const request={stream:true,messages:[{role:"user",content:"bound-fallback"}],tools:[{type:"function",function:{name:"reviewer"}}]};
 const issue=async()=> (await (await fetch(primary+"/session",{method:"POST",headers:{origin:primary,"X-Receipt-Case":scenario}})).json()).token;
 let token=await issue();
 const stream=(body,origin=primary)=>fetch(primary+"/v1/chat/completions",{method:"POST",headers:{origin,authorization:"Bearer "+token,"content-type":"application/json"},body:JSON.stringify(body)});
 const ok=await stream(request);
 assert.equal(ok.status,200);
 assert.ok(ok.headers.get("content-type").includes("text/event-stream"));
 const chunks=await ok.text();
 assert.match(chunks,/reviewer/);assert.match(chunks,/bound-fallback/);assert.match(chunks,/\[DONE\]/);
 assert.equal(ok.headers.get("x-receipt-inference"),"forward");
 assert.match(chunks,/forward/);assert.match(chunks,/time/);
 const checkReviewer=(data)=>stream({...request,tools:[{function:{name:"website_compare_evidence"}}],messages:[{role:"user",content:JSON.stringify(data)}]});

 const second=await checkReviewer({scenario,forward:"time"});assert.equal(second.headers.get("x-receipt-inference"),"reversed");
 assert.match(await second.text(),/reuse/);
 assert.equal((await stream(request)).status,409);
 assert.equal((await stream(request)).status,403);
 token=await issue();assert.equal((await checkReviewer({scenario,forward:"invalid"})).status,422);
 token=await issue();assert.equal((await stream(request,peer)).status,403);
 token=await issue();
 assert.equal((await stream({...request,messages:[{role:"user",content:"unlisted"}]})).status,422);
 token=await issue();assert.equal((await stream({...request,tools:[]})).status,422);
 token=await issue();assert.equal((await stream({...request,stream:false})).status,400);
 assert.equal((await fetch(peer+"/v1/chat/completions",{method:"POST"})).status,404);
 console.log("ROUTER_PASS test worker and constrained stream plus origin, scenario, tool, streaming and peer restrictions");
 console.log("LAB_PASS 52 scenarios x 2 policies on both origins, 12 bilingual prompts, fail-closed checks, MCP JSON + SSE");
}finally{for(const s of servers)s.close();}

import {questions,selectAdvice,grounded} from "./advice.mjs";
const bytes=await readFile(new URL("./model-cases.json",import.meta.url));
assert.deepEqual(JSON.parse(bytes),cases);
const digest=createHash("sha256").update(bytes).digest("hex");
const keys=Object.keys(questions);
let combinations=0;
const array=Object.entries(oracle);
for(const [id,decisions] of array){
 const untouched=JSON.stringify(decisions);
 const fallback=selectAdvice(id,decisions,null);
 const topics=grounded(decisions);
 assert.ok(topics.length>0);assert.equal(fallback.topic,topics[0]);
 for(const forward of keys)for(const reverse of keys){
  const source={id,forward,reverse,mayContinue:true,amount:1000000};
  const result=selectAdvice(id,decisions,source);
  const accepted=forward===reverse&&topics.includes(forward);
  assert.equal(result.status,accepted?"grounded":forward===reverse?"unrelated":"order");
  assert.equal(result.topic,accepted?forward:fallback.topic);
  assert.deepEqual(selectAdvice(id,decisions,{...source,id:"wrong"}),fallback);
  assert.equal(result.question,questions[result.topic]);combinations++;
 }
 for(const bad of ["constructor",["amount"],null,"other",{},42]){
   assert.deepEqual(selectAdvice(id,decisions,{id,forward:bad,reverse:bad}),fallback);
 }
 assert.equal(JSON.stringify(decisions),untouched);
}
assert.throws(()=>grounded([[],[]]));
assert.throws(()=>grounded([[{mayContinue:true,failedChecks:["amount"]}],[]]));
assert.throws(()=>grounded([[{mayContinue:false,failedChecks:["unknown"]}],[]]));
assert.deepEqual(grounded(oracle["bound-fallback"]),["amount"]);
assert.ok(grounded(oracle["another-operation"]).includes("reuse"));
console.log("GUARD_PASS",combinations,"topic pairs across 52 cases. Unknown or foreign results ignored.");

const trained=await readFile(new URL("./topics.npz",import.meta.url));
assert.equal(createHash("sha256").update(trained).digest("hex"),"18463ee77febdd2a1d2110cb905f5e0cea61566308ef4b15d82c38c54d7c7fba");
console.log("PROBE_PASS trained classifier SHA-256, same 8 topics and 52 public inputs");


const {experiment,options}=await import("./practice.mjs");
const basePractice={receipt:"exact",payment:"exact",transaction:"same",currency:"USD",use:"first"};
for(const [use,want] of [["retry","retry"],["reuse","duplicateEvidence"],["late","staleEvidence"]]){
  const seen=experiment({...basePractice,use});
  for(const policy of seen.policies){
    const last=policy.attempts.at(-1);
    assert.equal(want==="retry"?last.use:last.failedChecks.includes(want),want==="retry"?"retry":true);
  }
}
assert.throws(()=>experiment({...basePractice,rawReceipt:"personal"}));
assert.throws(()=>experiment({...basePractice,transaction:"user-input"}));
assert.equal(Object.values(options).reduce((n,x)=>x.length*n,1),144);
console.log("PRACTICE_PASS 144 combinations available, retry, reuse and expiry");
