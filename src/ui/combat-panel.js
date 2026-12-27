import { canBlock } from "../bot/combat-strategy.js";
import { previewCombat, resolveCombat } from "../game/practice-combat.js";

function describe(unit) {
  return unit.name + " " + unit.power + "/" + unit.health +
    (unit.flying ? " · Flugfähigkeit" : unit.reach ? " · Reichweite" : "") +
    (unit.doubleStrike ? " · Doppelschlag" : "") + (unit.indestructible ? " · Unzerstörbar" : "") +
    (unit.firstStrike ? " · Erstschlag" : "") + (unit.trample ? " · Trampelschaden" : "") +
    (unit.deathtouch ? " · Todesberührung" : "") + (unit.lifelink ? " · Lebensverknüpfung" : "");
}

export function mountCombat(state, setState) {
  const panel = document.createElement("section");
  panel.id = "bot-response";
  panel.className = "combat-panel";
  const botAttacks = state.combat.side === "bot";
  panel.innerHTML = `
    <small></small><div class="pairings"></div>
    <p role="status"></p><button id="resolve">Schaden bestätigen · R</button>`;
  panel.querySelector("small").textContent = botAttacks ? "BOT GREIFT AN · BLOCKER WÄHLEN" : "DEIN ANGRIFF · BOT BLOCKT";
  const { attackers, defenders, blocks } = previewCombat(state);
  const fields = new Map();
  for (const attacker of attackers) {
    const row = document.createElement("label");
    row.textContent = (botAttacks ? "" : "Nr. " + attacker.id + " · ") + describe(attacker);
    if (botAttacks) {
      const field = document.createElement("select");
      field.add(new Option("Durchlassen",""));
      for (const unit of defenders) if (canBlock(attacker,unit)) field.add(new Option("Nr. " + unit.id + " · " + describe(unit),unit.id));
      fields.set(attacker.id,field);
      field.onchange = show;
      row.append(field);
    } else {
      const blocker = blocks.get(attacker.id);
      row.append(document.createTextNode(blocker ? " ← " + describe(blocker) : " → frei"));
    }
    panel.querySelector(".pairings").append(row);
  }
  const choices = () => [...fields].filter(([,field]) => field.value !== "").map(([i,field]) => [i, Number(field.value)]);
  function show() {
    const preview = previewCombat(state,choices());
    panel.querySelector("#resolve").disabled = !preview;
    let message = "Jede Kreatur kann nur einmal blocken.";
    if (preview) {
      const lost = [...preview.fallenAttackers,...preview.fallenDefenders].map(unit => unit.name);
      const life = state.players[preview.defending].life;
      const other = state.players[state.combat.side].life;
      message = (botAttacks ? "Dein Leben" : "Bot-Leben") + " · " + life + " → " + (life+preview.defenseGain-preview.damage);
      if (preview.attackGain) message += (botAttacks ? " · Bot-Leben " : " · Dein Leben ") +
        other + " → " + (other+preview.attackGain);
      if (lost.length) message += " · Friedhof: " + lost.join(", ");
    }
    panel.querySelector("p").textContent = message;
  }
  panel.querySelector("#resolve").onclick = () => setState(resolveCombat(state,choices()));
  show();
  document.querySelector(".arena").append(panel);
}
