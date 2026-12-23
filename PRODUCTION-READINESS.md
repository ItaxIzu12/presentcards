# Production-Readiness-Report

Stand: 22.12.2026, Branch `feature/production-readiness`. Geprüft wurden Code und Skripte in einer Wegwerf-Installation mit erfundenen Personen. Auf dem GEEKOM hat der Betreiber am 23.12.2026 die Überwachung eingerichtet. Die erste Prüfung meldete kein Problem, nur den fehlenden zweiten Speicherort und die noch nicht vermerkte Probe. Die Anmeldung ist dort gewollt öffentlich.

## Ergebnis

| Einsatz | Bewertung |
|---|---|
| Wenige bekannte Testnutzer | geeignet, wenn die Schritte unter „Vor weiteren Testnutzern“ erledigt sind |
| Viele Testnutzer | R1 ist behoben, ein Lasttest fehlt |
| Zahlende Kunden | nicht bereit. Ein einzelner Heimserver, fehlender zweiter Faktor und offene rechtliche Texte sprechen dagegen |

## Gefundene Fehler, behoben

| # | Fehler | Folge | Nachweis |
|---|---|---|---|
| F4 | Eine Sicherung von vor einem Update ließ sich nur scheinbar zurückspielen. Tabellen der neueren Version blieben stehen, die Migration scheiterte mit „already exists“ | App nach der Wiederherstellung defekt, das Skript meldete Erfolg | Vor der Änderung nachgestellt. `test_operations.sh` spielt jetzt den Fall 0007 → aktuell durch |
| F5 | Die Probe-Wiederherstellung ließ ein Docker-Volume mit entschlüsselten Daten zurück | Namen und Geburtstage unverschlüsselt auf der SSD, auch nach dem Löschen eines Kontos | Vor der Änderung mit demselben Startbefehl nachgestellt. Die Probe läuft jetzt im Arbeitsspeicher und ohne Netzwerk |
| F6 | Serverfehler wurden nirgends protokolliert | Abstürze der API blieben unbemerkt | Fehler 500 nachgestellt: keine Ausgabe. Jetzt eine Zeile ohne persönliche Angaben |
| F7 | Container-Protokolle hatten keine Größengrenze | konnten die Festplatte füllen | jetzt höchstens 30 MB je Dienst |

**F5 betrifft wahrscheinlich auch den GEEKOM**, weil dort schon Proben liefen. Aufräumen siehe unten.

## Prüfungen

| Bereich | Ergebnis |
|---|---|
| Docker Compose | nur `web` und `public-web` haben Ports. App-Container schreibgeschützt und ohne zusätzliche Rechte. Neu: Health-Checks für alle Dienste |
| Caddy und CSP | `default-src 'self'` ohne Ausnahmen, Größenlimit 16 KB. Die private Caddy-Datei des Servers wurde nur in der Anleitung geprüft |
| Django | `check --deploy`: nur W005 und W021 (HSTS für Unterdomains und Preload), bewusst offen |
| PostgreSQL | kein Port nach außen, eigene Rolle ohne Verwaltungsrechte. Öffentlicher Dienst und Verwaltung teilen sich die Rolle (R4) |
| Zugriff zwischen Konten | neu: jede Route und jede Aktion wird mit fremden Daten aufgerufen, danach wird die ganze Datenbank verglichen. Keine Lücke gefunden. Neue Routen lassen den Test scheitern, bis sie eingetragen sind |
| Einladungen | nur Superuser, einmalig, 14 Tage, nur als Prüfsumme gespeichert (vorhandene Tests) |
| Öffentliche Kartenrouten | genau drei Routen, alles andere 404. Neu: der Test vergleicht die vollständige Liste |
| Verwaltung versehentlich öffentlich | vorhandene Prüfskripte liefen nur bei der Einrichtung. Neu: alle fünf Minuten, dazu tatsächlich offene Ports und Freigaben auf anderen Ports |
| Anfragelimits | greifen. Selbst gesetzte IP-Kopfzeilen umgehen sie nicht. Hinter Funnel zählen sie je Besucher (R1, behoben am 23.12.2026) |
| Worker | neu: Ausfall und überfällige Erinnerungen werden erkannt, kein Fehlalarm im Normalbetrieb des Tests |
| Sicherung | verschlüsselt, nur für root lesbar, beschädigtes Archiv und falsche Passphrase werden abgelehnt |
| Wiederherstellung | Probe und echte Wiederherstellung automatisch getestet |
| Abhängigkeiten | `npm audit` und `pip-audit` am 22.12.2026 ohne bekannte Schwachstellen. Die Basisimages wurden nicht gescannt |
| CI | neu: Job „Betriebstest“ |

Ausgeführt: `sh test.sh` (7 Bereitstellungsprüfungen, 8 Überwachungsregeln, 160 Django-Tests, Gateway und HTTP), `sh scripts/test_operations.sh`, ShellCheck.

## Offene Risiken

| Risiko | Schwere | Empfehlung |
|---|---|---|
| Kein zweiter Speicherort bekannt: SSD-Ausfall kann Daten und Sicherungen zugleich vernichten | hoch | Kopie auf ein anderes Gerät, siehe [BACKUP.md](BACKUP.md) |
| Ausfall von Server, Strom oder Internet meldet niemand | hoch | Prüfung von einem zweiten Gerät aus. Weg und Dienst musst du auswählen |
| R3: kein zweiter Faktor | mittel, für Kunden hoch | vor zahlenden Kunden |
| R4: öffentlicher Dienst mit voller Datenbankrolle | mittel | eigene Rolle mit wenigen Rechten |
| R7: Images nicht auf feste Versionen gesetzt | mittel | vor zahlenden Kunden festlegen und scannen |
| Einzelner Heimserver | für Kunden hoch | Server im Rechenzentrum, der GEEKOM als Ort für Sicherungen |
| Impressum und Datenschutzerklärung nicht ausgefüllt und nicht rechtlich geprüft | für Kunden hoch | vor jeder öffentlichen Nutzung |
| Skripte laufen als root aus dem Projektordner. Wer das Benutzerkonto übernimmt, bekommt darüber root-Rechte | niedrig | SSH nur mit Schlüssel |

## Vor weiteren Testnutzern

1. Diesen Stand installieren ([ERINNERUNGEN.md](ERINNERUNGEN.md)).
2. Überwachung und monatliche Probe einrichten ([BETRIEB.md](BETRIEB.md)).
3. Reste früherer Proben suchen. Der Befehl zeigt nur an:

   ```bash
   for v in $(sudo docker volume ls -q -f dangling=true -f label=com.docker.volume.anonymous); do sudo docker volume inspect -f '{{.CreatedAt}} {{.Name}}' "$v"; done
   ```

   Passt der Zeitpunkt zu einer Probe-Wiederherstellung, dieses eine Volume mit `sudo docker volume rm NAME` löschen. Unbekannte Volumes erst prüfen, sie können zu anderen Programmen gehören.
4. Zweiten Speicherort einrichten.
5. Benachrichtigung festlegen.
6. Limits je Besucher einschalten ([BETRIEB.md](BETRIEB.md)).

## Nicht geprüft

- Der GEEKOM: Firewall, SSH, BIOS, Zustand der SSD, nächtliche Läufe der Sicherung
- Der neue Timer in `install-backup.sh` auf dem Server und ob die Überwachung dort von selbst läuft
- `enable-visitor-limits.sh` mit echtem Tailscale
- Wiederherstellung auf einem fremden Rechner
- Lasttest, externer Penetrationstest, rechtliche Prüfung
- Echter Push. Im Betriebstest gibt es keine echten Geräte
