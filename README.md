# TryYourDeck

Lokaler Browser-Prototyp für ein Magic: The Gathering-Duell mit echten Karten vor einer Smartphone-Kamera.

## Start lokal
```bash
npm install
npm run dev
```

## Projektstruktur
Die verbindliche Struktur- und Datenschutzrichtlinie steht in [PROJECT_GUIDELINES.md](./PROJECT_GUIDELINES.md). UI, State und Aktionen sind in `src/ui` und `src/game` getrennt; Einstieg ist `src/main.js`.

## Aktueller Stand
- Tisch-/Duel-UI-Prototyp mit gegnerischer und eigener Hälfte
- Lebenspunkte, Zugfortschritt und Aktionslog als einfache Demo
- Kamera-Stream, Kartenerkennung, Bot-Engine und vollständige Magic-Regeln sind noch nicht implementiert

## Datenschutz
Keine persönlichen Daten, echten Zugangsdaten, privaten Aufnahmen oder Secrets ins Repository committen. Lokale Werte in ignorierte `.env` legen; Beispiele ausschließlich mit Platzhaltern in `.env.example`. Die Leitlinien sind verbindlich.

## Kamera-/Gestensteuerung (geplant)
Ziel ist eine weitgehend mausfreie Bedienung. Die erste Gestenliste und die Sicherheitsregeln stehen in `PROJECT_GUIDELINES.md`. Aktuell existieren nur Platzhalter-Mappings, keine echte Kamera-/KI-Erkennung.

- Doppelklopfen → Battle Phase
- Hand nach außen strecken / Wischbewegung → Zug beenden (Bestätigung vorgesehen)
- Kreatur nach vorne ziehen → Angreifer auswählen
- Einmal klopfen → Angriff bestätigen, nur bei offener Angriffsauswahl
- Karten aus Hand aufs Feld bewegen → Ausspielen
- Karte drehen → Tappen/Enttappen
- Deckkarte in Hand bewegen → Ziehen

Beispiel-Sample-Metadaten liegen als synthetische Vorlage in `tests/fixtures/gesture-samples.example.json`. Reale Aufnahmen bleiben lokal außerhalb Git; niemals private Kameraaufnahmen committen.

## Zusätzliche Gestenvorschläge zur Prüfung
Die Vorschläge in `src/interaction/gesture-catalog.js` sind ausdrücklich **nicht freigegeben** und müssen vom Nutzer geprüft werden:
- Offene Hand halten → Erkennung pausieren
- Auf Karte zeigen → Karte auswählen
- Kleine Kreisbewegung → letzte reversible Aktion zurücknehmen
- Zwei Finger hoch → Priorität passen
- Handfläche nach unten → Bestätigung abbrechen

Die aktuellen Dateien liefern nur Platzhalter-Events und eine sichere Pending-Confirmation-Schnittstelle. Es gibt noch keine echte Vision-/Gestenerkennung oder automatische Spielaktion.
