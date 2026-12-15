const data=await fetch("/walkthrough.json").then(r=>{if(!r.ok)throw Error("report unavailable");return r.json()});
const $=id=>document.getElementById(id);
const ko=document.documentElement.lang==="ko";
const label=(en,kr)=>ko?kr:en;
const cases=[
["lost","Paid, delivery lost","결제 후 결과 미수신","Find the original result by request ID. Keep the other suppliers’ results.","주문 ID로 기존 결과를 찾고 다른 공급자의 결과는 보존하세요."],
["restored","Original result found","기존 결과 복구","The same request now has the expected report. Reuse it without a second purchase.","원 주문과 일치하는 보고서를 찾았습니다. 재결제 없이 기존 결과를 사용하세요."],
["reused","Payment reused","다른 주문에 증빙 재사용","A different job claims the same transfer. Keep this request on hold.","다른 작업이 같은 거래를 사용했습니다. 두 번째 주문을 보류하세요."],
["signed-only","Receipt without price","서명 영수증에 금액 없음","Only the second policy can use an independent payment with a matching transaction. The signed receipt omits the price.","서명 영수증에 금액이 없습니다. 보완 정책에서만 거래가 일치하는 별도 확정 결제 기록을 사용합니다."],
["no-transfer","Transfer reference missing","거래 해시 누락","This profile needs a signed transfer reference. An unsigned ID cannot fill this gap.","두 정책 모두 서명한 거래 참조가 필요합니다. 서명 밖의 값으로 보완할 수 없습니다."],
["signature-changed","Altered signature input","서명 후 내용 변경","The signed content changed. Obtain the original receipt from the issuer.","서명 이후 본문이 변경됐습니다. 발급처 원본을 확인하세요."],
["amount-conflict","Conflicting amounts","금액 충돌","The confirmed payment differs from the agreed price. Compare both records before proceeding.","확정 금액과 주문 금액이 다릅니다. 두 기록을 대조하세요."],
["changed","Wrong report","보고서 불일치","The digest differs. Preserve both versions and ask the provider to verify delivery.","해시가 다릅니다. 두 파일을 보존하고 공급자와 대조하세요."],
["missing-proof","Batch proof pending","배치 증명 대기","Check the separate batch anchor and inclusion proof. The transfer alone cannot establish payout.","원거래와 별도인 배치 기록과 포함 증명을 확인하세요. 원거래만으로 정산을 확정할 수 없습니다."],
["disputed","Open dispute","분쟁 진행 중","Wait for a documented resolution before closing the settlement.","분쟁 해결 기록을 확인할 때까지 정산 확정을 보류하세요."],
["complete","All records match","전체 기록 일치","All three checks agree in this example. No money moved.","이 예제에서는 세 검사가 일치합니다. 실제 송금은 없습니다."]];
const words={PASS:"통과",BLOCK:"차단",REVIEW:"검토",SKIP:"미평가",MATCHED:"근거 일치",REUSE_RESULT:"기존 결과 사용",CHECK_PAYMENT:"결제 대조",RECOVER_DELIVERY:"전달 결과 확인",CHECK_SETTLEMENT:"정산 확인"};
function name(s){return ko?words[s]:s.replaceAll("_"," ")}
function select(id){
 const entry=cases.find(c=>c[0]===id)??cases[0];
 const rows=["receipt-only","receipt-or-payment"].map(policy=>data.find(r=>r.id===entry[0]&&r.policy===policy));
 if(!rows.every(r=>r&&r.canCharge===false&&r.canRefund===false&&r.canReleaseEscrow===false))throw Error("Invalid report");
 for(const b of $("options").children)b.setAttribute("aria-pressed",b.value===entry[0]);
 $("topic").textContent=entry[ko?2:1];$("next").textContent=entry[ko?4:3];
 $("format").textContent=rows[0].source==="signed"?label("SIGNED JWS","서명 영수증"):label("NORMALIZED LEDGER","정규화 원장");
 const results=$("results");results.replaceChildren();
 for(const [i,row] of rows.entries()){
   const card=document.createElement("article");
   const title=document.createElement("h3");title.textContent=i?label("Allow payment evidence","별도 결제 기록 허용"):label("Receipt only","영수증만 인정");
   const state=document.createElement("strong");state.textContent=name(row.state);card.append(title,state);
   for(const [key,en,kr] of [["payment","Payment","결제"],["delivery","Delivery","결과 전달"],["settlement","Settlement","정산"]]){
     const line=document.createElement("div");line.className="checkpoint";line.textContent=label(en,kr);
     const pill=document.createElement("span");pill.dataset.status=row[key]?.status??"SKIP";pill.textContent=name(pill.dataset.status);line.append(pill);card.append(line);
   }
   results.append(card);
 }
 $("raw").textContent=JSON.stringify(rows,null,2);
 $("language").href=(ko?"/work.html":"/work-ko.html")+"#"+entry[0];
}
for(const entry of cases){
 const b=document.createElement("button");b.value=entry[0];b.textContent=entry[ko?2:1];
 b.addEventListener("click",()=>{history.replaceState(null,"","#"+b.value);select(b.value)});$("options").append(b)
}
select(location.hash.slice(1));window.addEventListener("hashchange",()=>select(location.hash.slice(1)));
