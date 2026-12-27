import { showHandPictures } from "./virtual-hand.js";
import { referenceDeck, referenceRequest } from "../services/reference-store.js";
import { mountLearning } from "./learn-cards.js";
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
  const forget=find("forget-cards");
  let tracks=[], names, cursor=0, busy=false, next=0, controller, version=0;
  const save=find("save-references"), remove=find("delete-references"), note=find("storage-info");
  let storage, writing, importing=false;
  function storageButtons() {
    showHandPictures(refs);
    save.disabled=!storage?.ready || !!writing || importing || !refs.size;
    remove.disabled=!storage?.revision || !!writing || importing;
  }
  function changed() {
    if (storage?.ready) note.textContent=refs.size ? refs.size+" im Tab · Änderungen noch nicht gespeichert." :
      storage.revision ? "Im Tab geleert. Kopie auf PC bleibt erhalten." : "Keine Referenzen auf dem PC.";
    storageButtons();
  }
  async function restore() {
    const current=storage={};
    const token=version;
    storageButtons();
    if (!names) { note.textContent="Zuerst ein Deck laden."; return; }
    note.textContent="Suche lokale Deckbilder …";
    try {
      current.deck=await referenceDeck(names);
      if (writing) await writing.catch(()=>{});
      if (current!==storage) return;
      const data=await referenceRequest("load",current.deck);
      if (current!==storage) return;
      current.revision=data.revision;
      current.ready=true;
      const restored=new Map();
      for (const [index,picture] of data.rows) {
        if (token!==version) break;
        const name=current.deck.ordered[index];
        if (!name) throw Error();
        const image=new Image();
        image.src=picture;
        await image.decode();
        restored.set(name,{picture,variants:[0,.02,.04].map(inset=>signature(image,false,inset))});
      }
      if (current!==storage) return;
      if (token!==version) return changed();
      if (restored.size) {
        for (const [name,ref] of restored) refs.set(name,ref);
        enabled.checked=true;
        forget.disabled=false;
        clearTracks();
        status.textContent="Bildvergleich aktiv · Karten ins Feld legen.";
      }
      note.textContent=restored.size ? restored.size+" Referenzen vom PC geladen." : "Noch keine Referenzen auf dem PC.";
    } catch {
      if (current===storage) note.textContent="Laden fehlgeschlagen. Einlernen im Tab bleibt möglich.";
    } finally { storageButtons(); }
  }
  async function persist(action) {
    if (!storage?.ready || writing || importing) return;
    const current=storage;
    const token=version;
    if (action==="delete" && !confirm("Gespeicherte Referenzen dieses Decks auf dem PC und im Tab löschen? Bereits ausgespielte Karten behalten ihr Bild.")) return;
    if (action==="save" && current.revision && !confirm("Die gespeicherten Referenzen dieses Decks durch die aktuelle Auswahl ersetzen?")) return;
    note.textContent=action==="save" ? "Speichere …" : "Lösche …";
    const count=refs.size;
    writing=referenceRequest(action,current.deck,current.revision,refs);
    storageButtons();
    try {
      const result=await writing;
      if (storage!==current) return;
      current.revision=result.revision;
      if (token!==version) return changed();
      if (action==="delete") {
        forgetAll();
        status.textContent="Referenzen gelöscht.";
        note.textContent="Auf dem PC und im Tab gelöscht.";
      } else note.textContent=count+" Referenzen auf dem PC gespeichert.";
    } catch (error) {
      if (storage===current) note.textContent=error.message;
    } finally { writing=null; storageButtons(); }
  }
  save.onclick=()=>persist("save");
  remove.onclick=()=>persist("delete");
  const learning=mountLearning(panel,chosen=>{
    const updated=new Map(refs);
    for (const {crop,input} of chosen) {
      const variants=[0,.02,.04].map(inset=>signature(crop,false,inset));
      if (similarity(variants[0],variants[0])===0) return input.value+" · Zu wenig Bilddetails. Überspringen oder neu aufnehmen.";
      updated.set(input.value,{picture:crop.toDataURL("image/jpeg",.92),variants});
    }
    if (updated.size>150) return "Maximal 150 Referenzen je Partie.";
    version++;
    refs.clear();
    for (const [name,ref] of updated) refs.set(name,ref);
    enabled.checked=true;
    forget.disabled=false;
    clearTracks();
    importing=false;
    changed();
    status.textContent=refs.size+" Karten eingelernt · Bildvergleich aktiv";
  });
  function reset() {
    learning.close();
    clearTracks();
  }
  function clearTracks() {
    tracks=[];
    cursor=0;
    controller?.abort();
    list.replaceChildren();
  }
  function forgetAll() {
    find("learn-result").textContent="";
    version++;
    importing=false;
    refs.clear();
    forget.disabled=true;
    reset();
    changed();
  }
  forget.onclick=()=>{
    forgetAll();
    status.textContent="Im Tab geleert. Bereits ausgespielte Karten bleiben am Tisch.";
  };
  function refresh() {
    if (names===getState().playerDeck) return;
    names=getState().playerDeck;
    forgetAll();
    restore();
    status.textContent=names ? "I · Karten einlernen, eigene Fotos wählen oder lokales Modell einschalten." : "Zuerst ein eigenes Deck laden.";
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
    forgetAll();
    const token=version;
    importing=true;
    storageButtons();
    forget.disabled=false;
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
    importing=false;
    changed();
    forget.disabled=!refs.size;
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
      clearTracks();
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
      if (t.match!=null) return;
      t.sig=sig;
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
        match===null ? "Treffer wird geprüft …" : "Treffer anklicken oder Nummer drücken · Enter bestätigt";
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
  function learningActive(cards,source,preview) {
    refresh();
    if (!learning.capture(cards,source,preview,names)) return false;
    if (tracks.length) clearTracks();
    return true;
  }
  return {pictures:()=>showHandPictures(refs),observe,reset,refresh,learningActive,choose:index=>propose(tracks[index]),enabled:()=>enabled.checked && !!names && (model.checked || refs.size>0),
    first:()=>propose(tracks.find(t=>t.match!=null))};
}
