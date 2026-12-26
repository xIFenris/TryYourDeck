import { endTurn } from "./actions.js";

// Each slot represents one of the player's demo creatures. No card identity inferred.
export function applyTableAction(state, { intent, targetId, identity, picture }) {
  if (state.phase === "BOT_EMPTY" || state.phase === "BOT_RESPONSE") return state;
  const player = state.players.player;
  const card = state.creatures.find(item => item.id === targetId);
  const selected = state.attackers.includes(targetId);
  const update = (patch, message) => ({
    ...state, ...patch, log: [{ turn: state.turn, message }, ...state.log]
  });
  const counts = patch => ({ players: { ...state.players, player: { ...player, ...patch } } });
  switch (intent) {
    case "SET_PICTURE":
      if (!card || typeof picture !== "string" || !picture.startsWith("data:image/jpeg;base64,")) return state;
      return update({
        creatures: state.creatures.map(item => item === card ? { ...item, picture } : item)
      }, "Kartenbild für Nr. " + targetId + " übernommen");
    case "IDENTIFY_CARD":
      if (!card || selected || !identity?.creature) return state;
      if (picture !== undefined && (typeof picture !== "string" || !picture.startsWith("data:image/jpeg;base64,"))) return state;
      return update({
        creatures: state.creatures.map(item => item === card ? { ...item, identity, picture: picture ?? item.picture } : item)
      }, "Karte " + targetId + " zugeordnet");
    case "DRAW_CARD":
      if (!player.libraryCount) return state;
      return update(counts({ libraryCount: player.libraryCount - 1, handCount: player.handCount + 1 }), "Karte gezogen");
    case "PLAY_CARD": {
      if (!player.handCount || state.phase !== "MAIN_PHASE") return state;
      const id = state.creatures.length + 1;
      return update({
        ...counts({ handCount: player.handCount - 1 }),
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
      return update({ attackers: [...state.attackers, targetId] }, "Angreifer " + targetId + " ausgewählt");
    case "CONFIRM_ATTACK":
      if (state.phase !== "COMBAT" || !state.attackers.length) return state;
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
