import test from "node:test";
import assert from "node:assert/strict";
import { startDeckSession } from "../../src/decks/session.js";
import { payment, planMain } from "../../src/bot/strategy.js";
import { resolvePracticeTurn } from "../../src/bot/practice-turn.js";
import { endTurn } from "../../src/game/actions.js";
import { applyTableAction } from "../../src/game/table-actions.js";

const green = { name:"Forest",type:"Basic Land" };
const blue = { name:"Island",type:"Basic Land" };
const unit = { name:"Test",creature:true,type:"Creature",mana:"{G}" };
function session() {
  const entries = [{card:green,count:4},{card:unit,count:5}];
  return startDeckSession({bot:{entries},practice:true},()=>.99);
}

test("reserve colored mana before generic and skip unsupported costs", () => {
  const lands = [{color:"G"},{color:"U"}];
  assert.deepEqual(payment("{1}{G}",lands),[0,1]);
  for (const cost of ["{G}{G}","{X}","{W/U}","{2}{G}",""]) assert.equal(payment(cost,lands),null);
  assert.equal(payment("{G}",[{color:"G",tapped:true}]),null);
  assert.equal(planMain([blue,green,unit],[]).land.index,1);
});

test("pause before resolving and conserve cards with no repeated turn", () => {
  const initial = session();
  const state = endTurn(initial);
  assert.equal(state.phase,"BOT_RESPONSE");
  assert.equal(state.players.bot.handCount,6);
  assert.equal(state.botDeck.pending,unit);
  assert.equal(state.botDeck.field.length,0);
  assert.equal(state.botDeck.lands[0].tapped,true);
  assert.equal(initial.botDeck.lands.length,0);
  assert.equal(endTurn(state),state);
  assert.equal(applyTableAction(state,{intent:"END_TURN"}),state);
  const next = resolvePracticeTurn(state);
  assert.equal(next.turn,2);
  assert.equal(next.botDeck.field.length,1);
  assert.equal(resolvePracticeTurn(next),next);
  const later = resolvePracticeTurn(endTurn(next),true);
  assert.equal(later.botDeck.lands.length,2);
  assert.equal(later.botDeck.lands.filter(l=>l.tapped).length,1);
  assert.equal(later.players.bot.graveyardCount,1);
  assert.equal(later.botDeck.field.length,1);
  assert.equal(endTurn(later).phase,"BOT_EMPTY");
});

test("no cast without resources and no leak in logs", () => {
  const state = endTurn(startDeckSession({practice:true,bot:{entries:[{card:unit,count:8}]}}));
  assert.equal(state.turn,2);
  assert.equal(state.players.bot.handCount,8);
  assert.equal(state.botDeck.field.length,0);
  assert.ok(!JSON.stringify(state.log).includes(unit.name));
});
