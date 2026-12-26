// Stable event vocabulary shared by vision, gesture recognition and game actions.
export const InteractionIntent = Object.freeze({
  DRAW_CARD: "DRAW_CARD", PLAY_CARD: "PLAY_CARD", TAP_CARD: "TAP_CARD", UNTAP_CARD: "UNTAP_CARD",
  ENTER_BATTLE: "ENTER_BATTLE", DECLARE_ATTACKER: "DECLARE_ATTACKER", CONFIRM_ATTACK: "CONFIRM_ATTACK", END_TURN: "END_TURN"
});
export function createInteractionEvent(intent, details = {}) {
  return { intent, source: details.source ?? "placeholder", confidence: details.confidence ?? 0, targetId: details.targetId ?? null, timestamp: details.timestamp ?? Date.now(), requiresConfirmation: details.requiresConfirmation ?? true };
}
