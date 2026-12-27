import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { createInterface } from "node:readline";
import { resolve } from "node:path";

const python = resolve("local-data/vision", process.platform==="win32" ? "Scripts/python.exe" : "bin/python");
let child, pending, idle;

function recognize(data) {
  clearTimeout(idle);
  if (!child) {
    const proc = child = spawn(python,["-I","-u",resolve("scripts/vision-worker.py")],
      {stdio:["pipe","pipe","ignore"],windowsHide:true});
    const fail = ()=>{
      if (child!==proc) return;
      child=null;
      proc.kill();
      pending?.(null);
    };
    proc.on("error",fail);
    proc.on("exit",fail);
    proc.stdin.on("error",fail);
    createInterface({input:proc.stdout}).on("line",line=>{
      if (proc!==child) return;
      try { pending?.(JSON.parse(line)); } catch { fail(); }
    });
  }
  return new Promise(done=>{
    const timeout=setTimeout(()=>{ child?.kill(); child=null; pending?.(null); },45000);
    pending = hits=>{
      clearTimeout(timeout);
      pending=null;
      idle=setTimeout(()=>child?.kill(),120000);
      idle.unref();
      done(hits);
    };
    child.stdin.write(data+"\n");
  });
}

export async function serveVision(req,res) {
  res.setHeader("Content-Type","application/json");
  res.setHeader("Cache-Control","no-store");
  function reply(status,data=[]) { res.statusCode=status; res.end(JSON.stringify(data)); }
  if (req.method!=="POST" || !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host)
    || req.headers.origin!=="http://"+req.headers.host || req.headers["content-type"]!=="image/jpeg") return reply(403);
  if (!existsSync(python)) return reply(503);
  try {
    let size=0;
    const chunks=[];
    for await (const chunk of req) {
      size+=chunk.length;
      if (size>180000) return reply(413);
      chunks.push(chunk);
    }
    if (!size) return reply(400);
    if (pending) return reply(429);
    const hits=await recognize(Buffer.concat(chunks).toString("base64"));
    if (!Array.isArray(hits)) return reply(503);
    reply(200,hits);
  } catch { reply(500); }
}
