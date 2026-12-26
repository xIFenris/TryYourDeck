import { openPhoneLink } from "./phone-link.js";
import { locateCards } from "../recognition/card-regions.js";
import { createFieldTracker } from "../recognition/field-tracker.js";
import { createTableTracker } from "../recognition/table-tracker.js";
import { createInteractionEvent } from "../interaction/interaction-events.js";

export function connectCamera(panel, onCandidate) {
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

  function resetTracking() {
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
    find("phone").disabled = false;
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

  function sample(calibrate = false) {
    if (!remote && video.readyState < 2) return;
    const { width, height } = canvas;
    ctx.drawImage(remote || video, 0, 0, width, height);
    const frame = ctx.getImageData(0, 0, width, height).data;
    if (calibrate) {
      background = frame;
      resetTracking();
    }
    ctx.strokeStyle = "#ffda85";
    ctx.strokeRect(0, 0, width * .75, height * .75);
    ctx.font = "bold 11px sans-serif";
    for (const [label, x, y] of [["FELD", 4, 14], ["DECK", width * .75 + 4, 14], ["HAND", 4, height - 6]]) {
      ctx.strokeStyle = "#111";
      ctx.lineWidth = 3;
      ctx.strokeText(label, x, y);
      ctx.fillStyle = "#fff";
      ctx.fillText(label, x, y);
    }
    ctx.lineWidth = 1;
    if (!background) return;
    cards = locateCards(background, frame, width, height, Number(find("contrast").value));
    if (cards.length > 1) multiple = true;
    bind.disabled = cards.length < 2 || find("target").disabled;
    let candidate, ids, warning;
    if (multiple) {
      if (field) ({ candidate, ids, warning } = field(cards));
      else warning = "2 bis " + find("target").length + " Karten mit Abstand ins Feld legen und M drücken.";
    } else {
      const intent = observe(cards[0]);
      if (intent) candidate = { intent };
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
    status(warning || (ids ? "Zugeordnet · " + ids.join(" · ") : cards.length ? "Eine Karte erkannt" : "Suche Karte …"));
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
        video: device.value ? { deviceId: { exact: device.value } } : true, audio: false
      });
      if (id !== generation) return input.getTracks().forEach(track => track.stop());
      stream = video.srcObject = input;
      input.getVideoTracks()[0].onended = () => { if (id === generation) stop(); };
      await video.play();
      if (id !== generation) return;
      canvas.height = Math.round(canvas.width * video.videoHeight / video.videoWidth);
      canvas.hidden = false;
      find("calibrate").disabled = false;
      status("Leere Matte einlernen");
      timer = setInterval(sample, 100);
      listDevices().catch(() => {});
    } catch {
      if (id !== generation) return;
      stop();
      status("Kamera nicht verfügbar. Freigabe und Gerät prüfen.");
    }
  }

  find("phone").onclick = () => {
    stop();
    find("phone").disabled = device.disabled = find("start").disabled = true;
    find("stop").disabled = false;
    status("Verbindung wird vorbereitet …");
    disconnect = openPhoneLink(code => {
      qr.src = code;
      qr.hidden = false;
      status("QR-Code innerhalb von 2 Minuten scannen und am Handy starten.");
    }, image => {
      if (!remote) {
        canvas.height = Math.round(canvas.width * image.height / image.width);
        canvas.hidden = false;
        qr.hidden = true;
        qr.removeAttribute("src");
        find("calibrate").disabled = false;
        status("Handy verbunden · Leere Matte einlernen");
      }
      remote?.close();
      remote = image;
      sample();
    }, message => {
      stop();
      status(message);
    });
  };
  find("start").onclick = start;
  find("stop").onclick = stop;
  find("calibrate").onclick = () => sample(true);
  device.onchange = () => { if (stream) start(); };
  window.addEventListener("pagehide", stop);
  listDevices().catch(() => {});
  return stop;
}
