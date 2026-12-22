# Presentcards · Gestaltung

Die Verwaltung nutzt eine ruhige, eigenständige Oberfläche mit festen Farben statt Farbverläufen. Burgunder (#78354a) kennzeichnet wichtige Aktionen; Weiß, warmes Grau und dunkle Schrift bilden die Grundflächen. Der dunkle Modus verwendet dieselbe Hierarchie mit angepassten Kontrasten.

## Logo und Schrift

Das neue Zeichen in `web/public/logo.svg` stellt eine aufgeklappte Grußkarte dar. Es wird als Marke und Browsericon verwendet; `192.png` und `512.png` sind die passenden App-Icons. DM Sans bleibt die lokal ausgelieferte Schrift der Verwaltung. Fraunces und Great Vibes bleiben den Grußkarten vorbehalten. Es werden keine externen Schriftanbieter kontaktiert.

## Responsive Darstellung

- Ab 1100 Pixeln: feste seitliche Hauptnavigation.
- Darunter: untere Navigation mit Platz für den sicheren Bildschirmbereich.
- Bis 760 Pixel: einspaltige Inhalte und zweispaltige Motivauswahl. Textvorlagen folgen nach der Geburtstagsliste.
- Suchfeld, Statusmeldungen, beschriftete Schaltflächen und sichtbare Tastaturfokusse bleiben in allen Größen zugänglich. Bedienelemente sind mindestens 44 Pixel hoch.

Personenzahlen und heutige Geburtstage stammen aus den tatsächlichen Kontodaten. Die Verwaltung zeigt keine erfundenen Statistiken oder Altersangaben. Personen, Kartentexte, Motive, jährlicher Wechsel und Erinnerungen behalten ihre vorhandenen Funktionen.

## Übersicht

Der nächste Geburtstag liegt als versiegelter Umschlag auf der Seite, in den Farben der gewählten Karte. Es ist derselbe Umschlag, den der Empfänger öffnet (`.mail` in `02-stationery-envelope.css`). Er ist das einzige auffällige Element. Die Überschrift nennt Person und Zeitpunkt, darunter stehen der Stand des Grußes und die passende Aktion. Haben mehrere Personen am selben Tag Geburtstag, bekommt jede einen Umschlag.

Alle weiteren Personen folgen als Liste nach Monaten, ohne Kästen. Der kleine Umschlag in jeder Zeile zeigt die Kartenfarbe und öffnet die Vorschau. Kalender und Suche verwenden dieselben Zeilen. Die Styles liegen in `web/styles/10-overview.css`.

## Öffentliche Karten

Die getrennte öffentliche Oberfläche behält ihre eigene Zugriffsbeschränkung. Nur Logo und App-Icon ergänzen die bestehende Asset-Freigabe; Verwaltungsrouten werden nicht freigegeben. Das Redesign verändert keine Datenbankstruktur und keine Zugangsdaten.

## Prüfung dieser Überarbeitung

Der Angular-Produktionsbuild, 30 Django-Tests, fünf Deployment-Prüfungen und der HTTP-Integrationstest für den öffentlichen Karten-Endpunkt wurden erfolgreich ausgeführt. Die lokale Browserprüfung mit ausschließlich erfundenen Testpersonen umfasste 320, 390, 768 und 1440 Pixel, Hell-/Dunkelmodus, Anmeldung, Suche, Kalender, Kartenbearbeitung mit Speichern, Kartenvorschau und die Erinnerungsansicht. Echte Push-Zustellung und einzelne physische Endgeräte waren nicht Teil dieser Designprüfung.

## Animierte Grußkarten

Die Motive bestimmen die zusätzliche Dekoration: Blütenpost, Salbeigarten und Jade erhalten Blüten; Perlmutt, Mondnacht und Meeresbrise Herzen; Onyx, Alpenglühen und Art déco Geburtstagstorten mit Kerzen. Die vorhandenen Hauptillustrationen bleiben erhalten. SVG-Symbole sind lokal eingebettet und benötigen keine zusätzlichen öffentlichen Routen. Öffnungs-, Blüten-, Herz- und Kerzenanimationen enden nach spätestens 4,5 Sekunden. Bei reduzierter Bewegung bleiben sie statisch. Die Darstellung gilt für gespeicherte Karten und die Vorschau, ohne Datenmigration oder neue Kartenlinks.

Prüfung der Karten-Erweiterung: Angular-Produktionsbuild lokal und im Docker-Webimage erfolgreich. Die öffentliche Kartenansicht wurde mit ausschließlich lokalen Testantworten für Blütenpost, Perlmutt und Onyx geöffnet und visuell geprüft (Desktop, 390 und 320 Pixel). Die drei Effektarten und einmalige Animationen wurden im gerenderten DOM bestätigt; kein horizontaler Überlauf. Die Reduced-Motion-Regel wurde im CSS geprüft, nicht durch eine Änderung der Betriebssystemeinstellungen. Bestehende Backend-/Anmeldefunktionen wurden bei dieser reinen Darstellungsänderung nicht verändert.
