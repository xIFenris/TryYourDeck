// Safe bridge between vision/gesture events and game actions.
// Candidate intents are queued for UI confirmation; no auto-execution yet.
import { shouldAskConfirmation, getPendingInteraction } from "./action-confirmation.js";

export function createInteractionDispatcher({ minimumConfidence = 0.8 } = {}) {
  let pending = null;
  return {
    receive(event) {
      if (!event) return { status: "IGNORED", pending: null };
      if (shouldAskConfirmation(event, minimumConfidence)) {
        pending = getPendingInteraction(event);
        return { status: "PENDING_CONFIRMATION", pending };
      }
      // Intentionally do not execute actions until a rules/action adapter is wired.
      pending = getPendingInteraction(event);
      return { status: "PENDING_CONFIRMATION", pending };
    },
    current() { return pending; },
    clear() { pending = null; }
  };
}
