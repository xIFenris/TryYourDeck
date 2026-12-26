import { createInitialGameState } from "./game/state.js";
import { renderGame } from "./ui/render.js";
import { bindEvents } from "./ui/events.js";

export function startApp() {
  let state = createInitialGameState();
  const setState = nextState => {
    state = nextState;
    renderGame(state);
    bindEvents(() => state, setState);
  };
  renderGame(state);
  bindEvents(() => state, setState);
}
