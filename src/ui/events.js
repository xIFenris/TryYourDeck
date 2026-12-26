import { bindGuided } from "./guided-panel.js";
import { bindBotResponse } from "./bot-field.js";
import { drawForBot } from "../decks/session.js";
import { changeLife, endTurn } from "../game/actions.js";


export function bindEvents(getState, setState, openDecks, restart) {
  bindBotResponse(getState, setState);
  bindGuided(getState(), setState);
  document.querySelectorAll("[data-life]").forEach(button => button.addEventListener("click", () => {
    setState(changeLife(getState(), button.dataset.life, Number(button.dataset.delta)));
  }));
  document.querySelector("#next-turn").addEventListener("click", () => setState(endTurn(getState())));
  document.querySelector("#open-decks").onclick = openDecks;
  document.querySelector("#reset").onclick = restart;
  document.querySelector("#bot-action").addEventListener("click", () => {
    const state = getState();
    if (state.botDeck) return setState(drawForBot(state));
    setState({ ...state, log: [{ turn: state.turn, message: "Bot action is not yet rule-engine driven." }, ...state.log] });
  });
  document.querySelector("#camera-help").addEventListener("click", () => document.querySelector("#lab").toggleAttribute("hidden"));
}
