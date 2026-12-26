// The strip is reserved for gestures. The upper edge guards against card handling.
export function readStrip(background, frame, width, top, height, threshold) {
  let count = 0, sum = 0, edge = 0, guard = 0, min = width, max = 0;
  const depth = height - top;
  for (let y = top; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const delta = Math.abs(frame[i] - background[i])
        + Math.abs(frame[i+1] - background[i+1]) + Math.abs(frame[i+2] - background[i+2]);
      if (delta < threshold * 3) continue;
      if (y < top + depth * .1) guard++;
      if (y >= height - depth * .16) edge++;
      count++;
      sum += x;
      min = Math.min(min, x);
      max = Math.max(max, x);
    }
  }
  const area = depth * width;
  if (guard > area * .004 || max - min > width * .35) return { blocked: true };
  if (count < area * .015) return { x: null };
  return { x: sum / count / width, fromBottom: edge > area * .002 };
}
