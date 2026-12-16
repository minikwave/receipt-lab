// Select a review question only after the host and reference engine have agreed.
// Never pass a model-supplied decision, amount, identifier or instruction to the action.
export const questions = Object.freeze({
 amount:"Do the receipt and payment amounts agree with the expected price?",
 receipt:"Is the receipt itself present?",
 transaction:"Does the transaction ID match?",
 currency:"Is the currency correct?",
 reuse:"Is this a retry or a duplicate use of the same evidence?",
 time:"Was the evidence issued at a valid time?",
 identity:"Are the evidence identifiers present and distinct?",
 matched:"Do all required fields match?"
});
const names={amount:"amount",receipt:"receipt",transactionId:"transaction",currency:"currency",duplicateEvidence:"reuse",retryConflict:"reuse",evidenceId:"identity",issuedAtMs:"time",staleEvidence:"time",futureEvidence:"time",useContext:"time"};
const priority=["receipt","identity","transaction","currency","time","reuse","amount","matched"];
export function grounded(decisions){
 const topics=new Set();
 if(!Array.isArray(decisions)||decisions.length!==2)throw Error("Missing policy result");
 for (const row of decisions) {
  if(!Array.isArray(row)||!row.length)throw Error("Missing evidence");
  for(const answer of row){
   if(!Array.isArray(answer.failedChecks)||answer.mayContinue!==(answer.failedChecks.length===0))throw Error("Inconsistent result");
   for(const name of answer.failedChecks){
    if(!Object.hasOwn(names,name))throw Error("Unrecognized evidence condition");
    topics.add(names[name]);
   }
   if(answer.use==="retry")topics.add("reuse");
  }
 }
 if(!topics.size)topics.add("matched");
 return priority.filter(t=>topics.has(t));
}
export function selectAdvice(id,decisions,row){
 const allowed=grounded(decisions);
 let status="absent";
 if(row?.id===id && typeof row.forward==="string" && typeof row.reverse==="string" && Object.hasOwn(questions,row.forward)&&Object.hasOwn(questions,row.reverse)){
  status=row.forward!==row.reverse?"order":allowed.includes(row.forward)?"grounded":"unrelated";
 }
 const topic=status==="grounded"?row.forward:allowed[0];
 return {allowed,status,topic,question:questions[topic]};
}

// A local nearest-centroid intent model. Fit only on topic examples, never on policy answers.
const examples={
 receipt:["produce the actual signed receipt","receipt document vanished","no paper receipt submitted","source document or receipt required","where is my receipt file","영수증 원본 첨부","증빙 서류를 받아야 하나요","영수증 미발급","영수증 자체가 없음","제출할 서류가 필요해요"],
 amount:["price or monetary amount","blank price field in cents","missing number on invoice","which record supplies the amount","total sum and number paid","use another record to fill an amount","payment amount in minor units","영수증 금액란 누락을 보완","얼마를 청구했나요","명세서 가격 확인","보완 가능한 결제액","액수와 가격을 알려줘","금액이 없어요"],
 currency:["check currency denomination","charged in euros or dollars","pay with USD EUR JPY","monetary unit and ISO code","wrong currency symbol","which money unit","통화 코드와 화폐 표시","유로와 달러로 결제","화폐 단위가 같은가요","결제 단위 변경","통화 종류 원화"],
 transaction:["match an order reference","wrong purchase reference","capture belongs to another order","transaction identifier differs","payment attached to order number","check the transaction id","거래번호와 승인번호 비교","주문이 맞는지 거래 정보 조회","어떤 주문인지 찾아줘","같은 결제 건인지","거래 아이디 불일치"],
 time:["issue time validity period","expired timestamp on evidence","check expiration date or age","proof is too old now","already out of date token","maximum time limit","발급 일시와 유효 기한","기간이 지났어요","언제까지 유효한가요","시간 초과 만료","발급 시각 확인"],
 reuse:["is a second attempt a duplicate","claim proof in another operation","repeat the same operation","bill twice on retry","try again after timeout","reuse of earlier evidence","double billing","두 번 결제되는지","중복 사용 재시도","재전송과 반복 처리","같은 요청으로 다시 처리","다른 작업에서 재사용","두 번째 요청 결과"],
 identity:["absent evidence identifier","unique receipt serial","증빙 식별자 공란","증빙 ID 누락"]
};
const grams=s=>{
 const terms=new Set();
 for(const word of s.normalize("NFKC").toLowerCase().match(/[a-z0-9가-힣]+/gu)||[]){
   if(/^(the|and|with|this|are|how|that|what|does|was|for|first|which|했나요|인가요|있나요|있어요|주세요)$/.test(word))continue;
   if(word.length>=2)terms.add("="+word);
   for(const n of /[가-힣]/.test(word)?[2,3]:[3,4])for(let i=0;i+n<=word.length;i++)terms.add(word.slice(i,i+n));
 }
 return terms;
};
const samples=Object.entries(examples).flatMap(([tag,rows])=>rows.map(q=>[tag,grams(q)]));
const freq=new Map();
for(const [,g] of samples)for(const k of g)freq.set(k,(freq.get(k)||0)+1);
function vector(g){
 const m=new Map();
 for(const k of g)if(freq.has(k))m.set(k,Math.log((1+samples.length)/(1+freq.get(k)))*(k[0]==="="?1.5:1));
 return unit(m);
}
function unit(m){
 const n=Math.hypot(...m.values())||1;
 for(const [k,v] of m)m.set(k,v/n);
 return m;
}
const centers=new Map();
for(const [tag,g] of samples){
 const acc=centers.get(tag)||new Map();
 for(const [k,v] of vector(g))acc.set(k,(acc.get(k)||0)+v);
 centers.set(tag,acc);
}
for(const m of centers.values())unit(m);
export function focusTopic(query){
 const v=vector(grams(query.slice(0,180)));
 const ranked=[...centers].map(([topic,center])=>[topic,[...v].reduce((s,[k,x])=>s+x*(center.get(k)||0),0)]).sort((a,b)=>b[1]-a[1]);
 return ranked[0][1]>=.105 && ranked[0][1]-ranked[1][1]>.04 ? ranked[0][0] : null;
}
const steps={
 amount:["Compare the receipt amount with the expected price. A payment can fill a blank only under the second policy and only if the other checks pass.","영수증 금액과 청구액을 대조하세요. 금액 보완은 두 번째 정책에서 다른 검사를 통과한 경우에만 가능합니다."],
 transaction:["Match each transaction ID exactly, including letter case. Request the record for the expected transaction.","대소문자까지 거래 ID를 대조하고 해당 거래의 명세를 받으세요."],
 currency:["Request the original record in USD. Do not convert or relabel the amount.","USD로 발행된 원본을 받으세요. 임의로 환산하거나 단위만 바꾸지 마세요."],
 receipt:["Obtain the receipt itself. A separate payment cannot replace the entire receipt.","영수증 원본을 받으세요. 별도 결제 기록만으로는 영수증을 대체할 수 없습니다."],
 reuse:["Compare the operation and evidence IDs. Retrieve a prior result only on a verified retry. Never charge again as a recovery step.","작업 ID와 증빙 ID를 대조하세요. 정상 재시도라면 이전 결과만 조회하고 다시 결제하지 마세요."],
 time:["Compare the issue time and allowed age at each attempt. Request fresh evidence instead of changing a timestamp.","각 시도의 발급 시각과 허용 기간을 확인하세요. 날짜를 고치지 말고 유효한 증빙을 받으세요."],
 identity:["Request a distinct identifier for each piece of evidence.","증빙마다 고유한 식별자를 확인하세요."],
 matched:["No failed check in this synthetic example. Inspect the underlying records before relying on an actual payment.","합성 사례의 검사 결과입니다. 실거래는 원래 처리 기록을 확인하세요."]
};

// Prefer an unambiguous field mentioned by the operator. If the wording is
// indirect, try the local text model. Never suppress a second failing field.
const explicit={receipt:/receipt|document|영수증|서류/i,amount:/amount|price|total|sum|cents|금액|가격|결제액|얼마/i,transaction:/transaction|order|거래|주문|승인번호/i,currency:/currency|USD|EUR\b|통화|달러|유로|화폐/i,time:/expired|timestamp|유효|시각|기한/i,reuse:/retry|duplicate|repeated|재전송|두 번|중복|재시도/i};
export function keywordTopic(topics,query){
 const hits=topics.filter(k=>explicit[k]?.test(query));
 return hits.length===1?hits[0]:null;
}
export function prioritize(decisions,query="",language){
 const topics=grounded(decisions);
 const named=keywordTopic(topics,query);
 const focus=named??focusTopic(query);
 const personalized=Boolean(focus&&topics.includes(focus));
 const topic=personalized?focus:topics[0];
 const ko=language===undefined?Number(/[가-힣]/.test(query)):Number(language==="ko");
 return {topic,personalized,method:named?"field":personalized?"model":"fixed",defaultTopic:topics[0],topics,action:steps[topic][ko],
   cards:[topic,...topics.filter(t=>t!==topic)].map(key=>{
     const attempts=[];
     decisions.forEach((row,i)=>row.forEach((a,j)=>{
       const why=a.failedChecks.filter(c=>names[c]===key);
       if(a.use==="retry"&&key==="reuse")why.push("retry");
       if(why.length)attempts.push((i? "B":"A")+" #"+(j+1)+" · "+why.join(", "));
     }));
     return {key,question:questions[key],evidence:attempts.join(" / "),step:steps[key][ko]};
   })};
}
