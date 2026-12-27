import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { homedir } from "node:os";
import { join } from "node:path";

const root = join(homedir(),".tryyourdeck","references");
const limit = 64*1024*1024;
const writes = new Set();

function valid(rows) {
  if (!Array.isArray(rows) || !rows.length || rows.length>150) return false;
  const seen=new Set();
  for (const row of rows) {
    if (!Array.isArray(row) || row.length!==2) return false;
    const [index,picture]=row;
    if (!Number.isInteger(index) || index<0 || index>1000 || seen.has(index)) return false;
    seen.add(index);
    if (typeof picture!=="string" || !picture.startsWith("data:image/jpeg;base64,/9j/") ||
      picture.length>6*1024*1024 || /[^A-Za-z0-9+/=]/.test(picture.slice(23))) return false;
  }
  return true;
}

async function current(path) {
  try {
    const data=JSON.parse(await readFile(path,"utf8"));
    if (!valid(data.rows) || typeof data.revision!=="string") throw Error("format");
    return data;
  } catch (error) {
    if (error.code==="ENOENT") return {rows:[],revision:null};
    throw error;
  }
}

export async function serveReferences(req,res,dir=root) {
  res.setHeader("Content-Type","application/json");
  res.setHeader("Cache-Control","no-store");
  function reply(status,data={}) {
    res.statusCode=status;
    res.end(JSON.stringify(data));
  }
  const host=req.headers.host;
  if (req.method!=="POST" || !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host)
    || req.headers.origin!=="http://"+host || req.headers["content-type"]!=="application/json"
    || !["127.0.0.1","::1","::ffff:127.0.0.1"].includes(req.socket.remoteAddress)) return reply(403);
  let input;
  try {
    let size=0;
    const chunks=[];
    for await (const chunk of req) {
      size+=chunk.length;
      if (size>limit) return reply(413);
      chunks.push(chunk);
    }
    input=JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch { return reply(400); }
  if (typeof input?.key!=="string" || !/^[a-f0-9]{64}$/.test(input.key)) return reply(400);
  const {key,action,rows,revision}=input;
  const path=join(dir,key+".json");
  if (writes.has(key)) return reply(409);
  if (action!=="load") writes.add(key);
  try {
    const previous=await current(path);
    if (action==="load") return reply(200,previous);
    if (revision!==previous.revision) return reply(409);
    if (action==="delete") {
      await rm(path,{force:true});
      return reply(200,{revision:null});
    }
    if (action!=="save" || !valid(rows)) return reply(400);
    await mkdir(dir,{recursive:true,mode:0o700});
    const id=randomUUID();
    const tmp=join(dir,id+".tmp");
    try {
      await writeFile(tmp,JSON.stringify({revision:id,rows}),{mode:0o600,flag:"wx"});
      await rename(tmp,path);
    } finally { await rm(tmp,{force:true}); }
    reply(200,{revision:id});
  } catch { reply(500); }
  finally { if (action!=="load") writes.delete(key); }
}
