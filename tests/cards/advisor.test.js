import test from "node:test";
import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";
import { createAdvisor, decisionSnapshot } from "../../src/bot/advisor.js";
import { beginPracticeTurn, completeDecision } from "../../src/bot/practice-turn.js";
import { startDeckSession } from "../../src/decks/session.js";
import { checkModel, choosePlan, model } from "../../src/services/ollama.js";

const land = { name:"Forest",type:"Basic Land" };
const fast = { name:"Test Runner", creature:true, stats:"3/1", mana:"{G}", haste:true };
const wall = { name:"Test Guard", creature:true, stats:"1/5", mana:"{G}", defender:true };
const expensive = { name:"Test Giant", creature:true, stats:"7/7", mana:"{7}" };

function session(advisor=true,style="classic", second=wall) {
  const entries = [{card:land,count:4},{card:fast,count:2},{card:second,count:1},{card:expensive,count:3}];
  return startDeckSession({practice:true,bot:{entries},advisor,style},()=>.999);
}

test("all four strategies work offline, and a single option needs no model", () => {
  for (const [style, expected] of [["classic",fast],["aggro",fast],["control",wall],["midrange",wall]]) {
    assert.equal(beginPracticeTurn(session(false,style)).botDeck.pending,expected);
  }
  assert.equal(beginPracticeTurn(session(true,"classic",fast)).phase,"BOT_RESPONSE");
});

test("input contains only combat values, options include only payable actions", () => {
  const state = beginPracticeTurn(session());
  state.playerDeck = ["PRIVATE_TEST"];
  state.creatures = [{id:1,identity:fast,picture:"PRIVATE_FRAME"}];
  const snapshot = decisionSnapshot(state);
  assert.equal(snapshot.player.units.length,1);
  assert.equal(snapshot.options.length,2);
  assert.doesNotMatch(JSON.stringify(snapshot),/PRIVATE|Test Runner|Test Guard|Test Giant|library|hand|picture/);
  const next = completeDecision(state,1);
  assert.equal(next.botDeck.pending,wall);
  assert.equal(next.botDeck.lands[0].tapped,true);
  assert.equal(next.botDeck.hand.length,6);
  assert.equal(completeDecision(next,0),next);
  assert.equal(completeDecision(state,999).botDeck.pending,fast);
});

test("local adapter uses fixed model, no redirects and strictly validated IDs", async () => {
  assert.ok(await checkModel(async () => Response.json({models:[{name:model}]})));
  assert.equal(await checkModel(async () => Response.json({models:[]})),false);
  const snapshot = decisionSnapshot(beginPracticeTurn(session()));
  const reply = content => async (url,options) => {
    assert.equal(url,"http://localhost:11434/api/chat");
    assert.equal(options.redirect,"error");
    assert.equal(JSON.parse(options.body).model,"qwen3.5:4b");
    return Response.json({message:{content}});
  };
  assert.equal(await choosePlan(snapshot,undefined,reply('{"choice":1}')),1);
  for (const content of ['{}','{"choice":"0"}','{"choice":-1}','{"choice":0,"action":"bad"}','invalid']) {
    await assert.rejects(choosePlan(snapshot,undefined,reply(content)));
  }
});

test("timeout falls back once and ignores a late answer", async () => {
  let state = beginPracticeTurn(session()), release, calls = 0;
  const sync = createAdvisor(()=>state, next=>{calls++;state=next;},()=>new Promise(resolve=>{release=resolve;}),5);
  sync();
  sync();
  await wait(25);
  assert.equal(state.botDeck.pending,fast);
  release(1);
  await wait(0);
  assert.equal(calls,1);
});

test("restart aborts pending requests without touching the next game", async () => {
  let state = beginPracticeTurn(session()), signal, release;
  const sync = createAdvisor(()=>state,()=>assert.fail(),(_,s)=>{
    signal=s;
    return new Promise(resolve=>{release=resolve;});
  });
  sync();
  await wait(0);
  state = session(false);
  sync();
  assert.ok(signal.aborted);
  release(1);
  await wait(0);
  assert.equal(state.turn,1);
});

test("unavailable service uses selected offline style", async () => {
  const state = beginPracticeTurn(session(true,"control"));
  const next = await new Promise(resolve=>{
    createAdvisor(()=>state,resolve,async()=>{throw Error("offline");})();
  });
  assert.equal(next.botDeck.pending,wall);
  assert.equal(next.phase,"BOT_RESPONSE");
});
