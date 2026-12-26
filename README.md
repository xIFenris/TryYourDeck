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
- Lokale Tischkamera mit experimenteller Bewegungserkennung für eine Testkarte. Kartennamen, Bot-Engine und vollständige Magic-Regeln fehlen noch.

## Datenschutz
Keine persönlichen Daten, echten Zugangsdaten, privaten Aufnahmen oder Secrets ins Repository committen. Lokale Werte in ignorierte `.env` legen; Beispiele ausschließlich mit Platzhaltern in `.env.example`. Die Leitlinien sind verbindlich.

## Tischkamera testen
1. Handy als Webcam des PCs verbinden. Die App hat noch keine eigene WLAN-Übertragung vom Handy-Browser. PC-Seite über den lokalen localhost-Link von Vite öffnen.
2. Unter „Tischkamera“ auf Start klicken und Zugriff erlauben. Bei Bedarf Kamera wechseln. Das Bild bleibt im Browser, ohne Ton, Upload oder Aufzeichnung.
3. Kamera senkrecht fixieren. Bei gleichmäßigem Licht die leere, einfarbige Matte einlernen. Bei Kamerabewegung oder Lichtwechsel erneut einlernen.
4. Eine einzelne kontrastreiche Karte verwenden. Die Testkreatur ist türkis markiert und über die Nummer wählbar. Jede Position etwa eine halbe Sekunde ruhig halten, Hand aus dem Bild nehmen. Der grüne Rahmen zeigt die gefundene Form. Bei Schatten den Kontrastregler erhöhen.
5. Die rechte Spalte stellt das Deck dar, unten links ist die Handzone, oben links das Feld. Deck → Hand schlägt Ziehen vor, Hand → Feld eine neue Demo-Kreatur. Auf dem Feld die Karte am selben Ort um 90° drehen oder in der Kampfphase um mindestens 15 % der Bildhöhe nach oben schieben.
6. Enter übernimmt, Esc verwirft, Z nimmt die letzte direkt zuvor bestätigte Testaktion zurück. Stopp oder Schließen des Panels beendet den Stream.

Das Verfahren vergleicht Bildausschnitte. Mehrere Karten, ein echter Stapel, Spiegelungen oder Hände können die Erkennung stören. Es gibt keine automatische Kartenidentifikation. Während einer offenen Rückfrage werden weitere Vorschläge ignoriert. Nach einer Korrektur bei Bedarf die physische Ausgangslage wiederherstellen.

## Tastentest
Bei geöffnetem Panel nach jedem Kürzel mit Enter bestätigen. D zieht, P spielt eine Demo-Kreatur, T tappt und U enttappt. B simuliert Doppelklopfen, A das Vorziehen, K einmaliges Klopfen bei ausgewählten Angreifern und W das Wischen zum Zugende. Physisches Klopfen und Wischen sind noch nicht erkennbar. Ein bestätigter Angriff tappt die ausgewählten Demo-Kreaturen. Schaden und Blocken sind offen.

Mit `node --test` die synthetischen Tests ausführen, mit `npm run build` den Produktionsbuild erstellen.

Beispiel-Sample-Metadaten liegen als synthetische Vorlage in `tests/fixtures/gesture-samples.example.json`. Reale Aufnahmen bleiben lokal außerhalb Git; niemals private Kameraaufnahmen committen.

## Zusätzliche Gestenvorschläge zur Prüfung
Die Vorschläge in `src/interaction/gesture-catalog.js` sind ausdrücklich **nicht freigegeben** und müssen vom Nutzer geprüft werden:
- Offene Hand halten → Erkennung pausieren
- Auf Karte zeigen → Karte auswählen
- Kleine Kreisbewegung → letzte reversible Aktion zurücknehmen
- Zwei Finger hoch → Priorität passen
- Handfläche nach unten → Bestätigung abbrechen
