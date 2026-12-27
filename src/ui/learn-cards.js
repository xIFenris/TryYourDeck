import { flattenCard } from "../camera/card-crop.js";

// Freeze just the detected cards so names can be assigned without a live camera.
export function mountLearning(panel,save) {
  const button=panel.querySelector("#learn-cards");
  const hint=panel.querySelector("#learn-hint");
  const result=panel.querySelector("#learn-result");
  const dialog=document.createElement("dialog");
  dialog.id="learn-dialog";
  dialog.innerHTML=`
    <form autocomplete="off">
      <header><h2>Aufnahmen zuordnen</h2><p role="status"></p></header>
      <p>Wähle die passenden Decknamen. Leere Felder werden übersprungen.
        Eine neue Aufnahme ersetzt das bisherige Bild desselben Namens.</p>
      <div class="samples"></div>
      <footer>
      <button type="button" id="cancel-learning">Abbrechen</button>
      <button type="submit" disabled>Für diese Partie übernehmen</button></footer>
    </form>`;
  panel.append(dialog);
  const rows=dialog.querySelector(".samples");
  const message=dialog.querySelector("[role=status]");
  const submit=dialog.querySelector("[type=submit]");
  let requested=false, samples=[];
  button.onclick=()=>{ if (!button.disabled) { requested=true; hint.textContent="Nehme Karten auf …"; } };
  function close() {
    requested=false;
    button.disabled=true;
    if (dialog.open) dialog.close();
    rows.replaceChildren();
    samples=[];
  }
  dialog.oncancel=event=>{event.preventDefault(); close();};
  dialog.querySelector("#cancel-learning").onclick=close;
  function selection() {
    const chosen=samples.filter(s=>s.input.value);
    const unique=new Set(chosen.map(s=>s.input.value));
    const repeated=chosen.length!==unique.size;
    for (const {input} of samples) {
      const duplicate=input.value && chosen.some(s=>s.input!==input && s.input.value===input.value);
      input.parentElement.dataset.state=duplicate?"duplicate":input.value?"done":"";
    }
    submit.disabled=!chosen.length || repeated;
    submit.textContent=chosen.length ? chosen.length+" übernehmen" : "Namen auswählen";
    message.textContent=repeated ? "Doppelter Name · eine der roten Karten überspringen." :
      chosen.length+" von "+samples.length+" zugeordnet · anschließend optional auf PC speichern";
    return chosen;
  }
  dialog.querySelector("form").onsubmit=event=>{
    event.preventDefault();
    const chosen=selection();
    if (submit.disabled) return;
    const error=save(chosen);
    if (error) message.textContent=error;
    else {
      close();
      panel.querySelector("#visual-settings").open=true;
      result.textContent="✓ "+chosen.length+" übernommen · jetzt im Tab verfügbar.";
      panel.querySelector("#save-references").scrollIntoView({block:"nearest"});
    }
  };
  function capture(cards,source,preview,names) {
    if (dialog.open) return true;
    const field=cards.filter(card=>card.zone==="field");
    button.disabled=!names?.length || !field.length || field.length>12;
    const text=!names?.length ? "Öffne zuerst Decks und starte einen Decktest." :
      field.length>12 ? "Zu viele Karten. Höchstens 12 gleichzeitig auflegen." :
      !field.length ? (cards.length ? "Karten außerhalb des Feldes. Ganzes Bild aktivieren." : "Karten mit Abstand auflegen. Keine Rahmen? Kontrast senken.") :
      field.length+" bereit · Rahmen prüfen und I drücken.";
    if (hint.textContent!==text) hint.textContent=text;
    if (!requested) return false;
    requested=false;
    if (button.disabled) return false;
    const frame=source();
    const options=[...names].sort((a,b)=>a.localeCompare(b,"de"));
    for (const [i,card] of field.entries()) {
      const crop=flattenCard(frame,preview,card);
      const input=document.createElement("select");
      input.add(new Option("Überspringen",""));
      for (const name of options) input.add(new Option(name,name));
      input.onchange=selection;
      const filter=document.createElement("input");
      filter.type="search";
      filter.placeholder="Name suchen …";
      filter.setAttribute("aria-label","Name für Karte "+(i+1)+" suchen");
      filter.oninput=()=>{
        input.value="";
        selection();
        const query=filter.value.trim().toLowerCase();
        for (const option of input.options) option.hidden=!!option.value && !option.value.toLowerCase().includes(query);
      };
      filter.onkeydown=event=>{
        if (event.key!=="Enter") return;
        event.preventDefault();
        const matches=[...input.options].filter(o=>o.value&&!o.hidden);
        if (matches.length===1) {
          input.value=matches[0].value;
          selection();
          (samples[i+1]?.filter || submit).focus();
        } else input.focus();
      };
      const label=document.createElement("article");
      input.setAttribute("aria-label","Karte "+(i+1));
      label.append("Karte "+(i+1),crop,filter,input);
      rows.append(label);
      samples.push({crop,input,filter});
    }
    selection();
    dialog.showModal();
    samples[0].filter.focus();
    return true;
  }
  return {capture,close};
}
