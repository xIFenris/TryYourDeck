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
      <button type="button" id="precons">Scions &amp; Spellcraft gegen Counter Blitz laden</button>
      <p id="preset-info" role="status">Lädt zwei öffentliche Listen von MTGJSON. Je 99 Karten plus Commander. Vereinfachtes Training.</p>
      <div class="deck-lists"></div>
      <p><label><input id="guided" type="checkbox"> Geführte Partie · beide Listen nötig · Kampf und mehrere Kreaturen pro Zug</label>
      <select id="first" disabled aria-label="Startspieler"><option value="player">Du beginnst</option><option value="bot">Bot beginnt</option></select></p>
      <p><label><input id="virtual" type="checkbox"> Virtuell spielen · Hand und Bibliothek am PC, ohne Kamera</label></p>
      <label><input id="practice" type="checkbox" checked> Bot-Training · nach deinem Zug ziehen, ein Standardland und bis zu eine Kreatur spielen</label>
      <p><label><input id="sparring" type="checkbox"> Kampftraining mit Bot · Mehrere Blocker pro Angreifer, nur feste Kampfwerte. Flugfähigkeit, Reichweite, Eile, Wachsamkeit und Verteidiger werden vereinfacht berücksichtigt.</label></p>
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
  const guided = form.querySelector("#guided");
  const virtual=form.querySelector("#virtual");
  virtual.onchange=()=>{ if (virtual.checked && !guided.checked) guided.click(); };
  const first = form.querySelector("#first");
  const practice = form.querySelector("#practice");
  const sparring = form.querySelector("#sparring");
  let previous;
  guided.onchange = () => {
    if (guided.checked) previous = [practice.checked, sparring.checked];
    [practice.checked, sparring.checked] = guided.checked ? [true,true] : previous;
    practice.dispatchEvent(new Event("change"));
    if (!guided.checked) virtual.checked=false;
    first.disabled = !guided.checked;
    practice.disabled = guided.checked;
    sparring.disabled = guided.checked || !practice.checked;
    validate();
  };
  const drafts = {};
  const presets = form.querySelector("#precons");
  const info = form.querySelector("#preset-info");
  let catalog,loading=false;
  presets.onclick = async () => {
    if (loading) return;
    loading = presets.disabled = submit.disabled = true;
    const before = Object.values(drafts).map(f=>f.input.value);
    info.textContent = "Lade Decks von MTGJSON …";
    try {
      const response = await fetch("/precons.json",{cache:"no-store"});
      if (!response.ok) throw Error();
      const decks = await response.json();
      const fields = Object.values(drafts);
      if (!dialog.open || fields.some((f,i)=>f.input.value!==before[i] || f.loading)) throw Error();
      fields.forEach((f,i)=>{
        f.preset=decks[i];
        f.error="";
        f.input.value=f.preset.entries.map(e=>e.count+" "+e.card.name).join("\n");
      });
      if (!guided.checked) guided.click();
      guided.disabled=true;
      form.querySelector("#style").value="midrange";
      info.textContent="Commander separat · 40 Leben · Sonderländer vereinfacht. Bearbeiten einer Liste löst die Vorlage dieser Seite.";
    } catch { info.textContent="Vorlagen nicht geladen. Verbindung prüfen oder eigene Listen einfügen."; }
    finally { loading=presets.disabled=false; validate(); }
  };
  function validate() {
    submit.disabled = true;
    if (loading) return;
    guided.disabled=Object.values(drafts).some(f=>!!f.preset);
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
      if (field.preset) {
        field.deck=field.preset;
        field.info.textContent="99 Karten + "+field.deck.commander.name;
        continue;
      }
      if (!catalog) { valid=false; continue; }
      const deck = parseDeck(text, catalog);
      if (deck.errors.length) {
        valid = false;
        field.info.textContent = deck.errors.slice(0,4).join(" · ");
        continue;
      }
      field.deck = deck;
      field.info.textContent = deck.size + " Karten · " + deck.entries.length + " Namen · " +
        deck.sideboard + " im Sideboard (ausgelassen)";
      if (guided.checked && side === "bot") {
        const answers = deck.entries.reduce((n,{card,count})=>n+(card.counterCreature ? count : 0),0);
        field.info.textContent += " · Erkannte Gegenzauber im Hauptdeck " + answers;
        const spells = deck.entries.reduce((n,{card,count})=>n+(card.effect ? count : 0),0);
        field.info.textContent += " · Gezielte Zauber " + spells;
        if (!answers && !spells) field.info.textContent += " · Bei altem Katalog npm run cards erneut ausführen.";
      }
    }
    submit.disabled = !count || !valid || (guided.checked && count !== 2);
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
    input.oninput = () => { field.preset=null; field.error = ""; validate(); };
    file.onchange = async () => {
      const selected = file.files[0];
      if (!selected) return;
      field.preset=null;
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
    onStart({ ...settings(), virtual:virtual.checked, guided:guided.checked, first:first.value, player:drafts.player.deck, bot:drafts.bot.deck, sparring:form.querySelector("#sparring").checked, practice:form.querySelector("#practice").checked });
  };
  form.querySelector("#cancel-decks").onclick = () => dialog.close();
  return async () => {
    dialog.showModal();
    try {
      catalog = await loadCatalog();
      status.textContent = "Sieben Startkarten · Keine Formatprüfung · Ohne Training zieht der Bot per Klick";
      validate();
    } catch { status.textContent = "Eigene Listen benötigen npm run cards. Die Vorlagen funktionieren auch ohne Katalog."; }
  };
}
