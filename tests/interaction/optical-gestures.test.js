import test from "node:test";
import assert from "node:assert/strict";
import { readStrip } from "../../src/recognition/gesture-strip.js";
import { createOpticalGestures } from "../../src/interaction/optical-gestures.js";

function replay(positions) {
  const tracker = createOpticalGestures();
  const events = [];
  let now = 0;
  for (const position of positions) {
    const sample = typeof position === "object" && position !== null
      ? position : { x: position, fromBottom: true };
    const event = tracker.observe(sample, now);
    if (event) events.push(event);
    now += 100;
  }
  return events;
}

const idle = Array(9).fill(null);
test("double tap produces one pending battle proposal, with cooldown", () => {
  const events = replay([.15,.15,null,null,.16,.16,null,.16,null,...idle]);
  assert.equal(events.length, 1);
  assert.equal(events[0].intent, "ENTER_BATTLE");
  assert.equal(events[0].source, "camera");
  assert.ok(events[0].requiresConfirmation);
});

test("single tap waits for double tap window and expires on stream interruption", () => {
  assert.deepEqual(replay([.15,null,null,null]), []);
  assert.equal(replay([.15,...idle])[0].intent, "CONFIRM_ATTACK");
  const tracker = createOpticalGestures();
  tracker.observe({ x:.15, fromBottom:true }, 0);
  tracker.observe({ x:null }, 100);
  assert.equal(tracker.observe({ x:null }, 1000), undefined);
});

test("outward swipe must cross the middle and leave the strip", () => {
  assert.equal(replay([.4,.51,.64,.74,.87,null])[0].intent, "END_TURN");
  for (const path of [[.4,.85], [.4,.6,.48,.86], [.85,.61,.41], [.4,.6,.72],
    [.15,.15,.15,.15,.15], [.15,{blocked:true},.15], [{x:.15,fromBottom:false}]]) {
    assert.deepEqual(replay([...path,...idle]), []);
  }
});

test("field motion, upper boundary crossings and broad shadows are excluded", () => {
  const width = 320, height = 240, top = 187;
  const bg = new Uint8Array(width * height * 4);
  function rectangle(x, y, w, h) {
    const pixels = bg.slice();
    for (let r = y; r < y+h; r++) {
      const start = (r*width + x)*4;
      pixels.fill(255, start, start + w*4);
    }
    return readStrip(bg, pixels, width, top, height, 48);
  }
  assert.deepEqual(rectangle(45,45,32,48), { x:null });
  assert.ok(rectangle(45,170,32,55).blocked);
  assert.ok(rectangle(10,210,270,30).blocked);
  const tap = rectangle(30,209,25,31);
  assert.ok(tap.fromBottom && tap.x < .32);
  assert.equal(replay([tap,null,tap,...idle])[0].intent, "ENTER_BATTLE");
});
