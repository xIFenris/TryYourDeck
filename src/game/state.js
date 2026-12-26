// Central default game state. Keep UI-specific details out of this module.
export function createInitialGameState() {
  return {
    turn: 1,
    phase: "MAIN_PHASE",
    creatures: Array.from({ length: 4 }, (_, i) => ({ id: i + 1, tapped: false })),
    attackers: [],
    players: {
      player: { name: "You", life: 20, handCount: 7, libraryCount: 60, graveyardCount: 0 },
      bot: { name: "Deck-Bot", life: 20, handCount: 5, libraryCount: 60, graveyardCount: 0 }
    },
    log: [{ turn: 1, message: "Duel table ready." }]
  };
}
