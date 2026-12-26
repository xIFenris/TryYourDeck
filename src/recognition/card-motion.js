import { InteractionIntent, createInteractionEvent } from "../interaction/interaction-events.js";
// Placeholder interface for future camera tracking. No automatic game state changes here.
export const CARD_MOTION_PLACEHOLDERS = Object.freeze({
  HAND_TO_BATTLEFIELD: InteractionIntent.PLAY_CARD,
  DECK_TO_HAND: InteractionIntent.DRAW_CARD,
  ROTATE_ON_BATTLEFIELD: InteractionIntent.TAP_CARD,
  ROTATE_BACK_ON_BATTLEFIELD: InteractionIntent.UNTAP_CARD
});
export function mapPlaceholderCardMotion(motionName, details = {}) {
  const intent = CARD_MOTION_PLACEHOLDERS[motionName];
  if (!intent) return null;
  return createInteractionEvent(intent, { ...details, source: "card-motion-placeholder", confidence: 0.25, requiresConfirmation: true });
}
