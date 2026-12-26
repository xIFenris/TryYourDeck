import { importPicture, makePicture } from "../camera/card-picture.js";

export function mountPicture(box, target, suggest) {
  const section = document.createElement("fieldset");
  section.innerHTML = `
    <legend>Eigene Kartengrafik</legend>
    <label><input id="full-card" type="checkbox" checked> Ganze Karte im Rahmen</label>
    <div><button id="photo">Aufnehmen</button><button id="pick-image">Bild öffnen</button></div>
    <input id="local-image" hidden type="file" accept="image/png,image/jpeg,image/webp">
    <img hidden id="draft" alt="Vorschau der eigenen Karte">
    <p role="status">Nur in dieser Sitzung. Zum Vergrößern die Karte am Tisch anklicken.</p>
    <button hidden id="use-picture"></button>`;
  box.querySelector("summary").after(section);
  const find = id => section.querySelector("#" + id);
  const draft = find("draft");
  const input = find("local-image");
  const use = find("use-picture");
  const message = section.querySelector("p");
  let version = 0;
  function refresh() {
    use.textContent = "Bild für Nr. " + target.value + " übernehmen";
    use.disabled = target.disabled;
  }
  function show(src) {
    draft.hidden = use.hidden = !src;
    if (src) draft.src = src;
    else draft.removeAttribute("src");
    message.textContent = src ? "Ausschnitt prüfen. Nur in dieser Sitzung." : "Nur lokal · PNG, JPEG oder WebP bis 12 MB.";
    refresh();
  }
  box.addEventListener("toggle", () => {
    if (!box.open) {
      version++;
      show(null);
    }
  });
  find("pick-image").onclick = () => input.click();
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    input.value = "";
    const id = ++version;
    show(null);
    try {
      const src = await importPicture(file);
      if (id === version) show(src);
    } catch {
      if (id === version) message.textContent = "Bild nicht lesbar. PNG, JPEG oder WebP bis 12 MB wählen.";
    }
  };
  use.onclick = () => {
    if (draft.hidden || target.disabled) return;
    suggest({ intent: "SET_PICTURE", targetId: Number(target.value), picture: draft.src,
      source: "local", confidence: 1, requiresConfirmation: true });
    box.open = false;
  };
  return {
    refresh,
    capture(source) {
      version++;
      try { show(makePicture(source)); }
      catch { show(null); message.textContent = "Bitte Kamera starten und Karte ausrichten."; }
    }
  };
}

export function displayPicture(element, card) {
  const button = document.createElement("button");
  const img = document.createElement("img");
  img.alt = card.identity?.name || "Karte Nr. " + card.id;
  img.src = card.picture;
  button.className = "picture";
  button.title = "Karte vergrößern";
  button.append(img);
  element.replaceChildren(button);
  button.onclick = () => {
    const dialog = document.createElement("dialog");
    dialog.className = "zoom-card";
    const close = document.createElement("button");
    close.textContent = img.alt + " · Schließen";
    dialog.append(img.cloneNode(), close);
    document.body.append(dialog);
    dialog.onclose = () => dialog.remove();
    dialog.onclick = () => dialog.close();
    dialog.showModal();
  };
}
