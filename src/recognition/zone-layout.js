const rect=(x,y,r,b)=>[[x,y],[r,y],[r,b],[x,b]];
export function initialLayout(optical=false) {
  const h=optical ? .78 : 1;
  return {field:rect(0,0,.75,.75*h),deck:rect(.75,0,1,h),
    hand:rect(0,.75*h,.75,h),gesture:rect(0,.78,1,1)};
}
const cross=([x,y],[a,b],[u,v])=>(a-x)*(v-y)-(b-y)*(u-x);
const clamp=n=>Math.max(0,Math.min(1,n));
export function validZone(points) {
  return Array.isArray(points) && points.length===4 &&
    points.every(p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&n>=0&&n<=1)) &&
    points.every((p,i)=>cross(p,points[(i+1)%4],points[(i+2)%4])>.0025);
}

export function dragZone(points,index,dx,dy) {
  if (index<0) {
    const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
    dx=Math.max(-Math.min(...xs),Math.min(1-Math.max(...xs),dx));
    dy=Math.max(-Math.min(...ys),Math.min(1-Math.max(...ys),dy));
  }
  const next=points.map(([x,y],i)=>index<0||index===i?[clamp(x+dx),clamp(y+dy)]:[x,y]);
  return validZone(next)?next:points;
}

export const contains=(points,x,y)=>points.every((p,i)=>cross(p,points[(i+1)%4],[x,y])>=-1e-8);
export function zoneAt(layout,x,y) {
  if (layout.gesture && contains(layout.gesture,x,y)) return null;
  for (const zone of ["deck","hand","field"]) {
    if (layout[zone] && contains(layout[zone],x,y)) return zone;
  }
  return null;
}

export function interpolate([a,b,c,d],u,v) {
  const blend=i=>(1-v)*(a[i]*(1-u)+b[i]*u)+v*(d[i]*(1-u)+c[i]*u);
  return [blend(0),blend(1)];
}

// Invert the corner interpolation in both axes, including tilted top edges.
export function fieldCoordinates(points,x,y) {
  let lo=0, hi=1;
  for (let i=0;i<16;i++) {
    const v=(lo+hi)/2;
    if (cross(interpolate(points,0,v),interpolate(points,1,v),[x,y])>0) lo=v;
    else hi=v;
  }
  const v=(lo+hi)/2,[a,b]=interpolate(points,0,v),[c,d]=interpolate(points,1,v);
  const u=((x-a)*(c-a)+(y-b)*(d-b))/((c-a)**2+(d-b)**2);
  return {x:.75*clamp(u),y:.75*v,zone:"field"};
}
