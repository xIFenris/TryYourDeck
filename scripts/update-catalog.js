import { createReadStream } from "node:fs";
import { mkdir, rename, rm, writeFile } from "node:fs/promises";
import { buildCatalog } from "./catalog-import.js";

async function download(url) {
  const response = await fetch(url, {
    headers: { "User-Agent": "TryYourDeck/0.1 (local tabletop catalog)", Accept: "application/json, */*;q=0.8" }
  });
  if (!response.ok) throw Error("HTTP " + response.status);
  return response;
}

async function source(arg) {
  if (arg && arg !== "--oracle") {
    return { input: createReadStream(arg), lines: /\.jsonl(\.gz)?$/i.test(arg), type: "file" };
  }
  const type = arg ? "oracle_cards" : "all_cards";
  const list = await (await download("https://api.scryfall.com/bulk-data")).json();
  const entry = list.data.find(item => item.type === type);
  const url = new URL(entry.jsonl_download_uri || entry.download_uri);
  if (url.protocol !== "https:" || !["data.scryfall.io", "api.scryfall.com", "c2.scryfall.com"].includes(url.hostname)) {
    throw Error("Unbekannte Quelle");
  }
  console.log("Lade Scryfall-Katalog", type, "…");
  const response = await download(url);
  return { input: response.body, lines: Boolean(entry.jsonl_download_uri), type, updated: entry.updated_at };
}

const tmp = "local-data/catalog-" + process.pid + ".tmp";
try {
  const { input, lines, type, updated } = await source(process.argv[2]);
  const catalog = await buildCatalog(input, lines);
  await mkdir("local-data", { recursive: true });
  await writeFile(tmp, JSON.stringify({ type, updated: updated || new Date().toISOString(), ...catalog }));
  await rename(tmp, "local-data/catalog.json");
  console.log(catalog.cards.length, "Einträge aus", catalog.printings, "Datensätzen. Spieltisch neu laden.");
} catch {
  await rm(tmp, { force: true });
  console.error("Katalog nicht aktualisiert. Verbindung oder lokale Scryfall-Datei prüfen. Siehe README.");
  process.exitCode = 1;
}
