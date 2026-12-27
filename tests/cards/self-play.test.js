import { resolveResponse } from "../../src/game/guided-response.js";
import test from "node:test";
import assert from "node:assert/strict";
import { startDeckSession } from "../../src/decks/session.js";
import { shuffle } from "../../src/decks/opening.js";
import { nextStep, openingChoice } from "../../src/game/guided-turn.js";
import { applyTableAction } from "../../src/game/table-actions.js";
import { publicUnits, resolveCombat } from "../../src/game/practice-combat.js";
import { planAttack, planBlocks } from "../../src/bot/combat-strategy.js";
import { mainOptions } from "../../src/bot/strategy.js";
import { resolvePracticeTurn } from "../../src/bot/practice-turn.js";

const entries = [
  {count:12,card:{name:"Forest",type:"Basic Land",mana:""}},
  {count:6,card:{name:"A",type:"Creature",creature:true,mana:"{G}",stats:"2/1"}},
  {count:6,card:{name:"B",type:"Creature",creature:true,mana:"{1}{G}",stats:"1/4"}},
  {count:6,card:{name:"C",type:"Creature",creature:true,mana:"{2}{G}",stats:"4/3"}}
];
const deck = {size:30,entries};

function simulate(seed, first, botDeck = deck) {
  const random = () => (seed = Math.imul(1664525,seed) + 1013904223 >>> 0) / 4294967296;
  const library = entries.flatMap(({count,card})=>Array(count).fill(card));
  shuffle(library,random);
  const hand = library.splice(0,7);
  let state = openingChoice(startDeckSession({
    player:deck,bot:botDeck,first,guided:true,style:"control"
  },random),false);
  function play(index) {
    const deckIndex = entries.findIndex(entry=>entry.card === hand[index]);
    const next = applyTableAction(state,{intent:"PLAY_CARD",deckIndex});
    assert.notEqual(next,state);
    hand.splice(index,1);
    state = next;
  }
  for (let i=0;i<600;i++) {
    const {player,bot} = state.players;
    assert.equal(player.handCount,hand.length);
    assert.equal(player.libraryCount,library.length);
    assert.equal(bot.handCount,state.botDeck.hand.length);
    assert.equal(bot.libraryCount,state.botDeck.library.length);
    const reacting = Number(!!state.reaction);
    assert.equal(reacting+hand.length+library.length+state.guided.lands.length+
      state.creatures.length+player.graveyardCount,deck.size);
    assert.equal(bot.handCount+bot.libraryCount+state.botDeck.lands.length+
      state.botDeck.field.length+bot.graveyardCount+Number(!!state.botDeck.pending)+reacting,botDeck.size);
    switch (state.phase) {
      case "MAIN_PHASE": {
        const {land,spell} = mainOptions(hand,state.guided.lands,"aggro",!state.guided.landPlayed)[0];
        if (land) play(land.index);
        else if (spell) play(spell.index);
        else state = nextStep(state);
        break;
      }
      case "COMBAT": {
        const ids = planAttack(publicUnits(state,"player"),publicUnits(state,"bot"),player.life,bot.life);
        for (const targetId of ids) state = applyTableAction(state,{intent:"DECLARE_ATTACKER",targetId});
        state = ids.length ? applyTableAction(state,{intent:"CONFIRM_ATTACK"}) : nextStep(state);
        break;
      }
      case "BOT_BLOCKS": {
        const attackers = publicUnits(state,"bot").filter(u=>state.combat.ids.includes(u.id));
        const blocks = state.combat.side === "bot" ? planBlocks(attackers,publicUnits(state,"player"),player.life) : [];
        state = resolveCombat(state,[...blocks].flatMap(([id,group])=>group.map(u=>[id,u.id])));
        break;
      }
      case "BOT_REACTION": state = resolveResponse(state); break;
      case "BOT_RESPONSE": state = resolvePracticeTurn(state); break;
      case "BOT_EMPTY":
      case "BOT_FINISHED": return state;
      case "DRAW":
        if (library.length) hand.push(library.shift());
        state = nextStep(state);
        break;
      default: state = nextStep(state);
    }
  }
  assert.fail("Partie blieb hängen in " + state.phase);
}

for (const first of ["player","bot"]) {
  test("self-play · Aggro vs Control · first " + first, t=>{
    let combat = 0;
    for (let seed=1;seed<=20;seed++) {
      const {players} = simulate(seed,first);
      if (players.player.life <= 0 || players.bot.life <= 0) combat++;
      else assert.ok(!players.player.libraryCount || !players.bot.libraryCount);
    }
    t.diagnostic(combat + " von 20 Partien durch Kampfschaden beendet");
  });
}

test("self-play · repeated counter windows conserve every card",()=>{
  const answers = {count:6,card:{name:"Test Response",type:"Instant",counterCreature:true,mana:"{G}"}};
  const bot = {size:30,entries:[entries[0],answers,...entries.slice(2)]};
  let reactions = 0;
  for (let seed=1;seed<=20;seed++) {
    const final = simulate(seed,seed%2 ? "bot" : "player",bot);
    reactions += final.botDeck.graveyard.filter(card=>card.counterCreature).length;
  }
  assert.ok(reactions > 0);
});

test("self-play · targeted spells conserve cards through combat and spell resolution",()=>{
  const burn = {count:4,card:{name:"Test Burn",type:"Instant",mana:"{G}",effect:{damage:3,player:true,creature:true}}};
  const removal = {count:2,card:{name:"Test Removal",type:"Sorcery",mana:"{1}{G}",effect:{destroy:true,creature:true}}};
  const bot = {size:30,entries:[entries[0],burn,removal,...entries.slice(2)]};
  const played = new Set();
  for (let seed=1;seed<=20;seed++) {
    const final = simulate(seed,seed%2 ? "bot" : "player",bot);
    for (const card of final.botDeck.graveyard) played.add(card.name);
  }
  assert.ok(played.has(burn.card.name) && played.has(removal.card.name));
});
