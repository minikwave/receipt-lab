// Only a fixture ID, list order and counter reach the single CPU worker.
import {spawn} from "node:child_process";
import {createInterface} from "node:readline";
import {fileURLToPath} from "node:url";
export function localModel(modelDir){
 let child, pending, idle, sequence=0;
 const close=()=>{
   clearTimeout(idle);
   const old=child;child=null;
   if(old){old.stdin.end();old.kill();}
   if(pending){clearTimeout(pending.timer);pending.reject(Error("Model unavailable"));pending=null;}
 };
 function start(){
   const cmd=process.env.LAB_PYTHON||"python";
   const cp=spawn(cmd,["-X","utf8","-B","serve_rank.py",modelDir],{cwd:fileURLToPath(new URL("./",import.meta.url)),
     windowsHide:true,shell:false,stdio:["pipe","pipe","ignore"]});
   child=cp;
   const fail=()=>{if(child===cp)close();};
   cp.once("error",fail);cp.once("exit",fail);cp.stdin.on("error",fail);
   createInterface({input:cp.stdout}).on("line",s=>{
    if(child!==cp||!pending)return;
    let message;
    try{message=JSON.parse(s);}catch{fail();return;}
    if(message.seq!==pending.seq||message.id!==pending.id||message.reverse!==pending.reverse){fail();return;}
    clearTimeout(pending.timer);pending.resolve(message);pending=null;
    idle=setTimeout(close,60000);idle.unref();
   });
 }
 const flights=new Map();
 let queue=Promise.resolve(),waiting=0;
 const perform=async(id,reverse)=>{
  if(pending)throw Error("Model busy");
  clearTimeout(idle);
  if(!child)start();
  return new Promise((resolve,reject)=>{
   const seq=++sequence;
   pending={seq,id,reverse,resolve,reject,timer:setTimeout(close,22000)};
   child.stdin.write(JSON.stringify({seq,id,reverse})+"\n");
  });
 };
 return {close,ask(id,reverse){
  const key=id+"/"+reverse;
  if(flights.has(key))return flights.get(key);
  if(waiting>=4)throw Error("Busy");
  const until=Date.now()+14000;
  waiting++;
  const operation=queue.then(()=>{
   if(Date.now()>until)throw Error("Expired");
   return perform(id,reverse);
  }).finally(()=>{waiting--;flights.delete(key);});
  flights.set(key,operation);queue=operation.catch(()=>{});
  return operation;
 }};
}
