import { checkModel, model } from "../services/ollama.js";

export function mountBotSettings(form) {
  const section = document.createElement("fieldset");
  section.id = "bot-options";
  section.innerHTML = `
    <legend>Kreaturenwahl</legend>
    <label>Spielstil <select id="style">
      <option value="classic">Klassisch · höchste Kosten</option>
      <option value="aggro">Aggro · Angriff</option>
      <option value="control">Control · Verteidigung</option>
      <option value="midrange">Midrange · ausgewogen</option>
    </select></label>
    <label><input id="advisor" type="checkbox" autocomplete="off"> Qwen lokal hinzuschalten</label>
    <p>Optional über Ollama auf diesem PC. Nur Kampfwerte, Lebenspunkte und Zugoptionen. Die Standardstrategie funktioniert ohne Modell.</p>
    <button type="button" id="check-model">Verbindung prüfen</button>
    <span role="status" id="model-status"></span>`;
  form.querySelector("#deck-status").before(section);
  const advisor = section.querySelector("#advisor");
  const check = section.querySelector("#check-model");
  const status = section.querySelector("#model-status");
  const practice = form.querySelector("#practice");
  section.disabled = !practice.checked;
  practice.addEventListener("change", () => { section.disabled = !practice.checked; });
  let revision = 0;
  async function probe() {
    const id = ++revision;
    check.disabled = true;
    status.textContent = "Prüfe Ollama …";
    try {
      const installed = await checkModel();
      if (id === revision) status.textContent = installed ? model + " verfügbar" : model + " fehlt";
    } catch {
      if (id === revision) status.textContent = "Ollama nicht erreichbar. Standardstrategie verfügbar.";
    } finally {
      if (id === revision) check.disabled = false;
    }
  }
  advisor.onchange = () => {
    if (advisor.checked) return probe();
    revision++;
    check.disabled = false;
    status.textContent = "";
  };
  check.onclick = probe;
  return () => ({
    style:section.querySelector("#style").value,
    advisor:practice.checked && advisor.checked
  });
}
