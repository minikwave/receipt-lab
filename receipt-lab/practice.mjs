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


// Use the same canonical byte representation as the downloadable exercise.
// Never use decisions or labels taken directly from an uploaded file.
export function replayPractice(bytes) {
  if(!(bytes instanceof Uint8Array)||!bytes.length||bytes.length>16384)throw Error("Invalid practice length");
  const parsed=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));
  const clean=experiment(parsed.settings);
  const expected=new TextEncoder().encode(JSON.stringify(clean,null,2)+"\n");
  if(bytes.length!==expected.length||!expected.every((b,i)=>bytes[i]===b))throw Error("Practice file changed");
  return clean;
}


// Evaluate independent hypothetical exercises. Only one evidence field varies.
// Keep the task history and timing identical across each pair.
export function oneChange(settings) {
  const baseline=experiment({...settings});
  const rows=[];
  for(const key of ["receipt","payment","transaction","currency"]){
    for(const value of options[key]){
      if(value===settings[key])continue;
      const trial=experiment({...settings,[key]:value});
      rows.push({key,from:settings[key],to:value,policies:trial.policies.map(({policy,attempts},i)=>({
        policy,before:baseline.policies[i].attempts,after:attempts,
        changed:JSON.stringify(attempts)!==JSON.stringify(baseline.policies[i].attempts)
      }))});
    }
  }
  return rows;
}
