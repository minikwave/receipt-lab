import {inspectMatrix,sampleBytes,maxBytes} from "./matrix.mjs";
const $=id=>document.getElementById(id);
let demo=false;
let ko=navigator.language.startsWith("ko"),result=null,state="empty",generation=0;
const t=(en,kr)=>ko?kr:en;
const label=n=>n===0?t("Receipt only","영수증 필수"):t("Payment fallback","결제 기록으로 보완");
function outcome([allow,codes,use]){
  return [allow?t("Continue","계속"):t("Stop","중단"),use,...codes].filter(Boolean).join(" · ");
}
function draw(){
  document.documentElement.lang=ko?"ko":"en";
  for(const el of document.querySelectorAll("[data-ko]")){
    el.dataset.en??=el.textContent;
    el.textContent=ko?el.dataset.ko:el.dataset.en;
  }
  $("language").textContent=ko?"English":"한국어";
  $("outcome").hidden=!result;
  $("list").replaceChildren();
  $("scores").replaceChildren();
  $("fingerprint").textContent="";
  $("details").textContent="";
  const notices={
    empty:t("Waiting for a file","검사할 파일을 선택하세요"),
    pending:t("Comparing…","대조 중…"),
    invalid:t("Cannot check this file. Export a fresh decision matrix and keep its bytes unchanged.",
      "확인할 수 없는 파일입니다. 판정 대조 파일을 다시 내보낸 뒤 원본 그대로 선택하세요.")
  };
  $("notice").textContent=notices[state]||"";
  if(!result)return;
  const count=result.totals[0]+result.totals[1];
  const source=demo?t("Reference example","기준 예시"):t("Selected file","선택한 파일");
  $("notice").textContent=source+" · "+t(count+" / 104 policy results match",count+" / 104개 판정 일치");
  for(const [i,total] of result.totals.entries()){
    const box=document.createElement("div"),b=document.createElement("strong");
    b.textContent=total+" / 52";
    box.append(label(i),b);$("scores").append(box);
  }
  $("fingerprint").textContent=result.sha256;
  $("details").textContent=result.differences.length?
    t(result.differences.length+" attempts differ",result.differences.length+"개 시도가 기준과 다릅니다"):
    t("All 150 attempts match, including expected stops.","예상된 중단을 포함해 150개 시도가 모두 일치합니다.");
  for(const row of result.differences){
    const li=document.createElement("li"),a=document.createElement("a");
    a.href="/#case="+encodeURIComponent(row.id);
    a.textContent=row.id+" ↗";
    const where=document.createElement("p"),expected=document.createElement("p"),observed=document.createElement("p");
    const names={gate:t("decision","계속 여부"),checks:t("checks","실패 사유"),use:t("reuse","증빙 사용")};
    where.textContent=label(row.policy==="receipt-only"?0:1)+" · "+t("attempt "+row.step,row.step+"번째 시도")+" · "+row.fields.map(f=>names[f]).join(", ");
    expected.textContent=t("Reference　","기준　")+outcome(row.expected);
    observed.textContent=t("Observed　","파일　")+outcome(row.observed);
    li.append(a,where,expected,observed);$("list").append(li);
  }
}
async function compare(file){
  const token=++generation;
  demo=!file;
  if(demo)$("matrixFile").value="";
  result=null;state="pending";draw();
  try{
    if(file&&(!file.size||file.size>maxBytes))throw Error();
    const bytes=file?new Uint8Array(await file.arrayBuffer()):await sampleBytes();
    const checked=await inspectMatrix(bytes);
    if(token!==generation)return;
    result=checked;state="done";
  }catch{
    if(token!==generation)return;
    state="invalid";
  }
  draw();
}
$("matrixFile").onchange=()=>{
  const file=$("matrixFile").files[0];
  if(file)void compare(file);
};
$("example").onclick=()=>compare(null);
$("clear").onclick=()=>{generation++;$("matrixFile").value="";result=null;state="empty";draw()};
$("language").onclick=()=>{ko=!ko;draw()};
draw();
