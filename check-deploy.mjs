// Use a disposable local clone so the caller's checkout is never modified.
import assert from "node:assert/strict";
import {execFileSync,spawnSync} from "node:child_process";
import {mkdtempSync, readFileSync, writeFileSync, existsSync, readdirSync, rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join,resolve} from "node:path";

const temp = mkdtempSync(join(tmpdir(),"receipt-deploy-"));
const cwd = join(temp,"checkout"), output = join(temp,"primary");
const prepare = path => spawnSync(process.execPath,[resolve("prepare-deploy.mjs"),path],
  {cwd,encoding:"utf8",windowsHide:true});
try {
  execFileSync("git",["clone","--quiet","--config","core.autocrlf=true","--no-local",".",cwd]);
  writeFileSync(join(cwd,"receipt-lab","scratch.txt"),"local change");
  assert.match(prepare(output).stderr,/Dirty checkout/);
  assert(!existsSync(output));
  rmSync(join(cwd,"receipt-lab","scratch.txt"));
  assert.match(prepare(join(cwd,"extra")).stderr,/outside the checkout/);
  const run = prepare(output);
  assert.equal(run.status,0,run.stderr);
  const summary = JSON.parse(run.stdout);
  assert.equal(summary.runtimePins,25);
  assert(!existsSync(join(output,"peer")));
  assert(!existsSync(join(output,".git")));
  const files = readdirSync(output,{recursive:true,withFileTypes:true}).filter(e=>e.isFile());
  assert.equal(files.length,summary.files);
  const first = readFileSync(join(output,"runtime","LICENSE.txt"));
  assert.match(prepare(output).stderr,/already exists/);
  assert.deepEqual(first,readFileSync(join(output,"runtime","LICENSE.txt")));
  writeFileSync(join(cwd,"receipt-lab","runtime","LICENSE.txt"),"changed checkout");
  assert.match(prepare(join(temp,"second")).stderr,/Dirty checkout/);
  assert(!existsSync(join(temp,"second")));
  const checks = execFileSync(process.execPath,["test.mjs"],{cwd:output,encoding:"utf8",timeout:120000});
  assert.match(checks,/PIN_PASS 25 /);
  console.log("DEPLOY_PASS", summary.files, "primary files, 25 runtime pins, clean tree and fresh destination required");
} finally {
  rmSync(temp,{recursive:true,force:true});
}
