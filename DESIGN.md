# Sealday · Gestaltung

Die Verwaltung nutzt eine ruhige, eigenständige Oberfläche mit festen Farben statt Farbverläufen. Burgunder (#78354a) kennzeichnet wichtige Aktionen; Weiß, warmes Grau und dunkle Schrift bilden die Grundflächen. Der dunkle Modus verwendet dieselbe Hierarchie mit angepassten Kontrasten.

## Logo und Schrift

Das Zeichen in `web/public/logo.svg` ist ein Wachssiegel in Burgunder mit einem S. Es wird als Marke und Browsericon verwendet; `192.png` und `512.png` sind die passenden App-Icons. DM Sans bleibt die lokal ausgelieferte Schrift der Verwaltung. Fraunces steht im Schriftzug „Sealday“, auf den Siegeln und auf den Karten, Great Vibes nur auf den Karten. Es werden keine externen Schriftanbieter kontaktiert.

## Responsive Darstellung

- Ab 1100 Pixeln: feste seitliche Hauptnavigation.
- Von 900 bis 1099 Pixeln: Hauptnavigation in der Kopfzeile.
- Unter 900 Pixeln: untere Navigation mit Platz für den sicheren Bildschirmbereich.
- Bis 760 Pixel: engere Seitenränder und kompaktere Anordnung. Textvorlagen stehen im Editor.
- Suchfeld, Statusmeldungen, beschriftete Schaltflächen und sichtbare Tastaturfokusse bleiben in allen Größen zugänglich. Bedienelemente sind mindestens 44 Pixel hoch.

Personenzahlen und heutige Geburtstage stammen aus den tatsächlichen Kontodaten. Die Verwaltung zeigt keine erfundenen Statistiken oder Altersangaben. Personen, Kartentexte, Motive, jährlicher Wechsel und Erinnerungen behalten ihre vorhandenen Funktionen.

## Übersicht

Der nächste Geburtstag liegt als versiegelter Umschlag auf der Seite, in den Farben der gewählten Karte. Es ist derselbe Umschlag, den der Empfänger öffnet (`.mail` in `02-stationery-envelope.css`). Er ist das einzige auffällige Element. Die Überschrift nennt Person und Zeitpunkt, darunter stehen der Stand des Grußes und die passende Aktion. Haben mehrere Personen am selben Tag Geburtstag, bekommt jede einen Umschlag.

Alle weiteren Personen folgen als Liste nach Monaten, ohne Kästen. Der kleine Umschlag in jeder Zeile zeigt die Kartenfarbe und öffnet die Vorschau. Kalender und Suche verwenden dieselben Zeilen. Die Styles liegen in `web/styles/10-overview.css`.

Anlässe stehen in der Übersicht nur als kurzer Block mit höchstens drei Zeilen, der in den Bereich „Anlässe“ führt.

## Anlässe

Der Bereich ordnet nach Ereignis statt nach Person: Weihnachten steht einmal da, darunter alle, die eine Karte bekommen. Das nächste Ereignis zeigt seine Umschläge, ab fünf Karten eine Liste. Die übrigen folgen als ruhige Zeilen, das Datum am Rand.

Je Sammlung gibt es zwei Motive, die nur dort erscheinen. Umschlag, Öffnen und Karte sind dieselben wie beim Geburtstag. Eigen sind Farben, Zeichnung (`occasion-motif.html`), Verzierung des Umschlags und das, was nach dem Öffnen fällt (`13-occasion-cards.css`). Auf Anlasskarten ist die Überschrift in Fraunces gesetzt, denn sie nennt den Anlass.

| Sammlung | Motive | Umschlag | Fällt |
|---|---|---|---|
| Weihnachten | Tannenzweig, Winterabend | Schnur | Schnee |
| Neujahr | Mitternacht, Erster Morgen | Goldstaub | Funken |
| Hochzeit | Blütenkranz, Zwei Ringe | doppelter Rand | Blütenblätter |
| Hochzeitstag, Jahrestag | Rosenholz, Lichterkette | Naht | Blütenblätter, Funken |
| Muttertag, Vatertag | Pfingstrose, Eichenlaub | Banderole | Blütenblätter, Blätter |
| Meilenstein, Namenstag | Horizont, Papierschiff | Luftpostrand | Papier |
| Eigener Anlass | Horizont, Papierschiff | Luftpostrand | nichts, der Tag kann ein trauriger sein |

Ein neues Motiv braucht einen Eintrag in `occasions.py` und `occasion-cards.ts`, Farben und eine Zeichnung. `scripts/check_designs.py` prüft das.

## Öffentliche Karten

Die öffentliche Kartenansicht hat eine eigene Freigabeliste in `web/Caddyfile.public`. Jede neue Datei, die eine Karte braucht, etwa eine Textur, muss dort eingetragen und in `scripts/test_public_gateway.py` geprüft werden. Verwaltungsrouten sind dort nicht freigegeben.

## Animierte Grußkarten

Für Geburtstage gibt es zwölf Motive. Jedes bestimmt die zusätzliche Dekoration (`celebration()` in `web/app/designs.ts`):

| Dekoration | Motive |
|---|---|
| Blüten | Blütenpost, Salbeigarten, Jade, Marmor |
| Herzen | Perlmutt, Mondnacht, Meeresbrise, Bordeaux |
| Geburtstagslichter | Onyx, Alpenglühen, Art déco, Champagner |

Die meisten Karten sind mittig gesetzt. Einige Motive weichen ab, damit nicht jede Karte gleich aufgebaut ist (`layoutOf()` in `web/app/designs.ts`, Styles in `14-card-details.css`):

- **Brief:** Text von links, Zeichnung oben rechts. Perlmutt, Meeresbrise, Erster Morgen, Zwei Ringe, Eichenlaub, Papierschiff.
- **Bild am Schluss:** erst die Worte, dann die Zeichnung. Jade, Mondnacht, Winterabend, Lichterkette.

Die Anordnung gehört zum Motiv, deshalb zeigt die Vorschau genau, was der Empfänger sieht. Bei den Anlässen ist je Sammlung ein Motiv mittig gesetzt und eines anders.

Der Umschlag trägt feine Rippen wie Büttenpapier, gezeichnet aus der Textfarbe des Motivs. Eine Unterschrift steht in der Schreibschrift unter dem Abschluss, andere Schriftsysteme in Fraunces.

Sealday erscheint auf der Kartenseite nur als kleiner grauer Schriftzug über der Karte und in der Zeile darunter, nie auf der Karte selbst und ohne Logo.

SVG-Symbole sind im Code eingebettet und brauchen keine öffentlichen Routen. Das Öffnen des Umschlags dauert 3,9 Sekunden. Danach baut sich die Karte auf, die letzte Bewegung endet je nach Motiv nach knapp acht bis gut neun Sekunden. Nichts läuft in einer Schleife. Bei reduzierter Bewegung erscheint die Karte sofort und ohne Animation. Kartenansicht und Vorschau verwenden dieselbe Komponente.
