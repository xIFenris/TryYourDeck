import { normalizeName } from "../services/catalog.js";

// Resolve exact titles only. Live searches may also return unrelated prefix matches.
export function parseDeck(text, catalog) {
  const entries = new Map();
  const errors = [];
  let side = false, size = 0, sideboard = 0;
  for (const [i, line] of text.split(/\r?\n/).entries()) {
    const row = line.trim();
    if (!row || row.startsWith("#") || row.startsWith("//")) continue;
    if (/^(deck|mainboard|maindeck|hauptdeck):?$/i.test(row)) { side = false; continue; }
    if (/^sideboard:?$/i.test(row)) { side = true; continue; }
    const match = row.match(/^(\d+)x?\s+(.+)$/i);
    const count = Number(match?.[1]);
    if (!Number.isSafeInteger(count) || count < 1 || count > 1000) {
      errors.push("Zeile " + (i+1) + " · Anzahl prüfen");
      continue;
    }
    if (side) { sideboard += count; continue; }
    const title = match[2].replace(/\s+\([a-z0-9]+\)\s+\S+$/i, "").trim();
    const key = normalizeName(title);
    const candidates = catalog.search(title).filter(card => card.names.some(name => normalizeName(name) === key));
    // A standalone title takes precedence over a face of a double-sided printing.
    const complete = candidates.filter(card => !card.name.includes(" // ") || normalizeName(card.name) === key);
    const titles = complete.length ? complete : candidates;
    const regular = titles.filter(card => !/^(?:Token|Emblem|Card)\b/.test(card.type ?? ""));
    const matches = regular.length ? regular : titles;
    if (matches.length !== 1) {
      errors.push("Zeile " + (i+1) + (matches.length ? " · mehrdeutig" : " · unbekannt"));
      continue;
    }
    const card = matches[0];
    entries.set(card, (entries.get(card) ?? 0) + count);
    size += count;
  }
  if (size < 7 || size > 1000) errors.push("Für den Test 7 bis 1.000 Hauptdeckkarten verwenden.");
  return { entries: Array.from(entries, ([card, count]) => ({card,count})), size, sideboard, errors };
}
