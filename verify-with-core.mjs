// Offline consumer. Only load a separately reviewed checkout. No dynamic user paths from HTTP.
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {createHash} from "node:crypto";
import {sampleBytes,inspectMatrix} from "./receipt-lab/matrix.mjs";
import {cases} from "./receipt-lab/cases.mjs";
import {caseFile} from "./receipt-lab/case-file.mjs";
import {compare_evidence} from "./receipt-lab/site-actions.mjs";

if (process.argv.length !== 4 || process.argv[2] !== "--trusted-core")
  throw Error("Usage: node verify-with-core.mjs --trusted-core PATH_TO_REVIEWED_VERIFICATION_CORE");
const modulePath = pathToFileURL(resolve(process.argv[3], "scripts/check-case.mjs"));
const {checkCase} = await import(modulePath.href);
assert.equal(typeof checkCase,"function");
assert.equal(new Set(cases.map(row => row.id)).size, 52);
assert.equal(cases.length, 52);
const {matrix}=await import(new URL("./railway-proof.mjs",modulePath).href);
const all=Buffer.from(JSON.stringify(matrix())+"\n");
assert.deepEqual(Buffer.from(await sampleBytes()),all);
assert.deepEqual((await inspectMatrix(all)).totals,[52,52]);
const digest = createHash("sha256");
let evaluations=0, rejected=0;
for (const {id} of [...cases].sort((a,b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0)) {
  const decisions = compare_evidence({scenario:id});
  const bytes = Buffer.from(await caseFile({id,decisions}));
  assert.equal(checkCase(bytes), id);
  digest.update(bytes);
  const original = JSON.parse(bytes);
  assert.deepEqual(original.policies.map(p=>p.policy), ["receipt-only","receipt-or-payment"]);
  assert.equal(original.canExecute,false);
  assert.equal(original.externalAdoption,false);
  for (const policy of original.policies) {
    const first = policy.attempts[0];
    assert.equal(typeof first.mayContinue,"boolean");
    first.mayContinue = !first.mayContinue;
    const changed = Buffer.from(JSON.stringify(original)+"\n");
    assert.throws(()=>checkCase(changed), /Case mismatch/);
    first.mayContinue = !first.mayContinue;
    assert.deepEqual(Buffer.from(JSON.stringify(original)+"\n"), bytes);
    rejected++;
    evaluations++;
  }
}
assert.equal(evaluations,104);
console.log(JSON.stringify({schema:"receipt-lab/crosscheck-v1",synthetic:true,scenarios:cases.length,
  policyEvaluations:evaluations,alteredDecisionsRejected:rejected,
  sortedExportsSha256:digest.digest("hex"),canExecute:false,externalAdoption:false}));
