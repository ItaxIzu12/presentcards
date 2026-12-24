# Sealday · Gestaltung

Die Verwaltung nutzt eine ruhige, eigenständige Oberfläche mit festen Farben statt Farbverläufen. Burgunder (#78354a) kennzeichnet wichtige Aktionen; Weiß, warmes Grau und dunkle Schrift bilden die Grundflächen. Der dunkle Modus verwendet dieselbe Hierarchie mit angepassten Kontrasten.

## Logo und Schrift

Das Zeichen in `web/public/logo.svg` ist ein Wachssiegel in Burgunder mit einem S. Es wird als Marke und Browsericon verwendet; `192.png` und `512.png` sind die passenden App-Icons. DM Sans bleibt die lokal ausgelieferte Schrift der Verwaltung. Fraunces steht im Schriftzug „Sealday“, auf den Siegeln und auf den Karten, Great Vibes nur auf den Karten. Caveat und Sacramento stehen für Unterschriften zur Wahl. Der Empfänger lädt sie nur, wenn seine Karte sie braucht. Es werden keine externen Schriftanbieter kontaktiert.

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

Je Sammlung gibt es zwei Motive, die nur dort erscheinen, beim Jahreswechsel vier. Der Ablauf beim Öffnen ist derselbe wie beim Geburtstag. Eigen sind Farben, Bild, Aufbau, Schrift des Namens, Umschlag mit Futter und Verzierung, und das, was nach dem Öffnen fällt.

| Sammlung | Motive | Umschlag | Zieht einmal über die Seite |
|---|---|---|---|
| Heiligabend | Kerzenschein, Rote Schleife | Satinband | warme Lichter steigen auf |
| Weihnachten | Tannenbaum, Winterabend | Schnur | Schnee |
| Silvester und Jahreswechsel | Wunderkerze, Feuerwerk, Mitternacht, Erster Morgen | Konfetti, Goldstaub | Funken, Raketen, Raketen, Glitzern |
| Hochzeit | Blütenkranz, Zwei Ringe | doppelter Rand | Blütenblätter |
| Hochzeitstag, Jahrestag | Rosenholz, Lampions | Naht | Blütenblätter, Glitzern |
| Muttertag, Vatertag | Pfingstrose, Eiche | Banderole | Blütenblätter, Blätter |
| Meilenstein, Namenstag | Horizont, Papierschiff | Luftpostrand | Konfetti |
| Eigener Anlass | Horizont, Papierschiff | Luftpostrand | nichts, der Tag kann ein trauriger sein |

Ein neues Motiv braucht einen Eintrag in `occasions.py` und `occasion-cards.ts`, Farben, eine Zeichnung in `web/app/artwork/` und einen Aufbau (`layouts` in `designs.ts`). `scripts/check_designs.py` prüft das.

## Öffentliche Karten

Die öffentliche Kartenansicht hat eine eigene Freigabeliste in `web/Caddyfile.public`. Jede neue Datei, die eine Karte braucht, etwa eine Textur, muss dort eingetragen und in `scripts/test_public_gateway.py` geprüft werden. Verwaltungsrouten sind dort nicht freigegeben.

## Animierte Grußkarten

Es gibt zwölf Motive für Geburtstage und sechzehn für Anlässe. Jedes ist eine eigene Karte, keine Farbvariante: Bild, Aufbau, Schrift des Namens, Umschlag und Bewegung gehören zusammen.

**Papiertheater.** Jede Karte ist ein Guckkasten aus geschnittenem Papier: Schichten mit weichem Schatten, Papierkorn (`web/public/paper.webp`), Folie in Gold und Silber. Das Bild nimmt rund die halbe Karte ein und ist zugleich die Bühne für das Öffnen.

**Bild.** Eine Zeichnung je Motiv in `web/app/artwork/`: `birthdays.ts`, `festive.ts` (Heiligabend bis Silvester) und `life.ts`. Sie werden mit dem Baukasten `kit.ts` beschrieben, `scene.ts` macht daraus SVG im Browser. Es gibt keine Bilddateien und keine Inline-Styles. In der Motivauswahl steht dieselbe Zeichnung als Ausschnitt (`crop`), ohne Namen, denn der wäre auf manchen Bildern nicht lesbar.

**Aufbau** (`layoutOf()` in `web/app/designs.ts`, Styles in `14-card-details.css`):

| Aufbau | Motive |
|---|---|
| Bild oben (`top`) | Onyx, Marmor, Jade, Mondnacht, Art déco, Rote Schleife, Tannenbaum, Wunderkerze, Mitternacht, Zwei Ringe, Rosenholz, Lampions |
| Bild unten (`foot`) | Champagner, Perlmutt, Blütenpost, Alpenglühen, Meeresbrise, Kerzenschein, Winterabend, Feuerwerk, Erster Morgen, Pfingstrose, Eiche, Horizont, Papierschiff |
| Bild am Rand (`side`) | Salbeigarten |
| Bild um den Text (`arch`) | Blütenkranz |
| Etikett unter der Rebe (`label`) | Bordeaux |

Die Anordnung gehört zum Motiv, deshalb zeigt die Vorschau genau, was der Empfänger sieht. Der Name steht je nach Motiv in Great Vibes, Fraunces oder gesperrten Versalien, die Überschrift immer in Fraunces.

**Umschlag** (`02-stationery-envelope.css`): vier Klappenformen (spitz, gerade, rund, gestuft), eigenes Futter und eigene Wachsfarbe. Das Siegel trägt den ersten Buchstaben des Namens, bei zwei Personen beide („L&T“).

**Öffnen** in vier Akten, alle Zeiten in `07-opened-card.css`:

1. Vorfreude: Der Umschlag liegt da, das Siegel fängt einmal Licht.
2. Enthüllung: Das Siegel bricht, die Klappe dreht sich und zeigt das Futter.
3. Überraschung: Der Brief steigt heraus, der Umschlag fällt weg, aus dem Brief wird die Karte. Darauf schreibt sich der Name mit Tinte. Das dauert bis hier knapp 3 Sekunden.
4. Emotion: Das Bild baut sich Teil für Teil auf. Der Tannenbaum wächst Lage für Lage, dann kommen Kugeln, Lichterkette, Geschenke und der Stern. Der Zeiger springt auf zwölf, erst danach steigen Raketen. Dabei erscheinen Überschrift, Name, Worte und Unterschriften, die Unterschriften mit derselben Feder wie der Name. Rund drei Sekunden nach dem Umschlag ist der Text lesbar, ein bis zwei Sekunden später steht das Bild. Anderthalb Sekunden nach dem Umschlag zieht ein Effekt einmal über die ganze Seite (`effects.ts`, `birthdayFall()`) und entfernt sich danach selbst. Beim eigenen Anlass gibt es keinen. Liegt das Bild auf dem Handy unter dem Text, wartet es, bis es zu sehen ist.

Steht ein Teil, lebt es noch einige Sekunden weiter: Flammen flackern, Laternen schwingen, Boote schaukeln, Wolken ziehen (`Life` in `artwork/kit.ts`). Danach ruht jedes Teil genau dort, wo es gezeichnet ist.

Ein zweiter Tipp überspringt den Umschlag, ein Tipp auf die Karte zeigt sofort alles. Direkt nach dem Wechsel zählt ein Tipp eine Sekunde lang nicht, damit ungeduldiges Tippen nicht die ganze Karte überspringt. Nichts läuft endlos, bewegt werden nur Position, Drehung und Deckkraft, dazu die Maske des Namens. Bei reduzierter Bewegung (iPhone: Einstellungen, Bedienungshilfen, Bewegung) wandert nichts: Umschlag, Bildteile und Worte blenden nacheinander ein, Effekte entfallen.

Unterschriften stehen unter dem Abschluss, immer in der Schriftfarbe des Motivs und an derselben Kante wie der Text. Zur Wahl stehen „Festlich“ (Great Vibes), „Locker“ (Caveat), „Feiner Füller“ (Sacramento) und „Selbst zeichnen“. Andere Schriftsysteme erscheinen in Fraunces. Eine Zeichnung wird auf ihre Linien zugeschnitten und auf eine einheitliche Größe gebracht. Jede Linie liegt doppelt und leicht versetzt, so wird sie je nach Richtung dicker oder dünner wie bei einer Feder. Ab zwei Absendern stehen die Unterschriften kleiner nebeneinander.

Sealday erscheint auf der Kartenseite nur als kleiner grauer Schriftzug über der Karte und in der Zeile darunter, nie auf der Karte selbst und ohne Logo.

Die Zeichnungen sind im Code eingebettet und brauchen keine öffentlichen Routen. Kartenansicht und Vorschau verwenden dieselbe Komponente.
