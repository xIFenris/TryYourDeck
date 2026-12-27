# TryYourDeck

**Teste dein eigenes Magic-Deck am Schreibtisch gegen einen digitalen Trainingspartner.** Du mischst deine echten Karten, ziehst deine Starthand und spielst auf deiner Matte. Dein Smartphone schaut von oben auf den Tisch. Auf dem PC siehst du die gegnerische Spielfeldhälfte und kannst auf die Züge des Bots reagieren.

**TryYourDeck ist ein Vibe-Coding-Projekt.** Die Idee und die Entscheidungen zum Spielgefühl kommen vom Projektinitiator. ChatGPT und Codex helfen beim Entwerfen, Programmieren, Testen und Dokumentieren. Wir entwickeln den Prototyp Schritt für Schritt anhand konkreter Spielsituationen. Ein Beispiel dafür ist die Frage, wie du einen Angreifer allein durch Vorschieben der Karte auswählen kannst, ohne zur Maus zu greifen.

> **Stand des Projekts**  
> Du kannst Decklisten importieren, Karten scannen und vereinfachte Kämpfe trainieren. Eine vollständige, regelkonforme Partie ist noch nicht möglich. Die Kameraerkennung ist experimentell. Prüfe ihre Vorschläge, bevor du sie bestätigst.

[Direkt loslegen](#schnellstart) · [Decks importieren](#decks-lokal-testen) · [Bot ausprobieren](#bot-training) · [Handy koppeln](#handy-direkt-über-wlan-koppeln) · [Entwicklung](#entwicklung)

## Schnellstart

Für den ersten Test reichen ein PC mit Node.js 22 oder neuer, npm und ein Browser. Öffne ein Terminal im Projektordner und führe diese Befehle aus.

```bash
npm install
npm run dev
```

Öffne den von Vite angezeigten lokalen Link. **Für die Demo brauchst du weder Kamera noch Kartenkatalog.** Lass das Panel „Tischkamera“ geöffnet und probiere diese Folge aus.

| Aktion | Eingabe |
| --- | --- |
| Kampfphase beginnen | `B` → `Enter` |
| Ausgewählte Demo-Kreatur als Angreifer markieren | `A` → `Enter` |
| Angriff bestätigen | `K` → `Enter` |
| Zug beenden | `W` → `Enter` |

Für das Training mit eigenen Listen richte als Nächstes den [Kartenkatalog](#lokalen-kartenkatalog-einrichten) ein. Für den Kameratest kannst du direkt eine [Webcam verwenden](#tischkamera-testen) oder dein [Handy über WLAN verbinden](#handy-direkt-über-wlan-koppeln).

## Ohne Kamera spielen

1. **Decks** öffnen und die Vorlage laden oder zwei eigene Listen einfügen. **Virtuell spielen** aktivieren und den Decktest starten. Die geführte Partie wird mit aktiviert.
2. Deine sieben Karten stehen unten. Der Commander bleibt separat. Für einen Mulligan **L** drücken, danach pro Mulligan eine Karte zum Unterlegen anklicken. Mit **N** behalten.
3. In der Hauptphase grün umrandete Karten anklicken. Beim Überfahren einer Karte siehst du die Kosten oder warum du sie nicht spielen kannst. **N** führt zur nächsten Phase und zieht im Ziehsegment eine Karte. Im Kampf die Angreifer oben auswählen und bestätigen.
4. Vorhandene lokale Referenzbilder desselben Decks erscheinen auf der Hand. Ohne Bild stehen dort Name, Typ und verfügbare Werte. Für den virtuellen Modus brauchst du keine Referenzen.

Es gelten die vereinfachten Trainingsregeln. Einzelne Zaubereffekte müssen weiterhin manuell abgewickelt werden. Ein Neustart mischt das Deck neu. Die virtuelle Hand und die Reihenfolge der Bibliothek bleiben im Arbeitsspeicher.

## Scions & Spellcraft gegen Counter Blitz

Unter **Decks** die gleichnamige Vorlage anklicken, Startspieler wählen und den Decktest starten. Der PC lädt auf Knopfdruck zwei feste [MTGJSON-Decks](https://mtgjson.com/downloads/) aus der [Final-Fantasy-Reihe](https://magic.wizards.com/en/news/announcements/final-fantasy-commander-decklists). Die App überträgt dabei keine eigene Liste. Für diese Vorlage brauchst du keinen vollständigen Kartenkatalog. Eigene Textlisten bleiben verfügbar.

Die Vorlage startet im geführten Training mit 40 Leben, 99 Karten und je einem separaten Commander. Lege deinen Commander beiseite und ziehe sieben. In der Kartenauswahl steht der Commander unter **Kommando**. Du kannst ihn einmal ausspielen, ohne eine Handkarte abzuziehen. Der Bot versucht seinen Commander zu wirken, sobald er ihn bezahlen kann.

Das ist eine vereinfachte Übung. Für Sonderländer nimmt die Vorlage eine Manaeinheit aus ihrer Farbidentität an, ersatzweise aus den Deckfarben. Einsatzbedingungen und getappter Eintritt entfallen. Eigene einfache Spontanzauber und Hexereien lassen sich in der Hauptphase bezahlen und ablegen. Ihre Wirkung führst du am Tisch aus. Commander-Schaden, erneutes Wirken aus der Kommandozone, komplexe Effekte und automatische Markenstrategien fehlen. Die Spielstärke der beiden Decks ist im Prototyp nicht ausbalanciert.

## Tisch einrichten

Öffne unter **Tischkamera** die **Großansicht**. Während der Einrichtung pausieren Kameraaktionen. Richte vor dem Einstellen der Zonen das Bild mit **Drehen** und **Spiegeln** aus.

- **Bereiche anpassen** aktivieren. Spielfeld, Deck, Hand oder Gesten auswählen. Jede Ecke lässt sich einzeln ziehen. Ziehen innerhalb des Bereichs verschiebt die gesamte Fläche. Mit **Fertig** abschließen.
- Vermeide Überlappungen. Am Kartenmittelpunkt haben aktive Gesten Vorrang, dann Deck, Hand und Feld. Die Gestenfläche wird nur für die optische Gestensteuerung ausgewertet.
- **Layout merken** speichert angepasste Eckpunkte in diesem Browser. **Standardlayout** entfernt die gespeicherten Bereiche. Pro Kamerastart und nach dem Verschieben der Kamera die leere Matte erneut einlernen.
- **Ganzes Bild zum Einlernen** nutzt auch die Bereiche außerhalb des Spielfelds. Räume ungewollte Karten weg. In der Großansicht ist diese Option vorgewählt. **Zurück zum Spiel** schaltet sie aus.
- Nummerierte Rahmen prüfen und **I** drücken. Namen suchen, bei eindeutigem Treffer mit Enter zuordnen. Doppelte Namen werden rot markiert. Nach dem Übernehmen sind die Bilder im Tab verfügbar. Für weitere Sitzungen separat **Auf PC speichern** wählen.

## Deckbilder erkennen

1. Starte zuerst einen Decktest. Für Vorschläge zum Ausspielen nutze **Geführte Partie**. Richte dann unter **Tischkamera** die Vorschau aus und lerne die leere Matte ein.
2. Öffne **Deckbilder erkennen**. Zum Einlernen ohne Zusatzsoftware lege bis zu zwölf eigene Karten mit Abstand ins Feld. Sobald die Rahmen sichtbar sind, drücke **I** oder **Feldkarten einlernen**. Weise den Ausschnitten jeweils einen Namen aus dem Deck zu und bestätige mit **Für diese Partie übernehmen**. Du kannst einzelne Ausschnitte überspringen. Ein neuer Ausschnitt desselben Namens ersetzt das bisherige Bild. Mit **Esc** kannst du abbrechen.

   Alternativ wähle mehrere eigene, eng zugeschnittene, aufrechte Kartenfotos gleichzeitig aus. Verwende den englischen Kartennamen ohne Sonderzeichen wie Doppelpunkt oder Schrägstrich als Dateinamen, zum Beispiel `Island.jpg`. Unterstützt werden JPEG, PNG und WebP bis 12 MB je Datei und maximal 150 verschiedene Namen. Pro Name zählt das erste passende Bild. Eine neue Auswahl ersetzt die vorige.
3. Lege die Karten mit Abstand ins Feld. Die erste Stufe sucht Umrisse und zeigt die Anzahl an. Die zweite vergleicht entzerrte Ausschnitte des Kamerabilds mit deinen Referenzen. Bei einem wiederholten eindeutigen Treffer erscheint das eigene Foto. Klicke den Treffer an oder drücke die vorangestellte Ziffer **1–9**. **V** wählt den ersten erkannten Treffer. **Enter** bestätigt, **Esc** verwirft. Das Bild einer ausgespielten Kreatur lässt sich am Tisch vergrößern.
4. Überprüfe den Vorschlag. Bei unklaren Treffern helfen gleichmäßiges Licht, mehr Abstand zwischen den Karten und eine möglichst senkrechte Kamera. Der Kontrastregler startet bei 32. Bei aktivem Bildvergleich wird die reine Bewegung ins Feld nicht zusätzlich als Ausspielen angeboten. **M** ordnet bereits ausgespielte Kreaturen den Spalten für Tappen und Angreifen zu.

### Referenzbilder für spätere Partien speichern

Klicke nach dem Einlernen oder Import unter **Tischkamera → Deckbilder erkennen** auf **Auf PC speichern**. Warte auf die angezeigte Bestätigung. Neue Zuordnungen bleiben zunächst im Tab. Erneutes Speichern ersetzt nach Rückfrage den bisherigen Satz dieses Decks.

Lade beim nächsten Start dasselbe eigene Deck. Die App lädt die Bilder automatisch und aktiviert den Vergleich. Die Reihenfolge und die Anzahl identischer Karten dürfen sich ändern. Eine Änderung der enthaltenen Kartennamen einschließlich Commander ergibt einen anderen Speicherplatz. Dein Gegner spielt für die Zuordnung keine Rolle.

- **Im Tab leeren** entfernt die aktuellen Referenzen aus dem Arbeitsspeicher. Beim erneuten Laden des Decks steht die gespeicherte Kopie wieder bereit.
- **Vom PC löschen** entfernt nach Rückfrage die gespeicherten Referenzen dieses Decks und leert den Vergleich im aktuellen Tab. Bereits ausgespielte Karten behalten ihr Bild bis zum Zurücksetzen der Partie. Andere geöffnete Tabs können noch eigene Kopien im Arbeitsspeicher haben.
- Die Dateien liegen unverschlüsselt im Benutzerordner unter `.tryyourdeck/references`, außerhalb des Projekts. Webcam und Handy-Modus verwenden denselben Speicher des PC-Benutzers. Jeder mit Zugriff auf diese Dateien kann die Bilder lesen. Eine Sicherung des Ordners sichert alle Deckbilder.
- Gespeichert werden die ausgewählten JPEG-Ausschnitte und ihre Positionen in einer alphabetisch sortierten Namensliste. Der Dateiname wird aus den eindeutigen Kartennamen berechnet. Die Liste selbst, die ursprünglichen Dateinamen und das Kameravideo werden nicht gespeichert. Maximal 150 Referenzen und 64 MiB pro Anfrage. Bei einem Fehler bleiben die aktuellen Bilder im Tab.

### Optionaler Modellvergleich ohne eigene Referenzbilder

Mit Python ab 3.10 und Git im Projektordner einmalig unter Windows ausführen. Auf macOS und Linux funktioniert derselbe Aufruf mit `python3` anstelle von `py`.

```powershell
py scripts/setup-vision.py
```

Der Befehl erzeugt eine isolierte Umgebung unter `local-data/vision`, installiert [CollectorVision](https://github.com/HanClinto/CollectorVision) (AGPL-3.0) und ONNX Runtime und lädt Modell und Katalog für die Offline-Nutzung. Dafür werden GitHub, Python-Paketquellen und die Downloadquellen des Modells kontaktiert. Kein Qwen und kein kostenpflichtiger API-Schlüssel erforderlich.

Mit `npm run dev` den localhost-Link öffnen oder `npm run phone` nutzen. **Deckbilder erkennen → CollectorVision lokal** einschalten. Bei fehlendem lokalem Fototreffer geht nur der zugeschnittene Kartenausschnitt an den lokalen Prozess auf dem PC. Das Modell liefert Kandidatennamen und Vergleichswerte. Ein unklarer Treffer oder ein Spitzenkandidat außerhalb des eigenen Decks wird verworfen. Ohne eigenes Referenzfoto zeigt die App den entzerrten Kameraausschnitt. Die Modellintegration ist experimentell.

## Was funktioniert schon?

| Bereich | Was du ausprobieren kannst |
| --- | --- |
| Spieltisch | Lebenspunkte anpassen, Züge verfolgen und Aktionen im Protokoll prüfen |
| Decks | Getrennte Listen für dich und den Bot einlesen. Deine physische Hand bleibt dir vorbehalten. |
| Karten | Deutsche und englische Namen lokal lesen, mit dem Katalog abgleichen und eigene Kartenfotos vergrößern |
| Kamera | Ziehen, Ausspielen, Drehen und Vorziehen in markierten Bereichen testen |
| Bot | Dem Bot eine verdeckte Starthand geben, auf Kreaturen reagieren und mit optionalem Kampftraining Angriffe und Blocks üben |

Ein vollständiger Stapel mit Prioritätswechseln und zahlreiche Kartenfähigkeiten fehlen noch. Der Katalog kennt deutlich mehr Karten, als der Trainingsbot spielen kann.

## Lokalen Kartenkatalog einrichten

Nach `npm install` einmal `npm run cards` starten. Das lädt den großen [Scryfall-Datenexport](https://scryfall.com/docs/api/bulk-data) mit den verfügbaren Druckvarianten aller Sprachen. Die App speichert je Oracle-ID einen Eintrag samt Namensvarianten. Kartenseiten, übersetzte Titel und der englische Name sind durchsuchbar, soweit die Quelle sie enthält. Die Ausgabe und Illustration werden dadurch nicht bestimmt.

- Für einen kleineren Download reicht `npm run cards -- --oracle` mit einem Datensatz je Oracle-ID. Dabei fehlen viele übersetzte Namen.
- Eine eigene Scryfall-Exportdatei kann mit `npm run cards -- "PATH_TO_EXPORT.jsonl.gz"` eingelesen werden. Auch JSON-Arrays, JSONL und gzip werden unterstützt.
- Für Updates den gewünschten Import erneut starten und den Spieltisch neu laden. Erst ein erfolgreicher Import ersetzt den alten Katalog.
- Der lokale Index liegt in `local-data/catalog.json`, außerhalb von Git und Build. Er enthält öffentliche Metadaten ohne Bilder und ohne Regeltexte. Die Handykamera hat keinen Zugriff auf den Index.
- Der Namensabgleich erfolgt lokal beim Scannen oder Tippen. Bei unklarem Ergebnis den Namen korrigieren oder die Trefferliste nutzen. Der Katalog umfasst alle Kartentypen. Die Spielfeldzuordnung unterstützt bisher einseitige Kreaturen.

## Decks lokal testen

Nach `npm run cards` oben **Decks** öffnen. Unter „Dein physisches Deck“ oder „Bot-Deck“ eine Liste einfügen oder als reine Textdatei laden. Texte bleiben in diesem Tab. Leere Listen lassen die jeweilige Seite im Demomodus.

- Je Zeile Anzahl und vollständiger Kartenname. Auch `4x CARD_NAME` und `4 CARD_NAME (SET) 123` werden gelesen. Set und Nummer werden für die Zuordnung ignoriert.
- Namen werden exakt mit dem lokalen Katalog abgeglichen. Fehler mit Zeilennummer korrigieren. Ab der Überschrift Sideboard werden Mengen separat gezählt und nicht mitgemischt.
- Ein Testdeck braucht 7 bis 1.000 Hauptdeckkarten. Diese Grenze gilt für den Prototyp. Es gibt keine Prüfung auf Formatlegalität.
- **Neuen Decktest starten** setzt den Tisch zurück. Physisch selbst mischen und sieben ziehen. Die App zählt die Hand und zeigt beim Scannen, ob eine Karte auf der Liste steht. Im freien Test die erste Kreatur mit P und Enter anlegen und dann zuordnen.
- Der Bot mischt seine Liste und erhält sieben verdeckte Karten. Wenn das Bot-Training deaktiviert ist, ziehst du über **Bot zieht** eine Karte für den Gegner. **Restart** mischt das digitale Deck neu und setzt die Zähler zurück. Mulligans gibt es in der geführten Partie.

Private Deckdateien außerhalb des Projekts aufbewahren. Nach dem Neuladen die Listen neu einlesen.

## Geführte Partie

Unter **Decks** beide Listen eintragen, **Geführte Partie** aktivieren und auswählen, wer beginnt. Für einen ersten Versuch eignen sich Standardländer und Kreaturen mit festen Kampfwerten. Das Training läuft ohne Modell.

1. Mische dein Deck und ziehe sieben. Mit **L** nimmst du einen Mulligan. Mische die Hand wieder ein und ziehe erneut sieben. Bei **N** behältst du die Hand und legst pro Mulligan eine Karte unter die Bibliothek. Der Bot versucht bei weniger als zwei oder mehr als vier Ländern bis zu zweimal eine neue Hand.
2. Wer beginnt, lässt das erste Ziehen aus. **N** bestätigt jeweils den angezeigten Schritt. Enttappe und ziehe am Tisch selbst. Im Ziehschritt funktioniert auch **D** mit Enter.
3. Wähle eine tatsächliche Handkarte aus der Liste und spiele sie über **Ausspielen** oder im Gestentest über **P** und Enter. Alternativ einen Treffer der Kartensuche mit **Ausspielen** und Enter bestätigen. Eine Bewegung allein identifiziert die Karte nicht. Die Liste zeigt verbleibende Exemplare im gesamten Deck einschließlich Hand. Die App kennt deine Handkarten nicht.
4. Lege höchstens ein Land pro Zug. Die Nummern entsprechen der Reihenfolge am Tisch. Tappe die angezeigten Länder beim Bezahlen. Der Bot kann ebenfalls mehrere Kreaturen spielen. Pro Bot-Kreatur mit **R** verrechnen oder das Ergebnis einer eigenen Reaktion melden.
5. Mit **N** in den Kampf wechseln. Im Gestentest Ziel wählen, je Angreifer **A** und Enter, danach **K** und Enter. **R** bestätigt die Kampfvorschau. Ohne Angreifer führt **N** direkt in die zweite Hauptphase. Von dort weiter zur Endphase und zum Bot. **W** und Enter überspringen die übrigen freiwilligen Schritte.

Bei null Lebenspunkten oder einem Ziehversuch aus einer leeren Bibliothek endet die Partie. Mana aus Fähigkeiten, komplizierte Kosten, automatische Reaktionen und das Abwerfen auf die maximale Handgröße sind nicht umgesetzt. Die Option **Neutralisiert** ist eine manuelle Korrektur ohne Kostenprüfung.

### Wenn der Bot auf eine Kreatur reagiert

Nach dem Update den Katalog einmal mit `npm run cards` neu erzeugen und die Seite neu laden. Im Deckdialog zeigt **Geführte Partie** die Zahl erkannter Gegenzauber in der Bot-Liste. Unterstützt sind einseitige Spontanzauber, deren einziger Effekt einen beliebigen Zauber oder einen Kreaturenzauber ohne weitere Bedingung neutralisiert. Zusatzeffekte, alternative Kosten und bedingte Gegenzauber bleiben außen vor.

Der Bot prüft seine Hand, die verfügbaren Manafarben und die Bedrohung durch deine Kreatur. Kleine Kreaturen lässt er häufig durch. Eile und drohender tödlicher Schaden erhöhen die Priorität. **Control** verzichtet bei Bedarf auf eine eigene Kreatur, um Mana offenzuhalten. **Aggro** gibt der eigenen Hauptphase Vorrang. Die Entscheidung läuft lokal ohne Modell.

Im Reaktionsfenster siehst du Gegenzauber und Ziel. Mit **R** verrechnest du den Gegenzauber und legst deine Kreatur auf den Friedhof. Hast du ihn am Tisch abgewehrt, wähle **Gegenzauber manuell gestoppt**. Dann kommt deine Kreatur ins Spiel. Zusätzliche Handkarten und Kosten deiner manuellen Antwort erfasst die App nicht. In beiden Fällen geht es in derselben Hauptphase weiter.

### Gezielte Zauber im Bot-Zug

Nach dem Katalogupdate zeigt **Gezielte Zauber** die Zahl unterstützter Karten in der Bot-Liste. Im geführten Training spielt der Bot einfache Spontanzauber und Hexereien in seiner Hauptphase. Unterstützt sind bedingungsloses Zerstören einer Kreatur und eine feste Schadensmenge auf ein einzelnes Ziel ohne Zusatzeffekt.

Der Bot priorisiert tödlichen Spielerschaden. Sonst bewertet er Kreaturen nach Stärke, Widerstandskraft, Wachsamkeit und Tappzustand. Schaden auf Kreaturen plant er nur, wenn der einzelne Zauber ausreicht. Kreaturen mit erkannten Schutzfähigkeiten wie Abwehr oder Unzerstörbarkeit lässt er vorsorglich aus. Nicht alle Sonderregeln werden erkannt.

Prüfe Ziel und Wirkung im Reaktionsfenster. **R** bestätigt die Verrechnung. Lege die angezeigte Kreatur anschließend auf deinen Friedhof. Bei **Neutralisiert** bleibt das Ziel unverändert und der Bot bekommt sein Mana nicht zurück.

Mit `node --test tests/cards/self-play.test.js` laufen 80 reproduzierbare Testpartien mit synthetischen Decks, wechselndem Startspieler und den Strategien Aggro und Control. 20 davon enthalten Gegenzauber und weitere 20 gezielte Zauber. Der Test kontrolliert nach jedem Schritt die Kartenanzahl auf beiden Seiten.

## Bot-Training

Im Deckdialog eine Bot-Liste laden und das Häkchen **Bot-Training** gesetzt lassen. Für einen kurzen Test eignen sich Standardländer und günstige einfarbige Kreaturen. Der Spieler beginnt. **End turn** oder W und Enter starten den Trainingszug.

Der Bot macht seine Länder wieder verfügbar, zieht und wählt bis zu ein Standardland und eine bezahlbare Kreatur. Standardmäßig bevorzugt er die teuerste bezahlbare Option. Die lokale Zugplanung verwendet seine eigene Hand und seine Länder. Bereits ausgegebene Ressourcen sind mit ↷ markiert. Ist kein Ziehen mehr möglich, endet der Decktest.

Vor einer Kreatur pausiert der Test. Eigene Reaktionen am Tisch abwickeln. **R** oder **Verrechnen** legt die Kreatur ins Spiel, **Neutralisiert** legt sie auf den Bot-Friedhof. Nach dem Bot-Zug die eigenen physischen Karten prüfen und gegebenenfalls enttappen.

Unterstützt werden die fünf gewöhnlichen Standardlandtypen, ihre verschneiten Varianten und Ödnis sowie einfache numerische, farbige und farblose Kosten. Andere Kosten, zusätzliche Bedingungen und ein vollständiger Stapel fehlen. Angriffe und Blocks sind optional im Kampftraining verfügbar. Unbekannte Optionen bleiben auf der Hand. Ein Trainingszug ersetzt keine vollständige Partie.

### Spielstil und optionales Qwen

Im Dialog **Decks** kannst du für das Bot-Training einen Spielstil wählen. Alle vier funktionieren ohne Sprachmodell. Sie betreffen die Auswahl einer bezahlbaren Kreatur in der Hauptphase.

| Spielstil | Bevorzugte Option |
| --- | --- |
| Klassisch | Höchste bezahlbare Manakosten |
| Aggro | Hohe Stärke und Eile |
| Control | Hohe Widerstandskraft und Wachsamkeit |
| Midrange | Kombination aus Stärke, Widerstandskraft und nützlichen Schlüsselwörtern |

**Ohne Ollama** lässt du „Qwen lokal hinzuschalten“ einfach aus. Das ist die Voreinstellung. Die App startet dann keine Modellanfragen. Nur ein ausdrücklicher Klick auf „Verbindung prüfen“ fragt die Liste installierter Modelle ab.

**Mit Ollama** startest du Ollama auf dem Spiel-PC und prüfst mit `ollama list`, ob `qwen3.5:4b` vorhanden ist. Öffne den Spieltisch am PC über den localhost-Link. Wähle **Decks → Bot-Training → Qwen lokal hinzuschalten**. Der Status prüft, ob Ollama das Modell auflistet. Starte anschließend einen Decktest mit Bot-Liste. Die App installiert und lädt keine Modelle herunter.

Bei mehreren Optionen darf Qwen eine von bis zu zwölf vorbereiteten Kombinationen aus Land und Kreatur auswählen. Die App übermittelt an `http://localhost:11434` nur den Spielstil, Lebenspunkte, Kampfwerte von bis zu 24 sichtbaren Kreaturen pro Seite und abstrahierte Optionen. Bilder, Namen, Decklisten und Bibliotheken bleiben außen vor. Die App akzeptiert ausschließlich eine angebotene Nummer. Das Modell erhält keine Kontrolle über Kosten, Regeln oder die Kampfberechnung.

Wenn die Verbindung fehlt, die Antwort ungültig ist oder zwölf Sekunden verstreichen, entscheidet der gewählte klassische Algorithmus. Mit **Sofort ohne Qwen weiterspielen** überspringst du die Wartezeit. Das Zugprotokoll zeigt, ob die Modellauswahl übernommen wurde. Die Erweiterung ist experimentell. Ein Vorteil gegenüber der lokalen Strategie ist bisher nicht nachgewiesen.

## Optionales Kampftraining

Unter **Decks** eine Bot-Liste laden und **Bot-Training** sowie **Kampftraining** aktivieren. Verwende einfache Kreaturen mit festen Zahlenwerten. Ordne deinen eigenen Kreaturen einen Namen aus dem Katalog zu. Ohne eindeutige Stärke und Widerstandskraft nehmen sie nicht teil.

- Dein Angriff beginnt mit B und Enter. Wähle je Angreifer die passende Nummer und drücke A und Enter oder ziehe eine zugeordnete Karte vor und bestätige. K und Enter schließen die Auswahl ab. Der Bot zeigt seine Blocks. Bei einem Doppelblock wechselst du mit **Schaden zuerst** die Reihenfolge. Die Vorschau aktualisiert sich sofort.
- Beende deinen Zug mit W und Enter. Nach dem Ausspielen oder Neutralisieren wählt der Bot seine Angreifer. Wähle für jede deiner Kreaturen einen Angreifer oder **Nicht blocken**. Mehrere Kreaturen dürfen denselben Angreifer blocken.
- Prüfe die Lebenspunkte und Verluste. **R** bestätigt den Schaden. Entferne verlorene physische Karten selbst. Bei geänderten Spalten die Karten erneut mit M zuordnen. Bei null oder weniger Leben durch Kampfschaden endet der Test.

Die Strategie prüft bis acht einsatzbereite Kreaturen alle Angriffsgruppen. Bei größeren Feldern betrachtet sie die stärkste Kreatur, die stärkere Hälfte und die gesamte Gruppe. Sie schätzt mögliche Blocks, Verluste und Gegenangriffe. Für Blocks werden die stärksten Angreifer zuerst betrachtet. Die Schätzung kann bessere Züge übersehen.

Der Bot prüft Einzelblocks und Zweiergruppen aus bis zu sechs geeigneten Verteidigern je Angreifer. Die Schadensverteilung ist vereinfacht. Der erste Blocker erhält nach Möglichkeit tödlichen Schaden, danach folgt der nächste. Eine freie Aufteilung einzelner Schadenspunkte ist nicht vorgesehen.

Im geöffneten Gestentest unter **Eigene Kreatur** eine Karte mit festen Werten auswählen. Mit **+** oder **−** und Enter eine +1/+1-Marke hinzufügen oder entfernen. **Z** nimmt die letzte bestätigte Aktion zurück. Die Marken bleiben über Zugwechsel erhalten. Eine neue Kartenzuordnung setzt sie zurück. Effekte, die Marken erzeugen, wickelst du selbst am Tisch ab.

Das Training verwendet feste Werte. Eile, Verteidiger und Wachsamkeit werden vereinfacht aus dem Katalog gelesen. Für die neuen Kampffähigkeiten den Katalog mit `npm run cards` aktualisieren und neu laden. Fliegende Angreifer können nur von ungetappten Kreaturen mit Flugfähigkeit oder Reichweite geblockt werden. Der Prototyp behandelt die importierten Schlüsselwörter als dauerhaft. Andere Marken, variable Werte, Auslöser, Reaktionszauber und weitere Sonderregeln werden im Kampf nicht simuliert.

Erstschlag wird vor dem normalen Schaden verrechnet. Doppelschlag wirkt in beiden Schadensschritten. Fällt der Blocker im ersten Schritt, trifft der zweite Schlag den Spieler nur mit Trampelschaden. Unzerstörbare Kreaturen überleben tödlichen Kampfschaden und Todesberührung. Todesberührung benötigt mindestens einen Schadenspunkt. Mit Trampelschaden geht überschüssiger Schaden an den verteidigenden Spieler. Lebensverknüpfung zählt den gesamten zugefügten Schaden, auch gegen Kreaturen. Die Vorschau zeigt die Änderungen vor der Bestätigung mit **R**.

## IP Webcam von Thyoni Tech direkt verbinden

1. Handy und PC ins gleiche private WLAN bringen. Auf dem Handy in **IP Webcam** den Server starten. Die angezeigte HTTP-Adresse nur am eigenen PC eingeben.
2. Am PC mit `npm run dev` starten und den localhost-Link öffnen. Unter **Tischkamera → IP Webcam direkt verbinden** die Adresse im Format `http://<HANDY-IP>:<PORT>` eintragen. **IP Webcam verbinden** anklicken. OBS und QR-Code entfallen.
3. Sobald die Vorschau erscheint, **Leere Matte einlernen** wählen. Dann die Karten auflegen. **Stopp** beendet den Abruf am PC. Den Server am Handy separat beenden.

Der PC ruft bis zu zehn JPEG-Bilder pro Sekunde über `/shot.jpg` ab. Auch bei einer eingefügten Adresse mit `/video` nutzt er Einzelbilder. Private IPv4-Adressen und Ports von 1024 bis 65535 werden unterstützt. Ohne Port verwendet die App 8080. Die Adresse bleibt im Tab. Die App zeichnet den Stream nicht auf.

HTTP ist unverschlüsselt. Nur in einem vertrauenswürdigen privaten Netz einsetzen, ohne Portfreigabe. Andere Teilnehmer im selben Netz können unter Umständen auf das Kamerabild zugreifen. HTTPS und Anmeldung werden in diesem Modus nicht unterstützt. Bei geschützter Kamera die vorhandene Absicherung beibehalten und eine andere Kameraquelle wählen.

## IP Webcam von Thyoni Tech über OBS nutzen

1. Handy und PC ins gleiche private WLAN bringen. In IP Webcam den lokalen Server starten. Cloud-Streaming und Portfreigaben sind dafür unnötig.
2. Die angezeigte lokale Adresse mit angehängtem `/video` im PC-Browser testen. Beispiel mit Platzhaltern: `http://<HANDY-IP>:<PORT>/video`.
3. In OBS Studio eine eigene leere Szene anlegen. Unter **Quellen → + → Medienquelle** die Option **Lokale Datei** deaktivieren und die Stream-Adresse als Eingabe verwenden. Das Kamerabild auf die Szene einpassen.
4. **Virtuelle Kamera starten**. In TryYourDeck über `npm run dev` die Tischkamera starten und **OBS Virtual Camera** auswählen. Leere Matte einlernen. Bei schräger Kamera alle vier Kartenecken sichtbar halten. Die App korrigiert die Perspektive anhand dieser Ecken.
5. Nach der Partie die virtuelle Kamera und den Handyserver stoppen. Die lokale Adresse privat halten. HTTP überträgt das Bild unverschlüsselt.

## Handy direkt über WLAN koppeln

Dieser Modus benötigt Node.js 22 oder neuer und ein vom Handy als vertrauenswürdig akzeptiertes HTTPS-Zertifikat für die lokale IPv4-Adresse des PCs. Die App erzeugt oder installiert keine Zertifikate. Ohne passendes Zertifikat bleibt der Webcam-Modus über `npm run dev` verfügbar.

1. PC und Handy ins gleiche private WLAN bringen. Die lokale IPv4-Adresse des PCs ermitteln. Zertifikat und privaten Schlüssel außerhalb des Projekts auf dem PC aufbewahren. Den privaten Schlüssel niemals aufs Handy kopieren.
2. Neben `package.json` die ignorierte Datei `.env.phone.local` anlegen. Nur lokal die drei Platzhalter ersetzen. Bei Windows-Pfaden sind Schrägstriche möglich.

```dotenv
PHONE_HOST=LOCAL_IP_PLACEHOLDER
PHONE_CERT="PATH_TO_CERTIFICATE_PEM"
PHONE_KEY="PATH_TO_PRIVATE_KEY_PEM"
```

3. Nach dem Update `npm install` und dann `npm run phone` ausführen. Den angezeigten localhost-Link auf dem PC öffnen. Falls erforderlich, TCP-Port 8443 nur im privaten Netz freigeben. Keine Portweiterleitung einrichten.
4. „Handy per WLAN koppeln“ wählen. QR-Code privat halten, innerhalb von zwei Minuten scannen und am Handy „Kamera starten“ antippen. Bei einer Zertifikatswarnung abbrechen und Adresse sowie Zertifikat prüfen.
5. Handy vor dem Start ausrichten und die Seite im Vordergrund lassen. Sobald das Bild am PC erscheint, mit Schritt 3 unter „Tischkamera testen“ fortfahren.
6. Zum Beenden Stopp drücken und den Server mit Strg+C schließen. Nach einem Verbindungsabbruch erneut koppeln. Nach Änderungen am Code den Server neu starten.

Der Spieltisch läuft lokal auf Port 4173. Das Handy sendet einzelne JPEG-Bilder ohne Audio an den PC. Der Server hält nur das letzte Bild im Arbeitsspeicher. Eine neue Kopplung ersetzt die alte. Wenn der PC nicht mehr abfragt, verfällt die Sitzung nach sechs Sekunden, bei fehlenden Handybildern nach zehn Sekunden. Die Kamera kann bei Netzproblemen bis zum nächsten fehlgeschlagenen Sendeversuch aktiv bleiben.

## Tischkamera testen

1. Handy über den WLAN-Modus koppeln oder als PC-Webcam verbinden. Für die Webcam den lokalen Link von Vite verwenden.
2. Nur im Webcam-Modus unter „Tischkamera“ auf Start klicken und Zugriff erlauben. Bei Bedarf Kamera wechseln. Das Bild bleibt im Browser, ohne Ton, Upload oder Aufzeichnung.
3. Kamera stabil befestigen und wie unter **Tisch einrichten** ausrichten. **Leere Matte einlernen** drücken. Nach dem Drehen, Spiegeln oder Verschieben der Kamera erneut einlernen. Nach einer Änderung der Ecken mehrere Karten mit M neu zuordnen.
4. Eine einzelne kontrastreiche Karte verwenden. Die Testkreatur ist türkis markiert und über die Nummer wählbar. Jede Position etwa eine halbe Sekunde ruhig halten, Hand aus dem Bild nehmen. Der grüne Rahmen zeigt die gefundene Form. Bei Schatten den Kontrastregler erhöhen.
5. Rechts liegt das Deck, unter dem gelben Rahmen die Handzone und im Rahmen die Kreaturenzone. Das ist die Standardaufteilung. Außerhalb der eingerichteten Bereiche werden Karten im Spiel ignoriert. Deck → Hand schlägt Ziehen vor, Hand → Feld eine neue Demo-Kreatur. Auf dem Feld die Karte am selben Ort um 90° drehen oder in der Kampfphase um mindestens 15 % der Bildhöhe nach oben schieben.
6. Enter übernimmt, Esc verwirft, Z nimmt die letzte direkt zuvor bestätigte Testaktion zurück. Stopp oder Schließen des Panels beendet den Stream.

Die vier Ecken korrigieren die Positionszuordnung. Bei flachem Blickwinkel können die Kartenformen zu stark verzerrt sein. Das Verfahren vergleicht Bildausschnitte. Überlappende Karten, ein echter Stapel, Spiegelungen oder Hände können die Erkennung stören. Die Bewegungserkennung liest keine Namen. Dafür den Scanmodus verwenden. Während einer offenen Rückfrage werden weitere Vorschläge ignoriert. Nach einer Korrektur bei Bedarf die physische Ausgangslage wiederherstellen.

## Eigene Kartengrafiken und Kartendaten

`npm run dev` und `npm run phone` bereiten die Sprachmodelle lokal vor. Das erste Laden kann länger dauern.

1. Im Seitenbereich die Nummer der eigenen Kreatur auswählen und **Kartengrafik und Name** öffnen. Während der Aufnahme pausiert die Bewegungserkennung.
2. **Ganze Karte im Rahmen** aktiv lassen. Die Karte hochkant nah an die Kamera halten, **Aufnehmen** drücken und den Ausschnitt prüfen. Alternativ ein eigenes zugeschnittenes Bild über **Bild öffnen** wählen. PNG, JPEG oder WebP bis 12 MB sind möglich.
3. Für Foto und Daten zusammen **Kartenfoto lesen** wählen und den erkannten Namen sowie den lokalen Treffer prüfen. Der automatische Ausschnitt geht von einer klassischen Namenszeile oben links aus. Für das Foto allein **Bild für Nr. … übernehmen** und mit Enter bestätigen. Ein Klick auf die Karte öffnet die Großansicht. Esc schließt sie. Beim Neuladen gehen die Bilder verloren.
4. Wenn der Bildausschnitt ungeeignet ist, den Bereich öffnen und **Ganze Karte im Rahmen** abwählen. Nur die Namenszeile ohne Manasymbole einrahmen, Sprache auswählen und **Namen lesen** drücken. Den Text prüfen oder selbst eingeben.
5. Optional **Bei Scryfall suchen** wählen. Erst diese Aktion sendet den Suchtext an [Scryfall](https://scryfall.com/docs/api). Der Dienst erhält dabei die üblichen Verbindungsdaten. Keine Kamerabilder oder Dateien werden an ihn übertragen. Englisch verwendet eine unscharfe Namenssuche, Deutsch eine exakte Suche. Bei Bedarf den englischen Namen eingeben und Englisch wählen.
6. Treffer prüfen und einer Nummer zuordnen. Das geht zunächst für einseitige Kreaturen. Name und Werte sind unabhängig vom lokalen Foto. Die Ausgabe oder Illustration wird nicht automatisch identifiziert.

Der Prototyp gibt Hinweise zu Einsatzverzögerung, Eile, Verteidiger und Wachsamkeit anhand der [offiziellen Regeln](https://magic.wizards.com/en/rules), insbesondere 302.6, 702.3, 702.10 und 702.20. Der Demo-Angriff lässt Karten mit dem Datenbankmerkmal Wachsamkeit ungetappt. Im optionalen Kampftraining können Einsatzverzögerung und Verteidiger einen Angriff verhindern. Schlüsselwörter können bedingt sein. Änderungen durch andere Karten, Kontrollwechsel und doppelseitige Karten werden nicht ausgewertet.

Die Texterkennung nutzt [Tesseract.js](https://github.com/naptha/tesseract.js) lokal. Die Softwarelizenz der Bibliothek umfasst keine fremden Kartengrafiken. Eigene Bilder außerhalb des Projektordners aufbewahren. Dieses Projekt ist unabhängig von Wizards of the Coast.

## Mehrere Kreaturen mit der Kamera testen

1. Wie oben die leere Matte einlernen. Zwei bis vier kontrastreiche Karten hochkant nebeneinander in die Zone FELD legen. Alle anderen Zonen für diesen Test leer lassen. Beim Drehen sollten die Karten einander nicht berühren.
2. **M** drücken. Die Nummern im Bild entsprechen den Demo-Kreaturen von links nach rechts, in der Reihenfolge der verfügbaren Nummern. Kurz ruhig halten und die Zuordnung prüfen.
3. Eine Karte um 90° drehen. Die passende Kreatur wird markiert. Mit Enter übernehmen oder mit Esc verwerfen. Vor der nächsten Bewegung die Rückfrage abschließen.
4. Zum Angriff eine ungetappte Kreatur in der Kampfphase in ihrer Spalte nach vorne schieben. Weitere Angreifer einzeln hinzufügen. Mit K und Enter den Angriff bestätigen.

Die Zuordnung basiert auf Positionen. Bei einem Platztausch kann die Kamera die Karten nicht auseinanderhalten. Bei verdeckten Karten pausiert die Erkennung. Nach längerem Sichtverlust oder gleichzeitig erkannten Aktionen mit M neu zuordnen. Die Mehrkartenansicht unterstützt Tappen, Enttappen und Vorziehen. Für Ziehen und Ausspielen alle Karten entfernen und die leere Matte neu einlernen.

## Optische Gesten testen

„Optische Gesten · Test“ vor der Kalibrierung einschalten. Das untere Fünftel des Kamerabilds für Gesten frei halten. Nach dem Umschalten Feldkarten mit M neu zuordnen. Der gelbe Punkt zeigt die erkannte Position. Rot bedeutet, dass die Bewegung zu breit ist oder in den Kartenbereich reicht.

| Bewegung im Kamerabild | Vorschlag |
| --- | --- |
| Links zweimal kurz von unten in den Streifen tippen und jeweils ganz zurückziehen | Kampfphase beginnen |
| Links einmal tippen und zurückziehen | Angriff bestätigen, nur mit ausgewählten Angreifern |
| Im rechten Abschnitt nahe der Trennlinie beginnen, gleichmäßig bis an den rechten Bildrand wischen und zurückziehen | Zug beenden |

Beim Tippen ungefähr 0,2 Sekunden sichtbar bleiben. Für Doppelklopfen den zweiten Tipp innerhalb von 0,65 Sekunden beginnen. Beim Wischen etwa eine halbe bis eine Sekunde einplanen. Zwischen Gesten eine Sekunde warten. Enter übernimmt, Esc verwirft. Die Kamera wertet nur sichtbare Bewegungen aus. Der tatsächliche Tischkontakt und Geräusche werden nicht gemessen. Keine Mikrofonfreigabe erforderlich. Bei rein senkrechtem Klopfen ohne sichtbares Verlassen des Streifens, Schatten oder zu wenigen Bildern können Gesten ausbleiben oder falsch erkannt werden.

## Tastentest

Bei geöffnetem Kamerapanel simulieren die Tasten die entsprechenden Bewegungen. Bestätige jeden Vorschlag mit `Enter`. Mit `Esc` verwirfst du ihn. `Z` nimmt die letzte direkt zuvor bestätigte Testaktion zurück.

| Taste | Aktion |
| --- | --- |
| `D` / `P` | Karte ziehen / Demo-Kreatur ausspielen |
| `T` / `U` | Tappen / Enttappen |
| `B` / `A` / `K` | Kampfphase beginnen / Angreifer wählen / Angriff bestätigen |
| `W` | Zug beenden |
| `M` | Sichtbare Feldkarten neu zuordnen |
| `R` | Im Bot-Training die angezeigte Kreatur verrechnen oder den angezeigten Schaden bestätigen |

## Zusätzliche Gestenvorschläge zur Prüfung

Die Vorschläge in `src/interaction/gesture-catalog.js` sind ausdrücklich **nicht freigegeben** und müssen vom Nutzer geprüft werden.

- Offene Hand halten → Erkennung pausieren
- Auf Karte zeigen → Karte auswählen
- Kleine Kreisbewegung → letzte reversible Aktion zurücknehmen
- Zwei Finger hoch → Priorität passen
- Handfläche nach unten → Bestätigung abbrechen

## Datenschutz

Keine persönlichen Daten, echten Zugangsdaten, privaten Aufnahmen oder Secrets ins Repository committen. Lokale Werte in ignorierte `.env` legen; Beispiele ausschließlich mit Platzhaltern in `.env.example`. Die Leitlinien sind verbindlich.

Eigene Decklisten bleiben in der Browsersitzung. Referenzbilder werden nur über **Auf PC speichern** dauerhaft auf dem PC abgelegt. Bei der WLAN-Kopplung gehen Kamerabilder im lokalen Netz an den PC. Für den Katalogdownload und die optionale Online-Namenssuche kontaktiert die App Scryfall. Die Texterkennung selbst läuft lokal.

## Entwicklung

| Pfad | Aufgabe |
| --- | --- |
| `src/main.js`, `src/app.js` | Einstieg und Zusammenspiel der Module |
| `src/ui/`, `src/styles/` | Spieltisch, Dialoge und Bedienung |
| `src/game/`, `src/bot/`, `src/decks/` | Spielzustand, Trainingsstrategie und Deckverwaltung |
| `src/camera/`, `src/recognition/`, `src/interaction/` | Kamerabild, Erkennung und Bestätigung von Aktionen |
| `src/services/`, `scripts/` | Kartendaten, Katalogimport und lokale OCR-Modelle |
| `phone/`, `server/` | Handyseite und lokale Verbindung zum Spieltisch |
| `tests/` | Automatisierte Tests mit synthetischen Daten |

Die [Projektleitlinien](./PROJECT_GUIDELINES.md) beschreiben die verbindliche Dateistruktur und den Umgang mit privaten Daten. Eine synthetische Vorlage für Gestenbeispiele liegt unter `tests/fixtures/gesture-samples.example.json`.

```bash
node --test
npm run build
```

Die Tests prüfen unter anderem Kartenbewegungen, Gesten, Deckimport und Kampfentscheidungen. Wie zuverlässig die Kamera auf einer bestimmten Matte arbeitet, hängt auch von Licht, Kamerawinkel und Abstand ab.

## Über das Projekt

TryYourDeck ist ein unabhängiges, inoffizielles Fanprojekt zu Magic: The Gathering. Es wird von Wizards of the Coast weder unterstützt noch gesponsert. Die Rechte an Magic: The Gathering und den zugehörigen Kartengrafiken liegen bei den jeweiligen Rechteinhabern. Das Repository enthält keine Sammlung offizieller Kartenbilder.
