import { createAdvisor } from "./bot/advisor.js";
import { mountLab } from "./ui/table-lab.js";
import { mountDeckDialog } from "./ui/deck-dialog.js";
import { startDeckSession } from "./decks/session.js";
import { renderGame } from "./ui/render.js";
import { bindEvents } from "./ui/events.js";

export function startApp() {
  let decks = {};
  let state = startDeckSession(decks);
  const openDecks = mountDeckDialog(next => {
    decks = next;
    document.querySelector("#lab").hidden=!!next.virtual;
    restart();
  });
  const restart = () => setState(startDeckSession(decks));
  const setState = nextState => {
    state = nextState;
    renderGame(state);
    bindEvents(() => state, setState, openDecks, restart);
    refreshLab();
    synchronize();
  };
  renderGame(state);
  bindEvents(() => state, setState, openDecks, restart);
  const synchronize = createAdvisor(() => state, setState);
  const refreshLab = mountLab(() => state, setState);
}
