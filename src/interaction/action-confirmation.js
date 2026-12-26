// Guard layer: intents must be reviewed/confirmed before game actions are dispatched.
const HIGH_RISK_INTENTS = new Set(["END_TURN", "CONFIRM_ATTACK", "DECLARE_ATTACKER"]);
export function shouldAskConfirmation(event, minimumConfidence = 0.8) {
  if (!event) return true;
  return event.requiresConfirmation || HIGH_RISK_INTENTS.has(event.intent) || event.confidence < minimumConfidence;
}
export function getPendingInteraction(event) {
  if (!event) return null;
  return { ...event, status: "PENDING_CONFIRMATION", prompt: `Confirm action: ${event.intent}` };
}
