// Reminders only. A keyword listing cannot establish the current board effects.
export function attackNotes(card, turn) {
  if (!card?.identity) return [];
  const notes = [];
  if (card.tapped) notes.push("Getappt");
  if (card.identity.defender) notes.push("Verteidiger prüfen · 702.3");
  if (card.entered === turn) notes.push(card.identity.haste
    ? "Eile prüfen · 702.10" : "Neu im Spiel · Einsatzverzögerung prüfen · 302.6");
  if (card.identity.vigilance) notes.push("Wachsamkeit prüfen · 702.20");
  return notes;
}
