import { nextStep, playPhysical } from "./guided-turn.js";
import { publicUnits, startPlayerCombat } from "./practice-combat.js";
import { endTurn } from "./actions.js";

// Each slot represents one of the player's demo creatures. No card identity inferred.
export function applyTableAction(state, { intent, targetId, identity, picture, deckIndex }) {
  if (state.phase.startsWith("BOT_")) return state;
  if (state.guided) {
    if (state.phase === "OPENING") return state;
    if (intent === "DRAW_CARD") return state.phase === "DRAW" ? nextStep(state) : state;
    if (intent === "PLAY_CARD") return playPhysical(state,deckIndex,picture);
    if (intent === "IDENTIFY_CARD") return state;
  }
  const player = state.players.player;
  const card = state.creatures.find(item => item.id === targetId);
  const selected = state.attackers.includes(targetId);
  const update = (patch, message) => ({
    ...state, ...patch, log: [{ turn: state.turn, message }, ...state.log]
  });
  const counts = patch => ({ players: { ...state.players, player: { ...player, ...patch } } });
  switch (intent) {
    case "ADD_COUNTER":
    case "REMOVE_COUNTER": {
      const printed = card?.printedStats ?? card?.identity?.stats;
      if (!/^\d+\/[1-9]\d*$/.test(printed)) return state;
      const counters = (card.counters ?? 0) + (intent === "ADD_COUNTER" ? 1 : -1);
      if (counters < 0) return state;
      // Only the battlefield copy changes. Catalog and other copies stay pristine.
      const stats = printed.split("/").map(n=>Number(n)+counters).join("/");
      const changed = {...card,printedStats:printed,counters,identity:{...card.identity,stats}};
      return update({creatures:state.creatures.map(item=>item === card ? changed : item)},
        "Nr. " + targetId + " · +1/+1-Marken " + counters + " · " + stats);
    }
    case "SET_PICTURE":
      if (!card || typeof picture !== "string" || !picture.startsWith("data:image/jpeg;base64,")) return state;
      return update({
        creatures: state.creatures.map(item => item === card ? { ...item, picture } : item)
      }, "Kartenbild für Nr. " + targetId + " übernommen");
    case "IDENTIFY_CARD":
      if (!card || selected || !identity?.creature) return state;
      if (picture !== undefined && (typeof picture !== "string" || !picture.startsWith("data:image/jpeg;base64,"))) return state;
      return update({
        creatures: state.creatures.map(item => item === card ? { ...item, identity, counters:0, printedStats:identity.stats, picture: picture ?? item.picture } : item)
      }, "Karte " + targetId + " zugeordnet");
    case "DRAW_CARD":
      if (!player.libraryCount) return state;
      return update(counts({ libraryCount: player.libraryCount - 1, handCount: player.handCount + 1 }), "Karte gezogen");
    case "PLAY_CARD": {
      if (!player.handCount || state.phase !== "MAIN_PHASE") return state;
      const id = state.nextCreatureId ?? ((state.creatures.at(-1)?.id ?? 0) + 1);
      return update({
        ...counts({ handCount: player.handCount - 1 }), nextCreatureId:id+1,
        creatures: [...state.creatures, { id, tapped: false, entered: state.turn }]
      }, "Demo-Kreatur " + id + " ausgespielt");
    }
    case "TAP_CARD":
    case "UNTAP_CARD": {
      const tapped = intent === "TAP_CARD";
      if (!card || card.tapped === tapped || selected) return state;
      return update({
        creatures: state.creatures.map(item => item === card ? { ...item, tapped } : item)
      }, "Kreatur " + targetId + (tapped ? " getappt" : " enttappt"));
    }
    case "ENTER_BATTLE":
      if (state.phase !== "MAIN_PHASE") return state;
      return update({ phase: "COMBAT" }, "Kampfphase begonnen");
    case "DECLARE_ATTACKER":
      if (state.phase !== "COMBAT" || !card || card.tapped || selected) return state;
      if (state.botDeck?.sparring && !publicUnits(state,"player").some(unit =>
        unit.id === targetId && !unit.sick && !unit.defender)) return state;
      return update({ attackers: [...state.attackers, targetId] }, "Angreifer " + targetId + " ausgewählt");
    case "CONFIRM_ATTACK":
      if (state.phase !== "COMBAT" || !state.attackers.length) return state;
      if (state.botDeck?.sparring) return startPlayerCombat(state);
      return update({
        creatures: state.creatures.map(item => state.attackers.includes(item.id) && !item.identity?.vigilance ? { ...item, tapped: true } : item),
        attackers: [], phase: "ATTACKING"
      }, "Angriff bestätigt · " + state.attackers.join(", "));
    case "END_TURN":
      return endTurn(state);
    default:
      return state;
  }
}
