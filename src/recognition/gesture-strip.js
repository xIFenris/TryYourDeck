import { interpolate } from "./zone-layout.js";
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

// Resample the selected quadrilateral into a horizontal gesture strip.
export function gestureReader(points,width,height) {
  const w=240,h=40, indices=new Uint32Array(w*h);
  const before=new Uint8Array(w*h*4),after=before.slice();
  for (let i=0;i<indices.length;i++) {
    const [x,y]=interpolate(points,(i%w+.5)/w,(Math.floor(i/w)+.5)/h);
    indices[i]=4*(Math.floor(y*height)*width+Math.floor(x*width));
  }
  return (bg,frame,threshold)=>{
    for (let i=0;i<indices.length;i++) {
      const j=indices[i];
      for (let k=0;k<3;k++) {
        before[i*4+k]=bg[j+k];
        after[i*4+k]=frame[j+k];
      }
    }
    return readStrip(before,after,w,0,h,threshold);
  };
}
