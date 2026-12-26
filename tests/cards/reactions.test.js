import test from "node:test";
import assert from "node:assert/strict";
import { normalizeCard } from "../../src/services/scryfall.js";
import { chooseReaction, reserveMana } from "../../src/bot/reactions.js";
import { mainOptions } from "../../src/bot/strategy.js";
import { startDeckSession } from "../../src/decks/session.js";
import { openingChoice, nextStep, playPhysical } from "../../src/game/guided-turn.js";
import { resolveResponse } from "../../src/game/guided-response.js";
import { endTurn } from "../../src/game/actions.js";

const instant = text => normalizeCard({name:"Test Answer",type_line:"Instant",mana_cost:"{U}",oracle_text:text});
const answer = instant("Counter target creature spell.");
const land = {name:"Island",type:"Basic Land",mana:""};
const unit = {name:"Test Unit",type:"Creature",creature:true,stats:"4/3",mana:"{U}"};
const blue = {color:"U",tapped:false};
const deck = entries=>({size:entries.reduce((n,e)=>n+e.count,0),entries});
const start = () => startDeckSession({guided:true,first:"bot",style:"control",
  player:deck([{card:land,count:3},{card:unit,count:5}]),
  bot:deck([{card:land,count:3},{card:answer,count:2},{card:unit,count:4}])},()=>.999);

test("only plain counter effects enter metadata, never raw text",()=>{
  assert.equal(answer.counterCreature,true);
  assert.equal(instant("Counter target spell.").counterCreature,true);
  for (const text of ["Counter target spell unless its controller pays {1}.",
    "Counter target noncreature spell.","Counter target spell. Draw a card."]) {
    assert.ok(!instant(text).counterCreature);
  }
  assert.ok(!JSON.stringify(answer).includes("Counter target"));
  assert.ok(normalizeCard({name:"Test",type_line:"Creature",oracle_text:"This spell can't be countered."}).uncounterable);
});

test("threat, haste, life, permission and payment determine the response",()=>{
  const react = (card,life=20,lands=[blue])=>chooseReaction([answer],lands,"classic",life,card,false);
  const small = {...unit,stats:"2/1"};
  assert.equal(react(small),null);
  assert.ok(react(small,2));
  assert.ok(react({...small,haste:true}));
  assert.equal(react({...unit,uncounterable:true}),null);
  assert.equal(react(unit,20,[{...blue,tapped:true}]),null);
  assert.equal(react(unit,20,[{color:"G"}]),null);
  assert.equal(chooseReaction([], [blue],"control",1,unit,false),null);
});

test("reserve the right color for a response when casting a generic spell",()=>{
  const hand = [{...unit,mana:"{1}"},answer];
  const lands = [blue,{color:"G"}];
  const options = mainOptions(hand,lands);
  assert.deepEqual(reserveMana(hand,lands,"control",options,false,false)[0].spell.cost,[1]);
  assert.equal(reserveMana(hand,lands,"aggro",options,false,false),options);
  assert.equal(reserveMana(hand,lands,"control",options,false,true),options);
});

test("control chooses a matching land when no creature is playable",()=>{
  const hand = [{name:"Forest",type:"Basic Land"},land,answer];
  assert.equal(reserveMana(hand,[],"control",mainOptions(hand,[]),true,false)[0].land.index,1);
});

for (const stopped of [false,true]) test("reaction returns to correct main, stopped = "+stopped,()=>{
  const ready = openingChoice(start(),false);
  assert.equal(ready.phase,"READY");
  assert.equal(ready.botDeck.lands[0].tapped,false);
  const main = playPhysical(nextStep(nextStep(ready)),0);
  const before = stopped ? nextStep(nextStep(main)) : main;
  const pending = playPhysical(before,1);
  assert.equal(pending.phase,"BOT_REACTION");
  assert.equal(pending.creatures.length,0);
  assert.equal(before.botDeck.lands[0].tapped,false);
  assert.ok(pending.botDeck.lands[0].tapped && pending.guided.lands[0].tapped);
  assert.equal(pending.players.bot.handCount,before.players.bot.handCount-1);
  assert.equal(pending.players.player.handCount,before.players.player.handCount-1);
  assert.equal(endTurn(pending),pending);
  assert.equal(nextStep(pending),pending);
  assert.equal(playPhysical(pending,0),pending);
  const result = resolveResponse(pending,stopped);
  assert.equal(result.phase,before.phase);
  assert.equal(result.creatures.length,Number(stopped));
  assert.equal(result.players.player.graveyardCount,Number(!stopped));
  assert.equal(result.players.bot.graveyardCount,1);
  assert.equal(result.botDeck.graveyard[0],answer);
  assert.equal(resolveResponse(result),result);
});
