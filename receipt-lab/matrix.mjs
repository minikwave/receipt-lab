import {cases} from "./cases.mjs";
import {compare_evidence,policies} from "./site-actions.mjs";

const suiteSha256="76d830f353ef4f286996175a0858e84fd11d00272b53aacb9658a4759934a1e9";
const schema="verification-core/decision-matrix-v1";
const known=new Set(["amount","currency","duplicateEvidence","evidenceId","futureEvidence",
  "issuedAtMs","receipt","retryConflict","staleEvidence","transactionId","useContext","other"]);
const ids=cases.map(c=>c.id).sort();
const json=JSON.stringify;
export const maxBytes=256*1024;
function check(flag){if(!flag)throw Error("Invalid decision matrix")}
function packet(rows){
  return {canExecute:false,externalAdoption:false,policies:[...policies],rows,schema,suiteSha256,synthetic:true};
}
export function reference(){
  check(ids.length===52&&new Set(ids).size===52);
  return packet(ids.map(id=>[id,...compare_evidence({scenario:id}).map(attempts=>
    attempts.map(s=>[s.mayContinue,[...s.failedChecks].sort(),s.use??null]))]));
}
async function digest(data){
  const bytes=new TextEncoder().encode(json(data));
  const hash=await crypto.subtle.digest("SHA-256",bytes);
  return Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,"0")).join("");
}
export async function sampleBytes(){
  const data=reference();
  return new TextEncoder().encode(json({data,sha256:await digest(data)})+"\n");
}
export async function inspectMatrix(bytes){
  try{
    check(bytes instanceof Uint8Array&&bytes.byteLength>0&&bytes.byteLength<=maxBytes);
    const text=new TextDecoder("utf-8",{fatal:true,ignoreBOM:true}).decode(bytes);
    const {data,sha256}=JSON.parse(text);
    const expected=reference();
    check(Array.isArray(data.rows)&&data.rows.length===52);
    const totals=[0,0],differences=[];
    const rows=expected.rows.map(([id,...pair],i)=>{
      const row=data.rows[i];
      check(Array.isArray(row)&&row.length===3&&row[0]===id);
      const results=pair.map((target,p)=>{
        const steps=row[p+1];
        check(Array.isArray(steps)&&steps.length===target.length);
        let matched=true;
        const attempts=target.map((correct,j)=>{
          const step=steps[j];
          check(Array.isArray(step)&&step.length===3);
          const [gate,codes,use]=step;
          check(typeof gate==="boolean"&&Array.isArray(codes)&&codes.length<=32&&codes.every(c=>known.has(c)));
          check(correct[2]===null?use===null:["first-use","retry","rejected"].includes(use));
          const actual=[gate,[...codes].sort(),use];
          const fields=["gate","checks","use"].filter((_,k)=>json(actual[k])!==json(correct[k]));
          if(fields.length){
            matched=false;
            differences.push({id,policy:policies[p],step:j+1,fields,expected:correct,observed:actual});
          }
          return actual;
        });
        if(matched)totals[p]++;
        return attempts;
      });
      return [id,...results];
    });
    // Reconstruct the *entire* canonical envelope. Extra, duplicate, stale and reordered
    // fields must never be treated as a confirmed result.
    const normalized=packet(rows),hash=await digest(normalized);
    check(hash===sha256&&json({data:normalized,sha256:hash})+"\n"===text);
    return {sha256,totals,differences,synthetic:true,canExecute:false,externalAdoption:false};
  }catch{throw Error("Invalid decision matrix")}
}
