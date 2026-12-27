import { zoneAt, fieldCoordinates } from "./zone-layout.js";
// Clockwise from the upper left, relative to the table above the gesture strip.
export const defaultField = [[0,0],[.75,0],[.75,.75],[0,.75]];
const cross = ([x,y],[a,b],[u,v]) => (a-x)*(v-y)-(b-y)*(u-x);

export function moveCorner(points,index,x,y) {
  const next = points.slice();
  next[index] = [Math.max(0,Math.min(.88,x)),Math.max(0,Math.min(.86,y))];
  const [a,b,c,d] = next;
  if (b[0]-a[0]<.2 || c[0]-d[0]<.2 || c[1]-b[1]<.2 || d[1]-a[1]<.2 ||
      next.some((p,i)=>!(cross(p,next[(i+1)%4],next[(i+2)%4])>.04))) return points;
  return next;
}

export function tablePosition(x,y,points=defaultField) {
  if (!Array.isArray(points)) {
    const zone=zoneAt(points,x,y);
    if (!zone) return null;
    return zone==="field"?fieldCoordinates(points.field,x,y):{x,y,zone};
  }
  const [a,b,c,d] = points;
  const p = [x,y];
  // Continue the right boundary vertically beyond the two right corners.
  const t = Math.max(0,Math.min(1,(y-b[1])/(c[1]-b[1])));
  if (x>=b[0]+t*(c[0]-b[0])) return {x,y,zone:"deck"};
  const s = Math.max(0,Math.min(1,(x-d[0])/(c[0]-d[0])));
  if (y>=d[1]+s*(c[1]-d[1])) return {x,y,zone:"hand"};
  if (cross(a,b,p)<0 || cross(d,a,p)<0) return null;
  if (points===defaultField) return {x,y,zone:"field"};
  // Invert the bilinear field map to keep card columns aligned on a slanted mat.
  let lo=0, hi=1;
  for (let i=0;i<16;i++) {
    const v=(lo+hi)/2;
    const left=[a[0]+v*(d[0]-a[0]),a[1]+v*(d[1]-a[1])];
    const right=[b[0]+v*(c[0]-b[0]),b[1]+v*(c[1]-b[1])];
    if (cross(left,right,p)>0) lo=v;
    else hi=v;
  }
  const v=(lo+hi)/2;
  const left=a[0]+v*(d[0]-a[0]), right=b[0]+v*(c[0]-b[0]);
  return {x:.75*(x-left)/(right-left),y:.75*v,zone:"field"};
}
