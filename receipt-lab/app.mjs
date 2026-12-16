import {selectAdvice,questions,prioritize} from "./advice.mjs";
import {replayReference} from "./crosscheck.mjs";
import {intents,classify} from "./model.mjs";
import {review} from "./runtime.mjs";
import {cases} from "./cases.mjs";
import {caseFile,selectedCase} from "./case-file.mjs";
import {compare_evidence} from "./site-actions.mjs";
import {guide,displayAmount,receiptAmount,topicsKo,shortcutKo} from "./guide.mjs";

const el=id=>document.getElementById(id);
function item(tag,text){const n=document.createElement(tag);n.textContent=text;return n;}
const peer=new URL("/review",document.body.dataset.peer).href;
const live=document.body.dataset.model==="live";
const menu=el("choice"),local=el("localMode");
const ui=[...document.querySelectorAll("[data-ko]")].map(n=>[n,n.textContent]);
let lang=navigator.language.startsWith("ko")?"ko":"en";
const t=(en,ko)=>lang==="ko"?ko:en;
const question=topic=>t(questions[topic],topicsKo[topic]);
const missing=()=>t("Missing","없음");
const number=value=>value==null?missing():value;
let link="",last=null,busy=false,focusQuery="";
el("destination").textContent=peer;
local.checked=!live;
for(const c of cases){const o=item("option",c.id);o.value=c.id;menu.append(o);}
for(const [id] of intents){
 const b=item("button","");b.dataset.id=id;
 b.onclick=()=>{el("query").value="";menu.value=id;run();};
 el("shortcuts").append(b);
}
const traceKo=new Map([
 ["Checking local definitions","주 사이트의 검토 항목을 확인합니다."],
 ["Checking peer definitions","보조 사이트의 검토 항목을 확인합니다."],
 ["Reviewer computed both decisions","두 정책의 판정을 계산했습니다."],
 ["MCP matched the published fixture","MCP 결과가 공개 기준값과 일치합니다."],
 ["Both agents ran inference and the reference action matched","두 에이전트가 추론을 마쳤고 기준 동작과 일치했습니다."]
]);
function traceText(message){
 if(lang!=="ko")return message;
 if(message.startsWith("Triage selected "))return "선택한 사례 · "+message.slice("Triage selected ".length);
 return traceKo.get(message)??message;
}
function appendTrace(message){
 const entry=item("li",traceText(message));
 entry.dataset.message=message;
 el("trace").append(entry);
}
function translate(){
 document.documentElement.lang=lang;
 for(const entry of el("trace").children)entry.textContent=traceText(entry.dataset.message);
 for(const [node,original] of ui)node.textContent=t(original,node.dataset.ko);
 el("language").textContent=t("한국어","English");
 el("language").lang=t("ko","en");
 el("work").href=t("/work.html","/work-ko.html");
 el("query").placeholder=t("The receipt has no amount","영수증에 금액이 없어요");
 el("query").setAttribute("aria-label",t("Ask about a synthetic receipt","합성 영수증 질문"));
 el("follow").placeholder=t("Which currency?","통화가 다른가요?");
 el("follow").setAttribute("aria-label",t("Focus this review","추가 질문"));
 el("shortcuts").setAttribute("aria-label",t("Quick examples","대표 사례"));
 for(const b of el("shortcuts").children){
  b.textContent=t(intents.find(([id])=>id===b.dataset.id)[1],shortcutKo[b.dataset.id]);
 }
}
function clearExport(){
 el("exportPanel").hidden=true;
 el("caseDownload").removeAttribute("href");
 el("permalink").removeAttribute("href");
 if(link)URL.revokeObjectURL(link);
 link="";
}
window.addEventListener("pagehide",clearExport);

function renderEvidence({id,decisions}){
 const {input}=cases.find(c=>c.id===id);
 const first=input.attempts?.[0]?.capture||input;
 el("raw").textContent=JSON.stringify(input,null,2);
 el("evidence").hidden=false;
 const facts=[
  [t("Expected","예상 금액"),first.expectedAmountMinor,"USD"],
  [t("Receipt","영수증"),receiptAmount(first.receipt),first.receipt?.currency,
    first.receipt?t("Amount missing","금액 누락"):t("No receipt","영수증 없음")],
  [t("Payment","결제 기록"),first.payment?.amountMinor,first.payment?.currency,
    first.payment?t("Amount missing","금액 누락"):t("No record","기록 없음")]
 ];
 for(const [label,value,currency,missingLabel] of facts){
  const div=item("div","");
  const decimal=displayAmount(value,currency);
  div.append(item("span",label),item("strong",decimal??value??missingLabel??missing()));
  if(value!=null)div.append(item("span",decimal==null?t("Minor units · no currency","최소 단위 · 통화 없음"):currency));
  el("facts").append(div);
 }
 const bound=Object.hasOwn(first,"expectedTransactionId")||
  [first.receipt,first.payment].some(x=>x&&("transactionId" in x||"currency" in x));
 const units=t("Raw evidence uses minor units.","원문에는 최소 단위 금액이 기록됩니다.");
 el("description").textContent=(input.attempts?t("First attempt shown. ","첫 시도 기준입니다. "):"")+units+" "+
    (bound?t("Transaction IDs","거래 ID")+" · "+facts.map(([label],i)=>
      label+" "+number([first.expectedTransactionId,first.receipt?.transactionId,first.payment?.transactionId][i])).join(" / "):
    t("Legacy fixture. Transaction and currency binding are assumed, not verified.",
      "구형 사례입니다. 거래 ID와 통화는 이미 확인됐다고 가정하며 여기서는 검사하지 않습니다."));
 const cards=guide(input,decisions,lang);
 const total=cards[0].length;
 const differences=cards[0].filter((a,n)=>a.title!==cards[1][n].title).length;
 el("verdict").textContent=total===1?
   "A · "+cards[0][0].title+"　 /　 B · "+cards[1][0].title:
   t(total+" attempts · "+differences+" different outcomes","총 "+total+"회 시도 · 두 정책의 처리 결과가 다른 시도 "+differences+"회");
 for(const [i,rows] of cards.entries()){
  const card=item("article","");
  card.append(item("h2",i?t("B · Receipt or payment","B · 결제 기록으로 금액 보완"):t("A · Receipt only","A · 영수증 금액 필수")),
    item("p",i?t("A payment can supply a missing amount. The receipt itself is still required.","영수증은 필수입니다. 비어 있는 금액만 결제 기록으로 보완할 수 있습니다."):
      t("The receipt must include the amount.","별도 결제 내역이 있어도 영수증에 금액이 있어야 합니다.")));
  rows.forEach(({title,notes,operationId,codes},n)=>{
   const line=item("div","");
   const label=item("b",(n+1)+" · "+title);
   if(decisions[i][n].mayContinue)label.className="go";
   line.append(label);
   if(operationId)line.append(item("code",operationId));
   for(const message of notes)line.append(item("p",message));
   if(codes)line.append(item("code",codes));
   card.append(line);
  });
  el("decisions").append(card);
 }
}
function focus(query){
 const {answer}=last;
 focusQuery=query;
 const {topics,topic,personalized,defaultTopic,cards,method}=prioritize(answer.decisions,query,lang);
 const rows=el("focusList");rows.replaceChildren();
 rows.dataset.method=method;rows.dataset.topic=topic;rows.dataset.default=defaultTopic;
 el("focusMode").textContent=method==="field"?t("FIELD MATCH","항목 일치"):
   personalized?t("LOCAL CLASSIFIER","기기 내 분류"):t("FIXED ORDER","기본 순서");
 cards.forEach((c,i)=>{
   const card=item("div","");
   card.dataset.key=c.key;
   card.append(item("small",i?t("ALSO CHECK","추가 확인"):t("FIRST CHECK","우선 확인")),item("h3",question(c.key)));
   if(c.evidence)card.append(item("code",c.evidence));
   card.append(item("p",c.step));rows.append(card);
 });
 el("focusNote").textContent=(topic!==defaultTopic?t("Default first check","기본 우선 항목")+" · "+question(defaultTopic)+" ":
   query&&!personalized?t("No clear match among the checks. ","일치하는 항목을 찾지 못했습니다. "):"")+
   (topics.length>1?t("All topics remain visible. ","모든 확인 사항을 유지했습니다. "):"")+
   t("These suggestions cannot change either decision.","추천 순서는 두 정책의 판정에 영향을 주지 않습니다.");
}
function showRanks({answer,row,time}){
 const result=selectAdvice(answer.id,answer.decisions,row);
 if(result.status==="absent")throw Error("Missing model result");
 el("basis").textContent=result.status==="grounded"?t("MODEL + CHECKS","모델과 검사 일치"):t("RULE-BASED","규칙 기준");
 el("next").textContent=question(result.topic);
 el("hint").textContent=t("Live inference · ","실시간 추론 · ")+({
  order:t("Changing the order changed the model’s choice.","제시 순서에 따라 모델의 선택이 바뀌었습니다."),
  unrelated:t("The model’s choice did not match the evidence.","모델의 선택과 증빙이 일치하지 않았습니다."),
  grounded:t("Both agents chose a supported topic.","두 에이전트가 같은 근거를 선택했습니다.")
 })[result.status];
 el("comparison").textContent=t("Triage","분류")+" · "+question(row.forward)+"\n"+t("Review","검토")+" · "+question(row.reverse);
 el("elapsed").textContent="SmolLM2 135M · int8 · "+t("2 CPU evaluations · ","CPU 추론 2회 · ")+(time/1000).toFixed(2)+t(" s including network and tools","초 (네트워크와 도구 포함)");
}
const messages={
 loading:()=>t("Checking · two live model calls","실시간 모델 2회 검토 중"),
 preview:()=>t("Local rules only","기기 내 규칙만 적용"),
 local:()=>t("Fixture matched","기준값 일치"),
 peer:()=>t("Peer review matched","보조 사이트 교차 확인 완료"),
 declined:()=>t("Peer declined. No peer connection was made.","거절했습니다. 보조 사이트에 연결하지 않았습니다."),
 invalid:()=>t("Choose a listed example or rephrase your question.","목록에서 사례를 고르거나 질문을 바꿔 주세요."),
 error:()=>t("Live review stopped. Retry or choose local rules to inspect the example separately.",
   "실시간 검토가 중단됐습니다. 다시 검사하거나 기기 내 규칙으로 예시를 별도 확인하세요.")
};
function draw(){
 const {mode,answer}=last;
 for(const id of ["decisions","raw","facts","description","focusList","focusNote","next","basis","hint","comparison","elapsed"])el(id).replaceChildren();
 const failed=["declined","invalid","error"].includes(mode);
 el("status").dataset.stop=String(failed);
 el("status").textContent=failed?t("Stopped","중단"):messages[mode]();
 el("modeNote").textContent=local.checked?
   t("Local preview only. No live model, reference check, peer requests or export.",
     "기기 내 미리보기입니다. 모델 추론, 서버 대조, 보조 사이트 연결과 내보내기는 실행하지 않습니다."):
   t("Live review checks the published fixture. Only a completed review can be downloaded.",
     "실시간 검토는 공개 기준값과 대조합니다. 완료된 검토만 내려받을 수 있습니다.");
 el("evidence").hidden=!answer;
 el("facts").hidden=!answer;
 el("verdict").hidden=!answer;
 if(!answer)el("verdict").replaceChildren();
 el("advice").hidden=!answer;
 el("tracePanel").hidden=local.checked;
 el("modelDetail").hidden=local.checked;
 el("again").hidden=local.checked;
 el("retry").hidden=mode!=="error"&&mode!=="declined";
 if(failed)el("description").textContent=messages[mode]();
 for(const b of el("shortcuts").children)b.setAttribute("aria-pressed",String(b.dataset.id===answer?.id));
 if(!answer)return;
 renderEvidence(answer);
 focus(focusQuery);
 if(!local.checked)showRanks(last);
}
function controls(busy){
 for(const c of document.querySelectorAll("select,button,input"))c.disabled=busy;
 local.disabled=busy||!live;
}
async function run(mode="local",query="",consent=false){
 if(busy)return;
 busy=true;
 controls(true);
 clearExport();
 el("follow").value="";el("trace").replaceChildren();el("modelDetail").open=false;
 focusQuery=query;
 last={mode:"loading"};draw();
 const start=performance.now();
 try{
   if(mode==="peer"&&!consent){last={mode:"declined"};draw();return;}
   let id;
   try{
     id=query?classify(query):menu.value;
     if(!cases.some(c=>c.id===id))throw Error("Unknown case");
   }catch{
     menu.value="";
     last={mode:"invalid"};draw();return;
   }
   menu.value=id;
   if(local.checked){
     last={mode:"preview",answer:{id,decisions:compare_evidence({scenario:id})}};
     draw();return;
   }
   const notify=appendTrace;
   const answer=await review({primary:location.origin,peer,mode,consent,scenario:id,notify});
   const ref=await replayReference(answer,notify);
   const file=await caseFile(answer);
   last={mode,answer,row:ref.ranks,time:performance.now()-start};
   draw();
   const url=new URL("/",location.origin);
   url.hash="case="+answer.id;
   link=URL.createObjectURL(new Blob([file],{type:"application/json"}));
   el("caseDownload").href=link;
   el("permalink").href=url.href;
   el("exportPanel").hidden=false;
 }catch{
   clearExport();last={mode:"error"};draw();
 }finally{busy=false;controls(false);}
}

menu.onchange=()=>{el("query").value="";run();};
local.onchange=()=>{el("query").value="";el("peerbox").open=false;run();};
document.querySelector("form").onsubmit=e=>{
 e.preventDefault();
 const q=el("query").value.trim();
 if(!q)menu.value="";
 run("local",q);
};
el("language").onclick=()=>{
 lang=t("ko","en");translate();draw();
};
el("decline").onclick=()=>run("peer","",false);
el("allow").onclick=()=>run("peer","",true);
el("clarify").onsubmit=e=>{e.preventDefault();if(last?.answer)focus(el("follow").value.trim())};
for(const id of ["infer","again","retry"])el(id).onclick=()=>run();

translate();
menu.value=selectedCase(location.hash)??"";
await run();
