import test from "node:test";
import assert from "node:assert/strict";
import { createPairing } from "../../server/pairing.js";

test("one sender, separate viewer and only the latest frame", () => {
  const pair = createPairing();
  const { viewer, invite } = pair.open();
  const sender = pair.claim(invite);
  assert.ok(sender);
  assert.equal(pair.claim(invite), null);
  assert.equal(pair.publish(viewer, "invalid"), false);
  assert.equal(pair.poll(sender), null);
  pair.publish(sender, "first");
  pair.publish(sender, "second");
  assert.deepEqual(pair.poll(viewer, 0), { serial: 2, frame: "second" });
  assert.equal(pair.poll(viewer, 2).frame, null);
  pair.close(viewer);
  assert.equal(pair.publish(sender, "late"), false);
});

test("replacing, disconnecting or losing a peer revokes access", () => {
  let time = 0;
  const pair = createPairing(() => time);
  const old = pair.open();
  const next = pair.open();
  assert.equal(pair.claim(old.invite), null);
  const sender = pair.claim(next.invite);
  time += 6001;
  assert.equal(pair.accepts(sender), false);
  const fresh = pair.open();
  pair.close(pair.claim(fresh.invite));
  assert.equal(pair.poll(fresh.viewer), null);
});

test("unused invitations expire even with desktop polling", () => {
  let time = 0;
  const pair = createPairing(() => time);
  const { invite, viewer } = pair.open();
  for (; time < 120000; time += 1000) assert.ok(pair.poll(viewer));
  assert.equal(pair.claim(invite), null);
});
