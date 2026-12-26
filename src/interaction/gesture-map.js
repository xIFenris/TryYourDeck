import { InteractionIntent, createInteractionEvent } from "./interaction-events.js";
// Placeholder mapping only. Real vision-based gesture recognition is planned later.
export const GESTURE_PLACEHOLDERS = Object.freeze({
  DOUBLE_TAP_TABLE: InteractionIntent.ENTER_BATTLE,
  HAND_SWEEP_OUT: InteractionIntent.END_TURN,
  CARD_PULL_FORWARD: InteractionIntent.DECLARE_ATTACKER,
  SINGLE_TAP_CONFIRM: InteractionIntent.CONFIRM_ATTACK
});
export function mapPlaceholderGesture(gestureName, details = {}) {
  const intent = GESTURE_PLACEHOLDERS[gestureName];
  if (!intent) return null;
  return createInteractionEvent(intent, { ...details, source: "gesture-placeholder", confidence: 0.25, requiresConfirmation: true });
}
