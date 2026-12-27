import test from "node:test";
import assert from "node:assert/strict";
import { initialLayout, dragZone, validZone, interpolate } from "../../src/recognition/zone-layout.js";
import { tablePosition } from "../../src/recognition/table-zones.js";
import { gestureReader } from "../../src/recognition/gesture-strip.js";

test("independent areas can reach the right edge, move together and leave gaps",()=>{
  const layout=initialLayout();
  layout.gesture=null;
  layout.deck=dragZone(layout.deck,-1,-.75,0);
  assert.equal(tablePosition(.1,.4,layout).zone,"deck");
  assert.equal(tablePosition(.9,.1,layout),null);
  layout.field=dragZone(layout.field,1,.4,0);
  assert.equal(tablePosition(.9,.1,layout).zone,"field");
  assert.equal(tablePosition(.4,.8,layout).zone,"hand");
  assert.equal(dragZone(layout.field,0,1,1),layout.field);
  assert.equal(validZone([[0,0],[1,1],[0,1],[1,0]]),false);
});

test("tilted fields map to stable columns and gestures take priority",()=>{
  const layout=initialLayout(true);
  layout.field=[[.1,.05],[.7,.1],[.6,.59],[0,.52]];
  const p=tablePosition(...interpolate(layout.field,.4,.6),layout);
  assert.ok(Math.abs(p.x-.3)<.001 && Math.abs(p.y-.45)<.001);
  layout.gesture=layout.field;
  assert.equal(tablePosition(.3,.3,layout),null);
});

test("only motion inside the selected gesture area is read",()=>{
  const read=gestureReader([[0,0],[.5,0],[.5,.5],[0,.5]],200,200);
  const bg=new Uint8Array(200*200*4),frame=bg.slice();
  frame.fill(255,200*110*4);
  assert.equal(read(bg,frame,32).x,null);
  for (let y=70;y<100;y++) frame.fill(255,(y*200+15)*4,(y*200+25)*4);
  const result=read(bg,frame,32);
  assert.ok(result.fromBottom && Math.abs(result.x-.2)<.02);
});
