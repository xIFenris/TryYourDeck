import { mountScanner } from "./visual-scanner.js";
import { paymentHint, playInfo } from "../game/guided-turn.js";
import { mountCardSearch } from "./card-search.js";
import { createCardLookup } from "../services/scryfall.js";
import { connectCamera } from "../camera/table-camera.js";
import { createInteractionDispatcher } from "../interaction/interaction-dispatcher.js";
import { createGestureCandidate } from "../interaction/gesture-recognizer.js";
import { mapPlaceholderCardMotion } from "../recognition/card-motion.js";
import { applyTableAction } from "../game/table-actions.js";

const shortcuts = {
  d: ["DECK_TO_HAND", "Ziehen"],
  p: ["HAND_TO_BATTLEFIELD", "Ausspielen"],
  t: ["ROTATE_ON_BATTLEFIELD", "Tappen"],
  u: ["ROTATE_BACK_ON_BATTLEFIELD", "Enttappen"],
  b: ["DOUBLE_TAP_TABLE", "2× klopfen · Kampf"],
  a: ["CARD_PULL_FORWARD", "Vorziehen · Angriff"],
  k: ["SINGLE_TAP_CONFIRM", "1× klopfen · Bestätigen"],
  w: ["HAND_SWEEP_OUT", "Wischen · Zugende"]
};
const simulate = name => createGestureCandidate(name) ?? mapPlaceholderCardMotion(name);
const labels = new Map(Object.values(shortcuts).map(([name, label]) => [simulate(name).intent, label]));

labels.set("ADD_COUNTER","+1/+1-Marke hinzufügen");
labels.set("REMOVE_COUNTER","+1/+1-Marke entfernen");

export function mountLab(getState, setState) {
  const panel = document.createElement("aside");
  panel.id = "lab";
  panel.innerHTML = `
    <h2>Tischkamera <small>TEST</small></h2>
    <button id="expand-camera">Großansicht · Tisch einrichten</button>
    <dialog id="studio" aria-label="Tisch einrichten">
      <header><h2>Tisch einrichten</h2><button id="finish-camera">Zurück zum Spiel</button></header>
    </dialog>
    <article id="workspace">
      <figure>
        <canvas hidden width="320" id="preview"></canvas>
        <p id="signal" role="status">Kamera aus</p>
        <div><button id="rotate-table">Drehen ↻ · 0°</button>
          <label><input id="mirror-table" type="checkbox"> Spiegeln</label></div>
        <label>Kontrast <input id="contrast" type="range" min="15" max="120" value="32"><output id="contrast-value">32</output></label>
      </figure>
      <aside>
      <strong class="step">1 · Kamera verbinden</strong>
    <select id="device" aria-label="Kamera"><option value="">Standardkamera</option></select>
    <div><button id="start">Start</button><button id="stop" disabled>Stopp</button>
    </div>
    <button id="phone">Handy per WLAN koppeln</button>
    <details id="ip-settings">
      <summary>IP Webcam direkt verbinden</summary>
      <p>Server am Handy starten. Nur im privaten WLAN verwenden. HTTP ist unverschlüsselt.</p>
      <label>Handy-Adresse
        <input id="ip-address" autocomplete="off" spellcheck="false" maxlength="80" placeholder="Handy-IP:8080">
      </label>
      <button id="ip-connect" type="button">IP Webcam verbinden</button>
    </details>
    <img hidden id="qr" alt="Mit dem Handy scannen" style="width:100%;margin-top:8px">
    <strong class="step">2 · Bereiche ausrichten</strong>
    <label>Optische Gesten · Test <input id="optical" type="checkbox"></label>
    <div><label><input type="checkbox" id="edit-field"> Bereiche anpassen</label></div>
    <fieldset id="zone-tools" hidden>
      <legend>Aktiver Bereich</legend>
      <select id="zone" aria-label="Bereich"><option value="field">Spielfeld</option><option value="deck">Deck</option><option value="hand">Hand</option><option value="gesture">Gesten</option></select>
      <p>Ecken einzeln ziehen oder die Fläche verschieben. Bei Überlappung gelten zuerst aktive Gesten, dann Deck, Hand und Feld.</p>
      <button id="reset-field">Bereich zurücksetzen</button>
      <button id="finish-zones">Fertig</button>
    </fieldset>
    <div><button id="save-zones">Layout merken</button><button id="forget-zones">Standardlayout</button></div>
    <p id="zone-info" role="status"></p>
    <strong class="step">3 · Matte einlernen</strong>
    <button id="calibrate" disabled>Leere Matte einlernen</button>
    <p id="mat-state">Räume die Matte vor der Aufnahme frei.</p>
    <strong class="step">4 · Karten zuordnen</strong>
    <label id="wide-label"><input id="wide-learning" type="checkbox"> Ganzes Bild zum Einlernen</label>
    <details id="visual-settings">
      <summary>Deckbilder erkennen</summary>
      <button id="learn-cards" disabled>I · Feldkarten einlernen</button>
      <p id="learn-hint">Erst Matte einlernen, dann 1–12 Karten auflegen.</p>
      <p id="learn-result" role="status"></p>
      <button id="forget-cards" disabled>Im Tab leeren</button>
      <fieldset id="reference-storage">
        <legend>Lokale Deckbilder</legend>
        <button id="save-references" disabled>Auf PC speichern</button>
        <button id="delete-references" disabled>Vom PC löschen</button>
        <p id="storage-info" role="status">Zuerst ein Deck laden.</p>
      </fieldset>
      <label><input id="visual-on" type="checkbox"> Bildvergleich aktiv</label>
      <label><input id="visual-model" type="checkbox"> CollectorVision lokal · optional</label>
      <label>Eigene Fotos · englischer Kartenname
        <input id="references" type="file" multiple accept="image/png,image/webp,image/jpeg">
      </label>
    </details>
    <p id="visual-info" role="status"></p><div id="visual-results"></div>
      </aside>
    </article>
    <button id="bind-cards" disabled>M · Feldkarten zuordnen</button>
    <p>Leere Matte einlernen. Mehrere Karten nebeneinander ins Feld legen und M drücken. Nummern von links nach rechts prüfen. Für Einzelkarten neu kalibrieren.</p>
    <p id="identity"></p>
    <label>Eigene Kreatur <select id="target"></select></label>
    <button id="remove-mark" aria-label="Marke entfernen">−</button>
    <span id="marks"></span>
    <button id="add-mark" aria-label="Marke hinzufügen">+</button>
    <section><strong role="status" id="proposal"></strong>
    <div><button id="accept">Enter · Ja</button><button id="reject">Esc · Nein</button>
    <button id="undo">Z · Zurück</button></div></section>
    <h3>Simulation ohne Kamera</h3>
    <div class="keys">${Object.entries(shortcuts).map(([key, [,label]]) =>
      `<button data-key="${key}"><b>${key.toUpperCase()}</b> ${label}</button>`).join("")}</div>
    <p>Im Gestenstreifen links kurz von unten ins Bild tippen und zurückziehen. Rechts von der Trennlinie bis zum Rand wischen. Enter bestätigt, Esc verwirft.</p>`;
  document.body.append(panel);
  const el = id => panel.querySelector("#" + id);
  const studio=el("studio"), workspace=el("workspace");
  el("expand-camera").onclick=()=>{
    el("card-search").open=false;
    studio.append(workspace);
    el("visual-settings").open=true;
    studio.showModal();
    el("wide-learning").checked=true;
    el("wide-learning").onchange();
  };
  el("finish-camera").onclick=()=>studio.close();
  studio.onclose=()=>{
    for (const id of ["edit-field","wide-learning"]) {
      el(id).checked=false;
      el(id).onchange();
    }
    studio.after(workspace);
  };
  studio.onkeydown=e=>{
    if (e.key.toLowerCase()==="i" && !e.repeat && !e.ctrlKey && !e.metaKey && !e.target.matches("input,select")) el("learn-cards").click();
  };
  const queue = createInteractionDispatcher();
  let undo, committed;

  function clear(message = "Bereit für eine Bewegung") {
    queue.clear();
    scanner.refresh();
    scanner.pictures();
    el("proposal").textContent = message;
    el("accept").disabled = el("reject").disabled = true;
    el("target").disabled = false;
    el("undo").disabled = !undo || committed !== getState();
    const selected = el("target").value;
    el("target").replaceChildren(...getState().creatures.map(({ id }) => new Option("Nr. " + id, id)));
    if (getState().creatures.some(c => c.id === Number(selected))) el("target").value = selected;
    highlight();
  }

  function highlight() {
    search.refresh();
    const card = getState().creatures[el("target").selectedIndex];
    const locked = !/^\d+\/[1-9]\d*$/.test(card?.identity?.stats) || getState().phase.startsWith("BOT_");
    el("marks").textContent = "+1/+1-Marken · " + (card?.counters ?? 0);
    el("add-mark").disabled = locked;
    el("remove-mark").disabled = locked || !card?.counters;
    document.querySelectorAll(".my-card").forEach((card, i) =>
      card.classList.toggle("tracked", !panel.hidden && i === el("target").selectedIndex));
  }

  function suggest(event) {
    if (getState().virtual || getState().phase.startsWith("BOT_") || queue.current() || panel.hidden || document.querySelector("#decks[open]")) return;
    if (getState().guided && event.intent === "PLAY_CARD") {
      const deckIndex = event.deckIndex ?? document.querySelector("#guided-card")?.selectedIndex;
      const {error} = playInfo(getState(),deckIndex);
      if (error) return clear(error);
      event = {...event,deckIndex,identity:getState().guided.pool[deckIndex].card};
    }
    const targeted = ["DECLARE_ATTACKER", "TAP_CARD", "UNTAP_CARD", "ADD_COUNTER", "REMOVE_COUNTER"].includes(event.intent);
    if (event.source === "camera" && event.intent === "CONFIRM_ATTACK" && !getState().attackers.length) return;
    if (targeted && event.targetId != null) {
      if (!getState().creatures.some(card => card.id === event.targetId)) return clear("Bitte Feld neu zuordnen.");
      el("target").value = event.targetId;
      highlight();
    }
    const targetId = targeted ? Number(el("target").value) : null;
    const candidate = { ...event, targetId: event.targetId ?? targetId };
    const label = event.identity && event.intent === "PLAY_CARD" ? event.identity.name + " · " + paymentHint(getState(),event.deckIndex) : event.picture && !event.identity ? "Foto → Nr. " + event.targetId : event.identity ? event.identity.name + " → Nr. " + event.targetId : labels.get(event.intent) + (targeted ? " · Nr. " + targetId : "");
    if (applyTableAction(getState(), candidate) === getState()) return clear(label + " – gerade nicht möglich");
    queue.receive(candidate);
    el("proposal").textContent = (event.source === "camera" ? "Kamera · " : (event.identity || event.picture) ? "Zuordnung · " : "Test · ") + label + "?";
    el("accept").disabled = el("reject").disabled = false;
    el("target").disabled = true;
  }

  function accept() {
    if (!queue.current()) return;
    undo = getState();
    committed = applyTableAction(undo, queue.current());
    setState(committed);
    if (committed.creatures.length > undo.creatures.length) {
      el("target").value = committed.creatures.at(-1).id;
      highlight();
    }
  }

  el("target").onchange = highlight;
  el("add-mark").onclick = () => suggest({intent:"ADD_COUNTER",requiresConfirmation:true});
  el("remove-mark").onclick = () => suggest({intent:"REMOVE_COUNTER",requiresConfirmation:true});
  el("accept").onclick = accept;
  el("reject").onclick = () => clear("Verworfen");
  el("undo").onclick = () => {
    if (undo && committed === getState()) {
      const previous = undo;
      undo = null;
      setState(previous);
    }
  };
  panel.querySelectorAll("[data-key]").forEach(button => {
    button.onclick = () => suggest(simulate(shortcuts[button.dataset.key][0]));
  });
  document.addEventListener("keydown", event => {
    if (document.querySelector("dialog[open]") || event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === "r" && !event.target.matches("input,textarea") && (!event.target.matches("select") || event.target.closest(".combat-panel"))) {
      return document.querySelector("#resolve")?.click();
    }
    if (!queue.current() && !event.target.matches("input, select, textarea") && getState().guided) {
      if (key === "n") return document.querySelector("#step")?.click();
      if (key === "l") return document.querySelector("#redraw")?.click();
    }
    if (panel.hidden || getState().virtual) return;
    if (event.target.closest("#card-search") && key !== "escape" && el("card-search").open) return;
    if (key === "escape") return clear("Verworfen");
    if (key === "enter" && queue.current()) {
      if (event.target === el("reject") || event.target === el("undo")) return;
      event.preventDefault();
      return accept();
    }
    if (event.target.matches("input, textarea")) return;
    if (key === "+" || key === "-") {
      event.preventDefault();
      return el(key === "+" ? "add-mark" : "remove-mark").click();
    }
    if (event.target.matches("select")) return;
    if (key === "i" && !queue.current()) return el("learn-cards").click();
    if (/^[1-9]$/.test(key) && !queue.current()) return scanner.choose(Number(key)-1);
    if (key === "v") return scanner.first();
    if (key === "m") return el("bind-cards").click();
    if (key === "z") return el("undo").click();
    if (Object.hasOwn(shortcuts, key)) suggest(simulate(shortcuts[key][0]));
  });
  const search = mountCardSearch(panel, getState, suggest, createCardLookup());
  const scanner = mountScanner(panel,getState,suggest);
  const stop = connectCamera(panel, suggest, search, clear, scanner);
  new MutationObserver(() => {
    if (panel.hidden) { studio.close(); stop(); }
    clear();
  }).observe(panel, { attributes: true, attributeFilter: ["hidden"] });
  clear();
  return clear;
}
