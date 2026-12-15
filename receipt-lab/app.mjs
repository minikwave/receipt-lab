import {selectAdvice,questions,prioritize} from "./advice.mjs";
import {replayReference} from "./crosscheck.mjs";
import {intents} from "./model.mjs";
import {review} from "./runtime.mjs";
import {cases} from "./cases.mjs";
import {caseFile,selectedCase} from "./case-file.mjs";
const el=id=>document.getElementById(id);
function item(tag,text){const n=document.createElement(tag);n.textContent=text;return n;}
const peer=document.body.dataset.peer;
el("destination").textContent=new URL("/review",peer).href;
const menu=el("choice");
for(const c of cases){const o=item("option",c.id);o.value=c.id;menu.append(o);}
for(const [id,label] of intents){
 const b=item("button",label);b.dataset.id=id;
 b.onclick=()=>{el("query").value="";menu.value=id;run();};el("shortcuts").append(b);
}
const initial=selectedCase(location.hash);
menu.value=initial??"bound-fallback";
let link="";
function clearExport(){
 el("exportPanel").hidden=true;
 el("caseDownload").removeAttribute("href");
 el("permalink").removeAttribute("href");
 if(link)URL.revokeObjectURL(link);
 link="";
}
window.addEventListener("pagehide",clearExport);
menu.onchange=()=>{el("query").value="";run();};
document.querySelector("form").onsubmit=e=>{e.preventDefault();run("local",el("query").value.trim());};
el("decline").onclick=()=>run("peer","",false);
el("allow").onclick=()=>run("peer","",true);
const amount=x=>x?.amountMinor??x?.capturedAmountMinor??"Missing";
function render({id,decisions}){
 menu.value=id;
 for(const b of document.querySelectorAll("nav button"))b.setAttribute("aria-pressed",String(b.dataset.id===id));
 const {input}=cases.find(c=>c.id===id),snap=input.attempts?.[0]?.capture||input;
 el("raw").textContent=JSON.stringify(input,null,2);
 for(const [label,value] of [["Expected",snap.expectedAmountMinor],["Receipt",amount(snap.receipt)],["Payment",amount(snap.payment)]]){
  const div=item("div","");div.append(item("span",label+" · cents"),item("strong",value));el("facts").append(div);
 }
 el("description").textContent=intents.find(x=>x[0]===id)?.[3]||"The figures show the first attempt. Inspect the evidence for the complete sequence.";
 for(const [i,rows] of decisions.entries()){
  const card=item("article","");card.append(item("h2",i?"B · Receipt or payment":"A · Receipt only"),item("p",i?"A matching payment may supply the missing amount. A receipt is still required.":"The receipt must include the amount. A payment cannot fill that gap."));
  rows.forEach((x,n)=>{
   const line=item("div","");
   const label=x.mayContinue?(x.use==="retry"?"Reuse result":"Continue"):"Stop";
   const b=item("b",(n+1)+" · "+label);if(x.mayContinue)b.className="go";
   line.append(b,item("code",x.failedChecks.join(", ")||x.use||"checks passed"));card.append(line);
  });
  el("decisions").append(card);
 }
}
let last=null;
function focus(query){
 if(!last)return;
 const {topics,topic,personalized,defaultTopic,cards,method}=prioritize(last.decisions,query);
 const input=cases.find(c=>c.id===last.id).input;
 const rows=el("focusList");rows.replaceChildren();
 rows.dataset.method=method;rows.dataset.topic=topic;rows.dataset.default=defaultTopic;
 el("focusMode").textContent=method==="field"?"FIELD MATCH · EVIDENCE CHECKED":personalized?"LOCAL AI · EVIDENCE CHECKED":query?"NO CLEAR MATCH · FIXED ORDER":"FIXED ORDER";
 cards.forEach((c,i)=>{
   const card=item("div","");
   card.dataset.key=c.key;
   card.append(item("small",i?"ALSO CHECK":"FIRST CHECK"),item("h3",c.question));
   if(c.evidence)card.append(item("code",c.evidence));
   if(!input.attempts && ["transaction","currency","amount"].includes(c.key)){
     const value=x=>c.key==="amount"?amount(x):(x?.[c.key==="currency"?"currency":"transactionId"]??"Missing");
     const wanted=c.key==="currency"?"USD":c.key==="amount"?input.expectedAmountMinor:input.expectedTransactionId;
     card.append(item("div","Expected "+(wanted??"Missing")+" · Receipt "+value(input.receipt)+(input.payment?" · Payment "+value(input.payment):"")));
   }
   card.append(item("p",c.step));rows.append(card);
 });
 el("focusNote").textContent=(topic!==defaultTopic?"Fixed order would start with “"+questions[defaultTopic]+"” ":query&&!personalized?"No clear match among the observed checks. ":"")+(topics.length>1?"All "+topics.length+" topics stay visible. ":"")+"The two decisions above are unchanged.";
}
el("clarify").onsubmit=e=>{e.preventDefault();focus(el("follow").value.trim())};
function showRanks(answer,row,time){
 const result=selectAdvice(answer.id,answer.decisions,row);
 if(result.status==="absent")throw Error("Missing model result");
 el("basis").textContent=result.status==="grounded"?"MODEL + CHECKS":"RULE-BASED";
 el("next").textContent=result.question;
 el("hint").textContent="Live inference · "+({
  order:"Changing the order changed the model’s choice.",
  unrelated:"The model’s choice did not match the evidence.",
  grounded:"Both agents chose a supported topic."
 })[result.status];
 el("comparison").textContent="Triage • "+questions[row.forward]+"\nReview • "+questions[row.reverse];
 el("elapsed").textContent="SmolLM2 135M · int8 + topic classifier · 2 CPU evaluations · "+(time/1000).toFixed(2)+" s including network and tools";
 el("advice").hidden=false;
}
el("infer").onclick=()=>run();
el("again").onclick=()=>run();
let busy=false;
async function run(mode="local",query="",consent=false){
 if(busy)return;busy=true;
 clearExport();
 last=null;el("follow").value="";el("focusList").replaceChildren();el("focusNote").textContent="";el("modelDetail").open=false;
 const start=performance.now();el("advice").hidden=true;
 for(const id of ["next","basis","hint","comparison","elapsed"])el(id).textContent="";
 const controls=document.querySelectorAll("select,button,input");
 for(const c of controls)c.disabled=true;
 for(const id of ["decisions","trace","raw","facts","description"])el(id).replaceChildren();
 const s=el("status");s.textContent="Checking · two live model calls";s.dataset.stop="false";
 try{
  const answer=await review({primary:location.origin,peer:new URL("/review",peer).href,mode,consent,query,scenario:menu.value,notify:x=>el("trace").append(item("li",x))});
  const ref=await replayReference(answer,x=>el("trace").append(item("li",x)));
  showRanks(answer,ref.ranks,performance.now()-start);
  const file=await caseFile(answer);
  render(answer);last=answer;focus(query);
  const url=new URL("/",location.origin);
  url.hash="case="+answer.id;
  link=URL.createObjectURL(new Blob([file],{type:"application/json"}));
  el("caseDownload").href=link;
  el("permalink").href=url.href;
  el("exportPanel").hidden=false;
  s.textContent=mode==="local"?"Fixture matched":"Peer review matched";
 }catch(err){
  clearExport();last=null;s.textContent="Stopped";s.dataset.stop="true";el("advice").hidden=true;el("decisions").replaceChildren();el("description").textContent=err.message+" Select the example again to retry.";
  for(const b of document.querySelectorAll("nav button"))b.setAttribute("aria-pressed","false");
 }finally{for(const c of controls)c.disabled=false;busy=false;}
}
if(initial)await run();
else {
 el("status").textContent="Unknown example";
 el("description").textContent="Choose a listed example to run a new check.";
 el("status").dataset.stop="true";
}
