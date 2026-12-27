function targetedEffect(raw,text) {
  if (raw.card_faces || !["Instant","Sorcery"].includes(raw.type_line)) return;
  if (text === "Destroy target creature.") return {destroy:true,creature:true};
  const prefix = [raw.name,"This spell"].find(name=>text.startsWith(name+" deals "));
  if (!prefix) return;
  const match = /^ deals ([1-9]\d?) damage to (any target|target creature|target player|target opponent)\.$/.exec(text.slice(prefix.length));
  if (!match) return;
  return {damage:Number(match[1]),creature:["any target","target creature"].includes(match[2]),
    player:match[2] !== "target creature"};
}

// Only public gameplay metadata crosses the provider boundary.
export function normalizeCard(raw) {
  if (!raw || typeof raw.name !== "string" || typeof raw.type_line !== "string") {
    throw Error("Kartendaten unvollständig.");
  }
  const keywords = Array.isArray(raw.keywords) ? raw.keywords : [];
  const text = String(raw.oracle_text ?? "").trim();
  const effect = targetedEffect(raw,text);
  const protectedTarget = keywords.some(k=>["Hexproof","Shroud","Protection","Ward","Indestructible"].includes(k));
  const counterCreature = !raw.card_faces && raw.type_line === "Instant" &&
    /^Counter target (?:creature )?spell\.$/.test(text);
  return {
    ...(effect && {effect}),
    ...(protectedTarget && {protectedTarget:true}),
    ...(counterCreature && {counterCreature:true}),
    ...(/^This spell can't be countered\./m.test(text) && {uncounterable:true}),
    name: String(raw.printed_name || raw.name),
    type: raw.type_line,
    creature: !raw.card_faces && /\bCreature\b/.test(raw.type_line.split(" — ")[0]),
    mana: String(raw.mana_cost ?? ""),
    stats: raw.power != null && raw.toughness != null ? raw.power + "/" + raw.toughness : "",
    doubleStrike: keywords.includes("Double strike"),
    indestructible: keywords.includes("Indestructible"),
    firstStrike: keywords.includes("First strike"),
    trample: keywords.includes("Trample"),
    deathtouch: keywords.includes("Deathtouch"),
    lifelink: keywords.includes("Lifelink"),
    flying: keywords.includes("Flying"),
    reach: keywords.includes("Reach"),
    haste: keywords.includes("Haste"),
    defender: keywords.includes("Defender"),
    vigilance: keywords.includes("Vigilance")
  };
}

export function createCardLookup(request = fetch) {
  const cache = new Map();
  let next = 0;
  return async function lookup(name, language) {
    const title = name.trim().replace(/["\\]/g, "");
    if (!title || title.length > 100) throw Error("Bitte Kartennamen prüfen.");
    const url = language === "deu"
      ? "https://api.scryfall.com/cards/search?q=" + encodeURIComponent('lang:de !"' + title + '"')
      : "https://api.scryfall.com/cards/named?fuzzy=" + encodeURIComponent(title);
    if (cache.has(url)) return cache.get(url);
    if (Date.now() < next) throw Error("Bitte vor der nächsten Abfrage warten.");
    next = Date.now() + 300;
    const response = await request(url, {
      headers: { Accept: "application/json" }, signal: AbortSignal.timeout(9000),
      credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store"
    });
    if (response.status === 429) {
      next = Date.now() + 60000;
      throw Error("Abfragelimit erreicht. Eine Minute warten.");
    }
    if (response.status === 404) throw Error("Kein eindeutiger Treffer. Schreibweise und Sprache prüfen.");
    if (!response.ok) throw Error("Kartensuche derzeit nicht verfügbar.");
    const json = await response.json();
    if (language === "deu" && json.total_cards !== 1) throw Error("Kein eindeutiger deutscher Treffer.");
    const result = normalizeCard(language === "deu" ? json.data?.[0] : json);
    cache.set(url, result);
    return result;
  };
}
