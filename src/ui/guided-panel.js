import { showHand } from "./virtual-hand.js";
import { canEndTurn, paymentHint, canPlay, nextStep, openingChoice, playInfo } from "../game/guided-turn.js";
import { applyTableAction } from "../game/table-actions.js";

const steps = {
  OPENING:["Starthand","Behalten"], READY:["Zugbeginn","Enttappt"], DRAW:["Ziehen","Gezogen"],
  MAIN_PHASE:["Hauptphase","Zum Kampf"], COMBAT:["Kampf","Ohne Angriff"],
  SECOND_MAIN:["Zweite Hauptphase","Zur Endphase"], END_PHASE:["Endphase","Zum Bot"]
};

export function bindGuided(state, setState) {
  const guide = state.guided;
  if (!guide) return;
  const panel = document.createElement("section");
  panel.id = "guided-controls";
  document.querySelector(".arena").before(panel);
  function add(tag, text, id) {
    const node = document.createElement(tag);
    if (id) node.id = id;
    node.textContent = text;
    panel.append(node);
    return node;
  }
  const {lands, redraws, botRedraws} = guide;
  document.querySelector(".my-lands").classList.add("practice-row");
  document.querySelector(".my-lands").replaceChildren(...lands.map(({color,tapped},i) => {
    const label = document.createElement("span");
    label.className = "resource" + (tapped ? " spent" : "");
    label.textContent = (i+1) + " · " + color + (tapped ? " ↷" : "");
    return label;
  }));
  document.querySelector(".mana").textContent = lands.filter(l=>!l.tapped).length + "/" + lands.length + " frei";
  if (!state.turn) document.querySelector("#turn").textContent = "Bot beginnt";
  const [title,action] = steps[state.phase] ?? ["Bot",null];
  const finished = ["BOT_EMPTY","BOT_FINISHED"].includes(state.phase);
  const phase = state.reaction ? "Gegenzauber" : finished ? "Partie beendet" : state.combat ? "Blocken" : title;
  document.querySelector("#phase").textContent = phase;
  add("strong",phase);
  if (state.commanders) {
    const leader=guide.pool.find(e=>e.commander && e.count);
    const available=[leader?.card.name,state.botDeck.commander?.name].filter(Boolean);
    if (available.length) add("span","Kommando · "+available.join(" · "));
  }
  document.querySelector("#next-turn").disabled = !canEndTurn(state);
  if (state.virtual) showHand(state,setState,add);
  if (finished) {
    add("span",state.log[0].message);
    return;
  }
  if (!action) return;
  if (state.phase === "OPENING") {
    add("span",(guide.first === "bot" ? "Bot beginnt" : "Du beginnst") + " · Bot-Mulligans " + botRedraws +
      (state.virtual?"":" · Mischen, 7 ziehen") + (redraws ? " · Beim Behalten " + redraws + " unter die Bibliothek legen" : ""));
    const redraw = add("button","L · Mulligan","redraw");
    redraw.disabled = redraws >= 7;
    redraw.onclick = () => setState(openingChoice(state,true));
  }
  if (state.phase === "DRAW" && !state.players.player.libraryCount) add("span","Bibliothek leer");
  if (!state.virtual && canPlay(state.phase)) {
    const select = add("select","","guided-card");
    select.setAttribute("aria-label","Physische Handkarte aus der Deckliste auswählen");
    guide.pool.forEach(({card,count,commander}) => select.add(new Option((commander ? "Kommando · " : "")+count+"× "+card.name+" "+card.mana)));
    const play = add("button","Ausspielen","guided-play");
    const hint = add("span","");
    const refresh = () => {
      const {error} = playInfo(state,select.selectedIndex);
      play.disabled = !!error;
      hint.textContent = paymentHint(state,select.selectedIndex);
    };
    refresh();
    select.onchange = () => { refresh(); select.blur(); };
    play.onclick = () => setState(applyTableAction(state,{intent:"PLAY_CARD",deckIndex:select.selectedIndex}));
  }
  if (state.phase === "COMBAT") {
    if (!state.virtual) add("span","Gestentest · A + Enter je Angreifer, K + Enter zum Bestätigen");
    if (state.attackers.length) {
      add("button","Auswahl löschen").onclick = () => setState({...state,attackers:[]});
      return;
    }
  }
  const label = state.phase === "DRAW" && !state.players.player.libraryCount ? "Ziehen versuchen" : action;
  const step=add("button","N · "+label,"step");
  step.disabled=!!state.virtual && state.phase==="OPENING" && state.virtual.bottom.length!==redraws;
  step.onclick = () => setState(
    state.phase === "OPENING" ? openingChoice(state,false) : nextStep(state)
  );
}
