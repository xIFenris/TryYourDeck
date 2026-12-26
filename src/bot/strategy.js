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

function bestCreature(hand, lands) {
  let best = null;
  hand.forEach((card, index) => {
    if (!card.creature || /\b(Token|Land)\b/.test(card.type)) return;
    const cost = payment(card.mana, lands);
    if (cost && (!best || cost.length > best.cost.length)) best = { index, cost };
  });
  return best;
}

export function planMain(hand, lands) {
  let land = null;
  let spell = bestCreature(hand, lands);
  const tried = new Set();
  hand.forEach((card, index) => {
    const color = sourceColor(card);
    if (!color || tried.has(color)) return;
    tried.add(color);
    const option = bestCreature(hand, [...lands, {color}]);
    if (!land || (option && (!spell || option.cost.length > spell.cost.length))) {
      land = { index, color };
      spell = option;
    }
  });
  return { land, spell };
}
