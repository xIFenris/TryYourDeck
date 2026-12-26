import { chooseReaction } from "../bot/reactions.js";

export function offerResponse(state, creature) {
  const deck = state.botDeck;
  const blockers = deck.field.some(card=>!card.tapped);
  const answer = chooseReaction(deck.hand,deck.lands,deck.style,state.players.bot.life,creature.identity,blockers);
  if (!answer) return {...state,creatures:[...state.creatures,creature]};
  const {index,cost} = answer;
  const hand = deck.hand.filter((_,i)=>i !== index);
  const lands = deck.lands.map((land,i)=>cost.includes(i) ? {...land,tapped:true} : land);
  return {...state,phase:"BOT_REACTION",
    reaction:{resume:state.phase,creature,answer:deck.hand[index]},
    players:{...state.players,bot:{...state.players.bot,handCount:hand.length}},
    botDeck:{...deck,lands,hand},
    log:[{turn:state.turn,message:"Bot reagiert auf deine Kreatur."},...state.log]};
}

export function resolveResponse(state, stopped = false) {
  if (state.phase !== "BOT_REACTION" || !state.reaction) return state;
  const {resume,creature,answer} = state.reaction;
  const {player,bot} = state.players;
  const graveyard = [...state.botDeck.graveyard,answer];
  const message = stopped ? "Gegenzauber gestoppt. Deine Kreatur kommt ins Spiel." :
    "Kreatur neutralisiert. Lege sie auf deinen Friedhof.";
  return {...state,phase:resume,reaction:null,
    creatures:stopped ? [...state.creatures,creature] : state.creatures,
    botDeck:{...state.botDeck,graveyard},
    players:{bot:{...bot,graveyardCount:graveyard.length},
      player:stopped ? player : {...player,graveyardCount:player.graveyardCount+1}},
    log:[{turn:state.turn,message},...state.log]};
}
