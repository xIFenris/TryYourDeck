import test from "node:test";
import assert from "node:assert/strict";
import { planAttack, planBlocks } from "../../src/bot/combat-strategy.js";
import { startDeckSession } from "../../src/decks/session.js";
import { startBotCombat, previewCombat, resolveCombat } from "../../src/game/practice-combat.js";
import { applyTableAction } from "../../src/game/table-actions.js";
import { endTurn } from "../../src/game/actions.js";

const unit = (id,power,health,extra={}) => ({id,power,health,...extra});
const card = (stats,extra={}) => ({name:"Test",stats,...extra});
function board() {
  const state = startDeckSession({bot:{entries:[]},practice:true,sparring:true});
  state.creatures = [];
  return state;
}

test("hold for a lethal counterattack, attack for a win or with vigilance", () => {
  const team = [unit(0,3,3)];
  const enemies = [unit(1,4,4,{tapped:true})];
  assert.deepEqual(planAttack(team,enemies,4,20),[]);
  assert.deepEqual(planAttack(team,enemies,4,3),[0]);
  assert.deepEqual(planAttack([{...team[0],vigilance:true}],enemies,4,20),[0]);
});

test("avoid free losses, skip tapped and newly played units", () => {
  assert.deepEqual(planAttack([unit(0,1,1)],[unit(1,2,2)],20,20),[]);
  const team = [{sick:true},{defender:true},{tapped:true}].map((flags,i)=>unit(i,2,2,flags));
  assert.deepEqual(planAttack(team,[],20,20),[]);
});

test("save a valuable blocker unless unblocked damage would end the test", () => {
  const attackers = [unit(0,3,6)];
  const defenders = [unit(1,5,1), unit(2,7,7,{tapped:true})];
  assert.equal(planBlocks(attackers,defenders,8).size,0);
  assert.equal(planBlocks(attackers,defenders,3).get(0).id,1);
});

test("duplicate copies stay distinct, duplicate blocks and double confirmation fail", () => {
  const state = board();
  const copy = card("2/2");
  state.botDeck.field = [copy,copy];
  state.creatures = [{id:1,identity:card("1/1")}];
  const pending = startBotCombat(state);
  assert.equal(pending.phase,"BOT_BLOCKS");
  assert.equal(endTurn(pending),pending);
  assert.equal(previewCombat(pending,[[0,1],[1,1]]),null);
  assert.equal(resolveCombat(pending,[[0,99]]),pending);
  const next = resolveCombat(pending,[[0,1]]);
  assert.equal(next.players.player.life,18);
  assert.equal(next.players.player.graveyardCount,1);
  assert.equal(next.creatures.length,0);
  assert.ok(next.botDeck.field.every(item => item.tapped));
  assert.equal(resolveCombat(next),next);
  assert.equal(copy.tapped,undefined);
});

test("bot blocks player and sends both casualties to the correct graveyards", () => {
  const state = board();
  state.phase = "COMBAT";
  state.creatures = [{id:1,identity:card("2/2")},{id:2,identity:card("1/1")}];
  state.botDeck.field = [card("2/2")];
  const selected = applyTableAction(state,{intent:"DECLARE_ATTACKER",targetId:1});
  const pending = applyTableAction(selected,{intent:"CONFIRM_ATTACK"});
  assert.deepEqual(pending.combat.pairs,[[1,0]]);
  const next = resolveCombat(pending);
  assert.equal(next.players.player.graveyardCount,1);
  assert.equal(next.botDeck.graveyard.length,1);
  assert.equal(next.players.bot.life,20);
  next.phase = "MAIN_PHASE";
  assert.deepEqual(applyTableAction(next,{intent:"PLAY_CARD"}).creatures.map(c=>c.id),[2,3]);
});

test("player needs known stats and an eligible unit, lethal damage ends the exercise", () => {
  const state = board();
  state.phase = "COMBAT";
  state.players.bot.life = 2;
  for (const identity of [undefined, card("*/2"), card("2/2"), card("2/2",{haste:true,defender:true})]) {
    state.creatures = [{id:1,identity,entered:1}];
    assert.equal(applyTableAction(state,{intent:"DECLARE_ATTACKER",targetId:1}),state);
  }
  state.creatures = [{id:1,identity:card("2/2",{haste:true}),entered:1}];
  const selected = applyTableAction(state,{intent:"DECLARE_ATTACKER",targetId:1});
  const next = resolveCombat(applyTableAction(selected,{intent:"CONFIRM_ATTACK"}));
  assert.equal(next.phase,"BOT_FINISHED");
  assert.equal(next.players.bot.life,0);
  assert.equal(endTurn(next),next);
});
