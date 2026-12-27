import test from "node:test";
import assert from "node:assert/strict";
import { fetchPresets, readPreset } from "../../server/precons.js";
import { startDeckSession } from "../../src/decks/session.js";
import { payment } from "../../src/bot/strategy.js";
import { openingChoice, playPhysical, nextStep } from "../../src/game/guided-turn.js";
import { endTurn } from "../../src/game/actions.js";
import { resolvePracticeTurn } from "../../src/bot/practice-turn.js";

const synthetic = {data:{
  commander:[{name:"Leader",count:1,type:"Legendary Creature",power:"2",toughness:"3",manaCost:"{U}"}],
  mainBoard:[{name:"Sample",count:99,type:"Land",colorIdentity:["U","W"],text:"ignored",image:"ignored"}]
}};

test("fixed presets request public deck metadata and discard raw fields",async()=>{
  const requests=[];
  const data=await fetchPresets(async url=>{
    requests.push(new URL(url));
    return {ok:true,json:async()=>synthetic};
  });
  assert.equal(requests.length,2);
  assert.ok(requests.every(url=>url.host==="mtgjson.com" && !url.search));
  assert.equal(data[0].size,99);
  assert.ok(!JSON.stringify(data).includes("ignored"));
  assert.throws(()=>readPreset({data:{...synthetic.data,mainBoard:[]}},"WUB"));
});

test("commander stays outside both libraries, playable once without a hand debit",()=>{
  const deck=readPreset(synthetic,"WUB");
  let s=openingChoice(startDeckSession({player:deck,bot:deck,guided:true},()=>.99),false);
  assert.equal(s.players.player.life,40);
  assert.equal(s.players.player.libraryCount,92);
  assert.equal(s.players.bot.libraryCount+s.players.bot.handCount,99);
  s=playPhysical(playPhysical(s,0),1);
  assert.equal(s.players.player.handCount,6);
  assert.equal(s.creatures.length,1);
  assert.equal(playPhysical(s,1),s);
  const pending=endTurn(s);
  assert.equal(pending.botDeck.pending.name,"Leader");
  assert.equal(pending.botDeck.commander,null);
  assert.equal(pending.players.bot.handCount,s.players.bot.handCount);
  const next=nextStep(nextStep(resolvePracticeTurn(pending)));
  assert.equal(next.botDeck.field.length,1);
  assert.equal(next.guided.pool[1].count,0);
});

test("a flexible source may be reassigned but cannot pay twice",()=>{
  const lands=[{color:"WU"},{color:"WB"}];
  assert.deepEqual(payment("{W}{U}",lands),[1,0]);
  assert.equal(payment("{1}{W}{U}",lands),null);
  assert.equal(payment("{C}",lands),null);
});

test("precon training accounts for a manual spell without creating a creature",()=>{
  const deck=readPreset(synthetic,"WUB");
  deck.entries[0].count--;
  deck.entries.push({count:1,card:{name:"Sample spell",type:"Instant",mana:"{U}"}});
  const state=openingChoice(startDeckSession({player:deck,bot:deck,guided:true},()=>.99),false);
  const next=playPhysical(playPhysical(state,0),1);
  assert.equal(next.players.player.graveyardCount,1);
  assert.equal(next.players.player.handCount,5);
  assert.equal(next.creatures.length,0);
  assert.ok(next.guided.lands[0].tapped);
});
