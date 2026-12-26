import test from "node:test";
import assert from "node:assert/strict";
import { parseDeck } from "../../src/decks/parse.js";
import { startDeckSession, drawForBot } from "../../src/decks/session.js";
import { indexCatalog } from "../../src/services/catalog.js";

const catalog = indexCatalog({cards:[
  { name:"Synthetic Hill",names:["Synthetic Hill","Hügelprobe","Shared"] },
  { name:"Test Gate",names:["Test Gate","Shared"] }
]});

test("combine translations and exclude sideboard from counts", () => {
  const deck = parseDeck("Deck\n3x Hügelprobe\r\n4 Synthetic Hill (ABC) 42\n1 Test Gate\nSideboard\n2 Test Gate",catalog);
  assert.deepEqual(deck.errors,[]);
  assert.equal(deck.entries.length,2);
  assert.equal(deck.entries[0].count,7);
  assert.equal(deck.size,8);
  assert.equal(deck.sideboard,2);
});

test("reject invalid quantities, ambiguous names, prefixes and short decks", () => {
  for (const row of ["7 Shared","8 Synthetic","0 Test Gate","1 Test Gate","1001 Test Gate","unknown"]) {
    assert.ok(parseDeck(row,catalog).errors.length);
  }
});

test("physical deck has no generated hand, digital draws stay hidden", () => {
  const player = parseDeck("10 Synthetic Hill", catalog);
  const bot = parseDeck("7 Test Gate\n1 Synthetic Hill", catalog);
  const state = startDeckSession({player,bot},()=>0);
  assert.equal(state.players.player.libraryCount,3);
  assert.equal(state.players.player.hand,undefined);
  assert.equal(state.creatures.length,0);
  assert.equal(state.botDeck.hand.length,7);
  assert.equal(state.botDeck.library.length,1);
  const next = drawForBot(state);
  assert.equal(next.players.bot.handCount,8);
  assert.equal(next.players.bot.libraryCount,0);
  assert.equal(next.botDeck.hand.at(-1),state.botDeck.library[0]);
  assert.equal(drawForBot(next),next);
  assert.equal(state.botDeck.hand.length,7);
  assert.ok(!JSON.stringify(next.log).includes("Test Gate"));
});

test("standalone names take precedence over a double-sided face", () => {
  const index = indexCatalog({cards:[
    { name:"Test Gate // Test Gate", names:["Test Gate","Test Gate // Test Gate"] },
    { name:"Test Gate", names:["Test Gate"] }
  ]});
  assert.equal(parseDeck("8 Test Gate",index).entries[0].card.name,"Test Gate");
});
