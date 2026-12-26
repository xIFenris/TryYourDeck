import test from "node:test";
import assert from "node:assert/strict";
import { startDeckSession } from "../../src/decks/session.js";
import { nextStep, openingChoice, playInfo } from "../../src/game/guided-turn.js";
import { applyTableAction } from "../../src/game/table-actions.js";
import { changeLife, endTurn } from "../../src/game/actions.js";
import { resolvePracticeTurn } from "../../src/bot/practice-turn.js";
import { resolveCombat } from "../../src/game/practice-combat.js";

const land = {name:"Forest",type:"Basic Land",mana:""};
const unit = {name:"Test",mana:"{G}",type:"Creature",creature:true,stats:"2/2"};
const list = (n,m,card=unit) => ({size:n+m,entries:[{count:n,card:land},{count:m,card}]});
const open = (first="player",bot=list(3,10),player=list(4,8)) =>
  startDeckSession({first,bot,player,guided:true},()=>.999);
const play = (state,deckIndex) => applyTableAction(state,{intent:"PLAY_CARD",deckIndex});
const keep = state => openingChoice(state,false);
const step = (state,n) => n ? step(nextStep(state),n-1) : state;

test("opening choices conserve physical cards and prevent an extra first draw",()=>{
  const state = open();
  assert.equal(endTurn(state),state);
  assert.equal(play(state,0),state);
  const main = keep(openingChoice(openingChoice(state,true),true));
  assert.equal(main.players.player.handCount,5);
  assert.equal(main.players.player.libraryCount,7);
  assert.equal(applyTableAction(main,{intent:"DRAW_CARD"}),main);
  assert.equal(main.players.bot.libraryCount,6);
  assert.equal(endTurn(main).players.bot.libraryCount,5);
});

test("bot on the play skips draw, player must untap then draw",()=>{
  const response = keep(open("bot"));
  assert.equal(response.players.bot.libraryCount,6);
  const ready = resolvePracticeTurn(response);
  assert.equal(ready.turn,1);
  assert.equal(ready.phase,"READY");
  assert.equal(endTurn(ready),ready);
  const draw = nextStep(ready);
  assert.equal(endTurn(draw),draw);
  assert.equal(nextStep(draw).players.player.handCount,8);
});

test("bot mulligans are bounded and bottomed cards remain in library",()=>{
  const state = open("player",list(12,0));
  assert.equal(state.guided.botRedraws,2);
  assert.equal(state.botDeck.hand.length,5);
  assert.equal(state.botDeck.library.length,7);
});

test("one land across both mains, no mana reuse, two spells on next turn",()=>{
  const start = keep(open("player",list(12,0)));
  assert.equal(play(start,1),start);
  const first = play(play(start,0),1);
  assert.equal(play(first,1),first);
  const second = step(first,2);
  assert.equal(second.phase,"SECOND_MAIN");
  assert.equal(play(second,0),second);
  const main = step(second,4);
  const lands = play(main,0);
  assert.deepEqual(playInfo(lands,1).cost,[0]);
  const paid = play(play(lands,1),1);
  assert.equal(paid.creatures.length,3);
  assert.ok(paid.guided.lands.every(l=>l.tapped));
  assert.equal(play(paid,1),paid);
  assert.equal(first.guided.pool[1].count,7);
});

test("countering a bot spell does not refund mana or repeat land and draw",()=>{
  const ready = resolvePracticeTurn(endTurn(keep(open())),true);
  const one = endTurn(step(ready,2));
  const two = resolvePracticeTurn(one,true);
  assert.equal(two.phase,"BOT_RESPONSE");
  assert.equal(two.botDeck.lands.length,2);
  assert.ok(two.botDeck.lands.every(l=>l.tapped));
  assert.equal(two.players.bot.libraryCount,one.players.bot.libraryCount);
  assert.equal(resolvePracticeTurn(two).phase,"READY");
});

test("empty libraries and zero life end a guided session",()=>{
  const ready = endTurn(keep(open("player",list(12,0),list(3,4))));
  assert.equal(step(ready,2).phase,"BOT_FINISHED");
  assert.equal(endTurn(keep(open("player",list(3,4)))).phase,"BOT_EMPTY");
  const lost = changeLife(ready,"player",-20);
  assert.equal(lost.phase,"BOT_FINISHED");
  assert.equal(changeLife(lost,"player",1),lost);
});

test("from opening through a confirmed attack to victory",()=>{
  const player = list(4,5,{...unit,haste:true,stats:"20/1"});
  const main = keep(open("player",list(10,0),player));
  const combat = nextStep(play(play(main,0),1));
  const attack = applyTableAction(combat,{intent:"DECLARE_ATTACKER",targetId:1});
  assert.equal(nextStep(attack),attack);
  assert.equal(endTurn(attack),attack);
  const final = resolveCombat(applyTableAction(attack,{intent:"CONFIRM_ATTACK"}));
  assert.equal(final.players.bot.life,0);
  assert.equal(final.phase,"BOT_FINISHED");
  assert.equal(endTurn(final),final);
});
