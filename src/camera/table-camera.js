import { openIpCamera } from "./ip-camera.js";
import { alignment } from "./table-alignment.js";
import { pictureBox } from "./card-picture.js";
import { titleBox } from "../recognition/title-box.js";

import { createOpticalGestures } from "../interaction/optical-gestures.js";
import { openPhoneLink } from "./phone-link.js";
import { locateCards } from "../recognition/card-regions.js";
import { createFieldTracker } from "../recognition/field-tracker.js";
import { createTableTracker } from "../recognition/table-tracker.js";
import { createInteractionEvent } from "../interaction/interaction-events.js";

export function connectCamera(panel, onCandidate, search, clearProposal, scanner) {
  const find = id => panel.querySelector("#" + id);
  const video = document.createElement("video");
  video.muted = video.playsInline = true;
  const canvas = find("preview");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const device = find("device");
  const status = text => { find("signal").textContent = text; };
  let stream, timer, background, observe, generation = 0;

  let disconnect, remote;
  let cards = [], field, multiple = false;
  const bind = find("bind-cards");

  find("contrast").oninput = () => {
    find("contrast-value").value = find("contrast").value;
    resetTracking();
  };
  const gestures = createOpticalGestures();
  const toggle = find("optical");
  const view = alignment(find,canvas,rotated=>{
    clearProposal?.();
    if (rotated) {
      background=null;
      view.resize(remote || video);
    }
    resetTracking();
    if (!canvas.hidden) {
      sample();
      if (!view.editing && !background) status("Leere Matte einlernen");
    }
  });
  const wide=find("wide-learning");
  const setup=()=>find("studio").open;
  wide.onchange=()=>view.refresh();
  toggle.onchange = () => {
    view.refresh();
    toggle.blur();
  };

  function resetTracking() {
    find("mat-state").textContent=background ? "✓ Matte eingelernt · Karten mit Abstand auflegen." : "Räume die Matte vor der Aufnahme frei.";
    find("learn-hint").textContent="Erst Matte einlernen, dann 1–12 Karten auflegen.";
    gestures.reset(performance.now());
    scanner?.reset();
    cards = [];
    field = null;
    multiple = false;
    observe = createTableTracker();
    bind.disabled = true;
  }

  bind.onclick = () => {
    if (find("target").disabled) return;
    const ids = Array.from(find("target").options, option => Number(option.value));
    field = createFieldTracker(cards, ids);
    multiple = true;
  };
  const qr = find("qr");

  function stop() {
    generation++;
    resetTracking();
    disconnect?.();
    remote?.close();
    remote = disconnect = null;
    qr.hidden = true;
    qr.removeAttribute("src");
    device.disabled = false;
    find("ip-connect").disabled = find("ip-address").disabled = find("phone").disabled = false;
    clearInterval(timer);
    stream?.getTracks().forEach(track => track.stop());
    stream = video.srcObject = background = null;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    canvas.hidden = true;
    find("calibrate").disabled = true;
    find("stop").disabled = true;
    find("start").disabled = false;
    status("Kamera aus");
  }

  const full = find("full-card");
  full.onchange = () => {
    find("photo").disabled = !full.checked;
    find("read-title").textContent = full.checked ? "Kartenfoto lesen" : "Namen lesen";
  };
  full.onchange();
  find("photo").onclick = () => search.capture(view.oriented(remote || video));
  find("read-title").onclick = () => {
    if (!full.checked) return search.scan(() => view.oriented(remote || video));
    if (find("draft").hidden) search.capture(view.oriented(remote || video));
    if (!find("draft").hidden) search.scan(() => find("draft"), true);
  };

  function sample(calibrate = false) {
    if (!remote && (!stream || video.readyState < 2)) return;
    const { width, height } = canvas;
    view.draw(ctx,remote || video);
    if (find("card-search").open) {
      scanner?.reset();
      ctx.strokeStyle = "#81d2b3";
      ctx.lineWidth = 2;
      ctx.strokeRect(...(full.checked ? pictureBox : titleBox)(width, height));
      ctx.lineWidth = 1;
      gestures.reset(performance.now());
      status(full.checked ? "Ganze Karte hochkant einrahmen" : "Nur die Namenszeile einrahmen");
      return;
    }
    const frame = ctx.getImageData(0, 0, width, height).data;
    if (calibrate) {
      background = frame;
      resetTracking();
    }
    const tableHeight = view.height();
    const threshold = Number(find("contrast").value);
    let sample;
    if (toggle.checked && background && !view.editing && !wide.checked && !setup()) {
      sample=view.read(background,frame,threshold);
    }
    ctx.font = "bold 11px sans-serif";
    const labels = view.overlay(ctx,sample);
    for (const [label, x, y] of labels) {
      ctx.strokeStyle = "#111";
      ctx.lineWidth = 3;
      ctx.strokeText(label, x, y);
      ctx.fillStyle = "#fff";
      ctx.fillText(label, x, y);
    }
    ctx.lineWidth = 1;
    if (view.editing) return status(find("zone").selectedOptions[0].text+" · Ecken ziehen, dann „Fertig“ wählen.");
    if (!background) return status("Leere Matte einlernen");
    cards = locateCards(background, frame, width, tableHeight, threshold, view.points);
    const source=()=>view.oriented(remote || video);
    if (scanner?.learningActive(cards,source,canvas)) {
      gestures.reset(performance.now());
      field=null;
      multiple=false;
      observe=createTableTracker();
      bind.disabled=true;
      return status("Einlernen · Bewegungen pausiert");
    }
    if (setup() || wide.checked) {
      const field=cards.filter(c=>c.zone==="field");
      field.forEach((card,i)=>{
        ctx.strokeStyle="#65ffce";
        ctx.strokeRect(card.left,card.top,card.w,card.h);
        ctx.fillStyle="#65ffce";
        ctx.fillRect(card.left,card.top,17,14);
        ctx.fillStyle="#102721";
        ctx.fillText(String(i+1),card.left+2,card.top+11);
      });
      return status("✓ Matte bereit · "+field.length+" im Aufnahmebereich · Spiel pausiert");
    }
    scanner?.observe(cards,source,canvas);
    if (cards.length > 1) multiple = true;
    const fieldCount = cards.filter(card=>card.zone==="field").length;
    const slots = find("target").length;
    bind.disabled = fieldCount < 2 || fieldCount !== cards.length || fieldCount > slots || find("target").disabled;
    let candidate, ids, warning;
    if (multiple) {
      if (field) ({ candidate, ids, warning } = field(cards));
      else if (fieldCount < 2 || fieldCount !== cards.length) warning = "Karten trennen und nur ins Feld legen.";
      else if (scanner?.enabled()) warning = "Bildvergleich aktiv · Treffer unter der Vorschau prüfen.";
      else if (fieldCount > slots) warning = "Nur " + slots + " eigene Kreaturen angelegt. Erst Karten im Spiel hinzufügen.";
      else warning = "Mit M den Kreaturen von links nach rechts zuordnen.";
    } else {
      const intent = observe(cards[0]);
      if (intent && !(intent==="PLAY_CARD" && scanner?.enabled())) candidate = { intent };
    }
    cards.forEach((card, index) => {
      ctx.strokeStyle = warning ? "#ffda85" : "#65ffce";
      ctx.strokeRect(card.left, card.top, card.w, card.h);
      if (ids) {
        ctx.fillStyle = "#65ffce";
        ctx.fillRect(card.left, card.top, 18, 15);
        ctx.fillStyle = "#102721";
        ctx.fillText(ids[index], card.left + 3, card.top + 12);
      }
    });
    const detail = warning || (ids ? "Zugeordnet · " + ids.join(" · ") :
      cards.length ? "Karte erkannt" : "Matte bereit · Karte auflegen");
    status(cards.length + " erkannt · " + fieldCount + " im Feld · " + detail);
    if (sample) {
      const now = performance.now();
      if (candidate || warning || find("target").disabled) gestures.reset(now);
      else {
        const event = gestures.observe(sample, now);
        if (gestures.waiting()) status("Klopfen erkannt · Zweites Klopfen abwarten …");
        if (event) onCandidate(event);
      }
    }
    if (candidate) onCandidate(createInteractionEvent(candidate.intent, {
      source: "camera", confidence: 0.5, targetId: candidate.targetId
    }));
  }

  async function listDevices() {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const selected = device.value;
    device.length = 1;
    for (const camera of devices.filter(d => d.kind === "videoinput" && d.deviceId)) {
      device.add(new Option(camera.label || "Kamera " + device.length, camera.deviceId));
    }
    device.value = selected;
  }

  async function start() {
    stop();
    if (!navigator.mediaDevices?.getUserMedia) return status("Bitte am PC über localhost oder HTTPS öffnen.");
    const id = generation;
    find("start").disabled = true;
    find("stop").disabled = false;
    status("Warte auf Kamerafreigabe …");
    try {
      const input = await navigator.mediaDevices.getUserMedia({
        video: { width:{ideal:1920}, height:{ideal:1080}, ...(device.value ? { deviceId:{exact:device.value} } : {}) }, audio: false
      });
      if (id !== generation) return input.getTracks().forEach(track => track.stop());
      stream = video.srcObject = input;
      input.getVideoTracks()[0].onended = () => { if (id === generation) stop(); };
      await video.play();
      if (id !== generation) return;
      view.resize(video);
      canvas.hidden = false;
      find("calibrate").disabled = view.editing;
      status("Leere Matte einlernen");
      timer = setInterval(sample, 100);
      listDevices().catch(() => {});
    } catch {
      if (id !== generation) return;
      stop();
      status("Kamera nicht verfügbar. Freigabe und Gerät prüfen.");
    }
  }

  function startRemote(ip) {
    stop();
    const id=generation;
    find("ip-connect").disabled = find("ip-address").disabled = true;
    find("phone").disabled = device.disabled = find("start").disabled = true;
    find("stop").disabled = false;
    status("Verbindung wird vorbereitet …");
    const showCode = code => {
      qr.src = code;
      qr.hidden = false;
      status("QR-Code innerhalb von 2 Minuten scannen und am Handy starten.");
    };
    const frame = image => {
      if (id!==generation) return image.close();
      if (!remote || image.width !== remote.width || image.height !== remote.height) {
        background=null;
        resetTracking();
        view.resize(image);
        canvas.hidden = false;
        qr.hidden = true;
        qr.removeAttribute("src");
        find("calibrate").disabled = view.editing;
        status("Handy verbunden · Leere Matte einlernen");
      }
      remote?.close();
      remote = image;
      sample();
    };
    const error = message => {
      if (id!==generation) return;
      stop();
      status(message);
    };
    disconnect = ip ? openIpCamera(ip,frame,error) : openPhoneLink(showCode,frame,error);
  }
  find("phone").onclick = () => startRemote();
  const address=find("ip-address");
  find("ip-connect").onclick = () => {
    if (!address.value.trim()) return status("Bitte zuerst die Handy-Adresse eingeben.");
    startRemote(address.value.trim());
  };
  address.onkeydown = event => {
    if (event.key==="Enter") {
      event.preventDefault();
      event.stopPropagation();
      find("ip-connect").click();
    }
  };
  find("start").onclick = start;
  find("stop").onclick = stop;
  find("calibrate").onclick = () => sample(true);
  device.onchange = () => { if (stream) start(); };
  window.addEventListener("pagehide", stop);
  listDevices().catch(() => {});
  return stop;
}
