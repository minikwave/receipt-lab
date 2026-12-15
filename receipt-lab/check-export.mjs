import assert from "node:assert/strict";
import {caseFile,selectedCase} from "./case-file.mjs";
import {cases} from "./cases.mjs";
import {compare_evidence} from "./site-actions.mjs";
import {createHash} from "node:crypto";
assert.equal(cases.length,52);
for(const {id,input} of cases) {
  const decisions=compare_evidence({scenario:id});
  assert.equal(selectedCase("#case="+id),id);
  const text=await caseFile({id,decisions,question:"not included",token:"not included"});
  assert(!text.includes("not included"));
  const o=JSON.parse(text);
  assert.equal(o.inputSha256,createHash("sha256").update(JSON.stringify(input)).digest("hex"));
  assert.equal(o.id,id);
  assert.deepEqual(o.policies.map(p=>p.attempts),decisions);
  assert(o.synthetic&&!o.canExecute&&!o.externalAdoption);
  decisions[0][0].mayContinue=!decisions[0][0].mayContinue;
  await assert.rejects(caseFile({id,decisions}));
}
for(const s of ["#case=unknown","#case=matched&data=1","#case=%00","#case=matched#x"])assert.equal(selectedCase(s),null);
assert.equal(selectedCase(""),"bound-fallback");
console.log("CASE_EXPORT_PASS 52 cases, 104 decisions, 52 altered results and 4 invalid links blocked");
