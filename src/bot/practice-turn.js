import { planTarget } from "./targeting.js";
import { resolveTargeted } from "../game/targeted-spell.js";
import { reserveMana } from "./reactions.js";
import { startBotCombat, finishPractice } from "../game/practice-combat.js";
import { drawForBot } from "../decks/session.js";
import { mainOptions, sourceColor } from "./strategy.js";

function finish(state) {
  return state.botDeck.sparring ? startBotCombat(state) : finishPractice(state);
}

export function beginPracticeTurn(state, skipDraw = false) {
  if (!state.botDeck?.practice || state.phase.startsWith("BOT_")) return state;
  if (!skipDraw && !state.botDeck.library.length) {
    return { ...state, phase:"BOT_EMPTY", log:[{turn:state.turn, message:state.guided ? "Bot kann nicht ziehen. Du gewinnst den Test." : "Bot kann nicht ziehen. Decktest beendet."}, ...state.log] };
  }
  const drawn = skipDraw ? state : drawForBot(state);
  return planNext({...drawn,botDeck:{...drawn.botDeck,
    lands:drawn.botDeck.lands.map(item=>({...item,tapped:false})),
    field:drawn.botDeck.field.map(item=>({...item,tapped:false}))}},true);
}

function planNext(drawn, allowLand) {
  const deck = drawn.botDeck;
  const targeted = drawn.guided && planTarget(deck.hand,deck.lands,drawn.creatures,
    drawn.players.player.life,allowLand,deck.style);
  if (targeted && targeted.priority > 1) return applyPlan(drawn,targeted);
  if (drawn.guided && deck.commander) {
    const withCommander = [...deck.hand,deck.commander];
    const plan = mainOptions(withCommander.filter((c,i)=>i===deck.hand.length || !c.creature),
      deck.lands,deck.style,allowLand)[0];
    if (plan.spell) {
      const land = plan.land && {...plan.land,index:deck.hand.findIndex(c=>sourceColor(c)===plan.land.color)};
      return applyPlan(drawn,{land,spell:{...plan.spell,index:deck.hand.length,commander:true}});
    }
  }
  const plans = mainOptions(deck.hand, deck.lands, deck.style, allowLand);
  let options = plans;
  if (drawn.guided && deck.hand.some(card=>card.counterCreature)) {
    const pressure = drawn.creatures.reduce((total,item)=>total +
      (item.identity.defender ? 0 : parseInt(item.identity.stats,10)),0);
    const needsBlocker = !deck.field.length && pressure >= drawn.players.bot.life;
    options = reserveMana(deck.hand,deck.lands,deck.style,plans,allowLand,needsBlocker);
  }
  if (targeted && !options[0].spell && (deck.style === "aggro" ||
    !deck.hand.some(card=>card.counterCreature))) return applyPlan(drawn,targeted);
  if (!allowLand && !options[0].spell) return finish(drawn);
  if (deck.advisor && options.length > 1) {
    return { ...drawn, phase:"BOT_THINKING", decision:options };
  }
  return applyPlan(drawn,options[0]);
}

export function completeDecision(state, id) {
  if (state.phase !== "BOT_THINKING" || !state.decision) return state;
  const valid = Number.isInteger(id) && id >= 0 && id < state.decision.length;
  const plan = state.decision[valid ? id : 0];
  const message = valid ? "Qwen hat die Zugoption gewählt." : "Standardstrategie übernimmt diesen Zug.";
  return applyPlan({ ...state, decision:null, log:[{turn:state.turn,message},...state.log] }, plan);
}

function applyPlan(drawn, {land,spell}) {
  const deck = drawn.botDeck;
  const lands = deck.lands.map(item=>({...item}));
  const log = [...drawn.log];
  if (land) {
    lands.push({ card:deck.hand[land.index], color:land.color, tapped:false });
    log.unshift({turn:drawn.turn, message:"Bot legt ein Land."});
  }
  const hand = deck.hand.filter((_,i) => i !== land?.index && i !== spell?.index);
  const bot = { ...drawn.players.bot, handCount:hand.length };
  const botDeck = { ...deck, hand, lands };
  const next = { ...drawn, attackers:[], botDeck, players:{...drawn.players,bot}, log };
  if (!spell) return finish(next);
  for (const i of spell.cost) lands[i].tapped = true;
  botDeck.pending = spell.commander ? deck.commander : deck.hand[spell.index];
  if (spell.commander) botDeck.commander = null;
  if (spell.target) botDeck.target = spell.target;
  log.unshift({turn:drawn.turn, message:spell.target ? "Bot wirkt einen gezielten Zauber." : "Bot schlägt eine Kreatur vor. Deine Reaktion?"});
  return { ...next, phase:"BOT_RESPONSE" };
}

export function resolvePracticeTurn(state, countered = false) {
  const deck = state.botDeck;
  if (state.phase !== "BOT_RESPONSE" || !deck?.pending) return state;
  if (deck.target) {
    const next = resolveTargeted(state,countered);
    return next.phase === "BOT_FINISHED" ? next : planNext(next,false);
  }
  const zone = countered ? "graveyard" : "field";
  const moved = countered ? deck.pending : {...deck.pending, entered:state.turn};
  const botDeck = { ...deck, [zone]: [...deck[zone], moved], pending:null };
  const bot = { ...state.players.bot, graveyardCount:botDeck.graveyard.length };
  const message = countered ? "Als neutralisiert markiert." : "Bot-Kreatur im Spiel.";
  const next = { ...state, botDeck, players:{...state.players,bot}, log:[{turn:state.turn,message},...state.log] };
  return state.guided ? planNext(next,false) : finish(next);
}
