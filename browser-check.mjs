// Optional, loopback-only UI smoke test. The deterministic worker tests the
// protocol, not inference quality. Production code never loads this file.
import assert from "node:assert/strict";
import {once} from "node:events";
import {readFile} from "node:fs/promises";
import {chromium} from "playwright-core";
import {serve} from "./receipt-lab/server.mjs";
import {cases} from "./receipt-lab/cases.mjs";
import {compare_evidence} from "./receipt-lab/site-actions.mjs";

assert.ok(process.env.CHROME_PATH, "Set CHROME_PATH to a Chromium executable");
delete process.env.LAB_MODEL_DIR;
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const origin=n=>"http://127.0.0.1:"+n;
const primary=origin(41779), peer=origin(41780), local=origin(41781);
let unavailable=false;
const worker={ask:async(id,reverse)=>{
  if(unavailable)throw Error("Test worker stopped");
  return {id,reverse,topic:"amount",ms:1,tokens:10};
}};
const servers=[
  serve({role:"main",primary,peer,port:41779,worker}),
  serve({role:"peer",primary,peer,port:41780}),
  serve({role:"main",primary:local,peer,port:41781})
];
try{
 await Promise.all(servers.map(s=>s.listening?Promise.resolve():once(s,"listening")));
 const p=await browser.newPage({viewport:{width:390,height:844},locale:"ko-KR"});
 p.setDefaultTimeout(10000);
 const requests=[],errors=[];
 p.on("pageerror",err=>errors.push(err.message));
 await p.route("**/*",async route=>{
   const req=route.request(),url=new URL(req.url());
   if(url.protocol==="blob:")return route.continue();
   if(![primary,peer,local].includes(url.origin))return route.abort();
   requests.push([req.url(),req.postData()??""]);
   await route.continue();
 });
 const checkLayout=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 const expectNoExport=async()=>assert.equal(await p.locator("#caseDownload[href]").count(),0);
 await p.goto(local);
 await p.locator("#decisions article").first().waitFor();
 assert.equal(await p.locator("html").getAttribute("lang"),"ko");
 assert(await p.isChecked("#localMode"));
 assert(await p.isDisabled("#localMode"));
 assert.match(await p.textContent("#status"),/규칙/);
 assert.match(await p.textContent("#decisions"),/결제 기록으로 보완/);
 assert.match(await p.textContent("#verdict"),/중단.*검사 통과/);
 assert.equal(await p.locator("#facts strong").first().textContent(),"2.00");
 assert.equal(await p.locator("#facts strong").nth(1).textContent(),"금액 누락");
 assert((await p.locator("#follow").boundingBox()).width>240);
 await p.selectOption("#choice","payment-alone");
 assert.equal(await p.locator("#facts strong").nth(1).textContent(),"영수증 없음");
 await p.selectOption("#choice","bound-fallback");
 await expectNoExport();
 await checkLayout();
 await p.click("#language");
 assert.match(await p.textContent("#decisions"),/payment supplies/);
 assert.equal(await p.locator("#facts strong").nth(1).textContent(),"Amount missing");
 await p.setViewportSize({width:320,height:720});
 assert((await p.locator("#follow").boundingBox()).width>210);
 const start=requests.length;
 for(const {id} of cases){
   await p.selectOption("#choice",id);
   const actual=await p.locator("#decisions article b").allTextContents();
   const expected=compare_evidence({scenario:id}).flat().map(d=>!d.mayContinue?"Stop":d.use==="retry"?"Retrieve result":"Checks passed");
   assert.deepEqual(actual.map(x=>x.split(" · ")[1]),expected,id);
   await expectNoExport();
   await checkLayout();
 }
 assert.equal(requests.length,start);
 assert(!requests.some(([u])=>u.startsWith(peer)||/^\/(session|mcp|v1)(\/|$)/.test(new URL(u).pathname)));
 await p.goto(primary+"/#case=unknown");
 await p.locator('#status[data-stop="true"]').waitFor();
 await expectNoExport();
 await p.setViewportSize({width:1280,height:900});
 await p.click('[data-id="bound-fallback"]');
 await p.locator("#caseDownload[href]").waitFor();
 await checkLayout();
 const before=requests.length;
 assert.match(await p.textContent("#trace"),/주 사이트.*선택한 사례.*두 정책.*기준값.*추론/);
 assert.equal(await p.getAttribute("#checker","href"),"https://github.com/minikwave/verification-core/releases/tag/v0.2.0");
 await p.click("#language");
 assert.match(await p.textContent("#trace"),/Checking local.*Triage selected.*Both agents/);
 assert.equal(requests.length,before);
 const nextDownload=p.waitForEvent("download");
 await p.click("#caseDownload");
 const file=await nextDownload;
 assert.equal(JSON.parse(await readFile(await file.path())).id,"bound-fallback");
 unavailable=true;
 await p.click("#again");
 await p.locator("#retry").waitFor();
 await expectNoExport();
 assert.equal(await p.locator("#decisions article").count(),0);
 const stopped=requests.length;
 await p.check("#localMode");
 assert.match(await p.textContent("#status"),/Local rules/);
 await expectNoExport();
 assert.equal(requests.length,stopped);
 unavailable=false;
 await p.uncheck("#localMode");
 await p.locator("#caseDownload[href]").waitFor();
 await p.click("#peerbox summary");
 await p.click("#allow");
 await p.locator("#caseDownload[href]").waitFor();
 assert.equal(requests.filter(([u])=>u.startsWith(peer)).length,2);
 await p.click("#decline");
 await expectNoExport();
 assert.equal(requests.filter(([u])=>u.startsWith(peer)).length,2);
 const query="영수증에 금액이 없어요";
 await p.fill("#query",query);
 await p.click("#ask");
 await p.locator("#caseDownload[href]").waitFor();
 assert(!JSON.stringify(requests).includes(query));
 await p.fill("#query","abcdxyznothing");
 await p.click("#ask");
 await expectNoExport();
 assert.equal(await p.inputValue("#choice"),"");
 await p.setViewportSize({width:320,height:740});
 await p.click("#practice");
 await p.waitForSelector("#receipt");
 const idle=requests.length;
 await p.selectOption("#receipt","exact");
 await p.selectOption("#use","retry");
 assert.match(await p.textContent("#decisions"),/기존 결과 조회/);
 await p.selectOption("#use","reuse");
 assert.match(await p.textContent("#decisions"),/duplicateEvidence/);
 await p.selectOption("#use","late");
 assert.match(await p.textContent("#decisions"),/staleEvidence/);
 await p.click("#language");
 assert.equal(await p.inputValue("#use"),"late");
 await p.click("#reset");
 assert.equal(await p.inputValue("#use"),"first");
 assert.equal(await p.locator("#caseDownload").count(),0);
 assert.equal(requests.length,idle);
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 assert.deepEqual(errors,[]);
 console.log("BROWSER_PASS 52 local cases, Korean and English, 320/390/1280px, worker failure, recovery, peer consent, export clearing");
}finally{
 await browser.close();
 for(const s of servers)s.close();
}
