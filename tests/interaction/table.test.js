import test from "node:test";
import assert from "node:assert/strict";
import { createTableTracker, locateCard } from "../../src/recognition/table-tracker.js";
import { createGestureCandidate } from "../../src/interaction/gesture-recognizer.js";
import { REVIEW_REQUIRED_GESTURES } from "../../src/interaction/gesture-catalog.js";
import { applyTableAction } from "../../src/game/table-actions.js";
import { createInitialGameState } from "../../src/game/state.js";

function card(x, y, w = 12, h = 17) {
  const bg = new Uint8Array(120 * 100 * 4);
  const frame = bg.slice();
  frame.fill(255, 4000, 4004);
  for (let row = y; row < y+h; row++) {
    const start = (row * 120 + x) * 4;
    frame.fill(220, start, start + w * 4);
  }
  return locateCard(bg, frame, 120, 100);
}

test("stable positions produce a single event per movement", () => {
  const observe = createTableTracker();
  const events = [];
  for (const pose of [card(99,30),card(30,79),card(30,45),card(27,48,17,12),card(30,45),card(30,18)]) {
    observe(null);
    for (let i=0; i<10; i++) {
      const intent = observe(pose);
      if (intent) events.push(intent);
    }
  }
  assert.deepEqual(events, ["DRAW_CARD","PLAY_CARD","TAP_CARD","UNTAP_CARD","DECLARE_ATTACKER"]);
});

test("ignore occlusion, transient motion and stale anchors", () => {
  assert.equal(card(10,10,90,70), null);
  const observe = createTableTracker();
  for (const pose of [ ...Array(5).fill(card(99,30)), card(30,79),
    ...Array(25).fill(null), ...Array(5).fill(card(30,79)) ]) assert.equal(observe(pose), null);
});

test("suggestions awaiting review never produce candidates", () => {
  for (const { name } of REVIEW_REQUIRED_GESTURES) assert.equal(createGestureCandidate(name), null);
});

test("reject invalid attacks and clear attackers on turn change", () => {
  let state = createInitialGameState();
  const act = (intent,targetId=1) => applyTableAction(state,{intent,targetId});
  assert.equal(act("DECLARE_ATTACKER"),state);
  state = act("TAP_CARD");
  state = act("ENTER_BATTLE");
  assert.equal(act("DECLARE_ATTACKER"),state);
  assert.equal(act("DECLARE_ATTACKER",98),state);
  assert.equal(act("CONFIRM_ATTACK"),state);
  state = act("DECLARE_ATTACKER",2);
  assert.equal(act("DECLARE_ATTACKER",2),state);
  assert.ok(act("CONFIRM_ATTACK").creatures[1].tapped);
  assert.deepEqual(act("END_TURN").attackers,[]);
});

test("draw and play update counters without underflow", () => {
  const state = createInitialGameState();
  const draw = applyTableAction(state,{intent:"DRAW_CARD"});
  assert.equal(draw.players.player.handCount,8);
  assert.equal(draw.players.player.libraryCount,59);
  const played = applyTableAction(draw,{intent:"PLAY_CARD"});
  assert.equal(played.players.player.handCount,7);
  assert.equal(played.creatures.length,5);
  state.players.player.libraryCount = 0;
  assert.equal(applyTableAction(state,{intent:"DRAW_CARD"}),state);
});
