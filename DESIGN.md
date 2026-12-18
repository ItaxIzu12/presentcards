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

## Öffentliche Karten

Die getrennte öffentliche Oberfläche behält ihre eigene Zugriffsbeschränkung. Nur Logo und App-Icon ergänzen die bestehende Asset-Freigabe; Verwaltungsrouten werden nicht freigegeben. Das Redesign verändert keine Datenbankstruktur und keine Zugangsdaten.

## Prüfung dieser Überarbeitung

Der Angular-Produktionsbuild, 30 Django-Tests, fünf Deployment-Prüfungen und der HTTP-Integrationstest für den öffentlichen Karten-Endpunkt wurden erfolgreich ausgeführt. Die lokale Browserprüfung mit ausschließlich erfundenen Testpersonen umfasste 320, 390, 768 und 1440 Pixel, Hell-/Dunkelmodus, Anmeldung, Suche, Kalender, Kartenbearbeitung mit Speichern, Kartenvorschau und die Erinnerungsansicht. Echte Push-Zustellung und einzelne physische Endgeräte waren nicht Teil dieser Designprüfung.
