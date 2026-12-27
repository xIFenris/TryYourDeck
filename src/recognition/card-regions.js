import { tablePosition } from "./table-zones.js";
// Erode isolated noise, then measure each connected foreground region separately.
export function locateCards(background, frame, width, height, threshold = 48, points) {
  const size = width * height;
  const mask = new Uint8Array(size);
  const stack = new Int32Array(size);
  const regions = [];
  for (let pixel = 0; pixel < size; pixel++) {
    const i = pixel * 4;
    const delta = Math.abs(frame[i] - background[i])
      + Math.abs(frame[i+1] - background[i+1]) + Math.abs(frame[i+2] - background[i+2]);
    if (delta >= threshold * 3) mask[pixel] = 1;
  }
  for (let y = 2; y < height - 2; y++) {
    for (let x = 2; x < width - 2; x++) {
      const i = y * width + x;
      if (mask[i] && mask[i-1] && mask[i+1] && mask[i-width] && mask[i+width]) mask[i] = 2;
    }
  }

  const offsets = [-1, 1, -width, width];
  for (let seed = 0; seed < size; seed++) {
    if (mask[seed] !== 2) continue;
    let left = width, top = height, right = 0, bottom = 0, count = 0;
    let length = 1;
    stack[0] = seed;
    mask[seed] = 0;
    while (length) {
      const index = stack[--length];
      const x = index % width, y = Math.floor(index / width);
      count++;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
      for (const offset of offsets) {
        const next = index + offset;
        if (mask[next] !== 2) continue;
        mask[next] = 0;
        stack[length++] = next;
      }
    }
    const card = measure(left, top, right, bottom, count, width, height, points);
    if (card) regions.push(card);
  }
  return regions.sort((a, b) => a.x - b.x);
}

function measure(left, top, right, bottom, count, width, height, points) {
  const w = right - left + 1, h = bottom - top + 1;
  const ratio = Math.max(w, h) / Math.min(w, h);
  if (count < width * height * 0.006 || count > width * height * 0.2
    || count < w * h * 0.55 || ratio < 1.15 || ratio > 1.85) return null;
  const x = (left + w / 2) / width, y = (top + h / 2) / height;
  const position = tablePosition(x,y,points);
  if (!position) return null;
  return { left, top, w, h, ...position, tapped: w > h };
}

