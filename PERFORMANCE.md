# Lasttest und Betrieb

Im laufenden Compose-Projekt auf dem GEEKOM ausführen

```sh
cd ~/presentcards
sudo sh scripts/benchmark-reminders.sh
```

Der Test verwendet das bereits installierte API-Image des Compose-Projekts und das lokale
Image `postgres:17-alpine`. Er lädt und baut keine Images. Auf Entwicklungsrechnern
verwendet `sh scripts/benchmark-reminders.sh --local-image` das vorhandene Image
`sealday-load-test:latest` für die API.

Testdatenbank und Testprozess erhalten jeweils 0,5 CPU und 512 MiB RAM.
Zusammen entspricht das höchstens einem CPU-Kern und 1 GiB RAM für die beiden Container.
Das Skript prüft beide Grenzen über cgroup v2 und bricht bei fehlendem Nachweis ab.
Docker selbst und die Datenträgerzugriffe sind davon ausgenommen.
Die Laufzeiten können durch die Begrenzung höher ausfallen als im früheren Vergleich unten.

Das Skript verwendet eine eigene PostgreSQL-17-Testdatenbank in einem internen Docker-Netz.
Es erzeugt 500 Testkonten mit je 100 Geburtstagen, vier Zeitzonen und zwei Geräten pro Konto.
Der Versand wird simuliert. Die Prüfung erwartet 274 eindeutige Zustellungen und keine Wiederholungen.
Es werden weder echte Nutzerdaten noch Push-Schlüssel benötigt.
Der Test misst die Verarbeitung dieser Daten, keine 500 gleichzeitigen Anmeldungen.

## Spitzenwerte am Testende

Das Skript zeigt CPU und RAM für Testprozess und Testdatenbank getrennt an.
Es misst nur die beiden Testcontainer einschließlich der Messprozesse.
Die Spitzen können zu unterschiedlichen Zeiten auftreten.

- **CPU** ist der höchste Intervallmittelwert aus der verbrauchten CPU-Zeit
  (`cpu.stat`) bei etwa 250 ms Messabstand. 100 % entsprechen einem Kern.
  Die Messfenster überlappen die Zeitfenster der Docker-Quote. Deshalb können
  einzelne Messwerte trotz aktiver Begrenzung über 50 % liegen.
- **RAM** ist der vom Kernel gespeicherte Höchstwert in MiB (`memory.peak`),
  einschließlich Dateicache. Fehlt dieser Zähler, erscheint der höchste
  Stichprobenwert aus `memory.current` mit dem Zusatz „Stichprobe“.
  Kurze Spitzen zwischen Messungen können dabei fehlen.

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
