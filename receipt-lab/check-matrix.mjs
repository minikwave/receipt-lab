import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {sampleBytes,inspectMatrix,maxBytes} from "./matrix.mjs";
const bytes=await sampleBytes(),template=JSON.parse(Buffer.from(bytes));
const encode=data=>Buffer.from(JSON.stringify({data,sha256:createHash("sha256").update(JSON.stringify(data)).digest("hex")})+"\n");
const report=await inspectMatrix(bytes);
assert.deepEqual(report.totals,[52,52]);
assert.deepEqual(report.differences,[]);
assert.equal(report.canExecute||report.externalAdoption,false);
const changed=structuredClone(template.data);
for (const row of changed.rows)for (const p of [1,2])for(const step of row[p])step[0]=!step[0];
const failed=await inspectMatrix(encode(changed));
assert.deepEqual(failed.totals,[0,0]);
assert.equal(failed.differences.length,150);
const trial=structuredClone(template.data);
const target=trial.rows.find(r=>r[1].length>1);
target[1][1][1]=["other"];target[1][1][2]=target[1][1][2]==="retry"?"rejected":"retry";
const partial=await inspectMatrix(encode(trial));
assert.deepEqual(partial.totals,[51,52]);
assert.equal(partial.differences[0].step,2);
assert.deepEqual(partial.differences[0].fields,["checks","use"]);
const original=Buffer.from(bytes).toString();
for(const raw of [original.trim(),original.replace('{"data":','{"data":0,"data":'),
  original.replace(template.sha256,"0".repeat(64)),"\ufeff"+original,original+original,
  new Uint8Array(maxBytes+1),new Uint8Array([0xff]),"null","[]"]){
  await assert.rejects(inspectMatrix(Buffer.from(raw)),/Invalid decision matrix/);
}
for(const mutate of [v=>v.canExecute=true,v=>v.synthetic=false,v=>v.externalAdoption=true,
  v=>v.suiteSha256="a".repeat(64),v=>v.policies.reverse(),v=>v.rows.pop(),v=>v.rows.reverse(),
  v=>v.rows[0]=v.rows[1],v=>v.rows[0][1][0][0]=1,v=>v.rows[0][2][0][1]=["nonpublic"],
  v=>v.rows[0][1].pop(),v=>v.rows[0][2][0].push("extra"),v=>v.extra=true]){
  const next=structuredClone(template.data);mutate(next);
  await assert.rejects(inspectMatrix(encode(next)));
}
console.log("MATRIX_PASS",report.sha256,"104 results, 150 altered attempts, second attempt diagnosis, 22 invalid files");
