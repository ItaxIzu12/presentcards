# Sealday · Gestaltung

Die Verwaltung nutzt eine ruhige, eigenständige Oberfläche mit festen Farben statt Farbverläufen. Burgunder (#78354a) kennzeichnet wichtige Aktionen; Weiß, warmes Grau und dunkle Schrift bilden die Grundflächen. Der dunkle Modus verwendet dieselbe Hierarchie mit angepassten Kontrasten.

## Logo und Schrift

Das Zeichen in `web/public/logo.svg` ist ein Wachssiegel in Burgunder mit einem S. Es wird als Marke und Browsericon verwendet; `192.png` und `512.png` sind die passenden App-Icons. DM Sans bleibt die lokal ausgelieferte Schrift der Verwaltung. Fraunces steht im Schriftzug „Sealday“, auf den Siegeln, auf den Karten und als Überschrift im Brief der Anmeldung, Great Vibes nur auf den Karten. Caveat und Sacramento stehen für Unterschriften zur Wahl. Der Empfänger lädt sie nur, wenn seine Karte sie braucht. Es werden keine externen Schriftanbieter kontaktiert.

## Responsive Darstellung

- Ab 1100 Pixeln: feste seitliche Hauptnavigation.
- Von 900 bis 1099 Pixeln: Hauptnavigation in der Kopfzeile.
- Unter 900 Pixeln: untere Navigation mit Platz für den sicheren Bildschirmbereich.
- Bis 760 Pixel: engere Seitenränder und kompaktere Anordnung. Textvorlagen stehen im Editor.
- Suchfeld, Statusmeldungen, beschriftete Schaltflächen und sichtbare Tastaturfokusse bleiben in allen Größen zugänglich. Bedienelemente sind mindestens 44 Pixel hoch.

Personenzahlen und heutige Geburtstage stammen aus den tatsächlichen Kontodaten. Die Verwaltung zeigt keine erfundenen Statistiken oder Altersangaben. Personen, Kartentexte, Motive, jährlicher Wechsel und Erinnerungen behalten ihre vorhandenen Funktionen.

## Anmelden und Konto anlegen

Die Seite liegt auf demselben rosa Papier wie der Auftakt der Startseite. Das Formular ist der Brief in einem geöffneten Umschlag, die Felder sind Schreiblinien. Beim Laden gleitet der Brief einmal heraus. „Karte ohne Konto ausprobieren“ steht als zweiter Knopf unter der Hauptaktion und führt an den Anfang der Startseite, damit niemand den Auftakt überspringt. Auf dem Handy sind beide Knöpfe ohne Scrollen zu sehen. Datenschutz und Impressum stehen außerhalb des Briefs. Die Styles liegen in `web/styles/22-sign-in.css`.

## Übersicht

Der nächste Geburtstag liegt als versiegelter Umschlag auf der Seite, in den Farben der gewählten Karte. Es ist derselbe Umschlag, den der Empfänger öffnet (`.mail` in `02-stationery-envelope.css`). Er ist das einzige auffällige Element. Die Überschrift nennt Person und Zeitpunkt, darunter stehen der Stand des Grußes und die passende Aktion. Haben mehrere Personen am selben Tag Geburtstag, bekommt jede einen Umschlag.

Alle weiteren Personen folgen als Liste nach Monaten, ohne Kästen. Der kleine Umschlag in jeder Zeile zeigt die Kartenfarbe und öffnet die Vorschau. Kalender und Suche verwenden dieselben Zeilen. Die Styles liegen in `web/styles/10-overview.css`.

Anlässe stehen in der Übersicht nur als kurzer Block mit höchstens drei Zeilen, der in den Bereich „Anlässe“ führt.

## Anlässe

Der Bereich ordnet nach Ereignis statt nach Person: Weihnachten steht einmal da, darunter alle, die eine Karte bekommen. Das nächste Ereignis zeigt seine Umschläge, ab fünf Karten eine Liste. Die übrigen folgen als ruhige Zeilen, das Datum am Rand.

Je Sammlung gibt es zwei bis fünf Motive, nie dieselben wie beim Geburtstag. Die Feiertage teilen sich keine Motive, die Anlässe der Liebe schon („Schwäne“, „Kronleuchter“). Der Ablauf beim Öffnen ist derselbe wie beim Geburtstag. Eigen sind Farben, Bild, Aufbau, Schrift des Namens, Umschlag mit Futter und Verzierung, und das, was nach dem Öffnen fällt.

| Sammlung | Motive | Umschlag | Zieht einmal über die Seite |
|---|---|---|---|
| Heiligabend | Kerzenschein, Rote Schleife | Satinband | warme Lichter steigen auf |
| Weihnachten | Tannenbaum, Winterabend, Christbaumkugel | Schnur | Schnee |
| Silvester und Jahreswechsel | Wunderkerze, Feuerwerk, Mitternacht, Erster Morgen, Champagnerturm | Konfetti, Goldstaub | Funken, Raketen, Raketen, Glitzern, Raketen |
| Hochzeit | Blütenkranz, Zwei Ringe, Schwäne, Kronleuchter | doppelter Rand, Goldschnitt | Blütenblätter, Glitzern |
| Hochzeitstag, Jahrestag | Rosenholz, Lampions, Schwäne, Kronleuchter | Naht, Goldschnitt, doppelter Rand | Blütenblätter, Glitzern |
| Muttertag, Vatertag | Pfingstrose, Eiche, Porzellan | Banderole, doppelter Rand | Blütenblätter, Blätter |
| Meilenstein, Namenstag | Horizont, Papierschiff, Kompass | Luftpostrand, Naht | Konfetti |
| Eigener Anlass | Horizont, Papierschiff, Kompass | Luftpostrand, Naht | nichts, der Tag kann ein trauriger sein |

Ein neues Motiv braucht einen Eintrag in `occasions.py` und `occasion-cards.ts`, Farben, eine Zeichnung in `web/app/artwork/` und einen Aufbau (`layouts` in `designs.ts`). `scripts/check_designs.py` prüft das.

## Editoren

Beide Editoren sind eine eigene Ansicht, kein Dialog. Neue Einträge beginnen ohne Datum, damit keines gespeichert wird, das niemand gewählt hat. Gibt es den Tag im neuen Monat nicht, fragt das Formular neu, statt ihn zu verschieben.

- **Geburtstag:** Name, Geburtstag und Zeitzone genügen. Glückwunsch und Unterschrift, Kartenmotiv und Erinnerung sind eingeklappt und nennen in der Zeile, was gerade gilt. Bei einer bestehenden Person ist der Glückwunsch offen.
- **Anlass:** Anlass, Datum, Empfänger, Sprache und Anrede, Kartenmotiv, Glückwunsch, Unterschrift, Vorschau. Bei Feiertagen steht das nächste Datum schon vor dem Speichern da, berechnet vom Server. Die Frage, ob ein eigener Text noch passt, erscheint neben der Auswahl, die sie ausgelöst hat.
- Speichern und Abbrechen bleiben unten sichtbar. Ist Speichern gesperrt, steht daneben, was fehlt. Wer mit Änderungen geht, wird gefragt.

## Vorschau einer Karte

Unter dem Namen steht, was die Karte gerade kann: noch verschlossen mit Zeitpunkt, geöffnet mit Restzeit oder abgelaufen. Danach richtet sich die Hauptaktion, erst „Karte bearbeiten“, dann „Karte teilen“. „Link erneuern“ und „Löschen“ liegen unter „Weitere Optionen“ und fragen nach.

## Erinnerungen

Der nächste Termin und der Text der Benachrichtigung sind getrennt. Der Termin kommt vom Server und gilt für die gespeicherten Einstellungen. Bei ungespeicherten Änderungen steht das dabei. Die Vorschau darunter zeigt den Wortlaut und folgt der Namenswahl sofort.

## Öffentliche Karten

Die öffentliche Kartenansicht hat eine eigene Freigabeliste in `web/Caddyfile.public`. Jede neue Datei, die eine Karte braucht, etwa eine Textur, muss dort eingetragen und in `scripts/test_public_gateway.py` geprüft werden. Verwaltungsrouten sind dort nicht freigegeben.

## Animierte Grußkarten

Es gibt 15 Motive für Geburtstage und 29 für Anlässe. Jedes ist eine eigene Karte, keine Farbvariante: Bild, Aufbau, Schrift des Namens, Umschlag und Bewegung gehören zusammen.

**Papiertheater.** Jede Karte ist ein Guckkasten aus geschnittenem Papier: Schichten mit weichem Schatten, Papierkorn (`web/public/paper.webp`), Folie in Gold und Silber. Das Bild nimmt rund die halbe Karte ein und ist zugleich die Bühne für das Öffnen.

**Bild.** Eine Zeichnung je Motiv in `web/app/artwork/`: `birthdays.ts`, `festive.ts` (Heiligabend bis Silvester), `life.ts`, `world.ts` und `grand.ts` (Schmuck, Messing, Kristall, Porzellan). Sie werden mit dem Baukasten `kit.ts` beschrieben, `scene.ts` macht daraus SVG im Browser. Es gibt keine Bilddateien und keine Inline-Styles. In der Motivauswahl steht dieselbe Zeichnung als Ausschnitt (`crop`), ohne Namen, denn der wäre auf manchen Bildern nicht lesbar.

**Maße und Schriften** stehen nur einmal, oben in `web/styles/00-cards.css`: Seitenrand, Rand oben und unten, Abstand vom Bild zu den Worten, Abstände zwischen Name, Text, Abschluss und Unterschrift, Zeilenlänge, Schriftarten und -größen, Goldkante, Kartonstärke und Ecken. Alle Karten in Ansicht, Editor und Demo rechnen damit. Die Maße richten sich nach der Breite der Karte, nicht nach der des Bildschirms. Welcher Name in Schreibschrift oder Versalien steht, legen zwei Listen in derselben Datei fest.

**Kanten.** Karten haben gerade Schnittkanten ohne Rundung, eine feine Goldlinie und unten die Stärke des Kartons. Das Papierkorn liegt unter den Worten, damit die Schrift scharf bleibt. Papierteile bekommen eine Schnittkante aus Licht und Schatten (`cut()` in `kit.ts`) und einen einzigen engen Schatten.

**Aufbau** (`layoutOf()` in `web/app/designs.ts`, Styles in `14-card-details.css`):

| Aufbau | Motive |
|---|---|
| Bild oben (`top`) | Onyx, Marmor, Jade, Mondnacht, Art déco, Rote Schleife, Tannenbaum, Wunderkerze, Mitternacht, Zwei Ringe, Rosenholz, Lampions, Collier, Planetarium, Koi, Kronleuchter, Christbaumkugel, Champagnerturm, Goldfächer, Kompass |
| Bild unten (`foot`) | Champagner, Perlmutt, Blütenpost, Alpenglühen, Meeresbrise, Kerzenschein, Winterabend, Feuerwerk, Erster Morgen, Pfingstrose, Eiche, Horizont, Papierschiff, Schwäne, Porzellan |
| Bild am Rand (`side`) | Salbeigarten |
| Bild um den Text (`arch`) | Blütenkranz |
| Etikett unter der Rebe (`label`) | Bordeaux |

Die Anordnung gehört zum Motiv, deshalb zeigt die Vorschau genau, was der Empfänger sieht. Der Name steht je nach Motiv in Great Vibes, Fraunces oder gesperrten Versalien, die Überschrift immer in Fraunces.

**Umschlag** (`02-stationery-envelope.css`): vier Klappenformen (spitz, gerade, rund, gestuft), eigenes Futter und eigene Wachsfarbe. Das Siegel trägt den ersten Buchstaben des Namens, bei zwei Personen beide („L&T“).

**Öffnen** in vier Akten, alle Zeiten in `07-opened-card.css`:

1. Vorfreude: Der Umschlag liegt da, das Siegel fängt einmal Licht.
2. Enthüllung: Das Siegel bricht, die Klappe dreht sich und zeigt das Futter.
3. Überraschung: Der Brief steigt heraus, der Umschlag fällt weg, aus dem Brief wird die Karte. Darauf schreibt sich der Name mit Tinte. Das dauert bis hier knapp 3 Sekunden.
4. Emotion: Das Bild baut sich Teil für Teil auf. Der Tannenbaum wächst Lage für Lage, dann kommen Kugeln, Lichterkette, Geschenke und der Stern. Der Zeiger springt auf zwölf, erst danach steigen Raketen. Dabei erscheinen Überschrift, Name, Worte und Unterschriften, die Unterschriften mit derselben Feder wie der Name. Nichts drängelt: Der Name schreibt sich von Sekunde 2 bis 4,4 nach dem Umschlag, der Text folgt ab 3,6, der Gruß ab 6,2, die Unterschrift von 7,2 bis 9,2. Erst danach, bei Sekunde 9,5, zieht ein Effekt einmal über die ganze Seite (`effects.ts`, `birthdayFall()`) und entfernt sich danach selbst. Beim eigenen Anlass gibt es keinen. Liegt das Bild auf dem Handy unter dem Text, wartet es, bis es zu sehen ist.

Steht ein Teil, lebt es noch einige Sekunden weiter: Flammen flackern, Laternen schwingen, Boote schaukeln, Wolken ziehen (`Life` in `artwork/kit.ts`). Danach ruht jedes Teil genau dort, wo es gezeichnet ist.

Zwei Wege der Bewegung, beide in `artwork/`:

- `move()` für Teile, die ihre Form behalten: CSS, nur Ort, Drehung, Größe und Deckkraft.
- `play()` und `ride()` für alles, was sich verformt oder einer Bahn folgt: `scene.ts` zeichnet je Bild neu und schreibt nur, was sich ändert. Die Bausteine stehen in `motion.ts`: Pendel, fallende Blätter, Boot, Vögel, Flügel, Wellen, Streichholz, Rakete, Rauch, Schnee, Glühwürmchen, Funken, Sternschnuppe. Das letzte Bild ist die fertige Zeichnung, Vorschau und Editor zeigen nur sie. Verläufe (`k.linear()`, `k.glow()`) nie innerhalb eines Bildes anlegen, sonst kommen in jedem Bild neue dazu.

| Motiv | Was geschieht | Bild steht nach | Ruhe nach |
| --- | --- | --- | --- |
| Koi | Zwei Fische schwimmen mit schlagendem Körper im Kreis, Ringe laufen über das Wasser | 5 s, die Fische schwimmen weiter | 22 s |
| Feuerwerk | Acht Raketen steigen einzeln auf, platzen, sinken und knistern | 12 s | 28 s |
| Mitternacht | Der Zeiger springt fünfmal, dann beginnt das Feuerwerk | 9 s | 24 s |
| Champagner | Die Gläser füllen sich, stoßen an, der Sekt schwappt, Perlen steigen | 7 s | 25 s |
| Pyramide | Gläser werden aufgestellt, der Sekt läuft von oben nach unten durch | 10 s | 21 s |
| Roter Faden | Die Nadel stickt das Herz | 13 s | 13 s |
| Zwei Fenster | Ein Papierflieger fliegt von Fenster zu Fenster | 12 s | 21 s |
| Torte, Kerzenschein | Ein Streichholz zündet eine Kerze nach der anderen an | 12 s, 9 s | 26 s |

Die übrigen Karten stehen nach 4 bis 10 Sekunden und ruhen nach 6 bis 27 Sekunden.

Ein zweiter Tipp überspringt den Umschlag, ein Tipp auf die Karte zeigt sofort alles. Direkt nach dem Wechsel zählt ein Tipp eine Sekunde lang nicht, damit ungeduldiges Tippen nicht die ganze Karte überspringt. Nichts läuft endlos. Bewegt werden Position, Drehung, Größe und Deckkraft, dazu die Maske des Namens und die Formen aus `play()`. Bei reduzierter Bewegung (iPhone: Einstellungen, Bedienungshilfen, Bewegung) wandert nichts: Umschlag, Bildteile und Worte blenden nacheinander ein, Effekte entfallen.

Unterschriften stehen unter dem Abschluss, immer in der Schriftfarbe des Motivs und an derselben Kante wie der Text. Zur Wahl stehen „Festlich“ (Great Vibes), „Locker“ (Caveat), „Feiner Füller“ (Sacramento) und „Selbst zeichnen“. Andere Schriftsysteme erscheinen in Fraunces. Eine Zeichnung wird auf ihre Linien zugeschnitten und auf eine einheitliche Größe gebracht. Jede Linie liegt doppelt und leicht versetzt, so wird sie je nach Richtung dicker oder dünner wie bei einer Feder. Ab zwei Absendern stehen die Unterschriften kleiner nebeneinander.

Sealday erscheint auf der Kartenseite nur als kleiner grauer Schriftzug über der Karte und in der Zeile darunter, nie auf der Karte selbst und ohne Logo.

Die Zeichnungen sind im Code eingebettet und brauchen keine öffentlichen Routen. Kartenansicht und Vorschau verwenden dieselbe Komponente.
