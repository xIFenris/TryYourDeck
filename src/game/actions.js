import { canEndTurn } from "./guided-turn.js";
import { beginPracticeTurn } from "../bot/practice-turn.js";
export function changeLife(state, playerId, delta) {
  const player = state.players[playerId];
  if (!player || (state.guided && ["BOT_EMPTY","BOT_FINISHED"].includes(state.phase))) return state;
  if (state.guided && player.life + delta <= 0) {
    const message = playerId === "player" ? "Bot gewinnt den Test." : "Du gewinnst den Test.";
    return {...state, phase:"BOT_FINISHED", combat:null, decision:null, reaction:null,
      botDeck:{...state.botDeck,pending:null},
      players:{...state.players,[playerId]:{...player,life:player.life+delta}},
      log:[{turn:state.turn,message},...state.log]};
  }
  return {
    ...state,
    players: { ...state.players, [playerId]: { ...player, life: player.life + delta } },
    log: [{ turn: state.turn, message: `${player.name} life ${delta > 0 ? "+" : ""}${delta}` }, ...state.log]
  };
}
export function endTurn(state) {
  if (state.guided && !canEndTurn(state)) return state;
  if (state.botDeck?.practice) return beginPracticeTurn(state);
  const turn = state.turn + 1;
  return { ...state, turn, attackers: [], phase: "MAIN_PHASE", log: [{ turn, message: "You end your turn." }, ...state.log] };
}
export function resetGame() {
  return createInitialGameState();
}
import { createInitialGameState } from "./state.js";
