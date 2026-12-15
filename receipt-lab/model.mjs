// Small nearest-example intent classifier. Only chooses a public synthetic case.
// No classifier output can approve a transaction or change a policy.
export const intents=[
  ["bound-fallback","Missing price","Why is the receipt amount missing?","The receipt omits its price. The payment record supplies 200 cents for the same USD transaction.",["receipt has no amount","missing amount on receipt but payment has price","영수증에 금액이 없어요","영수증 금액 누락 결제 기록 보완","결제 내역으로 금액을 보충할 수 있나요"]],
  ["fallback-wrong-transaction","Other transaction","What if the transaction ID is different?","The payment amount matches, but it belongs to another transaction. Both policies stop.",["wrong transaction id","payment for a different transaction","거래 번호가 다르면","다른 거래 ID","거래 아이디 불일치","결제 번호가 달라요"]],
  ["fallback-wrong-currency","Currency conflict","Can I use a payment in another currency?","A matching number in a different currency cannot support this receipt.",["wrong currency","currency mismatch","통화가 달라요","통화 불일치","다른 화폐 단위"]],
  ["fresh-and-normal-retry","Retry","Is retrying the same operation safe?","A valid retry returns the prior result. It cannot start another charge.",["retry same operation","normal retry","same request repeated","정상 재시도","같은 작업을 재시도","같은 요청을 다시 실행하면"]],
  ["another-operation","Reuse","Can another order reuse the receipt?","The first operation claims the evidence. A different operation is rejected, and the original may still retrieve its saved outcome.",["duplicate receipt","another operation reuses evidence","same receipt twice","다른 주문에 영수증 재사용","중복 영수증","같은 증빙을 다른 작업에 쓰기"]],
  ["expired-first-presentation","Stale evidence","Is an expired receipt still valid?","This evidence was too old when first presented. Both policies stop before reserving it.",["expired evidence","stale receipt","old payment proof","만료된 영수증","오래된 증빙","영수증 유효기간 지남"]]
];
function features(s){
  const words=s.normalize("NFKC").toLowerCase().match(/[a-z0-9가-힣]+/g)||[];
  return new Set(words.flatMap(w=>[w,...Array.from({length:Math.max(0,w.length-1)},(_,i)=>"~"+w.slice(i,i+2))]));
}
const training=intents.map(([id,label,q,,aliases])=>[id,[label,q,...aliases].map(features)]);
const corpus=training.flatMap(([,docs])=>docs);
const weight=k=>1+Math.log((corpus.length+1)/(1+corpus.filter(d=>d.has(k)).length));
const mass=s=>[...s].reduce((n,k)=>n+weight(k)**2,0);
export function classify(query){
  if(typeof query!=="string"||query.length>180) throw Error("Ask a short question about a receipt.");
  const q=features(query);
  const rows=training.map(([id,docs])=>({id,score:Math.max(...docs.map(d=>{
    const common=new Set([...d].filter(t=>q.has(t)));
    return mass(common)/Math.sqrt(mass(d)*mass(q)||1);
  }))})).sort((a,b)=>b.score-a.score);
  if(rows[0].score<0.32 || rows[0].score-rows[1].score<0.06) throw Error("No clear example. Choose a topic or rephrase your question.");
  return rows[0].id;
}
