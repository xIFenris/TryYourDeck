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
  panel.querySelector("small").textContent = botAttacks ? "BOT GREIFT AN · JE BLOCKER EIN ZIEL WÄHLEN" : "DEIN ANGRIFF · BOT BLOCKT";
  const { attackers, defenders, blocks } = previewCombat(state);
  const fields = new Map(), priority = new Map();
  const rows = panel.querySelector(".pairings");
  const label = unit => "Nr. " + unit.id + " · " + describe(unit);
  for (const attacker of attackers) {
    const row = document.createElement("div");
    row.textContent = label(attacker);
    rows.append(row);
    if (botAttacks) continue;
    const group = blocks.get(attacker.id) ?? [];
    if (!group.length) row.append(" → frei");
    if (group.length === 1) row.append(" ← " + label(group[0]));
    if (group.length < 2) continue;
    const order = group.map(card=>card.id);
    priority.set(attacker.id,order);
    const swap = document.createElement("button");
    swap.type = "button";
    function update() {
      swap.textContent = "Schaden zuerst · " + order.map(id=>label(group.find(c=>c.id===id))).join(" → ") + " ⇄";
    }
    swap.onclick = () => { order.push(order.shift()); update(); show(); };
    update();
    row.append(swap);
  }
  if (botAttacks) for (const unit of defenders) {
    const legal = attackers.filter(attacker=>canBlock(attacker,unit));
    if (!legal.length) continue;
    const row = document.createElement("label");
    row.textContent = label(unit);
    const field = document.createElement("select");
    field.add(new Option("Nicht blocken",""));
    for (const attacker of legal) field.add(new Option(label(attacker),attacker.id));
    fields.set(unit.id,field);
    field.onchange = show;
    row.append(field);
    rows.append(row);
  }
  const choices = () => [...fields].filter(([,field]) => field.value !== "").map(([i,field]) => [Number(field.value),i]);
  function show() {
    const preview = previewCombat(state,choices(),priority);
    panel.querySelector("#resolve").disabled = !preview;
    let message = "Jede Kreatur kann nur einmal blocken.";
    if (preview) {
      const lost = [...preview.fallenAttackers,...preview.fallenDefenders].map(unit => unit.name + " #" + unit.id);
      const life = state.players[preview.defending].life;
      const other = state.players[state.combat.side].life;
      message = (botAttacks ? "Dein Leben" : "Bot-Leben") + " · " + life + " → " + (life+preview.defenseGain-preview.damage);
      if (preview.attackGain) message += (botAttacks ? " · Bot-Leben " : " · Dein Leben ") +
        other + " → " + (other+preview.attackGain);
      if (lost.length) message += " · Friedhof: " + lost.join(", ");
    }
    panel.querySelector("p").textContent = message;
  }
  panel.querySelector("#resolve").onclick = () => setState(resolveCombat(state,choices(),priority));
  show();
  document.querySelector(".arena").append(panel);
}
