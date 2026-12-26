// Placeholder recognizer adapter. Replace this with hand/card tracking later.
// This module emits candidate events only; it never mutates game state.
import { createInteractionEvent } from "./interaction-events.js";
import { GESTURE_CATALOG } from "./gesture-catalog.js";

export function createGestureCandidate(gestureName, details = {}) {
  const definition = GESTURE_CATALOG.find(item => item.name === gestureName);
  if (definition?.status !== "APPROVED_FOR_PROTOTYPE") return null;
  return createInteractionEvent(definition.intent, {
    ...details,
    source: "gesture-placeholder",
    confidence: details.confidence ?? 0.25,
    requiresConfirmation: true
  });
}

export function getGestureDefinition(gestureName) {
  return GESTURE_CATALOG.find(item => item.name === gestureName) ?? null;
}
