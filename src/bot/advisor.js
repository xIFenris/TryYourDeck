import { publicUnits } from "../game/practice-combat.js";
import { choosePlan } from "../services/ollama.js";
import { completeDecision } from "./practice-turn.js";

function attributes(card) {
  return { haste:!!card.haste, vigilance:!!card.vigilance, defender:!!card.defender };
}

export function decisionSnapshot(state) {
  const board = side => publicUnits(state,side).slice(0,24).map(unit => ({
    power:unit.power, health:unit.health, tapped:side === "player" && unit.tapped, ...attributes(unit)
  }));
  const deck = state.botDeck;
  return {
    style:deck.style,
    bot:{life:state.players.bot.life, units:board("bot")},
    player:{life:state.players.player.life, units:board("player")},
    options:state.decision.map(({land,spell}, id) => {
      const card = deck.hand[spell.index];
      const [power,health] = /^\d+\/\d+$/.test(card.stats) ? card.stats.split("/").map(Number) : [null,null];
      return {id, land:land?.color ?? null, cost:spell.cost.length, power, health, ...attributes(card)};
    })
  };
}

// A decision belongs to exactly one turn. Restarting, skipping or replacing it
// aborts the request and ignores any late result, even if the transport ignores abort.
export function createAdvisor(getState, setState, choose = choosePlan, timeout = 12000) {
  let active;
  function cancel() {
    if (!active) return;
    clearTimeout(active.timer);
    active.controller.abort();
    active = null;
  }
  function synchronize() {
    const state = getState();
    if (active && state.decision === active.decision) return;
    cancel();
    if (state.phase !== "BOT_THINKING" || !state.decision) return;
    const task = {decision:state.decision, controller:new AbortController()};
    active = task;
    function finish(id) {
      if (active !== task || getState().decision !== task.decision) return;
      cancel();
      setState(completeDecision(getState(), id));
    }
    task.timer = setTimeout(() => finish(null), timeout);
    Promise.resolve().then(() => choose(decisionSnapshot(state),task.controller.signal))
      .then(finish, () => finish(null));
  }
  return synchronize;
}
