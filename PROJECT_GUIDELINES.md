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
