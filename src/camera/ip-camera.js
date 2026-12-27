const messages={
  400:"Private IPv4-Adresse mit Port eingeben. Nur HTTP ohne Zugangsdaten.",
  401:"Kamera fordert Anmeldung. Dieser Modus unterstützt keine Zugangsdaten.",
  403:"TryYourDeck am PC über localhost öffnen.",
  413:"Bild zu groß. In IP Webcam eine kleinere Auflösung wählen."
};

export function openIpCamera(address,onFrame,onError) {
  const controller=new AbortController();
  const {signal}=controller;
  let timer, failures=0;
  async function poll() {
    const start=performance.now();
    try {
      const response=await fetch("/ip-camera",{
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({address}),signal,cache:"no-store"
      });
      if (signal.aborted) return;
      if (messages[response.status]) return onError(messages[response.status]);
      if (!response.ok) throw Error();
      const image=await createImageBitmap(await response.blob());
      if (signal.aborted) return image.close();
      onFrame(image);
      failures=0;
    } catch {
      if (signal.aborted) return;
      if (++failures>=2) return onError("Kein Kamerabild. WLAN, Adresse, Port und IP Webcam prüfen.");
    }
    if (!signal.aborted) timer=setTimeout(poll,failures?350:Math.max(0,100-(performance.now()-start)));
  }
  poll();
  return ()=>{ clearTimeout(timer); controller.abort(); };
}
