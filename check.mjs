import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
const file=name=>new URL(name,import.meta.url);
for(const name of ["agent-manifest.json","review.network.json","links.json"]){
  const load=folder=>JSON.parse(readFileSync(file(folder+"/"+name)));
  const peer=load("peer"),app=load("receipt-lab");
  if(name==="review.network.json")assert.deepEqual(peer,app);
}
for (const script of ["check-work.mjs","check-export.mjs","check-matrix.mjs","test.mjs"]) {
  const run=spawnSync(process.execPath,[fileURLToPath(file("receipt-lab/"+script))],
    {stdio:"inherit",timeout:120000,env:{...process.env,LAB_ROLE:"",LAB_MODEL_DIR:"",PORT:""}});
  if(run.status!==0) process.exit(1);
}
console.log("All synthetic checks passed.");
