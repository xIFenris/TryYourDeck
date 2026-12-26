// Fixed overhead view, one contrasting card on a calibrated empty mat.
// Ignore borders, occlusions, sparse shapes and implausible card proportions.
export function locateCard(background, frame, width, height, threshold = 48) {
  let left = width, top = height, right = 0, bottom = 0, count = 0;
  const changed = i => Math.abs(frame[i] - background[i])
    + Math.abs(frame[i+1] - background[i+1]) + Math.abs(frame[i+2] - background[i+2]) >= threshold * 3;
  for (let y = 2; y < height - 2; y++) {
    for (let x = 2; x < width - 2; x++) {
      const i = (y * width + x) * 4;
      if (!changed(i) || !changed(i-4) || !changed(i+4)
        || !changed(i-width*4) || !changed(i+width*4)) continue;
      count++;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  const w = right - left + 1, h = bottom - top + 1;
  const ratio = Math.max(w, h) / Math.min(w, h);
  if (!count || count < width * height * 0.006 || count > width * height * 0.2
    || count < w * h * 0.55 || ratio < 1.15 || ratio > 1.85) return null;
  const x = (left + w / 2) / width, y = (top + h / 2) / height;
  const zone = x >= 0.75 ? "deck" : y >= 0.75 ? "hand" : "field";
  return { left, top, w, h, x, y, zone, tapped: w > h };
}

export function createTableTracker() {
  let anchor, previous, stable = 0, missing = 0;
  return function observe(card) {
    missing = card ? 0 : missing + 1;
    if (missing > 20) anchor = null;
    if (!card || !previous || previous.zone !== card.zone || previous.tapped !== card.tapped
      || Math.hypot(previous.x - card.x, previous.y - card.y) > 0.025) {
      previous = card;
      stable = 0;
      return null;
    }
    if (++stable !== 3) return null;
    const from = anchor;
    anchor = card;
    if (!from) return null;
    if (from.zone === "deck" && card.zone === "hand") return "DRAW_CARD";
    if (from.zone === "hand" && card.zone === "field") return "PLAY_CARD";
    if (from.zone !== "field" || card.zone !== "field") return null;
    const distance = Math.hypot(from.x - card.x, from.y - card.y);
    if (from.tapped !== card.tapped && distance < 0.12) return card.tapped ? "TAP_CARD" : "UNTAP_CARD";
    if (!card.tapped && !from.tapped && from.y - card.y > 0.14 && Math.abs(from.x - card.x) < 0.1)
      return "DECLARE_ATTACKER";
    return null;
  };
}
