import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { createGunzip } from "node:zlib";
import { createInterface } from "node:readline";
import StreamArray from "stream-json/streamers/StreamArray.js";
import { normalizeCard } from "../src/services/scryfall.js";

// fetch may already have removed HTTP compression, even with a .gz URL.
async function decoded(input) {
  const iterator = input[Symbol.asyncIterator]();
  let head = Buffer.alloc(0);
  while (head.length < 2) {
    const chunk = await iterator.next();
    if (chunk.done) throw Error("Leere Datei");
    head = Buffer.concat([head, chunk.value]);
  }
  const bytes = Readable.from((async function* () {
    yield head;
    yield* iterator;
  })());
  if (head[0] !== 31 || head[1] !== 139) return bytes;
  const unzip = createGunzip();
  bytes.on("error", err => unzip.destroy(err));
  return bytes.pipe(unzip);
}

export async function buildCatalog(input, lines = false) {
  const cards = new Map();
  let printings = 0;
  function add(raw) {
    if (!raw?.name || raw.object !== "card") throw Error("Unerwartetes Kartenformat");
    printings++;
    const key = raw.oracle_id || raw.name;
    const names = [raw.name, raw.printed_name];
    for (const face of raw.card_faces ?? []) names.push(face.name, face.printed_name);
    let entry = cards.get(key);
    if (!entry) {
      const type_line = raw.type_line || raw.card_faces?.map(face => face.type_line).join(" // ") || "";
      const data = normalizeCard({ ...raw, printed_name: null, type_line });
      entry = { ...data, names: new Set() };
      cards.set(key, entry);
    }
    for (const name of names) if (name) entry.names.add(name);
  }
  const source = await decoded(input);
  if (lines) {
    for await (const line of createInterface({ input: source, crlfDelay: Infinity })) {
      if (line.trim()) add(JSON.parse(line));
    }
  } else {
    await pipeline(source, StreamArray.withParser(), async values => {
      for await (const { value } of values) add(value);
    });
  }
  if (!cards.size) throw Error("Keine Karten gefunden");
  return { printings, cards: Array.from(cards.values(), entry => ({ ...entry, names: [...entry.names] })) };
}
