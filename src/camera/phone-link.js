export function openPhoneLink(showCode, onFrame, onError) {
  let viewer, serial = 0, closed = false;

  function close() {
    closed = true;
    if (viewer) fetch("/close", { method: "POST", headers: { "X-Table": viewer }, keepalive: true }).catch(() => {});
  }

  async function receive() {
    try {
      const pair = await fetch("/pair", { method: "POST", signal: AbortSignal.timeout(4000) });
      if (!pair.ok) throw Error();
      const session = await pair.json();
      viewer = session.viewer;
      if (closed) return close();
      showCode(session.qr);
      while (!closed) {
        const response = await fetch("/poll", {
          method: "POST", headers: { "X-Table": viewer, "X-Serial": String(serial) },
          signal: AbortSignal.timeout(4000)
        });
        if (!response.ok) throw Error();
        if (response.status === 200) {
          serial = Number(response.headers.get("X-Serial"));
          const image = await createImageBitmap(await response.blob());
          if (closed) image.close();
          else onFrame(image);
        }
        await new Promise(resolve => setTimeout(resolve, serial ? 85 : 350));
      }
    } catch {
      if (!closed) onError(viewer ? "Verbindung beendet. Neu koppeln." : "Bitte mit npm run phone starten. Siehe README.");
    }
  }

  receive();
  return close;
}
