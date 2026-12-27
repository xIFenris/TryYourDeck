import test from "node:test";
import assert from "node:assert/strict";
import { startDeckSession } from "../../src/decks/session.js";
import { markBottom } from "../../src/decks/virtual.js";
import { openingChoice, nextStep, playInfo, playPhysical } from "../../src/game/guided-turn.js";

const player={size:10,entries:[
  {count:7,card:{name:"Plains",type:"Basic Land",mana:""}},
  {count:3,card:{name:"Island",type:"Basic Land",mana:""}}
],commander:{name:"Test",type:"Creature",creature:true,mana:"{W}",stats:"1/1"}};
const start=()=>startDeckSession({player,bot:player,guided:true,virtual:true},()=>.999);

test("virtual hands use exact copies and only draw from the library",()=>{
  const state=openingChoice(start(),false);
  assert.deepEqual(state.virtual.hand,Array(7).fill(0));
  assert.equal(playPhysical(state,1),state);
  const land=playPhysical(state,0);
  assert.equal(land.virtual.hand.length,6);
  assert.equal(state.virtual.hand.length,7);
  assert.equal(land.guided.pool[0].count,6);
  assert.equal(playPhysical(land,0),land);
  assert.equal(playInfo(land,2).error,undefined);
  const leader=playPhysical(land,2);
  assert.equal(leader.virtual.hand.length,6);
  assert.equal(leader.creatures.length,1);
  assert.equal(playPhysical(leader,2),leader);
  const next=nextStep({...leader,phase:"DRAW"});
  assert.equal(next.virtual.hand.at(-1),1);
  assert.equal(next.virtual.library.length,next.players.player.libraryCount);
  assert.equal(next.virtual.hand.length,next.players.player.handCount);
});

test("mulligan requires exact hand slots, keeps duplicate copies and excludes commander",()=>{
  const state=openingChoice(start(),true);
  assert.equal(openingChoice(state,false),state);
  const marked=markBottom(state,3);
  assert.equal(markBottom(marked,4),marked);
  assert.deepEqual(markBottom(marked,3).virtual.bottom,[]);
  const kept=openingChoice(marked,false);
  assert.equal(kept.virtual.library.at(-1),state.virtual.hand[3]);
  assert.equal(kept.virtual.hand.length,6);
  assert.deepEqual([...kept.virtual.hand,...kept.virtual.library].sort(),[0,0,0,0,0,0,0,1,1,1]);
});
