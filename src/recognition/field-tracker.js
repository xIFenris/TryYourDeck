import { createTableTracker } from "./table-tracker.js";

// Bind horizontal positions once. Never renumber a neighbour when a card disappears.
export function createFieldTracker(cards, ids) {
  if (cards.length < 2 || cards.length > ids.length) return null;
  const slots = cards.map((card, i) => ({
    id: ids[i], x: card.x, area: card.w * card.h, observe: createTableTracker()
  }));
  if (cards.some((card, i) => card.zone !== "field" || (i && card.x - cards[i-1].x < .13))) return null;

  let missing = 0;
  let blocked = false;
  function observe(positions) {
    const valid = positions.length === slots.length && positions.every((card, i) => {
      const slot = slots[i];
      const scale = card.w * card.h / slot.area;
      return card.zone === "field" && Math.abs(slot.x - card.x) < .06 && scale > .65 && scale < 1.45;
    });
    if (blocked) return { warning: "Bitte mit M neu zuordnen." };
    if (!valid) {
      slots.forEach(slot => slot.observe(null));
      if (++missing > 20) blocked = true;
      return { warning: "Karten trennen und in ihre Spalten zurücklegen." };
    }
    missing = 0;
    const events = [];
    slots.forEach((slot, i) => {
      const intent = slot.observe(positions[i]);
      if (intent) events.push({ intent, targetId: slot.id });
    });
    if (events.length > 1) {
      blocked = true;
      return { warning: "Mehrere Bewegungen. Mit M neu zuordnen." };
    }
    return { ids: slots.map(slot => slot.id), candidate: events[0] };
  }
  return observe;
}
