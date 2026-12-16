// Regression for the v0.2.0 installation. No source-tree scripts are required.
import assert from "node:assert/strict";
import {mkdtempSync,readFileSync,existsSync,unlinkSync,rmdirSync} from "node:fs";
import {tmpdir} from "node:os";
import {spawnSync} from "node:child_process";
import {join,resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {inspectMatrix,sampleBytes} from "./receipt-lab/matrix.mjs";

if(process.argv.length!==4 || process.argv[2]!=="--trusted-core")
  throw Error("Usage: node check-installed-core.mjs --trusted-core PATH_TO_REVIEWED_INSTALLATION");
const core=resolve(process.argv[3]);
const pkg=JSON.parse(readFileSync(join(core,"package.json"),"utf8"));
assert.equal(pkg.name,"@minikwave/verification-core");
assert.ok(!existsSync(join(core,"scripts/railway-proof.mjs")),"Use a release without the checkout-only exporter");
const folder=mkdtempSync(join(tmpdir(),"receipt lab matrix "));
const output=join(folder,"synthetic.json");
const run=()=>spawnSync(process.execPath,[
  fileURLToPath(new URL("verify-with-core.mjs",import.meta.url)),
  "--trusted-core",core,"--matrix",output
],{encoding:"utf8",timeout:90000});
try {
  const pass=run();
  assert.equal(pass.status,0,pass.stderr);
  const summary=JSON.parse(pass.stdout);
  assert.equal(summary.policyEvaluations,104);
  assert.equal(summary.alteredDecisionsRejected,104);
  assert.equal(summary.alteredAttemptsRejected,150);
  const bytes=readFileSync(output);
  assert.deepEqual(bytes,Buffer.from(await sampleBytes()));
  assert.deepEqual((await inspectMatrix(bytes)).totals,[52,52]);
  const collision=run();
  assert.notEqual(collision.status,0);
  assert.match(collision.stderr,/EEXIST/);
  assert.deepEqual(readFileSync(output),bytes);
  console.log("INSTALL_PASS",pkg.version,"104 policy results, 150 altered attempts rejected, existing file preserved");
}finally{
  if(existsSync(output))unlinkSync(output);
  rmdirSync(folder);
}
