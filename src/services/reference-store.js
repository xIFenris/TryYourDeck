// Canonical order keeps references aligned when a list is reordered.
export async function referenceDeck(names) {
  const ordered=[...new Set(names)].sort();
  const encoded=new TextEncoder().encode(JSON.stringify(ordered));
  const digest=await crypto.subtle.digest("SHA-256",encoded);
  const key=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,"0")).join("");
  return {key,ordered};
}

export async function referenceRequest(action,deck,revision,refs) {
  const rows=action==="save" ? [...refs].map(([name,ref])=>[deck.ordered.indexOf(name),ref.picture]) : undefined;
  const response=await fetch("/references",{
    method:"POST",cache:"no-store",redirect:"error",credentials:"omit",
    headers:{"Content-Type":"application/json"},
    body:JSON.stringify({action,key:deck.key,revision,rows})
  });
  if (response.status===409) throw Error("Speicher geändert. Deck erneut laden.");
  if (response.status===413) throw Error("Bilder zu groß. Bitte kleinere Referenzen verwenden.");
  if (!response.ok) throw Error("PC-Speicher nicht verfügbar. Lokale Adresse und Speicherplatz prüfen.");
  return response.json();
}
