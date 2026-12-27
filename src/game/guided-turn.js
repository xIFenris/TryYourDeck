import { deal, keep } from "../decks/virtual.js";
import { offerResponse } from "./guided-response.js";
import { payment, sourceColor } from "../bot/strategy.js";
import { beginPracticeTurn } from "../bot/practice-turn.js";

const log = (state, message) => [{turn:state.turn,message},...state.log];
export const canPlay = phase => phase === "MAIN_PHASE" || phase === "SECOND_MAIN";

export function canEndTurn(state) {
  return canPlay(state.phase) || state.phase === "END_PHASE" ||
    (state.phase === "COMBAT" && !state.attackers.length);
}

export function openingChoice(state, redraw) {
  if (!state.guided || state.phase !== "OPENING") return state;
  const {redraws,first} = state.guided;
  if (redraw) {
    if (redraws >= 7) return state;
    return { ...state, ...(state.virtual && {virtual:deal(state.guided.pool)}), guided:{...state.guided,redraws:redraws+1},
      log:log(state,state.virtual?"Neue Starthand gezogen.":"Hand einmischen und erneut sieben ziehen.") };
  }
  const player = state.players.player;
  if (state.virtual && state.virtual.bottom.length!==redraws) return state;
  const next = { ...state, ...(state.virtual && {virtual:keep(state.virtual)}), phase:"MAIN_PHASE", players:{ ...state.players, player:{
    ...player, handCount:7-redraws, libraryCount:player.libraryCount+redraws
  }}, log:log(state,"Starthand behalten.") };
  return first === "bot" ? beginPracticeTurn({...next,turn:0}, true) : next;
}

export function playInfo(state, index) {
  const entry = state.guided?.pool[index];
  if (!entry || !canPlay(state.phase)) return {error:"Nur in der Hauptphase"};
  if (!entry.commander && !state.players.player.handCount) return {error:"Hand leer"};
  if (state.virtual && !entry.commander && !state.virtual.hand.includes(index)) return {error:"Nicht auf der Hand"};
  if (!entry.count) return {error:"Keine weitere Kopie im Deck"};
  const color = sourceColor(entry.card);
  if (color) return state.guided.landPlayed ? {error:"Land bereits gelegt"} : {color, cost:[]};
  if (state.commanders?.player && /^(Instant|Sorcery)$/.test(entry.card.type)) {
    const cost=payment(entry.card.mana,state.guided.lands);
    return cost ? {cost,manual:true} : {error:"Mana fehlt oder Kosten nicht unterstützt"};
  }
  if (!entry.card.creature || !/^\d+\/[1-9]\d*$/.test(entry.card.stats) || /\b(Land|Token)\b/.test(entry.card.type)) {
    return {error:"Kartentyp oder Werte nicht unterstützt"};
  }
  const cost = payment(entry.card.mana, state.guided.lands);
  return cost ? {cost} : {error:"Mana fehlt oder Kosten nicht unterstützt"};
}

export function paymentHint(state,index) {
  const {error,cost,color,manual} = playInfo(state,index);
  if (error) return error;
  if (color) return "Land legen";
  const hint = cost.length ? "Tappen · " + cost.map(i=> (i+1)+" "+state.guided.lands[i].color).join(", ") : "Kostenlos";
  return manual ? hint+" · Effekt am Tisch ausführen und Karte ablegen" : hint;
}

export function playPhysical(state,index,picture) {
  if (!Number.isInteger(index)) return state;
  const {error,color,cost,manual} = playInfo(state,index);
  if (error || (picture !== undefined && (typeof picture !== "string" || !picture.startsWith("data:image/jpeg;base64,")))) return state;
  const {card} = state.guided.pool[index];
  const player = state.players.player;
  const pool = state.guided.pool.map((entry,i) => i === index ? {...entry,count:entry.count-1} : entry);
  const lands = state.guided.lands.map((land,i) => cost.includes(i) ? {...land,tapped:true} : land);
  if (color) lands.push({color, tapped:false});
  const next = { ...state, guided:{...state.guided, pool, lands, landPlayed:state.guided.landPlayed || !!color},
    players:{...state.players,player:{...player,handCount:player.handCount-(state.guided.pool[index].commander ? 0 : 1)}},
    log:log(state,color ? "Land gelegt." : "Kreatur gespielt. Mana bezahlt · " + cost.length) };
  if (state.virtual && !state.guided.pool[index].commander) {
    const hand=state.virtual.hand.slice();
    hand.splice(hand.indexOf(index),1);
    next.virtual={...state.virtual,hand};
  }
  if (manual) {
    next.players.player.graveyardCount++;
    next.log=log(state,"Zauber bezahlt · Effekt am Tisch ausführen und Karte ablegen.");
    return next;
  }
  if (color) return next;
  const id = state.nextCreatureId ?? 1;
  return offerResponse({...next,nextCreatureId:id+1},
    {id,entered:state.turn,tapped:false,identity:card,picture});
}

export function nextStep(state) {
  if (!state.guided) return state;
  switch (state.phase) {
    case "READY":
      return { ...state,phase:"DRAW", creatures:state.creatures.map(card=>({...card,tapped:false})),
        guided:{...state.guided,landPlayed:false,lands:state.guided.lands.map(land=>({...land,tapped:false}))} };
    case "DRAW": {
      const player = state.players.player;
      if (!player.libraryCount) return {...state,phase:"BOT_FINISHED",log:log(state,"Bibliothek leer. Bot gewinnt den Test.")};
      const v=state.virtual;
      const draw=v?{virtual:{...v,hand:[...v.hand,v.library[0]],library:v.library.slice(1)}}:{};
      return {...state,...draw,phase:"MAIN_PHASE", players:{...state.players,player:{
        ...player, handCount:player.handCount+1, libraryCount:player.libraryCount-1
      }},log:log(state,"Karte gezogen.")};
    }
    case "MAIN_PHASE": return {...state,phase:"COMBAT"};
    case "COMBAT": return state.attackers.length ? state : {...state,phase:"SECOND_MAIN"};
    case "SECOND_MAIN": return {...state,phase:"END_PHASE"};
    case "END_PHASE": return beginPracticeTurn(state);
    default: return state;
  }
}
