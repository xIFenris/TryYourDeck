import { defaultField, moveCorner } from "../recognition/table-zones.js";

export function alignment(find,canvas,changed) {
  let turns=0, mirrored=false, points=defaultField, drag=null;
  const edit=find("edit-field");
  const height=()=>find("optical").checked ? Math.round(canvas.height*.78) : canvas.height;
  function refresh(rotated=false) {
    drag=null;
    canvas.classList.toggle("editing",edit.checked);
    changed(rotated);
  }
  find("rotate-table").onclick=()=>{
    turns=(turns+1)%4;
    find("rotate-table").textContent="Drehen ↻ · "+turns*90+"°";
    refresh(true);
  };
  find("mirror-table").onchange=()=>{
    mirrored=find("mirror-table").checked;
    refresh(true);
  };
  edit.onchange=()=>refresh();
  find("reset-field").onclick=()=>{ points=defaultField; refresh(); };
  function pointer(event) {
    const rect=canvas.getBoundingClientRect();
    const scale=Math.min(rect.width/canvas.width,rect.height/canvas.height);
    return [(event.clientX-rect.left-rect.width/2)/scale+canvas.width/2,
      (event.clientY-rect.top-rect.height/2)/scale+canvas.height/2];
  }
  canvas.onpointerdown=e=>{
    if (!edit.checked || find("card-search").open || !e.isPrimary) return;
    const [x,y]=pointer(e);
    const distances=points.map(([u,v])=>Math.hypot(u*canvas.width-x,v*height()-y));
    const distance=Math.min(...distances);
    if (distance>30) return;
    drag=distances.indexOf(distance);
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if (drag===null || !canvas.hasPointerCapture(e.pointerId)) return;
    const [x,y]=pointer(e);
    points=moveCorner(points,drag,x/canvas.width,y/height());
  };
  canvas.onlostpointercapture=()=>{drag=null;};
  function size(source) {
    const w=source.videoWidth || source.width, h=source.videoHeight || source.height;
    return turns%2 ? [h,w] : [w,h];
  }
  function draw(ctx,source) {
    const {width:w,height:h}=ctx.canvas;
    ctx.save();
    ctx.translate(w/2,h/2);
    ctx.scale(mirrored ? -1 : 1,1);
    ctx.rotate(turns*Math.PI/2);
    const [x,y]=turns%2 ? [h,w] : [w,h];
    ctx.drawImage(source,-x/2,-y/2,x,y);
    ctx.restore();
  }
  function oriented(source) {
    if (!source || (!turns && !mirrored)) return source;
    const copy=document.createElement("canvas");
    [copy.width,copy.height]=size(source);
    draw(copy.getContext("2d"),source);
    return copy;
  }
  function overlay(ctx) {
    const w=canvas.width,h=height();
    const [a,b,c,d]=points.map(([x,y])=>[x*w,y*h]);
    ctx.save();
    ctx.strokeStyle="#ffda85";
    ctx.lineWidth=2;
    ctx.beginPath();
    ctx.moveTo(...a);
    for (const p of [b,c,d,a]) ctx.lineTo(...p);
    ctx.fillStyle="#ffda8512";
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(b[0],0); ctx.lineTo(...b);
    ctx.moveTo(...c); ctx.lineTo(c[0],h);
    ctx.moveTo(0,d[1]); ctx.lineTo(...d);
    ctx.stroke();
    if (edit.checked) for (const p of [a,b,c,d]) {
      ctx.beginPath(); ctx.arc(...p,9,0,Math.PI*2);
      ctx.fillStyle="#65ffce"; ctx.fill(); ctx.stroke();
    }
    ctx.restore();
    return [["FELD",a[0]+10,a[1]+14],["DECK",w-35,14],["HAND",w*.32,h-5]];
  }
  return {draw,oriented,overlay,height, get points(){return points;},get editing(){return edit.checked;},
    resize(source) {
      const [w,h]=size(source);
      if (w && h) canvas.height=Math.round(canvas.width*h/w);
    }};
}
