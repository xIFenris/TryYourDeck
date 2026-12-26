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
