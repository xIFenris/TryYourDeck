const invite = location.hash.slice(1);
history.replaceState(null, "", "/");
const video = document.querySelector("video");
const button = document.querySelector("button");
const info = document.querySelector("p");
const canvas = document.createElement("canvas");
const context = canvas.getContext("2d");
let sender, stopped = false;

function post(path, key, body) {
  return fetch(path, { method: "POST", headers: { "X-Table": key }, body,
    keepalive: path === "/close", signal: AbortSignal.timeout(4500) });
}

function stop(message = "Kamera aus. Zum Verbinden neuen QR-Code scannen.") {
  if (stopped) return;
  stopped = true;
  video.srcObject?.getTracks().forEach(track => track.stop());
  video.srcObject = null;
  if (sender) post("/close", sender).catch(() => {});
  button.disabled = true;
  button.textContent = "Übertragung beendet";
  info.textContent = message;
}

async function start() {
  button.disabled = true;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } }
    });
    if (stopped) return stream.getTracks().forEach(track => track.stop());
    video.srcObject = stream;
    stream.getVideoTracks()[0].onended = () => stop();
    await video.play();
    const response = await post("/claim", invite);
    if (!response.ok) return stop("Code ungültig oder abgelaufen. Bitte erneut koppeln.");
    sender = await response.text();
    if (stopped) return;
    button.textContent = "Übertragung stoppen";
    button.onclick = () => stop();
    button.disabled = false;
    info.textContent = "Verbunden · Seite offen und Bildschirm aktiv lassen.";
    canvas.width = Math.min(video.videoWidth, 960, Math.round(1200 * video.videoWidth / video.videoHeight));
    canvas.height = Math.round(canvas.width * video.videoHeight / video.videoWidth);
    while (!stopped) {
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const frame = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", .82));
      if (stopped) break;
      if (frame?.size > 250000) {
        canvas.width = Math.floor(canvas.width * .8);
        canvas.height = Math.floor(canvas.height * .8);
        continue;
      }
      if (!frame || !(await post("/frame", sender, frame)).ok) return stop();
      await new Promise(resolve => setTimeout(resolve, 85));
    }
  } catch {
    stop("Kamerafreigabe und WLAN prüfen. Dann einen neuen QR-Code scannen.");
  }
}

if (!invite) stop("Bitte den QR-Code am Spieltisch scannen.");
button.onclick = start;
window.addEventListener("pagehide", () => stop());
document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); });
