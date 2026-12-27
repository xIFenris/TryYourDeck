import { deal, shuffle } from "./virtual.js";
import { sourceColor } from "../bot/strategy.js";

export { shuffle } from "./virtual.js";

export function prepareOpening(state, decks, random) {
  const deck = state.botDeck;
  deck.sparring = true;
  deck.practice = true;
  let redraws = 0;
  // Only inspect the current seven cards, never the order of the library.
  while (redraws < 2) {
    const lands = deck.hand.filter(sourceColor).length;
    if (lands >= 2 && lands <= 4) break;
    const pool = [...deck.hand,...deck.library];
    shuffle(pool,random);
    deck.hand = pool.slice(0,7);
    deck.library = pool.slice(7);
    redraws++;
  }
  for (let i = 0; i < redraws; i++) {
    const landCount = deck.hand.filter(sourceColor).length;
    let discard = 0, highest = -1;
    deck.hand.forEach((card,index) => {
      const priority = sourceColor(card) ? (landCount > 3 ? 100 : 0) : (card.creature ? card.mana.length : 50);
      if (priority > highest) { highest = priority; discard = index; }
    });
    deck.library.push(...deck.hand.splice(discard,1));
  }
  state.players.bot.handCount = deck.hand.length;
  state.players.bot.libraryCount = deck.library.length;
  state.phase = "OPENING";
  state.guided = {
    first:decks.first === "bot" ? "bot" : "player",
    redraws:0, botRedraws:redraws, lands:[], landPlayed:false,
    pool:decks.player.entries.map(({card,count}) => ({card,count}))
  };
  if (decks.player.commander) state.guided.pool.push({card:decks.player.commander,count:1,commander:true});
  if (decks.virtual) {
    state.virtual=deal(state.guided.pool,random);
    state.log=[{turn:1,message:"Virtuelle Starthand gezogen."}];
    return;
  }
  state.log = [{turn:1,message:"Deck mischen und sieben Karten ziehen."}];
}
