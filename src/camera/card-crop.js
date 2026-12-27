// Resample from the oriented original, never from the annotated preview.
export function flattenCard(source,preview,card) {
  const scaleX=(source.videoWidth || source.width)/preview.width;
  const scaleY=(source.videoHeight || source.height)/preview.height;
  const patch=document.createElement("canvas");
  patch.width=Math.max(1,Math.round(card.w*scaleX));
  patch.height=Math.max(1,Math.round(card.h*scaleY));
  const ctx=patch.getContext("2d");
  ctx.drawImage(source,card.left*scaleX,card.top*scaleY,card.w*scaleX,card.h*scaleY,
    0,0,patch.width,patch.height);
  const pixels=ctx.getImageData(0,0,patch.width,patch.height).data;
  const points=card.corners.map(([x,y])=>[(x-card.left)*scaleX,(y-card.top)*scaleY]);
  if (card.tapped) points.push(points.shift());
  const [a,b,c,d,e,f,g,h]=cardProjection(points);
  const crop=document.createElement("canvas");
  crop.width=224;
  crop.height=312;
  const out=crop.getContext("2d");
  const frame=out.createImageData(224,312);
  for (let y=0;y<312;y++) {
    const v=y/311;
    for (let x=0;x<224;x++) {
      const u=x/223, w=1+g*u+h*v;
      const px=Math.max(0,Math.min(patch.width-1,Math.round((a*u+b*v+c)/w)));
      const py=Math.max(0,Math.min(patch.height-1,Math.round((d*u+e*v+f)/w)));
      const i=4*(py*patch.width+px), j=4*(y*224+x);
      frame.data[j]=pixels[i]; frame.data[j+1]=pixels[i+1];
      frame.data[j+2]=pixels[i+2]; frame.data[j+3]=255;
    }
  }
  out.putImageData(frame,0,0);
  return crop;
}

// Map a unit rectangle into the four observed corners. Perspective changes
// spacing along each edge, even when the top and bottom edges are parallel.
export function cardProjection([[x0,y0],[x1,y1],[x2,y2],[x3,y3]]) {
  const dx=x0-x1+x2-x3, dy=y0-y1+y2-y3;
  const ax=x1-x2, ay=y1-y2, bx=x3-x2, by=y3-y2;
  const det=ax*by-ay*bx;
  let g=0,h=0;
  if (Math.abs(det)>1e-6) {
    g=(dx*by-dy*bx)/det;
    h=(ax*dy-ay*dx)/det;
    // Degenerate corners can put the horizon inside the crop.
    if (Math.min(1+g,1+h,1+g+h)<.01) g=h=0;
  }
  return [x1*(1+g)-x0,x3*(1+h)-x0,x0,y1*(1+g)-y0,y3*(1+h)-y0,y0,g,h];
}
