// The planner only receives the bot's current hand and visible resources.
const sources = new Map(Object.entries({
  Plains: "W", Island: "U", Swamp: "B", Mountain: "R", Forest: "G", Wastes: "C"
}));

export function sourceColor(card) {
  if (!card.type?.includes("Basic") || !card.type.includes("Land")) return null;
  return sources.get(card.name.replace(/^Snow-Covered /, "")) ?? null;
}

export function payment(mana, lands) {
  if (!/^(?:\{(?:\d+|[WUBRGC])\})+$/.test(mana)) return null;
  const available = lands.flatMap((land, i) => land.tapped ? [] : [i]);
  const spent = [];
  let generic = 0;
  for (const [,symbol] of mana.matchAll(/\{(\w+)\}/g)) {
    if (/^\d+$/.test(symbol)) {
      generic += Number(symbol);
      continue;
    }
    const position = available.findIndex(i => lands[i].color === symbol);
    if (position === -1) return null;
    spent.push(...available.splice(position, 1));
  }
  return available.length >= generic ? spent.concat(available.slice(0, generic)) : null;
}

function score(card, cost, style) {
  const [power, health] = /^\d+\/\d+$/.test(card.stats) ? card.stats.split("/").map(Number) : [0,0];
  switch (style) {
    case "aggro": return (card.defender ? 0 : power * (card.haste ? 3 : 2)) + health * .25;
    case "control": return 2 * health + power * .5 + Number(Boolean(card.vigilance));
    case "midrange": return power + health + Number(Boolean(card.vigilance || card.haste));
    default: return cost.length;
  }
}

// Each choice already includes a payable cost and the land that makes it possible.
export function mainOptions(hand, lands, style = "classic", allowLand = true) {
  const colors = new Map();
  hand.forEach((card, index) => {
    const color = sourceColor(card);
    if (allowLand && color && !colors.has(color)) colors.set(color, { index, color });
  });
  const landChoices = colors.size ? [...colors.values()] : [null];
  const options = [];
  for (const land of landChoices) {
    const available = land ? [...lands, {color:land.color}] : lands;
    const seen = new Set();
    hand.forEach((card, index) => {
      if (!card.creature || /\b(Token|Land)\b/.test(card.type) || seen.has(card.name)) return;
      seen.add(card.name);
      const cost = payment(card.mana, available);
      if (cost) options.push({ land, spell:{index,cost}, score:score(card,cost,style) });
    });
  }
  if (!options.length) return [{ land:landChoices[0], spell:null }];
  return options.sort((a,b) => b.score - a.score).slice(0,12)
    .map(({land,spell}) => ({land,spell}));
}

export function planMain(hand, lands, style) {
  return mainOptions(hand, lands, style)[0];
}
