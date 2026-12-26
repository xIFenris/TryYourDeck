import { locateCards } from "./card-regions.js";

export function locateCard(...args) {
  const cards = locateCards(...args);
  return cards.length === 1 ? cards[0] : null;
}

export function createTableTracker() {
  let anchor, previous, stable = 0, missing = 0;
  return function observe(card) {
    missing = card ? 0 : missing + 1;
    if (missing > 20) anchor = null;
    if (!card || !previous || previous.zone !== card.zone || previous.tapped !== card.tapped
      || Math.hypot(previous.x - card.x, previous.y - card.y) > 0.025) {
      previous = card;
      stable = 0;
      return null;
    }
    if (++stable !== 3) return null;
    const from = anchor;
    anchor = card;
    if (!from) return null;
    if (from.zone === "deck" && card.zone === "hand") return "DRAW_CARD";
    if (from.zone === "hand" && card.zone === "field") return "PLAY_CARD";
    if (from.zone !== "field" || card.zone !== "field") return null;
    const distance = Math.hypot(from.x - card.x, from.y - card.y);
    if (from.tapped !== card.tapped && distance < 0.12) return card.tapped ? "TAP_CARD" : "UNTAP_CARD";
    if (!card.tapped && !from.tapped && from.y - card.y > 0.14 && Math.abs(from.x - card.x) < 0.1)
      return "DECLARE_ATTACKER";
    return null;
  };
}
