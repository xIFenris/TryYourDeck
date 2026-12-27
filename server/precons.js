import { normalizeCard } from "../src/services/scryfall.js";

const files = ["ScionsSpellcraftFinalFantasyXiv_FIC", "CounterBlitzFinalFantasyX_FIC"];

// Only public, fixed presets. Never accept a URL, a user deck or an image here.
export function readPreset({data}, colors) {
  function entry(raw) {
    if (!raw || typeof raw.name !== "string" || !raw.name.trim() || /[\r\n]/.test(raw.name)
      || typeof raw.type !== "string" || !Number.isInteger(raw.count) || raw.count < 1) throw Error("card");
    const card = normalizeCard({name:raw.name,type_line:raw.type,mana_cost:raw.manaCost,
      power:raw.power,toughness:raw.toughness,keywords:raw.keywords,oracle_text:raw.text,
      card_faces:raw.name.includes(" // ") ? [] : undefined});
    if (/\bLand\b/.test(card.type) && !/\bBasic\b/.test(card.type)) {
      // Practice approximation for utility lands, fetches and conditional sources.
      card.trainingColors = colors.split("").filter(c=>raw.colorIdentity?.includes(c)).join("") || colors;
    }
    return {card,count:raw.count};
  }
  const entries = data.mainBoard.filter(item=>!item.side || item.side==="a").map(entry);
  const commanders = data.commander?.filter(item=>!item.side || item.side==="a").map(entry);
  if (commanders?.length!==1 || commanders[0].count!==1 ||
      entries.reduce((sum,e)=>sum+e.count,0)!==99) throw Error("size");
  return {entries,size:99,commander:commanders[0].card};
}

export async function fetchPresets(request=fetch) {
  const decks = [];
  for (const [i,file] of files.entries()) {
    const response = await request("https://mtgjson.com/api/v5/decks/"+file+".json",
      {signal:AbortSignal.timeout(20000),headers:{Accept:"application/json"}});
    if (!response.ok) throw Error("download");
    decks.push(readPreset(await response.json(),i===0 ? "WUB" : "GWU"));
  }
  return decks;
}

export async function servePrecons(res) {
  res.setHeader("Content-Type","application/json");
  res.setHeader("Cache-Control","no-store");
  try { res.end(JSON.stringify(await fetchPresets())); }
  catch { res.statusCode=502; res.end("{}"); }
}
