import { tablePosition } from "./table-zones.js";
// Erode isolated noise, then measure each connected foreground region separately.
export function locateCards(background, frame, width, height, threshold = 48, points) {
  const size = width * height;
  const mask = new Uint8Array(size);
  const stack = new Int32Array(size);
  const regions = [];
  // A slanted card can have a square bounding box. Measure spans within
  // individual rows and columns, including low-contrast artwork between edges.
  const rowMin = new Int32Array(height).fill(width), rowMax = new Int32Array(height);
  const colMin = new Int32Array(width).fill(height), colMax = new Int32Array(width);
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
      rowMin[y] = Math.min(rowMin[y],x);
      rowMax[y] = Math.max(rowMax[y],x);
      colMin[x] = Math.min(colMin[x],y);
      colMax[x] = Math.max(colMax[x],y);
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
    const corners=[[width,height],[0,height],[0,0],[width,0]];
    let horizontal=0, vertical=0, envelope=0;
    for (let y=top;y<=bottom;y++) {
      const l=rowMin[y], r=rowMax[y];
      if (l+y<corners[0][0]+corners[0][1]) corners[0]=[l,y];
      if (r-y>corners[1][0]-corners[1][1]) corners[1]=[r,y];
      if (r+y>corners[2][0]+corners[2][1]) corners[2]=[r,y];
      if (l-y<corners[3][0]-corners[3][1]) corners[3]=[l,y];
      const span=r-l+1;
      horizontal=Math.max(horizontal,span);
      envelope+=span;
      rowMin[y]=width;
      rowMax[y]=0;
    }
    for (let x=left;x<=right;x++) {
      vertical=Math.max(vertical,colMax[x]-colMin[x]+1);
      colMin[x]=height;
      colMax[x]=0;
    }
    const card = measure(left, top, right, bottom, count, width, height, points,
      horizontal, vertical, envelope);
    if (card) regions.push({...card,corners});
  }
  return regions.sort((a, b) => a.x - b.x);
}

function measure(left, top, right, bottom, count, width, height, points, horizontal, vertical, envelope) {
  const w = right - left + 1, h = bottom - top + 1;
  const ratio = Math.max(horizontal, vertical) / Math.min(horizontal, vertical);
  if (envelope < width * height * 0.006 || w*h > width * height * 0.2
    || envelope < w*h*.58 || count < envelope*.16 || ratio < 1.08 || ratio > 1.85) return null;
  const x = (left + w / 2) / width, y = (top + h / 2) / height;
  const position = tablePosition(x,y,points);
  if (!position) return null;
  return { left, top, w, h, ...position, tapped: horizontal > vertical };
}

