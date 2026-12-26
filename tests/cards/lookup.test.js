import test from "node:test";
import assert from "node:assert/strict";
import { createCardLookup, normalizeCard } from "../../src/services/scryfall.js";
import { createInitialGameState } from "../../src/game/state.js";
import { applyTableAction } from "../../src/game/table-actions.js";
import { attackNotes } from "../../src/game/rules/attack-notes.js";
import { pictureBox } from "../../src/camera/card-picture.js";

const sample = { name: "Synthetic Guard", type_line: "Creature", keywords: ["Vigilance"], power: "2", toughness: "3" };

test("only metadata returned and repeated lookups use memory", async () => {
  let count = 0;
  const lookup = createCardLookup(async (url, options) => {
    count++;
    assert.equal(new URL(url).searchParams.get("fuzzy"), sample.name);
    assert.equal(options.credentials, "omit");
    return Response.json({ ...sample, image_uris: {}, oracle_text: "omitted" });
  });
  const result = await lookup(sample.name);
  assert.equal(result.stats, "2/3");
  assert.ok(result.vigilance);
  assert.equal(result.image_uris, undefined);
  assert.equal(result.oracle_text, undefined);
  assert.equal(await lookup(sample.name), result);
  assert.equal(count, 1);
});

test("German lookup rejects ambiguity and rate limits do not trigger retries", async () => {
  const ambiguous = createCardLookup(async () => Response.json({total_cards: 2}));
  await assert.rejects(ambiguous("Test", "deu"), /eindeutiger/);
  const limit = createCardLookup(async () => new Response(null, {status:429}));
  await assert.rejects(limit("Test"), /Abfragelimit/);
  await assert.rejects(limit("Test"), /warten/);
});

test("lookup cannot assign other types or remote picture URLs", () => {
  const state = createInitialGameState();
  for (const raw of [{ ...sample, type_line:"Land" }, { ...sample, card_faces:[{}] }]) {
    assert.equal(applyTableAction(state, {intent:"IDENTIFY_CARD", targetId:1, identity:normalizeCard(raw)}),state);
  }
  assert.equal(applyTableAction(state,{intent:"SET_PICTURE",targetId:1,picture:"EXTERNAL_URL"}),state);
});

test("local picture survives metadata assignment and vigilance reminder", () => {
  let state = createInitialGameState();
  const act = (intent, fields={}) => {
    state = applyTableAction(state,{intent,targetId:5,...fields});
  };
  act("PLAY_CARD");
  const picture = "data:image/jpeg;base64,SYNTHETIC";
  act("SET_PICTURE",{picture});
  act("IDENTIFY_CARD",{identity:normalizeCard(sample)});
  assert.equal(attackNotes(state.creatures[4],1).length,2);
  assert.equal(state.creatures[4].picture,picture);
  act("ENTER_BATTLE");
  act("DECLARE_ATTACKER");
  act("CONFIRM_ATTACK");
  assert.equal(state.creatures[4].tapped,false);
});

test("portrait guide fits both phone orientations", () => {
  for (const [width,height] of [[320,180],[240,480]]) {
    const [x,y,w,h] = pictureBox(width,height);
    assert.ok(x>0 && y>0 && x+w<width && y+h<height);
    assert.ok(Math.abs(w/h-63/88)<.001);
  }
});
