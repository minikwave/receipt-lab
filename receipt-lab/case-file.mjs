import {cases} from "./cases.mjs";
import {compare_evidence,policies} from "./site-actions.mjs";

export function selectedCase(hash) {
  if (!hash) return "bound-fallback";
  return cases.find(c=>hash==="#case="+c.id)?.id ?? null;
}
export async function caseFile({id,decisions}) {
  const source=cases.find(c=>c.id===id);
  if(!source) throw Error("Unknown example");
  const checked=compare_evidence({scenario:id});
  if(JSON.stringify(checked)!==JSON.stringify(decisions)) throw Error("Changed decision");
  const bytes=new TextEncoder().encode(JSON.stringify(source.input));
  const hash=await crypto.subtle.digest("SHA-256",bytes);
  const inputSha256=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,"0")).join("");
  return JSON.stringify({schema:"verification-core/case-v1",synthetic:true,id,inputSha256,
    policies:policies.map((policy,i)=>({policy,attempts:checked[i]})),
    canExecute:false,externalAdoption:false})+"\n";
}
