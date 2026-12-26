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
