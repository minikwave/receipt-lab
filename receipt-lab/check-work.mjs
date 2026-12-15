import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
const file=readFileSync(new URL("./walkthrough.json",import.meta.url),"utf8").replaceAll("\r","");
const rows=JSON.parse(file);
assert.equal(rows.length,22);
assert.equal(new Set(rows.map(x=>x.id)).size,11);
for(const id of new Set(rows.map(x=>x.id))){
 const pair=rows.filter(x=>x.id===id);
 assert.deepEqual(pair.map(x=>x.policy),["receipt-only","receipt-or-payment"]);
 for(const row of pair)assert.deepEqual([row.canCharge,row.canRefund,row.canReleaseEscrow],[false,false,false]);
}
const list=id=>rows.filter(r=>r.id===id).map(r=>r.state);
assert.deepEqual(list("signed-only"),["CHECK_PAYMENT","MATCHED"]);
for(const [id,state] of [["lost","RECOVER_DELIVERY"],["restored","REUSE_RESULT"],["reused","CHECK_PAYMENT"],["missing-proof","CHECK_SETTLEMENT"]])assert.deepEqual(list(id),[state,state]);
console.log("SIGNED_WORK_REPORT 22",createHash("sha256").update(file).digest("hex"));
