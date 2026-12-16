// Run from a reviewed Git checkout. No archive filters or working-copy bytes.
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {lstatSync, mkdirSync, realpathSync, writeFileSync} from "node:fs";
import {basename, dirname, isAbsolute, join, relative, resolve, sep} from "node:path";

const git = (...args) => execFileSync("git", ["--no-replace-objects", ...args],
  {windowsHide:true, maxBuffer:16*1024*1024});

function prepare(destination) {
  if (process.argv.length !== 3 || !destination?.trim()) throw Error("Usage: node prepare-deploy.mjs NEW_DIRECTORY");
  const root = realpathSync(".");
  if (root !== realpathSync(git("rev-parse","--show-toplevel").toString().trimEnd()))
    throw Error("Run from the repository root");
  const output = join(realpathSync(dirname(resolve(destination))), basename(resolve(destination)));
  for (const candidate of [resolve(destination),output]) {
    const path = relative(root,candidate);
    if (!isAbsolute(path) && path !== ".." && !path.startsWith(".."+sep))
      throw Error("Output must be outside the checkout");
  }
  if (lstatSync(output,{throwIfNoEntry:false})) throw Error("Output already exists");
  if (git("status","--porcelain=v1","-z","--untracked-files=all","--ignore-submodules=none").length)
    throw Error("Dirty checkout. Commit or move changes before preparing a deployment.");

  const commit = git("rev-parse","--verify","HEAD").toString().trim();
  const entries = git("ls-tree","-rz",commit+":receipt-lab").toString().split("\0");
  const files = new Map();
  for (const entry of entries) {
    if (!entry) continue;
    const match = /^100644 blob ([0-9a-f]{40})\t([A-Za-z0-9._/-]+)$/.exec(entry);
    if (!match || match[2].split("/").some(s=>!s || s==="." || s===".." || s.toLowerCase()===".git"))
      throw Error("Unexpected tree entry. Only regular project files can be packaged.");
    const [,sha,name] = match;
    const bytes = git("cat-file","blob",sha);
    const hash = createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
    if (sha !== hash) throw Error("Git blob mismatch");
    files.set(name,{sha,bytes});
  }
  for (const file of ["Dockerfile","server.mjs","runtime-files.json","railway.toml"]) {
    if (!files.has(file)) throw Error("Incomplete Receipt Lab tree");
  }
  const pins = JSON.parse(files.get("runtime-files.json").bytes).files;
  const runtime = new Set([...files.keys()].filter(name=>name.startsWith("runtime/")));
  for (const pin of pins) {
    if (!runtime.delete(pin.path) || files.get(pin.path).sha !== pin.sha)
      throw Error("Pinned runtime mismatch");
  }
  if (!pins.length || runtime.size) throw Error("Incomplete runtime pins");

  // Exclusive creation rejects existing directories, files and dangling links.
  mkdirSync(output);
  const made = new Set();
  for (const [name,{bytes}] of files) {
    const parts = name.split("/");
    let dir = output;
    for (const part of parts.slice(0,-1)) {
      dir = join(dir,part);
      if (!made.has(dir)) { mkdirSync(dir); made.add(dir); }
    }
    writeFileSync(join(output,name),bytes,{flag:"wx"});
  }
  console.log(JSON.stringify({commit,service:"receipt-lab",files:files.size,runtimePins:pins.length}));
}

try { prepare(process.argv[2]); }
catch (error) { console.error(error.message); process.exitCode=1; }
