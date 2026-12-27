import { renderBotField } from "./bot-field.js";
import { displayPicture } from "./card-picture.js";
// UI-only rendering. Game state and rules live in src/game/.
export function renderGame(state) {
  const app = document.querySelector("#app");
  const cards = (count, kind) => Array.from({ length: count }, (_, i) =>
    `<div class="card ${kind} ${kind === "my-card" ? creatureStyle(state, i) : ""}" style="--n:${i}"><div class="card-frame"><div class="art"></div><div class="namebar"></div><div class="rules"></div><div class="stats">${i % 2 ? "2/3" : "3/2"}</div></div></div>`
  ).join("");
  app.innerHTML = `
<header class="hud"><div class="brand">✦ <b>TryYourDeck</b></div><div class="turn"><span class="pulse"></span> MATCH IN PROGRESS <b id="turn">TURN ${state.turn}</b></div><button id="open-decks">Decks</button><button id="reset">↻ Restart</button></header>
<main class="arena">
<section class="opponent">
 <div class="opponent-info"><div class="portrait bot">B</div><div><b>Deck-Bot</b><small>Opponent</small></div><div class="life"><button data-life="bot" data-delta="-1">−</button><strong id="bot-life">${state.players.bot.life}</strong><button data-life="bot" data-delta="1">+</button><span>♥</span></div></div>
 <div class="op-hand">${cards(state.players.bot.handCount,"back")}</div>
 <div class="op-battlefield"><div class="row-title">BATTLEFIELD</div><div class="op-creatures">${cards(state.botDeck ? 0 : 3,"op-card")}</div><div class="op-lands">${cards(state.botDeck ? 0 : 4,"op-land")}</div></div>
 <div class="op-zones"><div class="op-library"><div class="back-stack">${state.players.bot.libraryCount}</div><small>LIBRARY</small></div><div class="op-grave"><div class="mini-pile">◈</div><small>GRAVEYARD</small></div></div>
</section>
<div class="middle"><div class="flare"></div><div class="stack-label">THE STACK <small>Combat · Spells · Triggers</small></div><div class="phase" id="phase">${state.phase.replace("_", " ")}</div></div>
<section class="player">
 <div class="player-battlefield"><div class="my-creatures">${cards(state.creatures.length,"my-card")}</div><div class="my-lands">${cards(state.playerDeck ? 0 : 4,"my-land")}</div><div class="row-title">YOUR BATTLEFIELD</div></div>
 <div class="my-zones"><div class="my-grave"><div class="mini-pile">${state.players.player.graveyardCount}</div><small>GRAVEYARD</small></div><div class="my-library"><div class="back-stack">${state.players.player.libraryCount}</div><small>DEIN DECK</small></div></div>
 <div class="my-hand-label">DEINE HAND <span>${state.players.player.handCount} cards</span></div><div class="my-hand">${cards(state.players.player.handCount,"hand-card")}</div>
 <div class="player-info"><div class="portrait you">Y</div><div><b>You</b><small>Your physical deck</small></div><div class="life"><button data-life="player" data-delta="-1">−</button><strong id="player-life">${state.players.player.life}</strong><button data-life="player" data-delta="1">+</button><span>♥</span></div><div class="mana"><i></i><i></i><i></i><i></i><i></i></div></div>
</section></main>
<section class="controls"><div class="camera"><button id="camera-help">Kamera &amp; Gestentest</button></div><div class="game-actions"><div class="log" id="log">${state.log.slice(0,5).map(entry=>`<p><i>Turn ${entry.turn}</i> ${entry.message}</p>`).join("")}</div><button id="bot-action" ${state.botDeck && !state.botDeck.library.length ? "disabled" : ""}>${state.botDeck ? "Bot zieht" : "Bot action"}</button><button class="next" id="next-turn">End turn ↗</button></div></section><footer>TryYourDeck <span>Prototype · Inspired by digital card battlers</span></footer>`;
  renderBotField(state.botDeck, state.phase);
  app.querySelectorAll(".my-card").forEach((element, index) => {
    const card = state.creatures[index];
    element.dataset.slot = card.id;
    if (card.picture) return displayPicture(element, card);
    const identity = card.identity;
    if (!identity) return;
    element.title = identity.name + " · " + identity.type + " " + identity.mana;
    element.querySelector(".stats").textContent = identity.stats;
    element.querySelector(".namebar").textContent = identity.name;
  });
}

function creatureStyle(state, index) {
  const card = state.creatures[index];
  if (state.attackers.includes(card.id)) return "attacker";
  return card.tapped ? "tapped" : "";
}
