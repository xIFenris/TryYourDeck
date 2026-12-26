import { playInfo } from "../game/guided-turn.js";
import { loadCatalog } from "../services/catalog.js";
import { mountPicture } from "./card-picture.js";
import { attackNotes } from "../game/rules/attack-notes.js";

export function mountCardSearch(panel, getState, suggest, lookup) {
  const box = document.createElement("details");
  box.id = "card-search";
  box.innerHTML = `
    <summary>Kartengrafik und Name</summary>
    <p>Nach der Aufnahme das Kartenfoto lesen oder nur den Namen einrahmen. Bewegungen und Gesten pausieren hier.</p>
    <div><select aria-label="Kartensprache" id="language"><option value="eng">English</option><option value="deu">Deutsch</option></select>
    <button id="read-title">Namen lesen</button></div>
    <small id="catalog-state">Lokaler Katalog …</small>
    <form><input id="card-name" maxlength="100" required placeholder="Kartennamen prüfen oder eingeben" aria-label="Kartenname">
    <div id="matches"></div>
    <p>Nur die Online-Suche sendet den eingegebenen Namen an Scryfall.</p>
    <button id="lookup">Bei Scryfall suchen</button></form>
    <p role="status" id="result"></p>
    <button id="assign" hidden></button>`;
  const target = panel.querySelector("#target");
  target.parentElement.after(box);
  const picture = mountPicture(box, target, suggest);
  const el = id => box.querySelector("#" + id);
  const result = el("result");
  const input = el("card-name");
  const assign = el("assign");
  const language = el("language");
  let found, version = 0;

  let catalog;
  function showMatch(match) {
    found = match;
    const deck = getState().playerDeck;
    result.textContent = [match.name, match.type, match.mana, match.stats,
      deck && (deck.includes(match.name) ? "Im Deck" : "Nicht in der Liste"),
      match.creature || getState().guided ? "" : "Zuordnung nur für einseitige Kreaturen"].filter(Boolean).join(" · ");
    refresh();
  }

  function localMatches() {
    el("matches").replaceChildren();
    if (!catalog || !input.value.trim()) return;
    const matches = catalog.search(input.value);
    if (!matches.length) {
      result.textContent = "Kein lokaler Treffer. Namen korrigieren oder online suchen.";
    } else if (matches.length === 1) {
      showMatch(matches[0]);
    } else {
      result.textContent = "Bitte Karte auswählen.";
      for (const match of matches) {
        const choice = document.createElement("button");
        choice.type = "button";
        choice.textContent = match.name + " · " + match.type;
        choice.onclick = () => {
          version++;
          el("matches").replaceChildren();
          showMatch(match);
        };
        el("matches").append(choice);
      }
    }
  }

  loadCatalog().then(index => {
    catalog = index;
    el("catalog-state").textContent = index.count.toLocaleString("de-DE") + " Karten lokal";
    if (box.open && !found && !result.textContent) localMatches();
  }).catch(() => {
    el("catalog-state").textContent = "Offline-Katalog fehlt · npm run cards";
  });

  function reset() {
    el("matches").replaceChildren();
    version++;
    found = null;
    result.textContent = "";
    assign.hidden = true;
  }
  input.oninput = language.onchange = () => {
    reset();
    localMatches();
  };
  box.ontoggle = () => { reset(); if (box.open) localMatches(); };
  box.querySelector("form").onsubmit = async event => {
    event.preventDefault();
    reset();
    const id = version;
    result.textContent = "Suche läuft …";
    try {
      const match = await lookup(input.value, language.value);
      if (id !== version) return;
      showMatch(match);
    } catch (error) {
      if (id === version) result.textContent = error.name === "Error" ? error.message : "Verbindung zu Scryfall prüfen.";
    }
  };

  function refresh() {
    picture.refresh();
    const state = getState();
    const card = state.creatures.find(item => item.id === Number(target.value));
    const details = panel.querySelector("#identity");
    details.textContent = card?.identity
      ? [card.identity.name, card.identity.stats, ...attackNotes(card, state.turn)].filter(Boolean).join(" · ") : "";
    assign.disabled = false;
    if (state.guided) {
      assign.hidden = !found;
      if (!found) return;
      const index = state.playerDeck.indexOf(found.name);
      const error = index < 0 ? "Nicht im Deck" : playInfo(state,index).error;
      assign.disabled = !!error;
      assign.textContent = error || "Ausspielen";
      return;
    }
    assign.hidden = !found?.creature || !card || target.disabled;
    if (found?.creature && !card) result.textContent = found.name + " · Zuerst eine Kreatur mit P ausspielen und bestätigen.";
    assign.textContent = (el("draft").hidden ? "Nr. " : "Foto und Daten · Nr. ") + target.value + " zuordnen";
  }

  assign.onclick = () => {
    if (getState().guided && found) {
      suggest({intent:"PLAY_CARD", deckIndex:getState().playerDeck.indexOf(found.name),
        picture:el("draft").hidden ? undefined : el("draft").src,
        source:"lookup", confidence:.5, requiresConfirmation:true});
      box.open = false;
      return;
    }
    if (!found?.creature || target.disabled) return;
    suggest({ intent: "IDENTIFY_CARD", targetId: Number(target.value), identity: found,
      picture: el("draft").hidden ? undefined : el("draft").src,
      source: "lookup", confidence: .5, requiresConfirmation: true });
    box.open = false;
    assign.blur();
  };
  return {
    refresh, capture: picture.capture,
    async scan(source, whole = false) {
      reset();
      const id = version;
      el("read-title").disabled = true;
      result.textContent = "Lese lokal …";
      try {
        const { readTitle } = await import("../recognition/title-reader.js");
        const image = source();
        if (whole) await image.decode();
        const title = await readTitle(image, language.value, whole);
        if (id !== version) return;
        input.value = title;
        result.textContent = title ? "Bitte Namen vor der Suche prüfen." : "Kein Text erkannt.";
        if (title) localMatches();
      } catch {
        if (id === version) result.textContent = "Lesen fehlgeschlagen. Kamera prüfen oder Namen eingeben.";
      } finally {
        el("read-title").disabled = false;
      }
    }
  };
}
