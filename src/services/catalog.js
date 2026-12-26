export function normalizeName(value) {
  return value.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "")
    .replace(/ß/g, "ss").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

export function indexCatalog({ cards, updated }) {
  const index = new Map();
  for (const card of cards) {
    for (const name of card.names) {
      const key = normalizeName(name);
      if (!key) continue;
      if (!index.has(key)) index.set(key, []);
      const bucket = index.get(key);
      if (!bucket.includes(card)) bucket.push(card);
    }
  }
  return {
    count: cards.length, updated,
    search(text) {
      const key = normalizeName(text);
      if (!key) return [];
      if (index.has(key)) return index.get(key);
      if (key.length < 3) return [];
      const results = new Set();
      for (const [name, bucket] of index) {
        if (name.startsWith(key)) bucket.forEach(card => results.add(card));
        if (results.size >= 8) break;
      }
      return [...results].slice(0, 8);
    }
  };
}

let cached;
export function loadCatalog() {
  cached ??= readCatalog().catch(error => {
    cached = null;
    throw error;
  });
  return cached;
}

async function readCatalog() {
  const response = await fetch("/catalog.json", { cache: "no-store" });
  if (!response.ok) throw Error("Katalog fehlt");
  return indexCatalog(await response.json());
}
