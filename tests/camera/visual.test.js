import assert from "node:assert/strict";
import test from "node:test";
import { fingerprint, similarity, deckHit, stableVote } from "../../src/recognition/visual-match.js";
import { serveVision } from "../../server/vision.js";

test("ignore blanks, preserve edges under brightness changes",()=>{
  const image = offset=>Uint8Array.from({length:9*18*4},(_,i)=>(i*31%180)+offset);
  const flat=fingerprint(new Uint8Array(9*18*4));
  assert.equal(similarity(flat,flat),0);
  assert.equal(similarity(fingerprint(image(0)),fingerprint(image(35))),1);
});

test("reject uncertain and out-of-deck hits, aggregate distinct frames",()=>{
  const names=["Sample A","Sample B"];
  assert.equal(deckHit([["sample A",.9],["Sample B",.88]],names),null);
  assert.equal(deckHit([["unknown",.94],["Sample B",.82]],names),null);
  assert.equal(deckHit([["sample A",.9],["Sample A",.89]],names),0);
  const history=[];
  assert.equal(stableVote(history,0),null);
  assert.equal(stableVote(history,1),null);
  assert.equal(stableVote(history,0),0);
  assert.equal(stableVote(history,null),null);
});

test("model endpoint rejects foreign pages before starting the process",async()=>{
  const res={setHeader(){},end(){}};
  await serveVision({method:"POST",headers:{host:"localhost:4173",origin:"https://example.invalid","content-type":"image/jpeg"}},res);
  assert.equal(res.statusCode,403);
});
