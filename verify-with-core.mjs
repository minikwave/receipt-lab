// Offline consumer. Load only a separately reviewed checkout or release.
import assert from "node:assert/strict";
import {existsSync,writeFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {createHash} from "node:crypto";
import {sampleBytes,inspectMatrix} from "./receipt-lab/matrix.mjs";
import {cases} from "./receipt-lab/cases.mjs";
import {caseFile} from "./receipt-lab/case-file.mjs";
import {compare_evidence} from "./receipt-lab/site-actions.mjs";

if (process.argv[2]!=="--trusted-core" || !process.argv[3] ||
    !(process.argv.length===4 || (process.argv.length===6 && process.argv[4]==="--matrix" && process.argv[5])))
  throw Error("Usage: node verify-with-core.mjs --trusted-core PATH [--matrix NEW_FILE]");
const modulePath=pathToFileURL(resolve(process.argv[3],"scripts/check-case.mjs"));
const {checkCase,caseLine}=await import(modulePath.href);
assert.equal(typeof checkCase,"function");
assert.equal(typeof caseLine,"function");
assert.equal(new Set(cases.map(row=>row.id)).size,52);
assert.equal(cases.length,52);
const policies=["receipt-only","receipt-or-payment"];
const digest=createHash("sha256");
const rows=[];
let evaluations=0,rejected=0,attempts=0;
for(const {id} of [...cases].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0)){
  const decisions=compare_evidence({scenario:id});
  const bytes=Buffer.from(await caseFile({id,decisions}));
  assert.equal(checkCase(bytes),id);
  digest.update(bytes);

  // Build the independent side using the released case API, including later retries.
  const trusted=JSON.parse(caseLine(id));
  assert.equal(trusted.id,id);
  assert.deepEqual(trusted.policies.map(p=>p.policy),policies);
  assert.equal(trusted.canExecute,false);
  assert.equal(trusted.externalAdoption,false);
  rows.push([id,...trusted.policies.map(p=>p.attempts.map(a=>
    [a.mayContinue,[...a.failedChecks].sort(),a.use??null]))]);

  const original=JSON.parse(bytes);
  for(const policy of original.policies){
    assert.ok(policy.attempts.length);
    for(const step of policy.attempts){
      assert.equal(typeof step.mayContinue,"boolean");
      step.mayContinue=!step.mayContinue;
      const changed=Buffer.from(JSON.stringify(original)+"\n");
      assert.throws(()=>checkCase(changed),/Case mismatch/);
      step.mayContinue=!step.mayContinue;
      assert.deepEqual(Buffer.from(JSON.stringify(original)+"\n"),bytes);
      attempts++;
    }
    rejected++;
    evaluations++;
  }
}
assert.equal(evaluations,104);
assert.equal(attempts,150);
const data={canExecute:false,externalAdoption:false,policies,rows,
  schema:"verification-core/decision-matrix-v1",
  suiteSha256:"76d830f353ef4f286996175a0858e84fd11d00272b53aacb9658a4759934a1e9",synthetic:true};
const sha256=createHash("sha256").update(JSON.stringify(data)).digest("hex");
const all=Buffer.from(JSON.stringify({data,sha256})+"\n");
assert.deepEqual(Buffer.from(await sampleBytes()),all);
assert.deepEqual((await inspectMatrix(all)).totals,[52,52]);
// A reviewed source tree also has the exchange exporter. Releases omit it.
const exporter=new URL("./railway-proof.mjs",modulePath);
if(existsSync(exporter)){
  const {matrix}=await import(exporter.href);
  assert.deepEqual(Buffer.from(JSON.stringify(matrix())+"\n"),all);
}
if(process.argv[5])writeFileSync(process.argv[5],all,{flag:"wx"});
console.log(JSON.stringify({schema:"receipt-lab/crosscheck-v1",synthetic:true,scenarios:cases.length,
  policyEvaluations:evaluations,alteredDecisionsRejected:rejected,alteredAttemptsRejected:attempts,
  matrixSha256:sha256,sortedExportsSha256:digest.digest("hex"),canExecute:false,externalAdoption:false}));
