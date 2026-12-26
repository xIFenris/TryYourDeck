import test from "node:test";
import assert from "node:assert/strict";
import { normalizeCard } from "../../src/services/scryfall.js";
import { planTarget } from "../../src/bot/targeting.js";
import { beginPracticeTurn, resolvePracticeTurn } from "../../src/bot/practice-turn.js";
import { createInitialGameState } from "../../src/game/state.js";

const spell = (text,type_line="Instant")=>normalizeCard({name:"Sample",type_line,
  mana_cost:"{R}",oracle_text:text});
const burn = spell("Sample deals 3 damage to any target.");
const destroy = spell("Destroy target creature.","Sorcery");
const land = {name:"Mountain",type:"Basic Land"};
const unit = (id,stats,protectedTarget=false)=>({id,identity:{stats,protectedTarget}});
const board = [unit(1,"2/2"),unit(2,"6/3"),unit(3,"9/4"),unit(4,"12/1",true)];

test("only exact simple effects, no raw text or conditional spells",()=>{
  assert.equal(burn.effect.damage,3);
  assert.ok(destroy.effect.destroy);
  assert.equal(spell("This spell deals 2 damage to target creature.").effect.player,false);
  assert.equal(spell("Sample deals 2 damage to target opponent.").effect.creature,false);
  assert.ok(!spell("Destroy target creature. Draw a card.").effect);
  assert.ok(!spell("Destroy target creature.","Creature").effect);
  assert.ok(!spell("Sample deals X damage to any target.").effect);
  assert.ok(!JSON.stringify(burn).includes("deals"));
  assert.ok(normalizeCard({name:"Test",type_line:"Creature",keywords:["Ward"]}).protectedTarget);
});

test("prioritize lethal damage and remove only vulnerable targets",()=>{
  const plan = (card,life=20)=>planTarget([land,card],[],board,life,true,"control");
  assert.equal(plan(burn,3).spell.target.player,true);
  assert.equal(plan(burn).spell.target.id,2);
  assert.equal(plan(destroy).spell.target.id,3);
  assert.equal(planTarget([land,burn],[],board,3,false,"aggro"),null);
  assert.equal(planTarget([burn],[{color:"G"}],board,3,false,"aggro"),null);
  assert.equal(planTarget([burn],[{color:"R",tapped:true}],board,3,false,"aggro"),null);
  assert.equal(planTarget([destroy],[{color:"R"}],[],3,false,"aggro"),null);
});

function start(life=20) {
  const state = createInitialGameState();
  state.players.player.life = life;
  state.creatures = board;
  state.guided = {};
  state.botDeck = {practice:true,sparring:true,style:"control",field:[],lands:[],graveyard:[],
    hand:[burn,land,land],library:[burn,land]};
  return beginPracticeTurn(state);
}

test("target stays until resolution and no extra land or draw is granted",()=>{
  const pending = start();
  assert.equal(pending.phase,"BOT_RESPONSE");
  assert.equal(pending.creatures.length,4);
  assert.equal(pending.botDeck.target.id,2);
  assert.ok(pending.botDeck.lands[0].tapped);
  const next = resolvePracticeTurn(pending);
  assert.equal(next.phase,"READY");
  assert.deepEqual(next.creatures.map(u=>u.id),[1,3,4]);
  assert.equal(next.players.player.graveyardCount,1);
  assert.equal(next.players.bot.graveyardCount,1);
  assert.equal(next.botDeck.library.length,1);
  assert.equal(next.botDeck.lands.length,1);
  assert.equal(resolvePracticeTurn(next),next);
});

test("countered targeted spell spends mana and leaves target intact",()=>{
  const next = resolvePracticeTurn(start(),true);
  assert.equal(next.creatures.length,4);
  assert.equal(next.botDeck.graveyard[0],burn);
  assert.ok(next.botDeck.lands[0].tapped);
  assert.equal(next.players.player.graveyardCount,0);
});

test("direct damage can end the test before combat",()=>{
  const pending = start(3);
  assert.equal(pending.players.player.life,3);
  assert.equal(resolvePracticeTurn(pending,true).players.player.life,3);
  const final = resolvePracticeTurn(pending);
  assert.equal(final.phase,"BOT_FINISHED");
  assert.equal(final.players.player.life,0);
  assert.equal(final.botDeck.pending,null);
  assert.equal(final.botDeck.target,null);
});
