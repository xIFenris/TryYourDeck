import "./style.css";

const app = document.querySelector("#app");
let playerLife = 20;
let botLife = 20;
let turn = 1;

app.innerHTML = `
  <header class="topbar">
    <div class="brand"><span class="spark">✦</span><div><strong>TryYourDeck</strong><small>Magic test table</small></div></div>
    <div class="status"><span class="dot"></span> Local prototype <span class="divider">•</span> Turn <b id="turn">${turn}</b></div>
    <button class="btn btn-ghost" id="reset">Neues Spiel</button>
  </header>
  <main>
    <section class="opponent">
      <div class="player-label"><div class="avatar bot">B</div><div><strong>Deck-Bot</strong><small>Virtueller Gegner</small></div></div>
      <div class="zones">
        <div class="zone"><small>Bibliothek</small><div class="deck-stack">▤</div><b>60</b></div>
        <div class="zone"><small>Hand</small><div class="hand-count">▱ ▱ ▱ ▱ ▱</div><b>5 Karten</b></div>
        <div class="zone"><small>Friedhof</small><div class="empty-pile">—</div><b>0</b></div>
      </div>
      <div class="life-panel"><small>LEBEN</small><div><button class="life-btn" data-life="bot" data-delta="-1">−</button><strong id="bot-life">${botLife}</strong><button class="life-btn" data-life="bot" data-delta="1">+</button></div></div>
    </section>
    <section class="battlefield">
      <div class="battle-title"><span>GEGENSPIELER</span><span class="line"></span><span>SPIELFELD</span></div>
      <div class="board-row"><div class="zone-name">Kreaturen</div><div class="card-slots" id="bot-creatures"><div class="slot">Bot-Kreaturen</div><div class="slot">Angreifer / Blocker</div></div></div>
      <div class="board-row land-row"><div class="zone-name">Länder</div><div class="card-slots"><div class="slot">Manaquellen</div><div class="slot">Tap / Untap</div><div class="slot">+ Kamera-Erkennung folgt</div></div></div>
      <div class="board-row"><div class="zone-name">Kreaturen</div><div class="card-slots" id="player-creatures"><div class="slot">Deine echten Karten</div><div class="slot">Erkannte Karten landen hier</div></div></div>
      <div class="battle-title"><span>DU</span><span class="line"></span><span>SPIELFELD</span></div>
    </section>
    <section class="player">
      <div class="player-label"><div class="avatar you">Y</div><div><strong>Du</strong><small>Dein physisches Deck</small></div></div>
      <div class="zones">
        <div class="zone"><small>Bibliothek</small><div class="deck-stack">▤</div><b>60</b></div>
        <div class="zone"><small>Hand</small><div class="hand-count">▱ ▱ ▱ ▱ ▱ ▱ ▱</div><b>7 Karten</b></div>
        <div class="zone"><small>Friedhof</small><div class="empty-pile">—</div><b>0</b></div>
      </div>
      <div class="life-panel"><small>LEBEN</small><div><button class="life-btn" data-life="player" data-delta="-1">−</button><strong id="player-life">${playerLife}</strong><button class="life-btn" data-life="player" data-delta="1">+</button></div></div>
    </section>
    <section class="bottom-grid">
      <div class="panel camera-panel"><div class="panel-head"><div><small>LIVE INPUT</small><h2>Deine Kartenkamera</h2></div><span class="pill">Handy als Cam</span></div>
        <div class="camera-placeholder"><div class="cam-icon">▣</div><strong>Kamera noch nicht verbunden</strong><p>Im nächsten Entwicklungsschritt verbinden wir dein Handy per WLAN mit dem PC und übertragen das Livebild.</p></div>
        <div class="camera-actions"><button class="btn btn-primary" id="camera-help">Kamera-Setup anzeigen</button><span>PC und Handy im selben WLAN</span></div>
        <div class="setup-note hidden" id="setup-note">Die App läuft lokal auf deinem PC. Für den Handy-Stream richten wir einen kleinen WebRTC-Signalkanal ein; danach öffnest du eine Kamera-Seite auf dem Handy und erlaubst den Zugriff auf die Kamera.</div>
      </div>
      <div class="panel log-panel"><div class="panel-head"><div><small>SPIELVERLAUF</small><h2>Aktionslog</h2></div><span class="pill">Demo</span></div><div class="log" id="log"><p><span>Turn 1</span> Spieltisch bereit. Bot- und Regel-Engine folgen.</p><p><span>Setup</span> Lebenspunkte können bereits angepasst werden.</p></div><div class="turn-actions"><button class="btn btn-primary" id="next-turn">Zug beenden →</button><button class="btn btn-ghost" id="bot-action">Bot-Aktion simulieren</button></div></div>
    </section>
    <footer>TryYourDeck <span>Prototyp · Noch keine vollständige Magic-Regelengine</span></footer>
  </main>
`;

function addLog(message) {
  const log = document.querySelector("#log");
  const entry = document.createElement("p");
  entry.innerHTML = `<span>Turn ${turn}</span> ${message}`;
  log.prepend(entry);
}
document.querySelectorAll("[data-life]").forEach(button => button.addEventListener("click", () => {
  const who = button.dataset.life;
  const delta = Number(button.dataset.delta);
  if (who === "player") playerLife += delta; else botLife += delta;
  document.querySelector("#player-life").textContent = playerLife;
  document.querySelector("#bot-life").textContent = botLife;
  addLog(`${who === "player" ? "Du" : "Bot"}: Leben ${delta > 0 ? "+" : ""}${delta}.`);
}));
document.querySelector("#next-turn").addEventListener("click", () => {
  turn++;
  document.querySelector("#turn").textContent = turn;
  addLog("Du beendest deinen Zug.");
});
document.querySelector("#bot-action").addEventListener("click", () => {
  addLog("Bot denkt nach … (KI-Spielzug wird in einem späteren Schritt implementiert).");
});
document.querySelector("#reset").addEventListener("click", () => {
  playerLife = 20; botLife = 20; turn = 1;
  document.querySelector("#player-life").textContent = playerLife;
  document.querySelector("#bot-life").textContent = botLife;
  document.querySelector("#turn").textContent = turn;
  document.querySelector("#log").innerHTML = "<p><span>Turn 1</span> Neues Spiel gestartet.</p>";
});
document.querySelector("#camera-help").addEventListener("click", () => {
  document.querySelector("#setup-note").classList.toggle("hidden");
});
