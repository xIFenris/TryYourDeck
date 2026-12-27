import { prepareOpening, shuffle } from "./opening.js";
import { createInitialGameState } from "../game/state.js";

export function startDeckSession(decks, random = Math.random) {
  const state = createInitialGameState();
  const { player, bot } = decks;
  if (player?.commander || bot?.commander) {
    state.players.player.life = state.players.bot.life = 40;
    state.commanders={player:player?.commander,bot:bot?.commander};
  }
  if (player) {
    state.creatures = [];
    state.players.player.libraryCount = player.size - 7;
    // The physical player controls the order of their deck and their own hand.
    state.playerDeck = player.entries.map(entry => entry.card.name);
    if (player.commander) state.playerDeck.push(player.commander.name);
  }
  if (bot) {
    const cards = bot.entries.flatMap(({card,count}) => Array(count).fill(card));
    shuffle(cards,random);
    state.botDeck = {
      commander:bot.commander,
      style:["aggro","control","midrange"].includes(decks.style) ? decks.style : "classic",
      advisor:Boolean(decks.practice && decks.advisor),
      practice:Boolean(decks.practice), sparring:Boolean(decks.practice && decks.sparring), field:[], lands:[], graveyard:[], pending:null, hand: cards.slice(0,7), library: cards.slice(7) };
    state.players.bot.handCount = 7;
    state.players.bot.libraryCount = cards.length - 7;
  }
  if (bot || player) state.log = [{turn:1, message:"Decktest gestartet · Starthand 7"}];
  if (decks.guided && player && bot) prepareOpening(state,decks,random);
  return state;
}

export function drawForBot(state) {
  const deck = state.botDeck;
  if (!deck?.library.length) return state;
  const [next,...library] = deck.library;
  const hand = [...deck.hand,next];
  const bot = { ...state.players.bot, libraryCount: library.length, handCount: hand.length };
  return { ...state, botDeck: { ...deck, hand, library }, players: { ...state.players, bot },
    log: [{turn:state.turn, message:"Bot zieht eine Karte."}, ...state.log] };
}
