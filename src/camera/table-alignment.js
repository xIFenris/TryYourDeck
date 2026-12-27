import { initialLayout, contains, dragZone, interpolate, validZone } from "../recognition/zone-layout.js";
import { gestureReader } from "../recognition/gesture-strip.js";

const key="tryyourdeck.layout.v1";
const colors={field:"#ffda85",deck:"#81bfff",hand:"#dba3ff",gesture:"#65ffce"};
const names={field:"FELD",deck:"DECK",hand:"HAND",gesture:"GESTEN"};
export function alignment(find,canvas,changed) {
  let turns=0, mirrored=false, custom={}, drag=null, reader;
  const edit=find("edit-field"), zone=find("zone"), optical=find("optical"), note=find("zone-info");
  const layout=()=>({...initialLayout(optical.checked),...custom});
  const active=()=>({...layout(),...(!optical.checked?{gesture:null}:{})});
  const wide=()=>find("wide-learning").checked && !edit.checked;
  try {
    const saved=JSON.parse(localStorage.getItem(key));
    if (saved && Object.entries(saved).every(([name,p])=>Object.hasOwn(colors,name)&&validZone(p))) {
      custom=saved;
      note.textContent="✓ Bereiche aus diesem Browser geladen.";
    }
  } catch { note.textContent="Layout konnte nicht geladen werden."; }
  find("save-zones").onclick=()=>{
    try {
      localStorage.setItem(key,JSON.stringify(custom));
      note.textContent="✓ Angepasste Bereiche in diesem Browser gespeichert.";
    } catch { note.textContent="Speichern im Browser nicht möglich."; }
  };
  find("forget-zones").onclick=()=>{
    if (!confirm("Alle Bereiche zurücksetzen und das gemerkte Layout entfernen?")) return;
    custom={};
    note.textContent="Standardbereiche aktiv.";
    try { localStorage.removeItem(key); } catch { note.textContent="Nur für diesen Tab zurückgesetzt."; }
    refresh();
  };
  find("finish-zones").onclick=()=>{edit.checked=false;refresh();};
  zone.onchange=()=>refresh();
  const height=()=>canvas.height;
  function refresh(rotated=false) {
    drag=null;
    reader=null;
    find("zone-tools").hidden=!edit.checked;
    find("wide-learning").disabled=edit.checked;
    find("calibrate").disabled=edit.checked || canvas.hidden;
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
  find("reset-field").onclick=()=>{
    delete custom[zone.value];
    note.textContent="Bereich zurückgesetzt · noch nicht gespeichert.";
    refresh();
  };
  function pointer(event) {
    const rect=canvas.getBoundingClientRect();
    const scale=Math.min(rect.width/canvas.width,rect.height/canvas.height);
    return [(event.clientX-rect.left-rect.width/2)/scale+canvas.width/2,
      (event.clientY-rect.top-rect.height/2)/scale+canvas.height/2];
  }
  canvas.onpointerdown=e=>{
    if (!edit.checked || find("card-search").open || !e.isPrimary) return;
    const [x,y]=pointer(e);
    const points=layout()[zone.value];
    const distances=points.map(([u,v])=>Math.hypot(u*canvas.width-x,v*height()-y));
    const distance=Math.min(...distances);
    const index=distance<=Math.min(22,Math.max(9,24*canvas.width/canvas.getBoundingClientRect().width))?distances.indexOf(distance):-1;
    if (index<0 && !contains(points,x/canvas.width,y/height())) return;
    drag={index,x,y,points};
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if (drag===null || !canvas.hasPointerCapture(e.pointerId)) return;
    const [x,y]=pointer(e);
    const next=dragZone(drag.points,drag.index,(x-drag.x)/canvas.width,(y-drag.y)/height());
    if (next===drag.points) { note.textContent="Ecken dürfen sich nicht kreuzen."; return; }
    custom[zone.value]=next;
    note.textContent="Angepasst · mit „Layout merken“ dauerhaft speichern.";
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
  function overlay(ctx,sample) {
    const w=canvas.width,h=height(),labels=[];
    const zones=wide()?{field:[[0,0],[1,0],[1,1],[0,1]]}:active();
    if (edit.checked) zones[zone.value]=layout()[zone.value];
    ctx.save();
    for (const [name,points] of Object.entries(zones)) {
      if (!points) continue;
      const selected=edit.checked && zone.value===name;
      const coords=points.map(([x,y])=>[x*w,y*h]);
      ctx.globalAlpha=edit.checked && !selected ? .38 : 1;
      ctx.strokeStyle=colors[name];
      ctx.lineWidth=selected?2:1;
      ctx.beginPath();
      ctx.moveTo(...coords[0]);
      for (const p of coords.slice(1)) ctx.lineTo(...p);
      ctx.closePath();
      ctx.fillStyle=name==="gesture" && sample?.blocked?"#972f3977":colors[name]+(selected?"38":"12");
      ctx.fill(); ctx.stroke();
      if (name==="gesture") {
        const [x,y]=interpolate(coords,.32,0);
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(...interpolate(coords,.32,1));ctx.stroke();
        if (sample?.x!=null) {
          const [sx,sy]=interpolate(coords,sample.x,.5);
          ctx.fillStyle="#ffda85";ctx.fillRect(sx-3,sy-3,6,6);
        }
      }
      if (selected) for (const p of coords) {
        ctx.beginPath(); ctx.arc(...p,6,0,Math.PI*2);
        ctx.fillStyle=colors[name]; ctx.fill();
      }
      if (!edit.checked || selected) labels.push([wide()?"EINLERNEN":names[name],coords[0][0]+5,coords[0][1]+14]);
    }
    ctx.restore();
    return labels;
  }
  return {draw,oriented,overlay,height,refresh,
    get points(){return wide()?{field:[[0,0],[1,0],[1,1],[0,1]],deck:null,hand:null}:active();},
    get editing(){return edit.checked;},
    read(bg,frame,threshold){
      reader??=gestureReader(layout().gesture,canvas.width,height());
      return reader(bg,frame,threshold);
    },
    resize(source) {
      reader=null;
      const [w,h]=size(source);
      if (w && h) canvas.height=Math.round(canvas.width*h/w);
    }};
}
