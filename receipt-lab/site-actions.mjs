import {questions,selectAdvice} from "./advice.mjs";
import {cases} from "./cases.mjs";
import {inspectPolicy} from "./decide.mjs";
export const policies=["receipt-only","receipt-or-payment"];
export function compare_evidence({scenario}) {
 const c=cases.find(x=>x.id===scenario);
 if (!c) throw Error("Choose a listed scenario.");
 return policies.map(p=>inspectPolicy(c.input,p));
}
export function matches(actual,expected) {
 return Array.isArray(actual) && actual.length===2 && Array.isArray(expected) && expected.length===2 && actual.every((row,k)=>
    Array.isArray(row) && Array.isArray(expected[k]) && row.length>0 && row.length===expected[k].length && row.every((x,i)=>{
      const e=expected[k][i];
      return e && x.mayContinue===e.mayContinue && x.use===e.use &&
             JSON.stringify(x.failedChecks)===JSON.stringify(e.failedChecks);
    }));
}

const listeners=new Set();
export function observeCalls(fn){listeners.add(fn);return ()=>listeners.delete(fn);}

export function registerActions(actions) {
 actions.register({
  name:"compare_evidence",
  description:"Return two policy decisions for one listed synthetic scenario. Read only.",
  inputSchema:{type:"object",additionalProperties:false,required:["scenario","forward","reverse"],
   properties:{scenario:{type:"string",enum:cases.map(c=>c.id)},forward:{type:"string",enum:Object.keys(questions)},reverse:{type:"string",enum:Object.keys(questions)}}},
  effect:"read",
  availability:"local-only",
  timeoutMs:2000,
  execute:({scenario,forward,reverse},{requestId})=>{
   const decisions=compare_evidence({scenario});
   const ranks={id:scenario,forward,reverse};
   const next=selectAdvice(scenario,decisions,ranks);
   if(next.status==="absent")throw Error("Missing model choices");
   const result={scenario,decisions,ranks,question:next.question};
   for(const record of listeners)record(requestId,structuredClone(result));
   return result;
  }
 });
}
