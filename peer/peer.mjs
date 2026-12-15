import http from "node:http";
import {readFileSync} from "node:fs";
const files=new Map(["agent-manifest.json","review.network.json","links.json"].map(name=>["/"+name,readFileSync(new URL(name,import.meta.url))]));
const host=new URL(process.env.LAB_PEER).host;
http.createServer((req,res)=>{
 res.setHeader("X-Content-Type-Options","nosniff");res.setHeader("Content-Type","application/json");
 if(req.method==="GET"&&req.url==="/health")return res.end('{"ok":true}');
 if(req.headers.host!==host||req.method!=="GET"||!files.has(req.url)){res.statusCode=404;return res.end("{}");}
 res.setHeader("Access-Control-Allow-Origin","*");res.setHeader("Cache-Control","no-store");res.end(files.get(req.url));
}).listen(Number(process.env.PORT),"0.0.0.0");