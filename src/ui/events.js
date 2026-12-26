import { changeLife, endTurn, resetGame } from "../game/actions.js";
import { renderGame } from "./render.js";

export function bindEvents(getState, setState) {
  document.querySelectorAll("[data-life]").forEach(button => button.addEventListener("click", () => {
    setState(changeLife(getState(), button.dataset.life, Number(button.dataset.delta)));
  }));
  document.querySelector("#next-turn").addEventListener("click", () => setState(endTurn(getState())));
  document.querySelector("#reset").addEventListener("click", () => setState(resetGame()));
  document.querySelector("#bot-action").addEventListener("click", () => {
    const state = getState();
    setState({ ...state, log: [{ turn: state.turn, message: "Bot action is not yet rule-engine driven." }, ...state.log] });
  });
  document.querySelector("#camera-help").addEventListener("click", () => document.querySelector("#setup-note").classList.toggle("hidden"));
}
