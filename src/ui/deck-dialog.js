import { mountBotSettings } from "./bot-settings.js";
import { parseDeck } from "../decks/parse.js";
import { loadCatalog } from "../services/catalog.js";

export function mountDeckDialog(onStart) {
  const dialog = document.createElement("dialog");
  dialog.id = "decks";
  dialog.innerHTML = `
    <form autocomplete="off">
      <header><h2>Decktest</h2><button type="button" id="cancel-decks">Schließen</button></header>
      <p>Listen bleiben in diesem Tab. Leere Seiten verwenden die Demo. Ein neuer Test setzt den Tisch zurück.</p>
      <div class="deck-lists"></div>
      <label><input id="practice" type="checkbox" checked> Bot-Training · nach deinem Zug ziehen, ein Standardland und bis zu eine Kreatur spielen</label>
      <p><label><input id="sparring" type="checkbox"> Kampftraining mit Bot · Ein Blocker pro Angreifer, nur feste Kampfwerte. Eile, Wachsamkeit und Verteidiger werden vereinfacht berücksichtigt.</label></p>
      <p id="deck-status" role="status">Lokaler Katalog wird geladen …</p>
      <button type="submit" disabled>Neuen Decktest starten</button>
    </form>`;
  document.body.append(dialog);
  const form = dialog.querySelector("form");
  const submit = form.querySelector("[type=submit]");
  const status = form.querySelector("#deck-status");
  form.querySelector("#practice").onchange = event => {
    form.querySelector("#sparring").disabled = !event.target.checked;
  };
  const settings = mountBotSettings(form);
  const drafts = {};
  let catalog;
  function validate() {
    submit.disabled = true;
    if (!catalog) return;
    let count = 0, valid = true;
    for (const [side, field] of Object.entries(drafts)) {
      field.deck = null;
      if (field.loading || field.error) {
        field.info.textContent = field.error || "Lese Datei …";
        valid = false;
        continue;
      }
      const text = field.input.value.trim();
      if (!text) {
        field.info.textContent = "Demo";
        continue;
      }
      count++;
      const deck = parseDeck(text, catalog);
      if (deck.errors.length) {
        valid = false;
        field.info.textContent = deck.errors.slice(0,4).join(" · ");
        continue;
      }
      field.deck = deck;
      field.info.textContent = deck.size + " Karten · " + deck.entries.length + " Namen · " +
        deck.sideboard + " im Sideboard (ausgelassen)";
    }
    submit.disabled = !count || !valid;
  }
  for (const [side,title] of [["player","Dein physisches Deck"],["bot","Bot-Deck"]]) {
    const column = document.createElement("section");
    column.innerHTML = `
      <label for="list-${side}">${title}</label>
      <textarea id="list-${side}" spellcheck="false" maxlength="100000" placeholder="Anzahl und Kartenname je Zeile"></textarea>
      <input type="file" accept=".txt,.dek,text/plain" aria-label="${title} aus Textdatei">
      <p role="status"></p>`;
    form.querySelector(".deck-lists").append(column);
    const input = column.querySelector("textarea");
    const file = column.querySelector("input");
    const field = drafts[side] = {input, info: column.querySelector("p")};
    input.oninput = () => { field.error = ""; validate(); };
    file.onchange = async () => {
      const selected = file.files[0];
      if (!selected) return;
      field.loading = input.disabled = file.disabled = true;
      field.error = "";
      validate();
      try {
        if (selected.size > 100000) throw Error();
        input.value = await selected.text();
      } catch {
        field.error = "Textdatei bis 100 kB wählen.";
      } finally {
        file.value = "";
        field.loading = input.disabled = file.disabled = false;
        validate();
      }
    };
  }
  form.onsubmit = event => {
    event.preventDefault();
    validate();
    if (submit.disabled) return;
    dialog.close();
    onStart({ ...settings(), player:drafts.player.deck, bot:drafts.bot.deck, sparring:form.querySelector("#sparring").checked, practice:form.querySelector("#practice").checked });
  };
  form.querySelector("#cancel-decks").onclick = () => dialog.close();
  return async () => {
    dialog.showModal();
    try {
      catalog = await loadCatalog();
      status.textContent = "Sieben Startkarten · Keine Formatprüfung · Ohne Training zieht der Bot per Klick";
      validate();
    } catch { status.textContent = "Bitte npm run cards ausführen und neu laden."; }
  };
}
