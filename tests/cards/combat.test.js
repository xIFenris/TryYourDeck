import test from "node:test";
import assert from "node:assert/strict";
import { outcome, planAttack, planBlocks } from "../../src/bot/combat-strategy.js";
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
  assert.equal(planBlocks(attackers,defenders,3).get(0)[0].id,1);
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

test("flying restricts bot blocks and reach does not grant evasion",()=>{
  const flyer = unit(1,3,3,{flying:true});
  const ground = unit(2,4,4);
  const reach = unit(3,4,4,{reach:true});
  assert.equal(planBlocks([flyer],[ground],1).size,0);
  assert.equal(planBlocks([flyer],[ground,reach],1).get(1)[0],reach);
  assert.equal(planBlocks([reach],[ground],1).get(3)[0],ground);
  assert.deepEqual(planAttack([flyer],[ground],20,3),[1]);
});

test("preview and resolution reject ground blockers against flight",()=>{
  const state = board();
  state.botDeck.field = [card("3/3",{flying:true})];
  state.creatures = [{id:1,identity:card("4/4")},{id:2,identity:card("1/4",{reach:true})},
    {id:3,identity:card("4/4",{flying:true})},{id:4,tapped:true,identity:card("4/4",{reach:true})}];
  state.phase = "BOT_BLOCKS";
  state.combat = {side:"bot",ids:[0],pairs:[]};
  assert.equal(previewCombat(state,[[0,1]]),null);
  assert.equal(resolveCombat(state,[[0,1]]),state);
  assert.equal(previewCombat(state,[[0,4]]),null);
  assert.equal(previewCombat(state,[[0,2]]).damage,0);
  assert.equal(previewCombat(state,[[0,3]]).damage,0);
  assert.equal(previewCombat(state,[]).damage,3);
});

test("first strike stops a lethal return hit, simultaneous first strikes trade",()=>{
  const a = unit(1,1,1,{firstStrike:true,deathtouch:true});
  const b = unit(2,7,7,{lifelink:true});
  const fight = ()=>outcome([a],new Map([[1,b]]));
  assert.deepEqual(fight().fallenDefenders,[b]);
  assert.equal(fight().defenseGain,0);
  assert.equal(fight().fallenAttackers.length,0);
  b.firstStrike = true;
  assert.equal(fight().defenseGain,7);
  assert.deepEqual(fight().fallenAttackers,[a]);
  a.power = 0;
  assert.equal(fight().fallenDefenders.length,0);
});

test("trample uses lethal assignment and lifelink counts all damage once",()=>{
  const a = unit(1,5,5,{trample:true,lifelink:true});
  const b = unit(2,2,3);
  const blocks = new Map([[1,b]]);
  assert.equal(outcome([a],blocks).damage,2);
  a.deathtouch = true;
  assert.equal(outcome([a],blocks).damage,4);
  assert.equal(outcome([a],blocks).attackGain,5);
  b.firstStrike = b.deathtouch = true;
  assert.equal(outcome([a],blocks).damage,0);
  assert.equal(outcome([a],blocks).attackGain,0);
});

test("simultaneous lifelink saves the defender but cannot undo lethal first strike",()=>{
  const state = board();
  state.players.player.life = 2;
  state.botDeck.field = [card("3/3",{lifelink:true}),card("1/1")];
  state.creatures = [{id:1,identity:card("2/2",{lifelink:true})}];
  state.phase = "BOT_BLOCKS";
  state.combat = {side:"bot",ids:[0,1],pairs:[]};
  const next = resolveCombat(state,[[1,1]]);
  assert.equal(next.players.player.life,1);
  assert.equal(next.players.bot.life,23);
  state.botDeck.field[0].firstStrike = true;
  const final = resolveCombat(state,[[1,1]]);
  assert.equal(final.phase,"BOT_FINISHED");
  assert.equal(final.players.player.life,-1);
  assert.equal(final.botDeck.field.length,2);
});

test("double strike accumulates damage and carries only trample through a lost blocker",()=>{
  const a = unit(1,3,4,{doubleStrike:true,lifelink:true});
  const b = unit(2,2,2);
  const blocks = new Map([[1,b]]);
  const fight = ()=>outcome([a],blocks);
  assert.equal(outcome([a],new Map()).damage,6);
  assert.equal(fight().attackGain,3);
  assert.equal(fight().damage,0);
  a.trample = true;
  assert.equal(fight().damage,4);
  assert.equal(fight().attackGain,6);
  b.health = 5;
  assert.equal(fight().damage,1);
  assert.deepEqual(fight().fallenDefenders,[b]);
  assert.equal(b.health,5);
});

test("indestructible survives deathtouch and double strike while lifelink still counts",()=>{
  const a = unit(1,2,3,{indestructible:true});
  const b = unit(2,2,1,{doubleStrike:true,deathtouch:true,lifelink:true});
  const blocks = new Map([[1,b]]);
  const result = outcome([a],blocks);
  assert.equal(result.defenseGain,4);
  assert.equal(result.fallenAttackers.length,0);
  assert.deepEqual(result.fallenDefenders,[b]);
  a.indestructible = false;
  b.deathtouch = false;
  assert.deepEqual(outcome([a],blocks).fallenAttackers,[a]);
});

test("a surviving indestructible blocker can take both hits without losing trample damage",()=>{
  const a = unit(1,4,4,{doubleStrike:true,trample:true});
  const b = unit(2,1,3,{indestructible:true});
  const result = outcome([a],new Map([[1,b]]));
  assert.equal(result.damage,5);
  assert.equal(result.fallenDefenders.length,0);
});

test("three blockers deal simultaneous damage and cannot be reused",()=>{
  const state = board();
  state.botDeck.field = [card("5/6",{trample:true})];
  state.creatures = [1,2,3].map(id=>({id,identity:card("2/2")}));
  state.phase = "BOT_BLOCKS";
  state.combat = {side:"bot",ids:[0],pairs:[]};
  const choices = [[0,1],[0,2],[0,3]];
  assert.equal(previewCombat(state,[[0,1],[0,1]]),null);
  assert.equal(previewCombat(state,choices.slice(0,2)).damage,1);
  const next = resolveCombat(state,choices);
  assert.equal(next.players.player.life,20);
  assert.equal(next.players.bot.graveyardCount,1);
  assert.equal(next.players.player.graveyardCount,2);
  assert.equal(next.creatures[0].id,3);
});

test("bot double block allows priority change but no invented or missing blocker",()=>{
  const state = board();
  state.botDeck.field = [card("2/2"),card("2/3")];
  state.creatures = [{id:1,identity:card("3/4")}];
  state.phase = "COMBAT";
  state.attackers = [1];
  const pending = applyTableAction(state,{intent:"CONFIRM_ATTACK"});
  assert.equal(pending.combat.pairs.length,2);
  for (const order of [[0],[1,1],[0,8]]) {
    assert.equal(previewCombat(pending,[],new Map([[1,order]])),null);
  }
  for (const order of [[0,1],[1,0]]) {
    const next = resolveCombat(pending,[],new Map([[1,order]]));
    assert.equal(next.botDeck.graveyard[0],state.botDeck.field[order[0]]);
    assert.equal(next.creatures.length,0);
  }
});

test("double strike carries damage across surviving blockers, deathtouch and trample",()=>{
  const a = unit(1,3,6,{doubleStrike:true,trample:true,lifelink:true});
  const group = [unit(2,2,2),unit(3,3,3,{lifelink:true})];
  const fight = ()=>outcome([a],new Map([[1,group]]));
  assert.equal(fight().damage,1);
  assert.equal(fight().defenseGain,3);
  assert.equal(fight().attackGain,6);
  assert.equal(fight().fallenDefenders.length,2);
  a.deathtouch = true;
  assert.equal(fight().damage,4);
  assert.equal(fight().defenseGain,0);
});

test("manual +1/+1 counters affect only the selected copy and persist through turns",()=>{
  const state = board();
  const identity = Object.freeze(card("2/2",{creature:true}));
  state.creatures = [1,2].map(id=>({id,identity}));
  state.botDeck = null;
  const add = current=>applyTableAction(current,{intent:"ADD_COUNTER",targetId:1});
  const remove = current=>applyTableAction(current,{intent:"REMOVE_COUNTER",targetId:1});
  assert.equal(remove(state),state);
  const next = endTurn(add(add(state)));
  assert.deepEqual(next.creatures.map(c=>c.identity.stats),["4/4","2/2"]);
  assert.equal(remove(remove(next)).creatures[0].identity.stats,"2/2");
  const pending = {...next,botDeck:board().botDeck,phase:"BOT_BLOCKS",combat:{side:"player",ids:[1],pairs:[]}};
  assert.equal(add(pending),pending);
  assert.equal(previewCombat(pending).damage,4);
  const reset = applyTableAction(next,{intent:"IDENTIFY_CARD",targetId:1,identity:card("1/3",{creature:true})});
  assert.equal(add(reset).creatures[0].identity.stats,"2/4");
});
