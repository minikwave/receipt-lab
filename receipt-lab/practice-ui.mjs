import {experiment,options,replayPractice,oneChange} from "./practice.mjs";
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
let baseline=null,version=0,fileState="";
function compare(record,cards){
  const out=el("difference");
  out.replaceChildren();
  function line(text){
    const p=document.createElement("p");p.textContent=text;out.append(p);
  }
  if(fileState==="checking")return line(t("Checking both policies…","두 정책을 대조하고 있습니다."));
  if(fileState==="invalid")return line(t("Exercise could not be reproduced. Baseline cleared.","결과를 재현할 수 없어 비교 기준을 지웠습니다."));
  if(!baseline)return;
  const prior=guide(baseline.input,baseline.policies.map(p=>p.attempts),ko?"ko":"en");
  const changes=[];
  for(const [key,values] of Object.entries(options)){
    const a=baseline.settings[key],b=record.settings[key];
    if(a===b)continue;
    const [label,...names]=labels[key][Number(ko)];
    changes.push(label+"　"+names[values.indexOf(a)]+" → "+names[values.indexOf(b)]);
  }
  line(changes.length?changes.join(" · "):t("Baseline reproduced. Change one setting.","기준 결과를 재현했습니다. 조건을 하나 바꿔 보세요."));
  for(let i=0;i<2;i++){
    const format=items=>items.map((s,j)=>(j+1)+". "+s.title+(s.codes?" ("+s.codes+")":"")).join(" / ");
    const a=format(prior[i]),b=format(cards[i]);
    line((i?"B · ":"A · ")+(a===b?t("Unchanged · ","동일 · ")+a:a+" → "+b));
  }
}
function forget(){
  version++;baseline=null;fileState="";el("openExercise").value="";
}
el("pin").onclick=()=>{forget();baseline=experiment({...state});draw()};
el("openExercise").onchange=async()=>{
  const file=el("openExercise").files?.[0];
  forget();
  if(!file){draw();return}
  const id=version;
  fileState="checking";draw();
  try{
    if(!file.size||file.size>16384)throw Error("size");
    const clean=replayPractice(new Uint8Array(await file.arrayBuffer()));
    if(id!==version)return;
    baseline=clean;Object.assign(state,clean.settings);fileState="";init(false);
  }catch{
    if(id!==version)return;
    fileState="invalid";draw();
  }
};
function showVariants(record,prior){
  const list=el("variants");
  list.replaceChildren();
  const format=steps=>steps.map(s=>s.title+(s.codes?" ("+s.codes+")":"")).join(" / ");
  for(const row of oneChange(record.settings)){
    const [label,...names]=labels[row.key][Number(ko)];
    const name=v=>names[options[row.key].indexOf(v)];
    const item=document.createElement("article");
    const title=document.createElement("strong");
    title.textContent=label+"　"+name(row.from)+" → "+name(row.to);
    item.append(title);
    const trial=experiment({...record.settings,[row.key]:row.to});
    const next=guide(trial.input,row.policies.map(p=>p.after),ko?"ko":"en");
    row.policies.forEach((policy,i)=>{
      const p=document.createElement("p");
      p.textContent=(i?"B · ":"A · ")+(policy.changed?
        format(prior[i])+" → "+format(next[i]):t("Unchanged","변화 없음"));
      item.append(p);
    });
    list.append(item);
  }
}
function draw(){
  const record=experiment({...state});
  const cards=guide(record.input,record.policies.map(p=>p.attempts),ko?"ko":"en");
  compare(record,cards);
  showVariants(record,cards);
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
    select.onchange=()=>{if(fileState)forget();state[key]=select.value;draw()};
    field.append(select);el("settings").append(field);
  }
  draw();
}
el("language").onclick=()=>{ko=!ko;init(false)};
el("reset").onclick=()=>{forget();init(true)};
init(true);
