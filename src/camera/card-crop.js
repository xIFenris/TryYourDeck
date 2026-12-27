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
  const [a,b,c,d]=points;
  const crop=document.createElement("canvas");
  crop.width=224;
  crop.height=312;
  const out=crop.getContext("2d");
  const frame=out.createImageData(224,312);
  for (let y=0;y<312;y++) {
    const v=y/311;
    const left=a[0]+v*(d[0]-a[0]),right=b[0]+v*(c[0]-b[0]);
    const low=a[1]+v*(d[1]-a[1]),high=b[1]+v*(c[1]-b[1]);
    for (let x=0;x<224;x++) {
      const px=Math.min(patch.width-1,Math.round(left+x*(right-left)/223));
      const py=Math.min(patch.height-1,Math.round(low+x*(high-low)/223));
      const i=4*(py*patch.width+px), j=4*(y*224+x);
      frame.data[j]=pixels[i]; frame.data[j+1]=pixels[i+1];
      frame.data[j+2]=pixels[i+2]; frame.data[j+3]=255;
    }
  }
  out.putImageData(frame,0,0);
  return crop;
}
