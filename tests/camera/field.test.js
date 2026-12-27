import { defaultField, moveCorner, tablePosition } from "../../src/recognition/table-zones.js";
import test from "node:test";
import assert from "node:assert/strict";
import { locateCards } from "../../src/recognition/card-regions.js";
import { createFieldTracker } from "../../src/recognition/field-tracker.js";

function scene(...poses) {
  const bg = new Uint8Array(320 * 240 * 4);
  const frame = bg.slice();
  for (const [x, y, tapped] of poses) {
    const [w, h] = tapped ? [42, 30] : [30, 42];
    for (let row = y - h/2; row < y + h/2; row++) {
      const start = (row * 320 + x - w/2) * 4;
      frame.fill(240, start, start + w * 4);
    }
  }
  return locateCards(bg, frame, 320, 240);
}

const left = [40, 125], middle = [109,125], right = [183,125];
const initial = scene(left, middle, right);
function hold(observe, cards) {
  for (let n = 0; n < 3; n++) assert.equal(observe(cards).candidate, undefined);
  return observe(cards);
}

test("regions stay bound when a neighbour is hidden and when the right card advances", () => {
  assert.equal(initial.length, 3);
  const observe = createFieldTracker(initial, [1,2,3]);
  hold(observe, initial);
  assert.ok(hold(observe, scene(left, right)).warning);
  const tap = hold(observe, scene(left, [...middle,true], right));
  assert.deepEqual(tap.candidate, { intent:"TAP_CARD", targetId:2 });
  const forward = hold(observe, scene(left, [...middle,true], [183,70]));
  assert.deepEqual(forward.candidate, { intent:"DECLARE_ATTACKER", targetId:3 });
});

test("reject uncertain assignments and stop after simultaneous rotations", () => {
  assert.equal(createFieldTracker(initial, [1,2]), null);
  assert.equal(createFieldTracker(scene(left,[77,125]), [1,2]), null);
  const observe = createFieldTracker(initial, [1,2,3]);
  hold(observe, initial);
  const result = hold(observe, scene([...left,true],middle,[...right,true]));
  assert.ok(result.warning);
  assert.equal(result.candidate, undefined);
  assert.ok(observe(initial).warning);
});

test("long visibility loss requires rebinding", () => {
  const observe = createFieldTracker(initial, [1,2,3]);
  hold(observe, initial);
  for (let i=0; i<22; i++) observe([]);
  assert.ok(observe(initial).warning);
});

test("deck right, hand below, field corners stay convex",()=>{
  assert.equal(tablePosition(.85,.85).zone,"deck");
  assert.equal(tablePosition(.3,.85).zone,"hand");
  assert.equal(tablePosition(.3,.55).zone,"field");
  assert.equal(moveCorner(defaultField,0,.7,.7),defaultField);
  const corners=moveCorner(defaultField,2,.75,.48);
  assert.equal(tablePosition(.7,.64,corners).zone,"hand");
  assert.equal(tablePosition(.1,.64,corners).zone,"field");
  assert.equal(tablePosition(.8,.3,corners).zone,"deck");
});

test("angled rows map to stable columns and discard outside cards",()=>{
  const corners=[[.2,.1],[.6,.1],[.85,.75],[.05,.75]];
  assert.equal(tablePosition(.04,.4,corners),null);
  assert.equal(tablePosition(.4,.05,corners),null);
  const near=tablePosition(.635,.685,corners);
  const far=tablePosition(.515,.165,corners);
  assert.ok(Math.abs(near.x-far.x)<.001);
  assert.ok(near.y-far.y>.4);
});

test("three close, foreshortened cards with dark borders and a skewed left edge",()=>{
  const bg = new Uint8Array(320*240*4).fill(115);
  const frame = bg.slice();
  for (const [left,skew,w,h] of [[54,15,44,55],[117,4,45,52],[176,-4,46,54]]) {
    for (let y=0;y<h;y++) {
      const x=left+Math.round(y*skew/h);
      for (let col=0;col<w;col++) {
        const i=((36+y)*320+x+col)*4;
        const border = Math.min(col,y,w-col-1,h-y-1)<5;
        frame.fill(border ? 42 : 100,i,i+4);
      }
    }
  }
  const cards=locateCards(bg,frame,320,240,32);
  assert.equal(cards.length,3);
  assert.ok(cards.every(card=>card.zone==="field" && !card.tapped));
  assert.ok(createFieldTracker(cards,[1,2,3]));
});

test("square shapes and thin open streaks stay unassigned",()=>{
  const bg=new Uint8Array(320*240*4);
  const frame=bg.slice();
  for (let y=0;y<50;y++) {
    const start=((50+y)*320+50)*4;
    frame.fill(180,start,start+50*4);
    frame.fill(180,start+80*4,start+84*4);
  }
  assert.deepEqual(locateCards(bg,frame,320,240,32),[]);
});
