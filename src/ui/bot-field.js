import { resolveResponse } from "../game/guided-response.js";
import { mountCombat } from "./combat-panel.js";
import { resolvePracticeTurn, completeDecision } from "../bot/practice-turn.js";

export function renderBotField(deck, phase) {
  if (!deck?.practice) return;
  for (const [selector, cards] of [[".op-creatures",deck.field], [".op-lands",deck.lands]]) {
    const row = document.querySelector(selector);
    row.classList.add("practice-row");
    for (const item of cards) {
      const card = item.card ?? item;
      const label = document.createElement("span");
      label.className = item.color ? "resource" : "bot-creature";
      if (item.tapped) label.classList.add("spent");
      label.textContent = item.color ? card.name + (item.tapped ? " ↷" : "") : card.name + " " + card.stats;
      label.title = [card.name, card.type, card.mana, card.stats].join(" · ");
      row.append(label);
    }
    row.scrollLeft = row.scrollWidth;
  }
  document.querySelector(".op-grave .mini-pile").textContent = deck.graveyard.length;
  const indicator = document.querySelector(".stack-label");
  indicator.textContent = deck.pending ? "Reaktion möglich" : "Bot-Training";
  document.querySelector("#bot-action").hidden = true;
  const button = document.querySelector("#next-turn");
  button.disabled = phase.startsWith("BOT_");
  if (phase === "BOT_THINKING") {
    const waiting = document.createElement("section");
    waiting.id = "bot-response";
    waiting.innerHTML = `<strong role="status">Qwen vergleicht Zugoptionen …</strong>
      <p>Nach spätestens 12 Sekunden übernimmt die Standardstrategie.</p>
      <button id="skip-model">Sofort ohne Qwen weiterspielen</button>`;
    document.querySelector(".arena").append(waiting);
  }
  if (deck.pending) {
    const response = document.createElement("section");
    response.id = "bot-response";
    response.innerHTML = `<small>BOT · KREATUR</small><strong></strong><p>Reaktionen am Tisch selbst abwickeln. Dann Ergebnis wählen.</p>
      <button id="resolve">Verrechnen · R</button> <button id="counter">Neutralisiert</button>`;
    response.querySelector("strong").textContent = [deck.pending.name,deck.pending.mana,deck.pending.stats].filter(Boolean).join(" · ");
    document.querySelector(".arena").append(response);
  }
}

export function bindBotResponse(getState, setState) {
  const state = getState();
  if (state.phase === "BOT_RESPONSE" && state.botDeck.target) {
    const {pending,target} = state.botDeck;
    const panel = document.querySelector("#bot-response");
    panel.querySelector("small").textContent = "BOT · ZAUBER";
    const unit = state.creatures.find(item=>item.id === target.id);
    const label = target.player ? "Du" : "Nr. " + target.id + " · " + unit.identity.name;
    const result = pending.effect.destroy ? "Zerstören" : pending.effect.damage + " Schaden";
    panel.querySelector("p").textContent = label + " · " + result +
      (target.player ? " · Leben " + state.players.player.life + " → " +
        (state.players.player.life - pending.effect.damage) : " · Bei Verrechnung ablegen");
  }
  if (getState().phase === "BOT_REACTION") {
    const {answer,creature} = getState().reaction;
    const panel = document.createElement("section");
    panel.id = "bot-response";
    panel.innerHTML = `<small>BOT · GEGENZAUBER</small><strong></strong><p></p>
      <button id="resolve">Kreatur ablegen · R</button>
      <button id="counter">Gegenzauber manuell gestoppt</button>`;
    panel.querySelector("strong").textContent = answer.name + " " + answer.mana;
    panel.querySelector("p").textContent = "Ziel · " + creature.identity.name +
      ". Eigene Reaktionen jetzt am Tisch abwickeln.";
    panel.querySelector("#resolve").onclick = () => setState(resolveResponse(getState()));
    panel.querySelector("#counter").onclick = () => setState(resolveResponse(getState(),true));
    document.querySelector(".arena").append(panel);
    return;
  }
  if (getState().phase === "BOT_THINKING") {
    document.querySelector("#skip-model").onclick = () => setState(completeDecision(getState(), null));
    return;
  }
  if (getState().phase === "BOT_BLOCKS") return mountCombat(getState(), setState);
  const resolve = document.querySelector("#resolve");
  if (!resolve) return;
  resolve.onclick = () => setState(resolvePracticeTurn(getState()));
  document.querySelector("#counter").onclick = () => setState(resolvePracticeTurn(getState(),true));
}
