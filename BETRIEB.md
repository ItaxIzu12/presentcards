# Betriebshandbuch

Für den Betrieb auf dem GEEKOM. Alle Befehle laufen dort in bash, wenn nichts anderes dabeisteht, und im Projektordner (`cd ~/presentcards`). Bei einer Fehlermeldung stoppen.

Was geprüft ist und was fehlt, steht in [PRODUCTION-READINESS.md](PRODUCTION-READINESS.md).

## Überwachung einrichten

Einmalig, nachdem die Version mit den Health-Checks läuft:

```bash
sudo bash scripts/install-monitor.sh
```

```bash
sudo bash scripts/install-backup.sh
```

Der erste Befehl prüft Sealday ab dann alle fünf Minuten. Er ändert keine Freigaben, keine Firewall und keine App-Einstellungen. Der zweite ergänzt die vorhandene Sicherung um eine monatliche Probe-Wiederherstellung. Passphrase und Einstellungen bleiben erhalten.

Gemeldet wird:

| Meldung | Bedeutung |
|---|---|
| Dienst läuft nicht, unhealthy | Container steht oder antwortet nicht richtig |
| Push-Worker hat sich nicht gemeldet | seit mehr als 5 Minuten gehen keine Erinnerungen raus |
| Überfällige Erinnerungen | seit mindestens 5 Minuten fällig und nicht bearbeitet |
| Nicht verschickt | in den letzten 24 Stunden endgültig fehlgeschlagen oder abgelaufen |
| Port im Netzwerk erreichbar | ein Dienst lauscht nicht nur auf 127.0.0.1 |
| Verwaltung öffentlich erreichbar, Tailscale-Freigaben | Freigaben weichen vom gewollten Zustand ab |
| Sicherung zu alt | letzte erfolgreiche Sicherung vor mehr als 36 Stunden |
| Probe-Wiederherstellung | letzte Probe vor mehr als 40 Tagen |
| Festplatte voll | ab 85 % |

Das Skript hält beim ersten Einrichten fest, ob die Verwaltung öffentlich erreichbar sein soll (`LOGIN_PUBLIC` in `/etc/sealday-monitor/config`). Nach einer gewollten Umstellung dort anpassen.

### Benachrichtigung

Ohne weitere Einstellung stehen Probleme nur im Protokoll des Servers. In `/etc/sealday-monitor/config` kann `ALERT_COMMAND` einen Befehl nennen, der die Meldung auf der Standardeingabe bekommt, etwa ein eingerichtetes Mailprogramm. Er läuft, wenn ein Problem zwei Prüfungen lang besteht, und noch einmal, wenn es vorbei ist. Die Meldungen enthalten keine Namen.

Fällt der ganze Server, der Strom oder das Internet aus, kann er sich nicht selbst melden. Dafür braucht es ein zweites Gerät, das von außen nachsieht.

## Limits je Besucher einschalten

Einmalig nach dem Update auf die Version mit diesem Skript:

```bash
sudo bash scripts/enable-visitor-limits.sh
```

**Nach dem Update vom 29.12.2026 noch einmal ausführen**, auch wenn es schon lief. Das Skript lässt Caddy jetzt außerdem warten, bis eine Anfrage vollständig da ist. Ohne das können wenige absichtlich langsame Verbindungen die App für alle blockieren.

Ohne diesen Schritt teilen sich alle Besucher der Anmeldeseite fünf Versuche pro Minute. Das Skript ändert nur `.private/Caddyfile`, legt vorher eine Kopie daneben und startet die beiden Webserver neu. Danach prüft es mit einem echten Aufruf, ob die Adresse von Tailscale ankommt. Sonst stellt es die alte Datei wieder her.

Für den Rückweg die genannte Kopie über `.private/Caddyfile` kopieren und `sudo docker compose up -d --no-deps --force-recreate web` ausführen.

## Regelmäßig

| Wann | Was |
|---|---|
| täglich, automatisch | Sicherung um 3:30 Uhr |
| alle fünf Minuten, automatisch | Prüfung des Zustands |
| monatlich, automatisch | Probe-Wiederherstellung |
| wöchentlich | `sudo python3 scripts/check_health.py` ansehen, solange keine Benachrichtigung eingerichtet ist |
| monatlich | Sicherung an einen anderen Ort kopieren ([BACKUP.md](BACKUP.md)), Ubuntu-Updates einspielen, Images neu bauen (siehe unten), auf dem Entwicklungsrechner `sh scripts/scan_images.sh` |
| jährlich | Wiederherstellung auf einem anderen Rechner durchspielen, mit der Passphrase aus dem Passwortmanager |

## Zustand ansehen

```bash
sudo python3 scripts/check_health.py
```

```bash
sudo docker compose ps
```

```bash
sudo docker compose logs --since 24h --tail 100 api worker
```

Protokolle enthalten Zeitpunkt, Funktion, Statuscode und bei Fehlern die Stelle im Code, aber keine Namen, Texte, IP-Adressen oder Links. Docker behält je Dienst höchstens 30 MB. Viele Zeilen mit `/api/login 401` oder `429` deuten auf Anmeldeversuche hin. Wer ausgesperrt ist, wartet eine Minute.

## Update

Neue Branches vorher in der [Testumgebung](TESTUMGEBUNG.md) ausprobieren.

Der Ablauf steht in [ERINNERUNGEN.md](ERINNERUNGEN.md) unter „Deployment auf dem GEEKOM“. Danach nach etwa zwei Minuten `sudo python3 scripts/check_health.py` ausführen.

Images auch ohne neue Version monatlich erneuern, sonst fehlen Sicherheitskorrekturen von Debian, Alpine, Caddy und PostgreSQL. Vorher sichern. App und Datenbank starten dabei kurz neu:

```bash
sudo docker compose build --pull && sudo docker compose pull db && sudo docker compose up -d
```

### Eigene Datenbankrolle des Kartendienstes

Einmalig nach dem Update auf den Stand vom 26.12.2026, nur bei Installationen von davor:

```bash
sudo bash scripts/enable-public-db-role.sh
```

Das Skript legt die Rolle `cards_public` an, ergänzt `PUBLIC_DB_PASSWORD` in `.env`, startet nur `public-api` neu und prüft die Rechte. Schlägt etwas fehl, gilt wieder die gemeinsame Rolle. Bis dahin läuft der Kartendienst wie bisher.

Nach einem Rückweg auf eine Version ohne `healthcheck.py` zeigt Docker `api`, `worker` und `public-api` als „unhealthy“, obwohl sie laufen. Das ist nur die Anzeige.

## Notfälle

Zuerst immer:

```bash
sudo python3 scripts/check_health.py; sudo docker compose ps -a; df -h /
```

| Lage | Vorgehen |
|---|---|
| Ein Dienst steht oder ist „unhealthy“ | `sudo docker compose restart NAME`, danach die Protokolle dieses Dienstes ansehen |
| Worker meldet sich nicht | `sudo docker compose restart worker`. Verpasste Erinnerungen holt er nach, solange die Karte gilt |
| Nach einem Stromausfall | GEEKOM einschalten, zwei Minuten warten, prüfen. Fehlt ein Dienst: `sudo docker compose up -d` |
| Internet weg | Nichts am Server ändern. Erinnerungen gehen nach der Rückkehr raus, solange die Karte gilt |
| Festplatte voll | `sudo docker image prune` entfernt unbenannte alte Images. Keine Volumes löschen, dort liegt die Datenbank |
| Daten versehentlich gelöscht | Wiederherstellung mit `--live` ([BACKUP.md](BACKUP.md)). Alles seit der Sicherung geht verloren |
| Verwaltung ungewollt öffentlich | siehe unten |
| Verdacht auf fremden Zugriff | siehe unten |
| SSD oder Gerät defekt | „Nach einem Totalausfall“ in [BACKUP.md](BACKUP.md) |

Niemals `docker compose down -v` ausführen: Das löscht die Datenbank.

### Verwaltung wieder privat stellen

```bash
sudo tailscale serve --bg --https=443 http://127.0.0.1:8080
```

Danach `tailscale serve status` prüfen. Die Familienkarten auf Port 8443 bleiben davon unberührt.

### Verdacht auf fremden Zugriff

1. Verwaltung privat stellen, siehe oben.
2. Protokolle sichern, bevor Container neu erstellt werden: `sudo docker compose logs --no-color > ~/vorfall.txt`
3. Das betroffene Konto in der Verwaltung sperren. Das beendet alle Sitzungen und Push-Anmeldungen.
4. Neue Passwörter setzen.
5. Prüfen, welche Personen betroffen sind. Bei personenbezogenen Daten anderer kann eine Meldepflicht innerhalb von 72 Stunden bestehen (Art. 33 DSGVO). Das im Zweifel rechtlich klären.

Den `SECRET_KEY` nur im äußersten Fall wechseln: Danach sind alle Kartenlinks und Sitzungen ungültig.

## Einzelne Ausfallpunkte

| Teil | Folge eines Ausfalls | Heute | Was hilft |
|---|---|---|---|
| SSD | Daten und lokale Sicherungen zugleich weg | nichts, solange der zweite Speicherort fehlt | Kopie auf ein anderes Gerät, dazu eine außer Haus |
| GEEKOM | alles steht, bis Ersatz da ist | Wiederherstellung auf neuem Gerät beschrieben, nicht geprobt | jährliche Probe auf einem anderen Rechner |
| Strom | alles steht. PostgreSQL übersteht einen harten Abbruch in der Regel | Dienste starten nach dem Einschalten selbst | im BIOS das Einschalten nach Stromausfall aktivieren, kleine USV |
| Internetanschluss | App und Karten nicht erreichbar | Erinnerungen werden nachgeholt | für bezahlte Nutzung ein Server im Rechenzentrum |
| Tailscale | App und Karten nicht erreichbar | Daten bleiben unberührt | eigene Domain für die Karten, vorbereitet in [EIGENE-DOMAIN.md](EIGENE-DOMAIN.md) |
| Betreiber | niemand kennt die Passphrase | nur auf dem Server und im Passwortmanager | Notfallzugang für eine Vertrauensperson |

Geburtstagskarten gelten nur einen Tag. Dauert ein Ausfall länger, ist die Karte dieses Tages verloren, auch wenn die Daten zurückkommen.
