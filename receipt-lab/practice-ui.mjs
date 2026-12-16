import {experiment,options} from "./practice.mjs";
import {guide} from "./guide.mjs";
const el=id=>document.getElementById(id);
const entries=[...document.querySelectorAll("[data-ko]")].map(n=>[n,n.textContent]);
let ko=navigator.language.startsWith("ko");
const t=(a,b)=>ko?b:a;
const labels={
 receipt:[["Receipt amount","Missing","2.00","2.50"],["영수증 금액","금액 누락","2.00","2.50"]],
 payment:[["Payment record","2.00 USD","No record","2.50 USD"],["별도 결제 기록","2.00 USD","기록 없음","2.50 USD"]],
 transaction:[["Receipt transaction","sample-1","sample-2"],["영수증 거래 ID","sample-1","sample-2"]],
 currency:[["Receipt currency","USD","EUR"],["영수증 통화","USD","EUR"]],
 use:[["Attempt","Once","Retry same task","Reuse for another task","Retry after expiry"],
      ["시도 방식","한 번만","같은 작업 재시도","다른 작업에 재사용","기한이 지난 뒤 재시도"]]
};
const state={};
function draw(){
  const record=experiment({...state});
  const cards=guide(record.input,record.policies.map(p=>p.attempts),ko?"ko":"en");
  el("decisions").replaceChildren();
  for(const [i,steps] of cards.entries()){
    const col=document.createElement("article");
    const h=document.createElement("h2");
    h.textContent=i?t("B · Payment fallback","B · 결제 기록으로 보완"):t("A · Receipt only","A · 영수증 금액 필수");
    col.append(h);
    for(const [n,step] of steps.entries()){
      const b=document.createElement("b"),p=document.createElement("p"),code=document.createElement("code");
      b.textContent=(n+1)+" · "+step.title;p.textContent=step.notes.join(" ");code.textContent=step.codes;
      col.append(b,p,code);
    }
    el("decisions").append(col);
  }
  el("save").href="data:application/json;charset=utf-8,"+encodeURIComponent(JSON.stringify(record,null,2)+"\n");
}
function init(reset){
  document.documentElement.lang=ko?"ko":"en";
  el("language").textContent=t("한국어","English");
  for(const [n,en] of entries)n.textContent=t(en,n.dataset.ko);
  el("settings").replaceChildren();
  for(const [key,values] of Object.entries(options)){
    const [label,...names]=labels[key][Number(ko)];
    const field=document.createElement("label"),select=document.createElement("select");
    field.textContent=label;select.id=key;
    if(reset)state[key]=values[0];
    values.forEach((v,i)=>select.append(new Option(names[i],v)));
    select.value=state[key];
    select.onchange=()=>{state[key]=select.value;draw()};
    field.append(select);el("settings").append(field);
  }
  draw();
}
el("language").onclick=()=>{ko=!ko;init(false)};
el("reset").onclick=()=>init(true);
init(true);
