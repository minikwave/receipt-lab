import assert from "node:assert/strict";
import {readFileSync,statSync} from "node:fs";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {experiment,options,replayPractice} from "./receipt-lab/practice.mjs";
import {guide} from "./receipt-lab/guide.mjs";

if(process.argv.length===3){
 const path=process.argv[2],stat=statSync(path);
 assert(stat.isFile()&&stat.size<=16384);
 const data=readFileSync(path);
 replayPractice(data);
 console.log("PRACTICE_MATCH synthetic exercise only");
}else{
 assert(process.argv.length===4&&process.argv[2]==="--trusted-core");
 const {decideCapture,createCaptureLedger}=await import(pathToFileURL(resolve(process.argv[3],"src/index.js")).href);
 let count=0,attempts=0;
 for(const receipt of options.receipt)for(const payment of options.payment)
 for(const transaction of options.transaction)for(const currency of options.currency)for(const use of options.use){
  const record=experiment({receipt,payment,transaction,currency,use});
  const json=JSON.stringify(record,null,2)+"\n";
  assert.deepEqual(replayPractice(Buffer.from(json)),record);
  for(const invalid of [json.trim(),json.replace('"canExecute": false','"canExecute": true'),
    json.replace('"synthetic": true','"synthetic": false, "synthetic": true')]){
    assert.throws(()=>replayPractice(Buffer.from(invalid)));
  }
  for(const p of record.policies){
    const ledger=createCaptureLedger();
    const actual=record.input.attempts.map(({capture,operationId,nowMs,maxAgeMs})=>
      decideCapture(capture,"USD",p.policy,{operationId,nowMs,maxAgeMs,ledger}));
    assert.deepEqual(p.attempts,actual);
    count++;attempts+=actual.length;
  }
  for(const lang of ["ko","en"])guide(record.input,record.policies.map(p=>p.attempts),lang);
 }
 assert.equal(count,288);
 console.log("PRACTICE_PASS",count,"policy runs",attempts,"attempts");
}
