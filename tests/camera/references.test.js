import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable } from "node:stream";
import { referenceDeck } from "../../src/services/reference-store.js";
import { serveReferences } from "../../server/references.js";

async function setup(t) {
  const dir=await mkdtemp(join(tmpdir(),"deck-test-"));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const {key}=await referenceDeck(["Sample"]);
  const request=async(data,origin="http://localhost:5173")=>{
    const req=Readable.from([Buffer.from(JSON.stringify({key,...data}))]);
    req.method="POST";
    req.socket={remoteAddress:"::1"};
    req.headers={origin,host:"localhost:5173","content-type":"application/json"};
    const res={setHeader(){},end(body){this.body=JSON.parse(body);}};
    await serveReferences(req,res,dir);
    return res;
  };
  return {request,dir};
}

test("reference deck key ignores ordering and quantity, isolates other decks",async()=>{
  const deck=await referenceDeck(["B","A","A"]);
  assert.deepEqual(deck,await referenceDeck(["A","B"]));
  assert.notEqual(deck.key,(await referenceDeck(["A","C"])).key);
});

test("save, restore and delete local references without overwriting a newer revision",async t=>{
  const {request,dir}=await setup(t);
  const rows=[[0,"data:image/jpeg;base64,/9j/2Q=="]];
  const save={action:"save",revision:null,rows};
  const {revision}=(await request(save)).body;
  assert.ok(revision);
  assert.equal((await request(save)).statusCode,409);
  assert.deepEqual((await request({action:"load"})).body,{rows,revision});
  assert.equal((await request({action:"delete",revision})).statusCode,200);
  assert.deepEqual(await readdir(dir),[]);
  assert.deepEqual((await request({action:"load"})).body.rows,[]);
});

test("reject remote origins, filenames, non-image payloads and duplicate slots",async t=>{
  const {request,dir}=await setup(t);
  assert.equal((await request({action:"load"},"https://example.invalid")).statusCode,403);
  assert.equal((await request({action:"load",key:"../sample"})).statusCode,400);
  const item=[1,"data:image/jpeg;base64,/9j/2Q=="];
  for (const rows of [[item,item],[[0,"bad"]],[]]) {
    assert.equal((await request({action:"save",revision:null,rows})).statusCode,400);
  }
  assert.deepEqual(await readdir(dir),[]);
});
