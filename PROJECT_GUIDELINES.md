# TryYourDeck – Projektleitlinien

Diese Datei ist verbindliche Grundlage für Architektur, Dateiorganisation und Datenschutz. Bei Änderungen zuerst hier prüfen und die Regeln einhalten.

## Ziele
- Ein verständliches, wartbares und modular erweiterbares Projekt.
- Dateien und Ordner haben klare, fachlich erkennbare Zuständigkeiten.
- UI, Spielregeln, Kamera/Erkennung und technische Infrastruktur bleiben voneinander getrennt.
- Kleine, nachvollziehbare Änderungen statt monolithischer Dateien.

## Vorgesehene Struktur
```
TryYourDeck/
├── PROJECT_GUIDELINES.md   # Verbindliche Architektur- und Sicherheitsregeln
├── README.md               # Projektüberblick, Setup, Nutzung und Status
├── index.html              # Minimaler Browser-Einstieg; keine Spiellogik
├── package.json            # Abhängigkeiten und Scripts
├── .gitignore              # Ausschlüsse für lokale/private Dateien
├── .env.example            # Nur Namen/Beispielwerte, niemals echte Secrets
├── public/
│   ├── assets/             # Öffentliche, freigegebene statische Assets
│   └── images/             # Freigegebene UI-/Hintergrundbilder
└── src/
    ├── main.js             # App starten und globale Styles importieren
    ├── app.js              # App-Komposition und Initialisierung
    ├── game/
    │   ├── state.js        # Spielzustand und initiale Werte
    │   ├── actions.js      # Zustandsänderungen / Spieleraktionen
    │   └── rules/          # Später: Phasen, Kampf, Mana, Regelchecks
    ├── ui/
    │   ├── render.js        # DOM-/View-Rendering
    │   ├── events.js        # UI-Eventbindung, delegiert an Actions
    │   └── components/      # Wiederverwendbare UI-Bausteine
    ├── camera/
    │   ├── client.js        # Kamera-Frontend und Geräteberechtigungen
    │   └── transport.js     # Stream-/Verbindungslogik
    ├── recognition/
    │   ├── card-reader.js   # Kartenerkennung / OCR-Schnittstelle
    │   └── mapping.js       # Erkennungsergebnis auf Spielaktionen abbilden
    ├── bot/
    │   ├── bot.js           # Bot-Zugplanung
    │   └── strategy/        # Austauschbare Strategien
    ├── services/             # API, Persistenz und externe Dienste
    └── styles/
        ├── tokens.css        # Farben, Maße, Designvariablen
        ├── layout.css        # Spielfeld und Seitenlayout
        ├── components.css    # Karten, Buttons, Panels etc.
        └── main.css          # Styles zusammenführen
└── tests/                    # Tests, keine privaten Spiel-/Accountdaten
```

## Dateinamen und Modulregeln
- Ordner und Dateien in lowercase-kebab-case, JavaScript-Dateien mit klarer fachlicher Bedeutung.
- Ein Modul hat eine Hauptaufgabe; keine riesigen Sammeldateien.
- UI-Rendering enthält keine Magic-Regelentscheidungen.
- Spielregeln verändern den State über Actions/Regelmodule, nicht direkt im DOM.
- Kamera und Kartenerkennung liefern strukturierte Events; sie ändern den Spielzustand nicht ungeprüft.
- Bot-Strategie, Regelengine und UI dürfen unabhängig austauschbar sein.
- Keine unnötigen Abstraktionen: erst modularisieren, wenn die Zuständigkeit klar ist.
- Bei neuen Ordnern/Funktionen diese Leitlinie und README aktualisieren.

## Datenschutz und Repository-Sicherheit – zwingend
**Niemals private oder empfindliche Daten in Git, Commits, Issues, Logs, Assets oder Beispieldateien speichern.**
Dazu gehören insbesondere:
- Passwörter, API-Keys, Tokens, private Schlüssel, Session-Cookies und Zugangsdaten
- echte IP-Adressen, persönliche E-Mail-Adressen, Telefonnummern, Wohn-/Standortdaten
- private Kamera-/Mikrofonaufnahmen, Bilder mit Personen, private Deck-/Accountdaten oder Identifikatoren
- echte Konfigurationsdateien mit Geheimnissen, Datenbank-Dumps und persönliche Logdateien

### Platzhalterpflicht
- Beispiele und Doku verwenden ausschließlich eindeutig erkennbare Platzhalter wie `YOUR_API_KEY`, `LOCAL_IP_PLACEHOLDER`, `example@example.invalid` oder `<PRIVATE_VALUE>`.
- `.env` und lokale Konfigurationen werden ignoriert; nur `.env.example` mit Platzhaltern wird versioniert.
- Keine echten Zugangsdaten in Code einbetten, auch nicht für lokale Entwicklung oder Tests.
- Testdaten müssen synthetisch/anonymisiert sein. Keine echten Nutzer- oder Kamera-Daten.
- Private Medien bleiben lokal und außerhalb des Repositories; nur explizit freigegebene, datenschutzgeprüfte Assets dürfen in `public/assets`.

### Vor jedem Commit
1. Änderungen auf private/empfindliche Inhalte prüfen.
2. Secrets-Scan bzw. Suchlauf durchführen (Tokens, Schlüssel, Passwörter, private URLs).
3. Sicherstellen, dass lokale Konfiguration, Aufnahmen, Build-Ausgabe und persönliche Daten ignoriert sind.
4. Bei versehentlich veröffentlichten Secrets: sofort widerrufen/rotieren; nur Datei löschen reicht nicht, da Git-Historie sie enthalten kann.
5. Unsicher? Nicht committen und erst bereinigen.

## Entwicklungsworkflow
- `npm install` und `npm run dev` für lokale Entwicklung.
- `npm run build` vor einem fertigen Commit ausführen.
- README dokumentiert Start, Funktionen, bekannte Grenzen und nächste Schritte.
- Keine Behauptung über getestete Builds/Tests, solange sie nicht tatsächlich ausgeführt wurden.


## Bedienkonzept: kamera- und gestenorientiert (Produktanforderung)
TryYourDeck soll möglichst ohne Maus bedienbar sein. Die Kamera soll normale Spielhandlungen und bewusst ausgeführte Gesten unterscheiden und nur bestätigte, eindeutige Ereignisse in Aktionen umsetzen.

### Erkennung von Spielhandlungen
- Karten aus der Hand aufs Spielfeld bewegen: als Karten-Ausspielen erkennen; vor Ausführung Karte/Zone visuell markieren.
- Karte drehen/tappen: Tap-/Untap-Zustand erkennen und protokollieren.
- Karte vom Deck/oberem Kartenstapel zur Hand bewegen: Ziehen erkennen und Hand-/Bibliothekszähler aktualisieren.
- Kartenbewegungen zunächst nur als Ereignisvorschläge erfassen; bei unsicherer Erkennung keine automatische Regelaktion auslösen.
- Bewegungserkennung und Gestenbefehle müssen getrennte Pipelines sein, um Fehltrigger zu vermeiden.

### Vorgesehene Gesten (erste Version)
| Geste | Gewünschte Aktion | Sicherheits-/Bestätigungsregel |
| --- | --- | --- |
| Zweimal auf den Tisch/die Spielfläche klopfen | Battle Phase beginnen | Nur bei gültigem Phasenwechsel; UI zeigt Phase an |
| Hand deutlich nach außen strecken oder über die Spielfläche wischen | Zug beenden | Vorläufig Bestätigungsanzeige; nicht bei normalem Kartenhandling auslösen |
| Kreatur/Karte nach vorne ziehen | Angriff deklarieren / Angreifer auswählen | Karte muss als eigene Kreatur auf dem Battlefield erkannt sein |
| Einmal klopfen | Angriff bestätigen | Nur wenn eine Angriffsauswahl offen ist; sonst kein Spielbefehl |

### Gesten- und Bewegungserkennung entwickeln
- Zunächst mit Platzhalter-Erkennung und synthetischen Testereignissen arbeiten; keine echte Kamera-/Personenaufnahme ins Repository legen.
- Später freiwillige Beispielaufnahmen lokal und außerhalb Git speichern, mit klarer Einwilligung und möglichst ohne Gesicht/Audio.
- Trainings-/Testclips niemals ungeprüft committen. Im Repo nur anonymisierte Metadaten, Labels, kleine synthetische Beispiele oder Platzhalter wie `<GESTURE_SAMPLE_LOCAL_ONLY>`.
- Gestenbeispiele bekommen IDs, Label, Start-/Endzeit, Blickwinkel, Konfidenz und erwartetes Ereignis; reale personenbezogene Inhalte werden nicht in Labels/Dateinamen dokumentiert.
- Kalibrierung pro Benutzer und Licht-/Kameraposition soll später möglich sein; keine Rohvideos standardmäßig speichern.
- Ein Erkennungsmodell muss Konfidenzschwellen, Cooldown, eindeutige Zustände und Abbruch-/Undo-Möglichkeit haben.
- Wichtige oder irreversible Aktionen (Zug beenden, Angriffe bestätigen) müssen visuell angekündigt und bei niedriger Konfidenz bestätigt werden.

### Gestenmodul-Zielstruktur
```
src/
├── interaction/
│   ├── gesture-recognizer.js   # Geste aus Tracking-/Bewegungsdaten erkennen
│   ├── gesture-map.js          # Geste -> abstrakter Intent
│   ├── action-confirmation.js   # Sicherheit, Bestätigung, Undo/Abbruch
│   └── interaction-events.js   # Gemeinsames Eventformat
├── recognition/
│   ├── card-reader.js           # Karten/Objekte erkennen
│   ├── card-motion.js           # Ziehen, Tappen, Angreifen als Bewegungsereignisse
│   └── mapping.js                # Erkennung -> Game-Intent, keine Regelprüfung
└── tests/
    ├── fixtures/                 # Synthetische Ereignisse / Platzhalter
    └── interaction/              # Tests für Gesten und Fehltrigger
```


### Zusätzliche Gestenideen – erst nach Nutzerprüfung
Neue Gestenvorschläge müssen im `src/interaction/gesture-catalog.js` als `ASSISTANT_SUGGESTION` und `REVIEW_REQUIRED` markiert sein. Sie gelten nicht als freigegeben und dürfen keine produktive Aktion auslösen, bevor der Nutzer sie geprüft hat.
- Offene Hand über der Fläche halten → Erkennung pausieren (Vorschlag, zu prüfen)
- Auf eine Karte zeigen und kurz halten → Karte auswählen/markieren (Vorschlag, zu prüfen)
- Kleine Kreisbewegung mit der Hand → letzte reversible Aktion zurücknehmen (Vorschlag, zu prüfen)
- Zwei Finger kurz hochhalten → Priorität passen (Vorschlag, zu prüfen; erst relevant bei Regelengine)
- Handfläche nach unten halten → offene Aktionsbestätigung abbrechen (Vorschlag, zu prüfen)

Erkennung liefert ausschließlich Kandidaten-Events. Ein Dispatcher stellt diese zunächst in eine Bestätigung; Kamera/Geste darf Spielzustand niemals direkt ändern. Auch bei hoher Konfidenz erfolgt erst dann automatische Ausführung, wenn Regeln, UI-Feedback und Nutzerfreigabe dafür implementiert sind.

### Tischkamera und Testbetrieb
- `src/camera/table-camera.js` verwaltet Geräte, Stream und Kalibrierung im Arbeitsspeicher. Beim Schließen alle Tracks stoppen. Keine Audioanforderung, Speicherung oder Übertragung.
- `src/recognition/table-tracker.js` wertet synthetische oder lokale Bilddaten aus und liefert mögliche Bewegungen einer einzelnen Karte.
- `src/ui/table-lab.js` zeigt Vorschläge und Simulationen. Nur bestätigte Aktionen gelangen über `src/game/table-actions.js` in den Spielzustand.
- `tests/interaction/table.test.js` prüft Bewegungen, Gestenfreigabe und Demo-Regeln mit synthetischen Daten.

### Optionaler WLAN-Modus
- `server/table.js` trennt den lokalen PC-Zugang vom HTTPS-Endpunkt für das Handy. Nur explizit vorgesehene Dateien ausliefern.
- `server/pairing.js` verwaltet kurzlebige Kopplungen und das letzte Bild im Arbeitsspeicher. Keine QR-Codes, Verbindungsdaten oder Bilder protokollieren.
- `phone/` enthält die eigenständige Kameraseite. `src/camera/phone-link.js` empfängt Bilder am PC. `tests/camera/` prüft die Kopplung mit synthetischen Daten.
- `.env.phone.local` wird ignoriert. Private Schlüssel und lokale Zertifikate bleiben außerhalb des Projekts.

### Mehrere Feldkarten
- `src/recognition/card-regions.js` lokalisiert getrennte Kartenformen. `field-tracker.js` ordnet feste Spalten den Demo-Kreaturen zu und nutzt den Bewegungstracker pro Karte.
- Spalten erst auf ausdrückliche Zuordnung aktivieren. Bei fehlenden Karten keine Nachbarn umnummerieren. Mehrdeutige Aktionen verwerfen. Tests in `tests/camera/field.test.js` verwenden ausschließlich synthetische Formen.

### Optische Gesten
- `src/recognition/gesture-strip.js` misst nur den reservierten unteren Bildstreifen. Die Kartenerkennung erhält die verbleibende Fläche.
- `src/interaction/optical-gestures.js` prüft Zeitverlauf, Richtung und Sperrzeit. Nur freigegebene Gesten über den Katalog vorschlagen. Keine Audioaufnahme. Bestätigungspflicht bleibt bestehen.
- `tests/interaction/optical-gestures.test.js` deckt synthetische Tipp- und Wischbewegungen, Unterbrechungen und Fehltrigger ab.

### Kartendaten, Fotos und Texterkennung
- `src/camera/card-picture.js` erzeugt lokale Bildausschnitte. `src/ui/card-picture.js` stellt sie dar. Keine Bilddateien in Git, Browser-Speichern oder externen Abfragen ablegen.
- `scripts/prepare-ocr.js` kopiert ausschließlich Worker, Kern und Sprachmodelle aus installierten Paketen ins ignorierte Verzeichnis `public/ocr/`. `src/recognition/title-box.js` und `title-reader.js` kapseln Ausschnitt und OCR.
- `src/ui/card-search.js` akzeptiert eine austauschbare Suchfunktion mit Name und Sprache. `src/services/scryfall.js` liefert normalisierte Metadaten ohne Grafiken. Nur nach aktiver Suche einen geprüften Namen an den Anbieter schicken.
- `src/game/rules/attack-notes.js` hält Regelhinweise getrennt von Darstellung und Datenquelle. `tests/cards/` enthält nur synthetische Beispiele.

### Lokaler Katalog
- `scripts/update-catalog.js` lädt öffentliche Metadaten oder öffnet eine lokale Exportdatei. `scripts/catalog-import.js` liest den Export stückweise und behält nur freigegebene Felder.
- `server/catalog.js` liefert ausschließlich den erzeugten Index an den Spieltisch. Keine Freigabe des lokalen Verzeichnisses oder der Exportdateien. `vite.config.js` stellt dieselbe Route im Entwicklungsmodus bereit.
- `src/services/catalog.js` trennt Namenssuche und Sprachvarianten von Kamera und UI. Datenanbieter getrennt von der Darstellung eigener Bilder halten.
- In Git nur synthetische Katalogtests. Keine generierten Kataloge, OCR-Modelle, Decks oder Kameraaufnahmen einchecken.

### Deckverwaltung
- `src/decks/parse.js` löst Deckzeilen nur lokal auf. `session.js` trennt physische Handzähler von digitalen Bot-Karten. Der Bot darf keine Informationen zur physischen Hand erhalten.
- `src/ui/deck-dialog.js` und `src/styles/decks.css` kapseln Eingabe und Prüfung. Keine Decklisten speichern, hochladen oder protokollieren. Tests in `tests/cards/deck.test.js` bleiben synthetisch.

### Bot-Training
- `src/bot/strategy.js` plant ausschließlich aus Bot-Hand und offenen Ressourcen. Keine Spielerhand, Kamera oder Bibliotheksreihenfolge an die Planung reichen.
- `src/bot/practice-turn.js` verwaltet Zug, Kosten und offene Reaktion. Solange die Antwort aussteht, dürfen Zugende und Kameravorschläge keinen weiteren Zug auslösen.
- `src/ui/bot-field.js` und `src/styles/bot.css` zeigen nur offene Karten. Tests in `tests/cards/bot.test.js` überprüfen Ressourcen, verdeckte Daten und den Übergang zwischen Zügen.

### Kampftraining
- `src/bot/combat-strategy.js` arbeitet nur mit öffentlichen Kampfwerten und Lebenspunkten. Die Suchbreite auf großen Feldern begrenzen. Keine Netzaufrufe und kein Zugriff auf verdeckte Informationen.
- `src/game/practice-combat.js` prüft die Blockerauswahl und berechnet die Vorschau. Schaden erst nach Bestätigung anwenden. Karteninstanzen bei Verlusten getrennt behandeln.
- `src/ui/combat-panel.js` zeigt die Vorschau und Blockerwahl. `tests/cards/combat.test.js` prüft Strategie, Kartenverluste und gesperrte Doppelaktionen.

### Optionaler lokaler Modellberater

- Die Anwendung muss ohne Ollama starten und spielbar bleiben. Die Erweiterung ist standardmäßig deaktiviert. Verbindungsprüfung nur bei bewusster Aktivierung oder auf Knopfdruck.
- `src/bot/strategy.js` erzeugt bezahlbare Optionen und sortiert sie anhand des Spielstils. Der erste Vorschlag ist der Rückfall bei Ausfällen.
- `src/bot/advisor.js` erstellt eine reduzierte Ansicht und bricht veraltete Anfragen ab. Keine Bilder, Rohtexte, Decklisten oder verdeckten Stapel an das Modell senden.
- `src/services/ollama.js` verwendet eine feste lokale Adresse ohne Weiterleitungen. Nur eine validierte Auswahl aus vorhandenen Optionen akzeptieren. Niemals Modelltext ausführen oder als HTML anzeigen.
- `src/ui/bot-settings.js` kapselt die Einstellungen. `tests/cards/advisor.test.js` prüft die Erweiterung mit simulierten Antworten ohne laufenden Modellserver.

### Geführte Partie

- `src/decks/opening.js` kapselt Mischen und Mulligans. Der Bot bewertet nur die aktuelle Hand. Physische Handkarten und Deckreihenfolge bleiben beim Spieler.
- `src/game/guided-turn.js` prüft Phasen und Kosten gemeinsam für Oberfläche und Gesten. Die Landgrenze und verbrauchtes Mana gelten über beide Hauptphasen. Neue Bot-Entscheidungen im selben Zug dürfen weder nachziehen noch enttappen.
- `src/ui/guided-panel.js` und `src/styles/guided.css` zeigen die nächsten Schritte und die nummerierten Länder. Karten aus der Suche über die lokale Deckliste validieren.
- `tests/cards/guided.test.js` prüft einzelne Übergänge. `tests/cards/self-play.test.js` simuliert ganze Partien ohne Kamera, private Listen oder Modellaufrufe.

### Reaktionen im geführten Training

- `src/services/scryfall.js` leitet die Merkmale `counterCreature` und `uncounterable` beim Import ab. Keine Regeltexte im Index speichern. Unklare Effekte ignorieren.
- `src/bot/reactions.js` plant mit eigener Hand, verfügbaren Ländern und öffentlichen Kampfwerten. Keine verdeckten Spielerdaten, Kamerabilder oder Bibliotheksreihenfolgen einbeziehen.
- `src/game/guided-response.js` hält die Kreatur bis zur Entscheidung außerhalb des Spielfelds. Mana einmal bezahlen und nach der Auflösung in dieselbe Hauptphase zurückkehren. Oberfläche in `src/ui/bot-field.js`, synthetische Tests in `tests/cards/reactions.test.js` und `tests/cards/self-play.test.js`.

### Gezielte Bot-Zauber

- `src/services/scryfall.js` erkennt ausschließlich eindeutige Einzeleffekte und speichert nur strukturierte Merkmale.
- `src/bot/targeting.js` bewertet sichtbare Ziele und prüft Mana. Keine privaten Informationen oder Modellaufrufe für die Zielauswahl verwenden.
- `src/game/targeted-spell.js` verrechnet eine bestätigte Aktion anhand der Karteninstanz. Neutralisieren verbraucht den Zauber und das bereits bezahlte Mana. Einzeltests in `tests/cards/targeting.test.js`, Partietests in `tests/cards/self-play.test.js`.

### Ausrichtung und Kreaturenzone

- `src/camera/table-alignment.js` richtet Kamera, Vorschau, Scan und Foto gemeinsam aus. Die vier Eckpunkte bleiben nur im Arbeitsspeicher. Beim Einstellen keine Bewegungen auslösen.
- `src/recognition/table-zones.js` ordnet Kartenmittelpunkte dem Feld, der Hand oder dem Deck zu und gleicht schräge Spalten aus. Der Gestenstreifen bleibt außerhalb der Zonen. Nur synthetische Szenen in `tests/camera/field.test.js` verwenden.

### Vorlagen und lokaler Bildvergleich

- `server/precons.js` fragt ausschließlich die zwei festen öffentlichen MTGJSON-Vorlagen ab. Nur benötigte Metadaten in den Browser geben. Eigene Listen weder übertragen noch speichern. `tests/cards/presets.test.js` verwendet erfundene Datensätze.
- `src/camera/card-crop.js` entnimmt einzelne Karten aus dem ausgerichteten Kamerabild. `src/recognition/visual-match.js` vergleicht lokale Merkmale und prüft Deckzugehörigkeit, Abstand zum zweiten Treffer und zeitliche Stabilität. `src/ui/visual-scanner.js` verwaltet Referenzen im Tab. Aktionen erfordern Bestätigung.
- `server/vision.js` ist ausschließlich für gleichursprüngliche lokale PC-Anfragen mit einem einzelnen JPEG vorgesehen. `scripts/setup-vision.py` installiert die freiwillige Erweiterung separat. `scripts/vision-worker.py` nutzt beim Scannen nur den Offline-Katalog. Keine Kameraausschnitte, Dateinamen oder Treffer protokollieren. Kein Modell oder Bild in Git. Synthetische Prüfung in `tests/camera/visual.test.js`.

### Einlernen am Tisch

- `src/ui/learn-cards.js` zeigt ausschließlich eingefrorene Kartenausschnitte. Pro Name ist eine Referenz je Partie vorgesehen. Leere Auswahl überspringen, mehrdeutige Zuordnungen ablehnen und die gesamte Auswahl erst nach Bestätigung übernehmen.
- Während der Auswahl Bewegungen pausieren. Beim Abbrechen oder Stoppen temporäre Ausschnitte freigeben. Einlernen bleibt lokal im Tab und benötigt keine Modellinstallation. Dauerhafte Speicherung erfolgt nur durch die separate Speicheraktion.

### Lokaler Referenzspeicher

- `src/services/reference-store.js` bildet den Deckschlüssel aus sortierten eindeutigen Namen. Nur Schlüssel, Versionskennung, Positionsnummern und ausgewählte JPEG-Referenzen an den lokalen PC senden. Keine Listen, Dateipfade oder Videos.
- `server/references.js` verarbeitet ausschließlich lokale Anfragen desselben Ursprungs am PC. Die Handyseite erhält keinen Speicherzugriff. Dateien außerhalb des Repositories im Benutzerordner unter `.tryyourdeck/references` belassen. Keine statische Freigabe und keine Protokollierung.
- Änderungen nur nach explizitem Speichern. Vor Überschreiben und Löschen nachfragen. Veraltete Versionen abweisen. `tests/camera/references.test.js` nutzt ausschließlich temporäre Testverzeichnisse und synthetische Daten.

### IP Webcam

- `src/camera/ip-camera.js` ruft jeweils nur ein Bild ab. Beim Stoppen auch laufende Anfragen abbrechen. Keine dauerhafte Speicherung von Adressen oder Kameradaten.
- `server/ip-camera.js` nur am lokalen PC für gleichursprüngliche POST-Anfragen nutzen. Ausschließlich private IPv4-Literale, feste Route `/shot.jpg`, keine Weiterleitungen, Anmeldedaten oder Protokollierung. Größen- und Zeitgrenzen beibehalten. Tests mit synthetischen Antworten in `tests/camera/ip-camera.test.js`.

### Tischlayout und virtuelle Hand

- Nur über „Layout merken“ angepasste normierte Eckpunkte im Browser speichern. Keine Gerätekennungen, Bilder oder Adressen. Aktive Gestenflächen haben Vorrang vor den Kartenzonen. Die Großansicht pausiert Spielaktionen. Geometrie und synthetische Tests liegen in `src/recognition/zone-layout.js` und `tests/camera/layout.test.js`.
- `src/decks/virtual.js` verwaltet Handplätze und Bibliotheksreihenfolge im Speicher. Die virtuelle Hand ist optional. Commander getrennt halten und Spielbarkeit in der Spiellogik prüfen. Keine privaten Handkarten oder Bibliotheksreihenfolgen an den Bot oder externe Dienste übermitteln. Tests in `tests/cards/virtual.test.js`.
