import { markBottom } from "../decks/virtual.js";
import { canPlay, paymentHint, playInfo } from "../game/guided-turn.js";
import { applyTableAction } from "../game/table-actions.js";

export function showHandPictures(refs) {
  for (const img of document.querySelectorAll(".virtual-hand img")) {
    const picture=refs.get(img.dataset.name)?.picture;
    if (picture) img.src=picture;
    else img.removeAttribute("src");
    img.hidden=!picture;
  }
}

export function showHand(state,setState,add) {
  const {virtual:v,guided,phase}=state;
  const row=document.querySelector(".my-hand");
  row.classList.add("virtual-hand");
  row.replaceChildren();
  document.querySelector(".player-info small").textContent="Virtuelles Deck";
  document.querySelector(".my-hand-label").textContent="DEINE HAND · "+v.hand.length;
  const choosing=phase==="OPENING" && guided.redraws>0;
  const hint=add("span",choosing?"Zum Unterlegen auswählen · "+v.bottom.length+"/"+guided.redraws:
    canPlay(phase)?"Grün umrandete Karten sind spielbar.":"");
  hint.setAttribute("role","status");
  function tile(index,slot) {
    const {card,commander}=guided.pool[index];
    const button=document.createElement("button");
    button.type="button";
    const img=new Image();
    img.alt="";
    img.dataset.name=card.name;
    img.hidden=true;
    const label=document.createElement("strong");
    label.textContent=card.name;
    const info=document.createElement("span");
    info.textContent=[commander?"Kommando":card.type,card.mana,card.stats].filter(Boolean).join(" · ");
    button.append(img,label,info);
    const reason=canPlay(phase)?paymentHint(state,index):"";
    button.title=[card.name,info.textContent,reason].filter(Boolean).join(" · ");
    if (choosing && !commander) {
      button.setAttribute("aria-pressed",String(v.bottom.includes(slot)));
      button.onclick=()=>setState(markBottom(state,slot));
    } else {
      const locked=!!playInfo(state,index).error;
      button.setAttribute("aria-disabled",String(locked));
      button.onfocus=button.onmouseenter=()=>{ if (reason) hint.textContent=card.name+" · "+reason; };
      button.onclick=()=>{
        if (locked) return button.onfocus();
        setState(applyTableAction(state,{intent:"PLAY_CARD",deckIndex:index,picture:img.getAttribute("src")??undefined}));
      };
    }
    if (commander) button.classList.add("commander");
    row.append(button);
  }
  v.hand.forEach(tile);
  const commander=guided.pool.findIndex(entry=>entry.commander && entry.count);
  if (commander>=0) tile(commander,-1);
  if (phase==="COMBAT") {
    for (const creature of state.creatures) {
      const action={intent:"DECLARE_ATTACKER",targetId:creature.id};
      const next=applyTableAction(state,action);
      const button=add("button",(state.attackers.includes(creature.id)?"✓ ":"Angriff · ")+creature.identity.name);
      button.disabled=next===state;
      button.onclick=()=>setState(next);
    }
    if (state.attackers.length) add("button","Angriff bestätigen").onclick=()=>
      setState(applyTableAction(state,{intent:"CONFIRM_ATTACK"}));
  }
}
