export function shuffle(cards, random) {
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i+1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
}

// Copies are represented by pool indices. Mulligan choices refer to hand slots.
export function deal(pool,random=Math.random) {
  const cards=pool.flatMap(({count,commander},index)=>commander?[]:Array(count).fill(index));
  shuffle(cards,random);
  return {hand:cards.slice(0,7),library:cards.slice(7),bottom:[]};
}

export function markBottom(state,slot) {
  const v=state.virtual;
  if (!v || state.phase!=="OPENING" || !Number.isInteger(slot) || v.hand[slot]===undefined) return state;
  const bottom=v.bottom.includes(slot)?v.bottom.filter(i=>i!==slot):[...v.bottom,slot];
  if (bottom.length>state.guided.redraws) return state;
  return {...state,virtual:{...v,bottom}};
}

export function keep(v) {
  return {hand:v.hand.filter((_,i)=>!v.bottom.includes(i)),
    library:[...v.library,...v.bottom.map(i=>v.hand[i])],bottom:[]};
}
