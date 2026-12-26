import { openPhoneLink } from "./phone-link.js";
import { locateCard, createTableTracker } from "../recognition/table-tracker.js";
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
  const qr = find("qr");

  function stop() {
    generation++;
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
      observe = createTableTracker();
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
    const card = locateCard(background, frame, width, height, Number(find("contrast").value));
    if (card) {
      ctx.strokeStyle = "#65ffce";
      ctx.strokeRect(card.left, card.top, card.w, card.h);
    }
    status(card ? "Karte · " + (card.tapped ? "quer" : "hochkant") : "Suche einzelne Karte …");
    const intent = observe(card);
    if (intent) onCandidate(createInteractionEvent(intent, { source: "camera", confidence: 0.5 }));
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
