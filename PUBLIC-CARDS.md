# Öffentliche Grußkarten, private Verwaltung

> **Alternative ohne Tailscale auf Besuchergeräten:** Für eine öffentlich erreichbare Verwaltung mit geschützter App-Anmeldung siehe [PUBLIC-LOGIN.md](PUBLIC-LOGIN.md). Die folgende Anleitung beschreibt weiterhin die rein private Verwaltung.

Diese Erweiterung veröffentlicht ausschließlich den Karten-Zugang. Die bestehende Verwaltung bleibt hinter Tailscale. Sie ist optional; ohne das Profil `public-cards` bleibt die bisherige Installation unverändert.

## Die beiden Adressen

| Zweck | Adresse in Richards Einrichtung | Zugang |
|---|---|---|
| Verwaltung, Personen und Erinnerungen | `https://ubuntuserver.tail27ed7c.ts.net` | Tailscale und App-Anmeldung |
| Geteilte Karten | `https://ubuntuserver.tail27ed7c.ts.net:8443/#c/…` | Ohne Tailscale, nur mit gültigem Kartenlink |

Die Startseite der öffentlichen Adresse zeigt keine Anmeldung und keine Personen. Sie fordert dazu auf, einen vollständigen Grußkartenlink zu öffnen. Jede Person, die einen gültigen Link erhält oder weitergeleitet bekommt, kann die zugehörige Karte im bestehenden Geburtstags-Zeitfenster lesen. Name, Grußtext, Design und Ablaufzeit dieser Karte sind dabei sichtbar. Die übrigen Geburtstagsdaten werden nicht ausgegeben.

Alte Links ohne `:8443` bleiben privat. Nach der Einrichtung die App neu laden und die gewünschte Karte nochmals über **Teilen** versenden. Texte und Freischaltzeiten bleiben unverändert: ab 00:00 Uhr am Geburtstag bis 00:01 Uhr des Folgetags in der Zeitzone des Empfängers. Ein bereits abgelaufener Geburtstag wird durch die öffentliche Adresse nicht wieder freigegeben.

## Voraussetzung

- Die private GEEKOM-Installation aus `TAILSCALE-HOSTING-ANLEITUNG.md` läuft bereits.
- `.env`, `compose.override.yaml`, `.private/private_settings.py` und `.private/Caddyfile` sind vorhanden.
- Tailscale Serve auf HTTPS-Port 443 zeigt ausschließlich auf `http://127.0.0.1:8080` und ist nicht per Funnel freigegeben.
- HTTPS-Port 8443 und lokaler Port 8083 sind frei oder gehören bereits zu genau dieser Karteneinrichtung.
- Zugriff auf ein GEEKOM-Terminal und Berechtigung für `sudo`.

## Einrichtung auf dem GEEKOM

Bei einer Fehlermeldung stoppen und die Meldung prüfen. Kein `git reset --hard`, `git clean` oder `docker compose down -v` verwenden.

```bash
cd ~/presentcards
git status --short
git pull --ff-only
bash scripts/enable-public-cards.sh
```

Das Skript:

1. Prüft die bestehende private Portfreigabe und die Compose-Konfiguration.
2. Sichert Datenbank und private Konfiguration unter `~/presentcards-backups/public-cards-DATUM-UHRZEIT/`.
3. Behält deine bisherigen Schlüssel und Passwörter und ergänzt nur `PUBLIC_CARD_ORIGIN` und das Compose-Profil `public-cards` in `.env`.
4. Baut private und öffentliche Dienste und startet sie mit den vorhandenen Datenbankvolumes.
5. Prüft, dass Verwaltungsrouten weder über den öffentlichen Webserver noch über die öffentliche API erreichbar sind.
6. Prüft die private Verwaltung, bevor der getrennte öffentliche Port 8443 freigegeben wird.
7. Aktiviert Funnel ausschließlich für Port 8443 mit Ziel `127.0.0.1:8083` und kontrolliert danach, dass Port 443 privat geblieben ist.

Tailscale kann einen Freigabelink anzeigen. Diesen selbst im Browser öffnen und Funnel autorisieren. Falls der Befehl dadurch unterbrochen wurde, das Einrichtungsskript danach erneut ausführen. Bestehende andere Freigaben werden nicht pauschal zurückgesetzt.

Das Backup enthält sensible Daten. Die Dateirechte sind eingeschränkt; das Archiv ist dadurch noch nicht verschlüsselt. Eine verschlüsselte Kopie außerhalb des GEEKOM bleibt sinnvoll.

**Nicht `tailscale funnel 8080` ausführen.** Das würde den bisherigen Verwaltungsdienst zum Ziel machen. Die Trennung basiert auf getrennten Ports und Diensten, nicht nur auf ausgeblendeten Schaltflächen. Serve und Funnel können nicht auf demselben Port gleichzeitig private und öffentliche Sichtbarkeit bieten. [Tailscale Funnel](https://tailscale.com/docs/features/tailscale-funnel)

## Nach der Einrichtung prüfen

Auf dem GEEKOM:

```bash
cd ~/presentcards
sudo docker compose ps -a
tailscale serve status
tailscale funnel status
```

Die Ausgabe muss unterscheiden:

- Port 443: private Verwaltung, Ziel `127.0.0.1:8080`.
- Port 8443: öffentlicher Karten-Zugang, Ziel `127.0.0.1:8083`.

Private Ansicht mit Tailscale öffnen, neu laden und eine neue Testperson mit heutigem Geburtstag anlegen. Karte über **Teilen** kopieren. Der Link muss jetzt `:8443` enthalten.

Auf einem Handy ohne Tailscale-Verbindung, vorzugsweise über mobile Daten:

1. Den frisch kopierten Link öffnen: Die Karte und der Umschlag müssen erscheinen.
2. Die öffentliche Grundadresse ohne Kartenlink öffnen: keine Loginmaske, keine Liste.
3. `https://ubuntuserver.tail27ed7c.ts.net:8443/api/state` öffnen: nicht gefunden.
4. Die bisherige Verwaltungsadresse ohne `:8443` darf ohne Tailscale nicht erreichbar sein.

Ein Browser kann zuvor geladene Seiten anzeigen. Für die Zugriffsprüfung eine neue private Sitzung verwenden und wirklich neu laden.

## Technische Trennung

- `public-web` hat eine ausdrückliche Freigabeliste für Karten-HTML, benötigte statische Dateien, `GET /api/csrf`, `POST /api/card` und `POST /api/card-interest`. Alles andere wird mit 404 abgewiesen.
- `public-api` startet mit `public_settings` und besitzt ausschließlich diese drei API-Routen. Session- und Authentifizierungs-Middleware sind dort nicht geladen; vorhandene private Sitzungs-Cookies erlauben keinen Zugriff.
- Signierte Kartenlinks, Ablaufzeit und Linkwiderruf werden weiterhin serverseitig geprüft. Es gibt keinen öffentlichen Personenindex.
- Private Verwaltung bleibt im bestehenden `api`-Dienst; es gibt keine Weiterleitung vom öffentlichen Webserver dorthin.
- Öffentliche CSRF-Cookies haben einen eigenen Namen. Private und öffentliche Ratenlimits nutzen getrennte Zählerbereiche.
- Öffentliche und private Dienste teilen sich die Datenbank, aber nicht ihre verfügbaren HTTP-Routen. Das ist keine zusätzliche Datenbankrollen-Isolation.
- Die öffentliche Ausgabe verwendet denselben bestehenden Kartenrenderer. Es wird keine neue Gestaltung eingeführt.

Die einfache Funnel-Proxykette kann mehrere Besucher unter derselben internen IP zählen. Die vorhandenen Kartenlimits können dann gemeinsam greifen; private Verwaltungslimits bleiben davon getrennt. Dies ist kein Schutz gegen beliebig große verteilte Überlastung. Protokolle enthalten keine Kartenlink-Request-Bodies.

## Öffentlichen Zugang wieder abschalten

Auf dem GEEKOM ausschließlich die Karten-Freigabe abschalten:

```bash
sudo tailscale funnel --https=8443 off
```

Danach ist die Familie nicht mehr über diesen öffentlichen Zugang verbunden. Die private Verwaltung auf Port 443 bleibt bestehen. **Kein globales `tailscale funnel reset` verwenden**, da andere Freigaben betroffen sein könnten. [Funnel-Befehlsreferenz](https://tailscale.com/docs/reference/tailscale-cli/funnel)

Damit **Teilen** wieder private Links erzeugt, in `.env` `PUBLIC_CARD_ORIGIN=` leeren. Anschließend:

```bash
cd ~/presentcards
sudo docker compose stop public-web public-api
sudo docker compose up -d --force-recreate api worker
```

Zusätzlich `public-cards` aus `COMPOSE_PROFILES` in `.env` entfernen, falls die öffentlichen Dienste dauerhaft deaktiviert bleiben sollen. Andere Profilnamen erhalten. Die App neu laden. Datenbankvolumes nicht löschen. Alte öffentliche Links bleiben unerreichbar; für eine einzelne Karte stattdessen **Link erneuern** nutzen.

## Prüfstand

`sh test.sh` prüft lokal und in der CI die Django-Tests, den Web-Build, beide Caddy-Konfigurationen und einen HTTP-Integrationstest mit isolierter PostgreSQL-Datenbank. Geprüft werden gültige Karten, fehlende/ungültige CSRF-Nachweise, manipulierte und widerrufene Links, abgelaufene beziehungsweise zukünftige Karten sowie gesperrte Verwaltungsrouten, auch bei vorhandener privater Sitzung. Zusätzlich prüft `scripts/test_deployment_checks.py` unter anderem, dass eine öffentliche Verwaltungsfreigabe und falsche Portziele abgewiesen werden. Die öffentliche Startseite ohne Login wurde im Browser geprüft.

Diese lokalen Tests ersetzen nicht die abschließende Prüfung ohne Tailscale nach dem Aktivieren auf dem GEEKOM. Eine echte öffentliche Freigabe und der Test über Mobilfunk müssen auf der Zielinstallation erfolgen.
