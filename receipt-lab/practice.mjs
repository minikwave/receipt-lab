import {inspectPolicy} from "./decide.mjs";

export const options = {
  receipt:["missing","exact","conflict"],
  payment:["exact","absent","conflict"],
  transaction:["same","different"],
  currency:["USD","EUR"],
  use:["first","retry","reuse","late"],
};
export const policies=["receipt-only","receipt-or-payment"];
export function experiment(settings) {
  if(!settings||Object.keys(settings).length!==5||
      !Object.entries(options).every(([k,values])=>Object.hasOwn(settings,k)&&values.includes(settings[k])))
    throw Error("Unsupported settings");
  const transactionId=settings.transaction==="same"?"sample-1":"sample-2";
  const receipt={transactionId,currency:settings.currency,evidenceId:"receipt-1",issuedAtMs:1000};
  if(settings.receipt!=="missing")receipt.amountMinor=settings.receipt==="exact"?"200":"250";
  const capture={expectedTransactionId:"sample-1",expectedAmountMinor:"200",receipt};
  if(settings.payment!=="absent")capture.payment={transactionId:"sample-1",currency:"USD",
    evidenceId:"payment-1",issuedAtMs:1000,amountMinor:settings.payment==="exact"?"200":"250"};
  const attempts=[{capture,operationId:"task-a",nowMs:1100,maxAgeMs:500}];
  if(settings.use!=="first")attempts.push({capture,operationId:settings.use==="reuse"?"task-b":"task-a",
    nowMs:settings.use==="late"?1501:1200,maxAgeMs:500});
  const input={attempts};
  return {schema:"receipt-lab/practice-v1",synthetic:true,settings,input,
    policies:policies.map(policy=>({policy,attempts:inspectPolicy(input,policy)})),
    canExecute:false,externalAdoption:false};
}
