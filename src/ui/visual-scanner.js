import { normalizeName } from "../services/catalog.js";
import { fingerprint, similarity, deckHit, stableVote } from "../recognition/visual-match.js";
import { flattenCard } from "../camera/card-crop.js";
import { importPicture } from "../camera/card-picture.js";

function signature(source,reverse=false,inset=0) {
  const tiny=document.createElement("canvas");
  tiny.width=9; tiny.height=18;
  const pen=tiny.getContext("2d");
  pen.imageSmoothingQuality="high";
  if (reverse) { pen.translate(9,18); pen.rotate(Math.PI); }
  const {width:w,height:h}=source;
  pen.drawImage(source,w*inset,h*inset,w*(1-2*inset),h*(1-2*inset),0,0,9,18);
  return fingerprint(pen.getImageData(0,0,9,18).data);
}

async function recognize(crop,signal) {
  const body=await new Promise(done=>crop.toBlob(done,"image/jpeg",.94));
  const response=await fetch("/vision",{method:"POST",body,signal,cache:"no-store"});
  if (!response.ok) throw Error();
  return response.json();
}

export function mountScanner(panel,getState,suggest) {
  const find=id=>panel.querySelector("#"+id);
  const enabled=find("visual-on"), model=find("visual-model"), files=find("references");
  const status=find("visual-info"), list=find("visual-results");
  const refs=new Map();
  let tracks=[], names, cursor=0, busy=false, next=0, controller, version=0;
  function reset() {
    tracks=[];
    cursor=0;
    controller?.abort();
    list.replaceChildren();
  }
  function refresh() {
    if (names===getState().playerDeck) return;
    names=getState().playerDeck;
    refs.clear();
    version++;
    reset();
    status.textContent=names ? "Eigene Fotos wählen oder lokales Modell einschalten." : "Zuerst ein eigenes Deck laden.";
  }
  model.onchange=()=>{ if (model.checked) enabled.checked=true; enabled.onchange(); };
  enabled.onchange=()=>{
    reset();
    status.textContent=enabled.checked ? "Karten ruhig ins Feld legen." : "Bildvergleich aus";
  };
  files.onchange=async()=>{
    refresh();
    const selected=[...files.files];
    files.value="";
    if (!selected.length) return;
    if (!names) { status.textContent="Zuerst Deck laden."; return; }
    const token=++version;
    refs.clear();
    reset();
    const key=name=>normalizeName(name.replace(/[<>:"/\\|?*]/g," "));
    const lookup=new Map(names.map(name=>[key(name),name]));
    status.textContent="Vergleiche Dateinamen mit deinem Deck …";
    for (const file of selected) {
      const name=lookup.get(key(file.name.replace(/\.[^.]+$/,"")));
      if (!name || refs.has(name) || refs.size>=150) continue;
      try {
        const picture=await importPicture(file);
        const image=new Image();
        image.src=picture;
        await image.decode();
        if (token!==version) return;
        refs.set(name,{picture,variants:[0,.02,.04].map(inset=>signature(image,false,inset))});
      } catch { /* unreadable or oversized local file */ }
    }
    if (token!==version) return;
    enabled.checked=!!refs.size || model.checked;
    status.textContent=refs.size+" eigene Referenzen geladen · Dateiname = englischer Kartenname";
  };
  function render() {
    list.replaceChildren();
    for (const [i,t] of tracks.entries()) {
      if (t.match==null) continue;
      const button=document.createElement("button");
      button.type="button";
      const img=new Image();
      img.src=t.picture;
      img.alt="";
      button.append(img,(i+1)+" · "+names[t.match]);
      button.onclick=()=>propose(t);
      list.append(button);
    }
  }
  function propose(track) {
    if (!track || track.match==null || !tracks.includes(track)) return;
    if (!getState().guided) { status.textContent="Zum Ausspielen geführte Partie starten."; return; }
    suggest({intent:"PLAY_CARD",source:"camera",deckIndex:track.match,
      picture:track.picture,requiresConfirmation:true,confidence:.7});
  }
  async function observe(cards,source,preview) {
    refresh();
    if (!enabled.checked || !names || (!model.checked && !refs.size)) return;
    const field=cards.filter(c=>c.zone==="field");
    if (field.length!==tracks.length || field.some((c,i)=>Math.abs(c.x-tracks[i].x)>.045 ||
      Math.abs(c.y-tracks[i].y)>.045 || c.tapped!==tracks[i].tapped)) {
      reset();
      tracks=field.map(c=>({x:c.x,y:c.y,tapped:c.tapped,history:[]}));
      next=performance.now()+250;
    }
    if (!tracks.length || busy || performance.now()<next) return;
    busy=true;
    const i=cursor++%tracks.length,t=tracks[i];
    try {
      const crop=flattenCard(source(),preview,field[i]);
      const sig=signature(crop),reverse=signature(crop,true);
      if (t.sig && similarity(sig,t.sig)<.58) {
        t.history=[]; t.match=null; render();
      }
      t.sig=sig;
      if (t.match!=null) return;
      const local=[...refs].map(([name,ref])=>[name,Math.max(...ref.variants.flatMap(v=>[similarity(sig,v),similarity(reverse,v)]))]);
      let hit=deckHit(local,names,.70,.07);
      if (hit===null && model.checked) {
        controller=new AbortController();
        status.textContent="Lokales Modell prüft Karte "+(i+1)+" …";
        const hits=await recognize(crop,controller.signal);
        if (!tracks.includes(t)) return;
        hit=deckHit(hits,names);
      }
      const match=stableVote(t.history,hit);
      status.textContent=hit===null ? "Kein sicherer Decktreffer · Licht und Abstand prüfen." :
        match===null ? "Treffer wird geprüft …" : "Treffer anklicken oder V für den ersten · Enter bestätigt";
      if (match!==null) {
        t.match=match;
        t.picture=refs.get(names[match])?.picture ?? crop.toDataURL("image/jpeg",.92);
        render();
      }
    } catch (error) {
      if (error.name!=="AbortError") {
        model.checked=false;
        status.textContent="Bildvergleich nicht verfügbar. Lokales Modell einrichten oder eigene Bilder wählen.";
      }
    } finally { busy=false; next=performance.now()+160; }
  }
  return {observe,reset,refresh,enabled:()=>enabled.checked && !!names && (model.checked || refs.size>0),
    first:()=>propose(tracks.find(t=>t.match!=null))};
}
