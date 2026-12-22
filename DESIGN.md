# Sealday · Gestaltung

Die Verwaltung nutzt eine ruhige, eigenständige Oberfläche mit festen Farben statt Farbverläufen. Burgunder (#78354a) kennzeichnet wichtige Aktionen; Weiß, warmes Grau und dunkle Schrift bilden die Grundflächen. Der dunkle Modus verwendet dieselbe Hierarchie mit angepassten Kontrasten.

## Logo und Schrift

Das Zeichen in `web/public/logo.svg` ist ein Wachssiegel in Burgunder mit einem S. Es wird als Marke und Browsericon verwendet; `192.png` und `512.png` sind die passenden App-Icons. DM Sans bleibt die lokal ausgelieferte Schrift der Verwaltung. Fraunces steht im Schriftzug „Sealday“, auf den Siegeln und auf den Karten, Great Vibes nur auf den Karten. Es werden keine externen Schriftanbieter kontaktiert.

## Responsive Darstellung

- Ab 1100 Pixeln: feste seitliche Hauptnavigation.
- Von 900 bis 1099 Pixeln: Hauptnavigation in der Kopfzeile.
- Unter 900 Pixeln: untere Navigation mit Platz für den sicheren Bildschirmbereich.
- Bis 760 Pixel: engere Seitenränder und kompaktere Anordnung. Textvorlagen stehen im Editor.
- Suchfeld, Statusmeldungen, beschriftete Schaltflächen und sichtbare Tastaturfokusse bleiben in allen Größen zugänglich. Bedienelemente sollen mindestens 44 Pixel hoch sein. Noch darunter liegen „Heute“ im Kalender (36 Pixel) sowie mit 40 Pixeln die Navigation in der Kopfzeile, die Datumsauswahl, die Schließen-Schaltflächen und die Zeitzonenliste.

Personenzahlen und heutige Geburtstage stammen aus den tatsächlichen Kontodaten. Die Verwaltung zeigt keine erfundenen Statistiken oder Altersangaben. Personen, Kartentexte, Motive, jährlicher Wechsel und Erinnerungen behalten ihre vorhandenen Funktionen.

## Übersicht

Der nächste Geburtstag liegt als versiegelter Umschlag auf der Seite, in den Farben der gewählten Karte. Es ist derselbe Umschlag, den der Empfänger öffnet (`.mail` in `02-stationery-envelope.css`). Er ist das einzige auffällige Element. Die Überschrift nennt Person und Zeitpunkt, darunter stehen der Stand des Grußes und die passende Aktion. Haben mehrere Personen am selben Tag Geburtstag, bekommt jede einen Umschlag.

Alle weiteren Personen folgen als Liste nach Monaten, ohne Kästen. Der kleine Umschlag in jeder Zeile zeigt die Kartenfarbe und öffnet die Vorschau. Kalender und Suche verwenden dieselben Zeilen. Die Styles liegen in `web/styles/10-overview.css`.

## Öffentliche Karten

Die öffentliche Kartenansicht hat eine eigene Freigabeliste in `web/Caddyfile.public`. Jede neue Datei, die eine Karte braucht, etwa eine Textur, muss dort eingetragen und in `scripts/test_public_gateway.py` geprüft werden. Verwaltungsrouten sind dort nicht freigegeben.

## Animierte Grußkarten

Es gibt zwölf Motive. Jedes bestimmt die zusätzliche Dekoration (`celebration()` in `web/app/designs.ts`):

| Dekoration | Motive |
|---|---|
| Blüten | Blütenpost, Salbeigarten, Jade, Marmor |
| Herzen | Perlmutt, Mondnacht, Meeresbrise, Bordeaux |
| Geburtstagslichter | Onyx, Alpenglühen, Art déco, Champagner |

SVG-Symbole sind im Code eingebettet und brauchen keine öffentlichen Routen. Das Öffnen des Umschlags dauert 3,9 Sekunden. Danach baut sich die Karte auf, die letzte Bewegung endet je nach Motiv nach knapp acht bis gut neun Sekunden. Nichts läuft in einer Schleife. Bei reduzierter Bewegung erscheint die Karte sofort und ohne Animation. Kartenansicht und Vorschau verwenden dieselbe Komponente.
