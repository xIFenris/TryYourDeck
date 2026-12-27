import { normalizeName } from "../services/catalog.js";

// Low-frequency differences within the illustration and across the whole card.
export function fingerprint(rgba) {
  const values=[];
  for (const [left,top,w,h] of [[1,1,6,9],[0,0,8,18]]) {
    for (let y=top;y<top+h;y++) for (let x=left;x<left+w;x++) {
      const i=4*(y*9+x);
      for (const j of [i+4,i+(y===17 ? -36 : 36)]) {
        const delta=rgba[i]-rgba[j]+2*(rgba[i+1]-rgba[j+1])+rgba[i+2]-rgba[j+2];
        values.push(Math.abs(delta)<18 ? 0 : Math.sign(delta));
      }
    }
  }
  return values;
}

export function similarity(a,b) {
  let matches=0, edges=0;
  for (let i=0;i<a.length;i++) {
    if (!a[i] && !b[i]) continue;
    const weight=i<108 ? 2 : 1;
    edges+=weight;
    if (a[i]===b[i]) matches+=weight;
  }
  return edges<24 ? 0 : matches/edges;
}

export function deckHit(hits,names,min=.67,margin=.055) {
  const lookup = new Map(names.map((name,i)=>[normalizeName(name),i]));
  const scores = new Map();
  for (const [name,score] of hits) {
    if (typeof name!=="string" || !Number.isFinite(score)) continue;
    const key=normalizeName(name);
    scores.set(key,Math.max(scores.get(key)??-1,score));
  }
  const ranked=[...scores].sort((a,b)=>b[1]-a[1]);
  if (!ranked.length || ranked[0][1]<min || ranked[0][1]-(ranked[1]?.[1]??0)<margin) return null;
  return lookup.get(ranked[0][0]) ?? null;
}

export function stableVote(history,hit) {
  history.push(hit);
  if (history.length>3) history.shift();
  return hit!==null && history.filter(v=>v===hit).length>=2 ? hit : null;
}
