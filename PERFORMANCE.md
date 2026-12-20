# Lasttest und Betrieb

Mit `sh scripts/benchmark-reminders.sh` lokal auf einem Entwicklungsrechner mit Docker ausführen.
Das Skript verwendet eine eigene PostgreSQL-17-Testdatenbank in einem internen Docker-Netz.
Es erzeugt 500 Testkonten mit je 100 Geburtstagen, vier Zeitzonen und zwei Geräten pro Konto.
Der Versand wird simuliert. Die Prüfung erwartet 274 eindeutige Zustellungen und keine Wiederholungen.
Es werden weder echte Nutzerdaten noch Push-Schlüssel benötigt.

## Vergleich mit 24001c3

Lokale Messung mit demselben Datenbestand und derselben Docker-Umgebung.
Erster Durchlauf einmal, Wiederholung als Median aus drei Durchläufen.
Die Seitenmessung umfasst die Django-View für ein Konto mit 100 Geburtstagen
(20 vollständige bzw. 50 unveränderte Abrufe, Median). Sie enthält keine Netzwerkzeit,
Anmelde-Middleware, Kompression oder Browserdarstellung.

| Messung | Vorher | Nachher | SQL vorher → nachher |
|---|---:|---:|---:|
| Erster Durchlauf mit 274 simulierten Meldungen | 2682 ms | 359 ms | 2553 → 555 |
| Wiederholung ohne neue Meldungen | 2513 ms | 20 ms | 2279 → 7 |
| Vollständiger Listenabruf | 2,81 ms | 3,29 ms | 1 → 2 |
| Unveränderter Folgeabruf | 2,77 ms | 0,28 ms | 1 → 1 |

Das sind keine Messungen auf dem GEEKOM, keine gleichzeitigen Anmeldungen und keine
Kapazitätsgrenze. Echte Push-Dienste können den seriellen Versand verzögern.
Bei mehr als 512 passenden Personen kommen weitere Abfrageblöcke dazu.
Der vollständige Abruf benötigt eine zusätzliche Abfrage für den Versionsvergleich.
Unveränderte Folgeabrufe übertragen nur HTTP-Header statt 33.520 Byte JSON.
Spätestens nach 15 Minuten, bei Kartenablauf oder einer Änderung werden die Daten
erneut geladen. Der Browser hält die Version nur im Arbeitsspeicher.
Die Datenbank prüft dafür die PostgreSQL-Zeilenversionen des angemeldeten Kontos.
Die Zugriffsprüfung bleibt bei jedem Abruf aktiv.

## Aktualisierung

Vor dem Neustart der Dienste wie in ADMINISTRATION.md das neue migrate-Image bauen
und die Migration ausführen. Die drei PostgreSQL-Indizes benötigen zusätzlichen
Plattenplatz und können während der Erstellung Schreibvorgänge kurz blockieren.
Bei großen Beständen möglichst außerhalb der Hauptnutzungszeit aktualisieren.
