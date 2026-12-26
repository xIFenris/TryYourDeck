import { startBotCombat, finishPractice } from "../game/practice-combat.js";
import { drawForBot } from "../decks/session.js";
import { planMain } from "./strategy.js";

function finish(state) {
  return state.botDeck.sparring ? startBotCombat(state) : finishPractice(state);
}

export function beginPracticeTurn(state) {
  if (!state.botDeck?.practice || state.phase.startsWith("BOT_")) return state;
  if (!state.botDeck.library.length) {
    return { ...state, phase:"BOT_EMPTY", log:[{turn:state.turn, message:"Bot kann nicht ziehen. Decktest beendet."}, ...state.log] };
  }
  const drawn = drawForBot(state);
  const deck = drawn.botDeck;
  const lands = deck.lands.map(item => ({...item, tapped:false}));
  const { land, spell } = planMain(deck.hand, lands);
  const log = [...drawn.log];
  if (land) {
    lands.push({ card:deck.hand[land.index], color:land.color, tapped:false });
    log.unshift({turn:state.turn, message:"Bot legt ein Standardland."});
  }
  const hand = deck.hand.filter((_,i) => i !== land?.index && i !== spell?.index);
  const bot = { ...drawn.players.bot, handCount:hand.length };
  const botDeck = { ...deck, hand, lands, field:deck.field.map(card => ({...card,tapped:false})) };
  const next = { ...drawn, attackers:[], botDeck, players:{...drawn.players,bot}, log };
  if (!spell) return finish(next);
  for (const i of spell.cost) lands[i].tapped = true;
  botDeck.pending = deck.hand[spell.index];
  log.unshift({turn:state.turn, message:"Bot schlägt eine Kreatur vor. Deine Reaktion?"});
  return { ...next, phase:"BOT_RESPONSE" };
}

export function resolvePracticeTurn(state, countered = false) {
  const deck = state.botDeck;
  if (state.phase !== "BOT_RESPONSE" || !deck?.pending) return state;
  const zone = countered ? "graveyard" : "field";
  const moved = countered ? deck.pending : {...deck.pending, entered:state.turn};
  const botDeck = { ...deck, [zone]: [...deck[zone], moved], pending:null };
  const bot = { ...state.players.bot, graveyardCount:botDeck.graveyard.length };
  const message = countered ? "Als neutralisiert markiert." : "Bot-Kreatur im Spiel.";
  return finish({ ...state, botDeck, players:{...state.players,bot}, log:[{turn:state.turn,message},...state.log] });
}
