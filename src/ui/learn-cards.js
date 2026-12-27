import { flattenCard } from "../camera/card-crop.js";

// Freeze just the detected cards so names can be assigned without a live camera.
export function mountLearning(panel,save) {
  const button=panel.querySelector("#learn-cards");
  const dialog=document.createElement("dialog");
  dialog.id="learn-dialog";
  dialog.innerHTML=`
    <form autocomplete="off">
      <h2>Feldkarten einlernen</h2>
      <p>Wähle die passenden Decknamen. Leere Felder werden übersprungen.
        Eine neue Aufnahme ersetzt das bisherige Bild desselben Namens.</p>
      <div class="samples"></div>
      <p role="status"></p>
      <button type="button" id="cancel-learning">Abbrechen</button>
      <button type="submit" disabled>Für diese Partie übernehmen</button>
    </form>`;
  panel.append(dialog);
  const rows=dialog.querySelector(".samples");
  const message=dialog.querySelector("[role=status]");
  const submit=dialog.querySelector("[type=submit]");
  let requested=false, samples=[];
  button.onclick=()=>{ if (!button.disabled) requested=true; };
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
    submit.disabled=!chosen.length || repeated;
    message.textContent=repeated ? "Wähle pro Kartenname nur eine Aufnahme." :
      chosen.length+" von "+samples.length+" zugeordnet · anschließend optional auf PC speichern";
    return chosen;
  }
  dialog.querySelector("form").onsubmit=event=>{
    event.preventDefault();
    const chosen=selection();
    if (submit.disabled) return;
    const error=save(chosen);
    if (error) message.textContent=error;
    else close();
  };
  function capture(cards,source,preview,names) {
    if (dialog.open) return true;
    const field=cards.filter(card=>card.zone==="field");
    button.disabled=!names?.length || !field.length || field.length>12;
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
      const label=document.createElement("label");
      label.append(crop,"Karte "+(i+1),input);
      rows.append(label);
      samples.push({crop,input});
    }
    selection();
    dialog.showModal();
    samples[0].input.focus();
    return true;
  }
  return {capture,close};
}
