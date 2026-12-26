// Gesture catalogue: user-approved mappings vs suggestions awaiting review.
// No camera recognition is implemented here; these are intent definitions only.
export const GESTURE_CATALOG = Object.freeze([
  { id: "G-001", name: "DOUBLE_TAP_TABLE", label: "Twice tap the table", intent: "ENTER_BATTLE", origin: "USER", status: "APPROVED_FOR_PROTOTYPE", notes: "Recognize two distinct taps in a short time window." },
  { id: "G-002", name: "HAND_SWEEP_OUT", label: "Extend hand / sweep outward", intent: "END_TURN", origin: "USER", status: "APPROVED_FOR_PROTOTYPE", notes: "High-risk action; show end-turn prompt before execution." },
  { id: "G-003", name: "CARD_PULL_FORWARD", label: "Pull a creature forward", intent: "DECLARE_ATTACKER", origin: "USER", status: "APPROVED_FOR_PROTOTYPE", notes: "Bind to the tracked card object, not just a generic hand motion." },
  { id: "G-004", name: "SINGLE_TAP_CONFIRM", label: "Single tap", intent: "CONFIRM_ATTACK", origin: "USER", status: "APPROVED_FOR_PROTOTYPE", notes: "Only valid while an attack declaration is pending." },
  { id: "G-101", name: "OPEN_PALM_PAUSE", label: "Hold open palm above table", intent: "PAUSE_RECOGNITION", origin: "ASSISTANT_SUGGESTION", status: "REVIEW_REQUIRED", notes: "Potential way to temporarily suppress camera triggers; please approve/reject." },
  { id: "G-102", name: "POINT_AT_CARD", label: "Point at a card and hold briefly", intent: "SELECT_CARD", origin: "ASSISTANT_SUGGESTION", status: "REVIEW_REQUIRED", notes: "Could select/highlight a card without mouse; requires robust hand/card tracking." },
  { id: "G-103", name: "SMALL_CIRCLE", label: "Draw a small circle in the air", intent: "UNDO_LAST_ACTION", origin: "ASSISTANT_SUGGESTION", status: "REVIEW_REQUIRED", notes: "Candidate undo gesture; must never silently undo irreversible actions." },
  { id: "G-104", name: "TWO_FINGERS_UP", label: "Raise two fingers briefly", intent: "PASS_PRIORITY", origin: "ASSISTANT_SUGGESTION", status: "REVIEW_REQUIRED", notes: "Potential priority/pass shortcut; only useful once priority rules are implemented." },
  { id: "G-105", name: "PALM_DOWN_HOLD", label: "Hold palm down near table", intent: "CANCEL_PENDING_ACTION", origin: "ASSISTANT_SUGGESTION", status: "REVIEW_REQUIRED", notes: "Potential cancel gesture for a pending confirmation." }
]);
export const REVIEW_REQUIRED_GESTURES = GESTURE_CATALOG.filter(item => item.status === "REVIEW_REQUIRED");
