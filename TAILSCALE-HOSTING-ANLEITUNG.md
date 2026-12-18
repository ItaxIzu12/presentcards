# Webseiten privat auf dem GEEKOM mit Tailscale hosten

> **Alternative ohne Tailscale auf Besuchergeräten:** Für eine öffentlich erreichbare Verwaltung mit geschützter App-Anmeldung siehe [PUBLIC-LOGIN.md](PUBLIC-LOGIN.md). Die folgende Anleitung beschreibt weiterhin die rein private Verwaltung.

Persönliche Anleitung für Richard · Stand: 18. Dezember 2026

Diese Anleitung dokumentiert deine Einrichtung und zeigt, wie du weitere Webseiten auf deinem GEEKOM betreiben kannst. Sie enthält keine Passwörter, privaten SSH-Schlüssel oder Zugangstoken.

**Deine Presentcards-App funktioniert bereits. Führe die Ersteinrichtung nicht erneut aus, wenn du nur die App benutzen möchtest.**

**Erweiterung für Familie und Freunde:** Diese Anleitung beschreibt den vollständig
privaten Betrieb. Für öffentlich lesbare Grußkarten bei weiterhin privater Verwaltung
gibt es eine gesonderte, optionale Einrichtung in [PUBLIC-CARDS.md](PUBLIC-CARDS.md).
Dabei bleibt Port 443 privat; ausschließlich der getrennte Karten-Dienst auf Port 8443
wird über Funnel freigegeben. Die Aussagen über ausschließlich private Kartenlinks
in dieser Anleitung gelten für den ursprünglichen Betrieb ohne diese Erweiterung.

## Inhalt

1. [Deine aktuelle Einrichtung](#1-deine-aktuelle-einrichtung)
2. [So funktioniert der private Zugriff](#2-so-funktioniert-der-private-zugriff)
3. [Welches Terminal ist das richtige?](#3-welches-terminal-ist-das-richtige)
4. [Docker installieren – nur bei einer Neueinrichtung](#4-docker-installieren--nur-bei-einer-neueinrichtung)
5. [Tailscale einrichten](#5-tailscale-einrichten)
6. [Presentcards privat bereitstellen](#6-presentcards-privat-bereitstellen)
7. [Mac, iPhone und Android verbinden](#7-mac-iphone-und-android-verbinden)
8. [App auf dem Home-Bildschirm und Erinnerungen](#8-app-auf-dem-home-bildschirm-und-erinnerungen)
9. [Weitere Webseiten hosten](#9-weitere-webseiten-hosten)
10. [Täglicher Betrieb](#10-täglicher-betrieb)
11. [Backups und Wiederherstellung](#11-backups-und-wiederherstellung)
12. [Updates durchführen](#12-updates-durchführen)
13. [Fehler finden und beheben](#13-fehler-finden-und-beheben)
14. [Wichtige Grenzen](#14-wichtige-grenzen)
15. [Befehle zum Nachschlagen und Quellen](#15-befehle-zum-nachschlagen-und-quellen)

## 1. Deine aktuelle Einrichtung

| Bestandteil | Dein Wert |
|---|---|
| Server | GEEKOM GT1 Mega |
| Betriebssystem | Ubuntu 24.04 LTS |
| Ubuntu-Benutzer | `itaxizu` |
| Servername | `ubuntuserver` |
| Heimnetzadresse, zuletzt bestätigt | `192.168.0.47` |
| Tailscale-Adresse des GEEKOM | `100.117.242.38` |
| Projektordner auf dem GEEKOM | `/home/itaxizu/presentcards` beziehungsweise `~/presentcards` |
| Repository | [ItaxIzu12/presentcards](https://github.com/ItaxIzu12/presentcards) |
| Privater App-Link | **[Presentcards öffnen](https://ubuntuserver.tail27ed7c.ts.net)** |
| Interner Web-Port auf dem GEEKOM | `127.0.0.1:8080` |
| HTTPS-Zugang | Tailscale Serve |
| Bestätigtes Mobilgerät | Samsung S25 Ultra mit Tailscale |

Du hast bestätigt, dass die App über HTTPS den Status `200` liefert und auf deinem Handy funktioniert. Das Hinzufügen zum Home-Bildschirm ist ebenfalls erfolgt. Eine erfolgreiche Push-Zustellung wurde bislang nicht bestätigt.

Die Heimnetzadresse kann sich ändern. Die HTTPS-Adresse bleibt nutzbar, solange der entsprechende Tailscale-Gerätename und die Netzkonfiguration bestehen bleiben.

**Drei unterschiedliche Anmeldungen:**

- Ubuntu/SSH: Benutzer `itaxizu` und dein SSH-Schlüssel.
- Tailscale: dein Konto, mit dem du deine Geräte verbindest.
- Presentcards: dein separat angelegter App-Benutzer und dessen Passwort.

Der frühere Testbenutzer auf deinem Mac und dessen Testdaten wurden nicht automatisch auf den GEEKOM übertragen.

## 2. So funktioniert der private Zugriff

```text
iPhone / Android / Mac
        |
        | Tailscale verbunden + HTTPS
        v
https://ubuntuserver.tail27ed7c.ts.net
        |
        | Tailscale Serve auf dem GEEKOM
        v
127.0.0.1:8080 auf dem GEEKOM
        |
        v
Docker: Webserver → App → Datenbank
```

Tailscale verbindet deine angemeldeten Geräte zu einem privaten Netz. Serve stellt die lokale Webseite innerhalb dieses Netzes bereit. Wer Zugriff hat, richtet sich nach den Geräten, Mitgliedern und Zugriffsregeln deines Tailscale-Netzes; „privat“ bedeutet nicht automatisch „nur ein Benutzer“. Für deine persönliche Einrichtung füge nur deine gewünschten Geräte hinzu. [Tailscale Serve](https://tailscale.com/docs/features/tailscale-serve)

Die App braucht weder einen offenen SSH-Tunnel auf deinem Mac noch eine öffentliche Router-Portfreigabe. Der GEEKOM muss eingeschaltet, mit dem Internet verbunden und außerhalb des Ruhezustands sein. Auch das verwendete Handy oder der Mac braucht eine aktive Tailscale-Verbindung.

**Serve und Funnel unterscheiden sich:** Diese Anleitung verwendet Serve. Funnel würde eine Webseite öffentlich aus dem Internet erreichbar machen und gehört nicht zu dieser privaten Einrichtung. [Serve-Befehlsreferenz](https://tailscale.com/docs/reference/tailscale-cli/serve)

## 3. Welches Terminal ist das richtige?

| Anzeige vor dem Cursor | Wo du bist |
|---|---|
| `richard@Mac … %` | Auf deinem Mac |
| `itaxizu@ubuntuserver:~$` | Auf deinem GEEKOM, im Benutzerordner |
| `itaxizu@ubuntuserver:~/presentcards$` | Auf deinem GEEKOM, im Projektordner |

Bei Unsicherheit:

```bash
uname -s
```

- `Darwin` bedeutet macOS.
- `Linux` bedeutet in deiner Verbindung Ubuntu auf dem GEEKOM.

### Vom Mac zum GEEKOM verbinden

**Auf dem Mac ausführen:**

```bash
ssh -o Hostname=192.168.0.47 home-server
```

Dein gespeicherter SSH-Zugang `home-server` verwendet den Benutzer `itaxizu` und den Schlüssel `~/.ssh/home_server_ed25519`. In der zuletzt gezeigten Mac-Konfiguration war noch `192.168.0.48` hinterlegt. Der obige Befehl überschreibt nur für diesen Aufruf die Adresse.

Wenn auf dem Mac Tailscale verbunden ist, kannst du alternativ versuchen:

```bash
ssh -o Hostname=100.117.242.38 home-server
```

Das verwendet weiterhin deinen normalen SSH-Schlüssel, nicht die zusätzliche Funktion „Tailscale SSH“. Es setzt voraus, dass die SSH- und Firewallregeln auf dem GEEKOM diesen Zugriff erlauben. Der Browserzugriff kann funktionieren, auch wenn SSH über Tailscale noch nicht freigegeben ist.

Bei einer neuen Hostschlüssel-Abfrage den Fingerabdruck über einen bereits vertrauenswürdigen Zugang vergleichen. Keine privaten Schlüssel in Chats kopieren.

**Auf dem GEEKOM in den Projektordner wechseln:**

```bash
cd ~/presentcards
```

Bei `sudo` ist das Ubuntu-Passwort gefragt. Dass beim Tippen keine Zeichen erscheinen, ist normal.

## 4. Docker installieren – nur bei einer Neueinrichtung

**Bei dir bereits erledigt.** Die folgenden Befehle gelten für einen frischen Ubuntu-24.04-Server ohne vorhandene konkurrierende Containerinstallation. Bei vorhandenen Docker-, Podman- oder containerd-Installationen zuerst die offizielle Anleitung prüfen; nichts pauschal entfernen.

**Auf dem GEEKOM:**

```bash
sudo apt update
sudo apt install -y ca-certificates curl git
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc

sudo tee /etc/apt/sources.list.d/docker.sources > /dev/null <<EOF
Types: deb
URIs: https://download.docker.com/linux/ubuntu
Suites: noble
Components: stable
Architectures: $(dpkg --print-architecture)
Signed-By: /etc/apt/keyrings/docker.asc
EOF

sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo systemctl enable --now docker
sudo docker run --rm hello-world
docker compose version
```

`Hello from Docker!` bestätigt den grundlegenden Betrieb. Die Anleitung nutzt weiter `sudo docker`; eine Änderung der Benutzergruppen ist nicht erforderlich. [Offizielle Docker-Anleitung für Ubuntu](https://docs.docker.com/engine/install/ubuntu/)

## 5. Tailscale einrichten

### 5.1 Auf dem GEEKOM – bei dir bereits erledigt

```bash
curl -fsSL https://tailscale.com/install.sh | sh
sudo tailscale up
```

Den angezeigten Anmeldelink im Browser öffnen und den Server deinem Tailscale-Konto zuordnen. Das Installationsskript stammt von Tailscale; eine alternative Paketinstallation beschreibt die Herstelleranleitung. Den Anmeldelink nicht öffentlich teilen. [Tailscale unter Linux installieren](https://tailscale.com/docs/install/linux)

Prüfen:

```bash
tailscale status
tailscale ip -4
```

### 5.2 Auf Mac, iPhone und Android

Tailscale über die [offizielle Downloadseite](https://tailscale.com/download) beziehungsweise den jeweiligen App Store installieren. Auf allen gewünschten Geräten dasselbe persönliche Konto verwenden und die VPN-Verbindung aktivieren.

Die Tailscale-Anmeldung ersetzt nicht die Presentcards-Anmeldung.

### 5.3 HTTPS-Adresse einrichten

**Auf dem GEEKOM:**

```bash
sudo tailscale serve --bg http://127.0.0.1:8080
tailscale serve status
```

Falls ein Freigabelink für HTTPS erscheint, diesen öffnen und die Einrichtung abschließen. Serve verwaltet das HTTPS-Zertifikat. Du musst dafür keine Zertifikatsdateien in Docker kopieren. Mit `--bg` bleibt die Freigabe im Hintergrund bestehen und wird nach einem Neustart wieder aufgenommen. [Serve-Befehlsreferenz](https://tailscale.com/docs/reference/tailscale-cli/serve)

Deine bestätigte Ausgabe:

```text
https://ubuntuserver.tail27ed7c.ts.net (tailnet only)
|-- / proxy http://127.0.0.1:8080
```

Bei einem neuen Tailscale-Netz wird eine andere Adresse vergeben. Dann diese Adresse in den folgenden Konfigurationen statt `ubuntuserver.tail27ed7c.ts.net` verwenden.

HTTPS-Zertifikate können den Gerätenamen und den Tailscale-DNS-Namen in öffentlichen Zertifikatsprotokollen sichtbar machen. Dadurch wird der Inhalt der Webseite nicht öffentlich erreichbar. [Tailscale: HTTPS und Zertifikatstransparenz](https://tailscale.com/docs/how-to/set-up-https-certificates)

## 6. Presentcards privat bereitstellen

**Bei dir bereits eingerichtet und erreichbar.** Dieses Kapitel ist für die spätere Nachvollziehbarkeit und eine Neueinrichtung gedacht. Es beschreibt direkt den fertigen Tailscale-Betrieb; die frühere Zwischenlösung mit SSH-Tunnel wird nicht benötigt.

### 6.1 Projekt holen – nur wenn der Ordner noch nicht existiert

**Auf dem GEEKOM:**

```bash
cd ~
git clone https://github.com/ItaxIzu12/presentcards.git
cd ~/presentcards
```

Existiert das Projekt bereits, nur `cd ~/presentcards` ausführen. Nicht löschen oder erneut darüber klonen. Verwende für diese private Einrichtung nicht `setup.sh`: Dieses Skript wurde für den ursprünglichen Betrieb mit öffentlicher Domain geschrieben.

### 6.2 Private Konfiguration sichern und schreiben

Der folgende Block sichert vorhandene Zusatzkonfigurationen, bevor er sie ersetzt. Er verändert die ursprünglichen App-Dateien nicht. Bei einer abweichenden HTTPS-Adresse zuerst alle Vorkommen des Hostnamens anpassen.

```bash
(
set -eu
cd ~/presentcards
mkdir -p .private

backup=".private/backup-$(date +%Y%m%d-%H%M%S)"
mkdir -p "$backup"
for file in .private/private_settings.py .private/Caddyfile compose.override.yaml; do
  if [ -f "$file" ]; then
    cp "$file" "$backup/"
  fi
done

cat > .private/private_settings.py <<'EOF'
from settings import *

ALLOWED_HOSTS = ["ubuntuserver.tail27ed7c.ts.net"]
CSRF_TRUSTED_ORIGINS = ["https://ubuntuserver.tail27ed7c.ts.net"]

SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
SECURE_SSL_REDIRECT = True
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True

SESSION_COOKIE_NAME = "presentcards_geekom_session"
CSRF_COOKIE_NAME = "presentcards_geekom_csrf"
EOF

cat > .private/Caddyfile <<'EOF'
http://ubuntuserver.tail27ed7c.ts.net {
    header {
        Content-Security-Policy "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'self'"
        Referrer-Policy no-referrer
        X-Content-Type-Options nosniff
        Cache-Control no-store
        X-Robots-Tag "noindex, nofollow"
    }

    handle /api/* {
        request_body {
            max_size 16KB
        }
        reverse_proxy api:8000 {
            header_up X-Real-IP {remote_host}
            header_up X-Forwarded-Proto https
        }
    }

    handle {
        root * /srv
        file_server
    }
}
EOF

cat > compose.override.yaml <<'EOF'
x-private: &private
  environment:
    DJANGO_SETTINGS_MODULE: private_settings
  volumes:
    - ./.private/private_settings.py:/app/private_settings.py:ro

services:
  migrate:
    <<: *private
  api:
    <<: *private
  worker:
    <<: *private
  web:
    ports: !override
      - "127.0.0.1:8080:80"
    volumes:
      - ./.private/Caddyfile:/etc/caddy/Caddyfile:ro
EOF
)
```

Wichtig zur Konfiguration:

- `compose.override.yaml` wird bei normalen `docker compose`-Befehlen im Projektordner automatisch berücksichtigt.
- `!override` ersetzt die öffentlichen Portfreigaben vollständig. Nicht entfernen: Ohne diese Ersetzung könnten zusätzliche Ports offen bleiben. [Docker: Compose-Dateien zusammenführen](https://docs.docker.com/reference/compose-file/merge/)
- Die Datenbank und API veröffentlichen keine eigenen Host-Ports.
- Tailscale beendet die HTTPS-Verbindung. Caddy reicht auf dem GEEKOM intern HTTP weiter und setzt die HTTPS-Kennzeichnung für Django selbst. Diese Konfiguration ist für den ausschließlich lokal erreichbaren Tailscale-Backend-Port gedacht, nicht für einen frei zugänglichen HTTP-Server. [Django-Proxy-Einstellungen](https://docs.djangoproject.com/en/5.2/ref/settings/#secure-proxy-ssl-header), [Caddy-Header](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy#headers)
- Das bisherige `localhost:8081` ist nicht mehr die vorgesehene App-Adresse.

Optionale lokale Git-Ausschlüsse für diese serverbezogenen Dateien:

```bash
printf '\n/.private/\n/compose.override.yaml\n' >> .git/info/exclude
```

Diese Ausschlüsse gelten nur in diesem Checkout. `.env` ist bereits durch die Projektdatei `.gitignore` ausgeschlossen. Keine privaten Dateien mit `git add -f` erzwingen.

### 6.3 Schlüssel erzeugen – bestehende `.env` behalten

```bash
cd ~/presentcards
sudo docker build -t presentcards-init ./api
```

Bei einer Neueinrichtung die folgende Beispieladresse vorher durch deine eigene E-Mail-Adresse ersetzen. Sie ist der technische Kontakt für Push-Dienste, keine Absenderadresse für E-Mail-Versand.

```bash
(
set -eu
umask 077

if [ ! -e .env ]; then
  sudo docker run --rm presentcards-init \
    python init.py localhost DEINE-EMAIL@example.com > .env.new
  test "$(wc -l < .env.new)" -eq 7
  mv .env.new .env
else
  echo "Vorhandene .env bleibt erhalten."
fi
)
```

`DOMAIN=localhost` ist hier der Ausgangswert des Projekts. Der tatsächliche erlaubte HTTPS-Hostname wird durch die private Django-Konfiguration festgelegt, der Webserver durch die private Caddy-Datei.

**Auf einem bestehenden System keine neuen Datenbankpasswörter oder Signaturschlüssel erzeugen.** Geänderte Werte in `.env` ändern nicht automatisch das Passwort einer bereits initialisierten Datenbank.

In deiner bisherigen Einrichtung wurde zunächst `local@example.com` verwendet. Zum Korrigieren nur die Zeile `CONTACT=` bearbeiten:

```bash
nano .env
```

Den Inhalt der Datei weder hier noch auf GitHub veröffentlichen. Nach einer Änderung der Umgebung ist ein Neuerstellen der betroffenen Container nötig, siehe Abschnitt 10.

### 6.4 Starten

```bash
cd ~/presentcards
sudo docker compose config -q &&
sudo docker compose up -d --build
```

Status prüfen:

```bash
sudo docker compose ps -a
```

Erwartung:

| Dienst | Erwarteter Zustand |
|---|---|
| `db` | läuft, normalerweise `healthy` |
| `migrate` | `Exited (0)` nach erfolgreicher Datenbankeinrichtung |
| `api` | läuft |
| `worker` | läuft |
| `web` | läuft, veröffentlichter Port ausschließlich `127.0.0.1:8080->80/tcp` |

Bei Fehlern nicht mit den nächsten Schritten weitermachen. Zuerst Protokolle prüfen, siehe Abschnitt 13.

### 6.5 Zugang anlegen – nur wenn noch keiner existiert

```bash
sudo docker compose exec api python -m django createsuperuser
```

Benutzername beispielsweise `itaxizu`; App-Passwort selbst wählen. Die E-Mail-Abfrage kann leer bleiben. Das Passwort wird nicht sichtbar eingegeben.

Bestehendes App-Passwort ändern:

```bash
sudo docker compose exec api python -m django changepassword itaxizu
```

Falls dein tatsächlicher App-Benutzer anders heißt, diesen Namen einsetzen.

### 6.6 Erreichbarkeit prüfen

```bash
curl -s -o /dev/null -w 'HTTP-Status: %{http_code}\n' \
  https://ubuntuserver.tail27ed7c.ts.net/api/state
```

`HTTP-Status: 200` zeigt, dass dieser API-Aufruf erreichbar ist. Zusätzlich Anmeldung, Speichern einer Testperson und Kartenansicht im Browser prüfen. Ein erfolgreicher Status allein prüft diese Funktionen nicht vollständig.

## 7. Mac, iPhone und Android verbinden

Auf jedem Gerät:

1. Tailscale installieren und mit deinem persönlichen Konto anmelden.
2. Tailscale-Verbindung einschalten.
3. [Presentcards](https://ubuntuserver.tail27ed7c.ts.net) öffnen.
4. Mit dem App-Benutzer des GEEKOM anmelden.

**Für den täglichen Gebrauch auf dem Mac ist kein Terminalfenster erforderlich.** Tailscale übernimmt die Verbindung. SSH brauchst du nur noch für Serververwaltung.

Zum Testen von unterwegs auf dem Handy WLAN ausschalten und mobile Daten verwenden. Tailscale muss verbunden bleiben. Die Nutzung im Mobilfunknetz kann Datenvolumen verbrauchen.

## 8. App auf dem Home-Bildschirm und Erinnerungen

### Android / Samsung mit Chrome

1. Die HTTPS-Adresse in Chrome öffnen.
2. Menü `⋮` öffnen.
3. „Zum Startbildschirm hinzufügen“ beziehungsweise „App installieren“ wählen.
4. Bestätigen und die App über das neue Symbol öffnen.

[Google-Anleitung für Web-Apps](https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DAndroid&hl=de)

### iPhone mit Safari

1. Die HTTPS-Adresse in Safari öffnen.
2. „Teilen“ wählen.
3. „Zum Home-Bildschirm“ auswählen.
4. Falls vorhanden, „Als Web-App öffnen“ einschalten und „Hinzufügen“ wählen.

[Apple-Anleitung für Web-Apps](https://support.apple.com/guide/iphone/iphea86e5236/ios)

### Geburtstagserinnerungen

In Presentcards auf jedem Handy separat:

1. Über das Home-Bildschirm-Symbol öffnen und anmelden.
2. „Erinnerungen“ öffnen.
3. Modus, etwa „Meiner Ortszeit“, und Uhrzeit wählen.
4. „Push aktivieren & speichern“ antippen.
5. Die Benachrichtigungsberechtigung erlauben.

Zum Testen eine neue Testperson mit heutigem Geburtstag und passender Zeitzone anlegen und eine bereits verstrichene Stunde auswählen. Der Worker prüft alle 30 Sekunden, die Zustellung kann länger dauern. Eine bereits erfolgreich verarbeitete Erinnerung wird nicht beliebig erneut versendet. Danach die normale Uhrzeit wieder speichern.

Die Meldung „Benachrichtigungen aktiviert“ bestätigt die Registrierung, nicht die tatsächliche Zustellung. Bei Problemen technische Kontaktadresse und Worker-Protokolle prüfen. Tailscale wird zum Abrufen der App benötigt; die Push-Zustellung selbst läuft über die Benachrichtigungsdienste des Browsers beziehungsweise Betriebssystems.

## 9. Weitere Webseiten hosten

### 9.1 Grundmuster

Jede zusätzliche App erhält einen eigenen Projektordner und einen freien lokalen Port. Tailscale Serve verbindet einen HTTPS-Port mit diesem lokalen Dienst. Die konkrete App muss ihren externen Hostnamen und gegebenenfalls den HTTPS-Proxy unterstützen.

| Anwendung | Lokaler Port auf dem GEEKOM | Beispiel für den privaten Browserzugang |
|---|---|---|
| Presentcards, bereits eingerichtet | `127.0.0.1:8080` | `https://ubuntuserver.tail27ed7c.ts.net` |
| Zusätzliche Beispiel-Webseite | `127.0.0.1:8082` | `https://ubuntuserver.tail27ed7c.ts.net:8443` |

Für eine weitere Website nicht einfach die bestehende Standardfreigabe überschreiben. Nutze einen anderen HTTPS-Port. [Tailscale Serve: Beispiele](https://tailscale.com/docs/reference/examples/serve)

### 9.2 Vollständiges Beispiel: einfache HTML-Webseite

Das folgende Beispiel ist optional und wurde auf deinem GEEKOM noch nicht ausgeführt. Es erstellt ein eigenständiges Projekt, ohne Presentcards zu verändern. Verwende einen neuen Ordner; bei vorhandenen Dateien zuerst deren Inhalt prüfen.

**Auf dem GEEKOM:**

```bash
(
set -eu
mkdir ~/private-webseite
cd ~/private-webseite
mkdir public

cat > public/index.html <<'EOF'
<!doctype html>
<html lang="de">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Meine private Webseite</title>
  </head>
  <body>
    <h1>Meine Webseite auf dem GEEKOM</h1>
    <p>Erreichbar über mein privates Tailscale-Netz.</p>
  </body>
</html>
EOF

cat > compose.yaml <<'EOF'
services:
  web:
    image: nginx:alpine
    restart: unless-stopped
    ports:
      - "127.0.0.1:8082:80"
    volumes:
      - ./public:/usr/share/nginx/html:ro
EOF

sudo docker compose up -d
curl -I http://127.0.0.1:8082
)
```

Privat über einen zweiten HTTPS-Port bereitstellen:

```bash
sudo tailscale serve --bg --https=8443 http://127.0.0.1:8082
tailscale serve status
```

Danach auf einem verbundenen Gerät öffnen:

**[Beispiel-Webseite auf Port 8443](https://ubuntuserver.tail27ed7c.ts.net:8443)**

Den Inhalt in `~/private-webseite/public/index.html` ändern und die Seite neu laden. Für größere statische Seiten kannst du weitere HTML-, CSS-, JavaScript- und Bilddateien in `public` ablegen. Keine `.env`, Datenbankdumps oder Schlüsseldateien dort speichern: Der Webserver liefert diesen Ordner aus.

### 9.3 Bei anderen Apps beachten

- Den internen Container-Port der jeweiligen App verwenden; er muss nicht `80` sein.
- Host-Port nur an `127.0.0.1` binden, nicht an `0.0.0.0`.
- Externe Basis-URL, erlaubte Hosts, CSRF-Einstellungen und Proxy-Vertrauen passend zur App setzen.
- Datenbanken und hochgeladene Dateien brauchen dauerhafte Volumes und Backups.
- Presentcards erwartet Pfade wie `/api/` direkt unter der Domain. Ein Unterordner wie `/presentcards/` funktioniert nicht ohne Anpassungen.
- Ports unter demselben Hostnamen trennen Cookies nicht vollständig. Bei mehreren Apps unterschiedliche Cookie-Namen verwenden; für stärkere Trennung getrennte Hostnamen beziehungsweise eine passend geplante Tailscale-Services-Einrichtung verwenden.
- Nicht jede App kann mit denselben Django-Einstellungen wie Presentcards betrieben werden. Nur das Hosting-Grundmuster übertragen.

## 10. Täglicher Betrieb

**Die folgenden Docker-Befehle immer auf dem GEEKOM im richtigen Projektordner ausführen.**

### Status

```bash
cd ~/presentcards
sudo docker compose ps -a
tailscale status
tailscale serve status
```

### App starten oder stoppen

```bash
sudo docker compose up -d
```

```bash
sudo docker compose stop
```

`stop` hält die App an und behält Daten und Container. Mit `up -d` wieder starten.

### Laufende Dienste neu starten

```bash
sudo docker compose restart api worker web
```

### Nach Änderungen an `.env` oder der privaten Konfiguration

```bash
sudo docker compose config -q &&
sudo docker compose up -d --force-recreate api worker web
```

Ein einfaches `restart` übernimmt geänderte Container-Umgebungsvariablen nicht. Für die neu erzeugten Container bleiben die Datenbankvolumes erhalten.

### Automatischer Start nach einem Neustart

Docker und Tailscale sollten als Systemdienste aktiviert sein:

```bash
systemctl is-enabled docker tailscaled
```

Falls nicht aktiviert:

```bash
sudo systemctl enable --now docker tailscaled
```

Die laufenden Presentcards-Dienste verwenden `restart: unless-stopped`. Bewusst gestoppte Container können nach einem Neustart gestoppt bleiben; dann `docker compose up -d` ausführen. Der einmalige Migrationsdienst muss nicht dauerhaft laufen.

### Protokolle lesen

```bash
sudo docker compose logs --tail 80 api worker web
```

Live mitlesen:

```bash
sudo docker compose logs -f --tail 40 worker
```

Mit `Strg+C` beendest du nur das Mitlesen, nicht den Dienst.

## 11. Backups und Wiederherstellung

### Was gesichert werden muss

| Bestandteil | Warum |
|---|---|
| PostgreSQL-Datenbank | Benutzer, Personen, Karteninhalte und Push-Registrierungen |
| `.env` | Datenbankpasswörter, Signatur- und Push-Schlüssel |
| `.private/` und `compose.override.yaml` | Deine private Serverkonfiguration |
| Git-Commit des Projekts | Zuordnung der Sicherung zum verwendeten App-Stand |

Backups außerhalb des Projektordners aufbewahren. Eine Kopie auf derselben SSD schützt nicht vor deren Ausfall. Eine zusätzliche verschlüsselte Kopie auf einem anderen Gerät oder Datenträger anlegen.

### Manuelles Backup erstellen

**Auf dem GEEKOM; Datenbank muss laufen:**

```bash
(
set -eu
umask 077
cd ~/presentcards

backup_dir="$HOME/presentcards-backups/$(date +%Y%m%d-%H%M%S)"
mkdir -p "$backup_dir"

sudo docker compose exec -T db \
  pg_dump -U postgres -Fc cards > "$backup_dir/cards.dump"

tar -czf "$backup_dir/config.tar.gz" \
  .env .private compose.override.yaml

git rev-parse HEAD > "$backup_dir/git-commit.txt"

sudo docker compose exec -T db \
  pg_restore --list < "$backup_dir/cards.dump" > /dev/null

printf 'Backup erstellt: %s\n' "$backup_dir"
)
```

`config.tar.gz` enthält Geheimnisse und ist durch Komprimierung **nicht verschlüsselt**. Die Dateirechte begrenzen den lokalen Zugriff, ersetzen aber keine Verschlüsselung beim externen Sichern.

Die Prüfung mit `pg_restore --list` bestätigt, dass die Archivstruktur gelesen werden kann. Sie ersetzt keinen Wiederherstellungstest.

### Wiederherstellung planen

1. Eine getrennte Testinstanz mit eigenem Compose-Projektnamen, Datenbankvolume und Port vorbereiten.
2. Den gesicherten Code-Stand und die zugehörigen Konfigurationen bereitstellen. Auf dem Testsystem eigene Pfade und Ports verwenden.
3. Datenbankrolle und leere Zieldatenbank einrichten.
4. Den Dump mit `pg_restore` in diese Testdatenbank zurückspielen. API und Worker währenddessen nicht schreiben lassen.
5. Benutzeranmeldung, gespeicherte Personen und Karten prüfen. Echten Push-Versand im Wiederherstellungstest vermeiden.
6. Erst nach erfolgreichem Test eine Wiederherstellung der echten Instanz planen.

Ein Restore kann bestehende Daten überschreiben. Deshalb enthält diese Anleitung keinen pauschalen Lösch- oder Restore-Befehl für deine laufende Datenbank.

Gelöschte Kartentexte können in älteren Backups enthalten bleiben. Auch Backups nach einer passenden Aufbewahrungsfrist entfernen. Es ist bisher kein automatischer Backupdienst eingerichtet.

## 12. Updates durchführen

Zuerst ein Backup aus Abschnitt 11 erstellen. Danach **auf dem GEEKOM**:

```bash
cd ~/presentcards
git status --short
git pull --ff-only
```

Bei lokalen Änderungen oder Konflikten stoppen. Kein `git reset --hard` verwenden. Serverkonfiguration und `.env` behalten.

Nach erfolgreichem Abruf:

```bash
sudo docker compose config -q &&
sudo docker compose build --pull &&
sudo docker compose pull db &&
sudo docker compose up -d
```

Anschließend:

```bash
sudo docker compose ps -a
sudo docker compose logs --tail 40 migrate api worker web
curl -s -o /dev/null -w 'HTTP-Status: %{http_code}\n' \
  https://ubuntuserver.tail27ed7c.ts.net/api/state
```

Zum Schluss im Browser anmelden und eine Testaktion durchführen. Bei Updates die Projekt-Änderungshinweise lesen, insbesondere bei Datenbankmigrationen. Ein Wechsel der PostgreSQL-Hauptversion braucht eine eigene Migrationsplanung; nicht einfach `postgres:17-alpine` auf eine neue Hauptversion ändern.

## 13. Fehler finden und beheben

### Seite öffnet sich auf dem Handy nicht

1. GEEKOM eingeschaltet und online?
2. Tailscale auf dem Handy verbunden?
3. Dasselbe Tailscale-Netz/Konto wie auf dem GEEKOM?
4. Die vollständige HTTPS-Adresse verwendet, nicht `localhost` oder nur die IP?
5. Auf dem GEEKOM `tailscale status`, `tailscale serve status` und `sudo docker compose ps -a` prüfen.

`localhost` bezeichnet immer das Gerät, auf dem die Adresse geöffnet wird. Auf dem Handy ist das das Handy, nicht der GEEKOM.

### HTTP 400 / Bad Request

Möglicherweise stimmt `ALLOWED_HOSTS` nicht mit dem aufgerufenen Hostnamen überein. In `.private/private_settings.py` muss `ubuntuserver.tail27ed7c.ts.net` stehen. Danach betroffene Container neu erstellen und API-Protokolle prüfen.

### HTTP 403 beim Anmelden oder Speichern

Die genaue HTTPS-Adresse, `CSRF_TRUSTED_ORIGINS`, die Proxy-Kennzeichnung und Cookies prüfen. Die Seite neu laden und erneut anmelden. CSRF-Schutz nicht ausschalten.

### HTTP 502 / Bad Gateway

Serve oder Caddy erreicht den nachgelagerten Dienst nicht. Auf dem GEEKOM:

```bash
cd ~/presentcards
sudo docker compose ps -a
sudo docker compose logs --tail 80 web api
curl -s -o /dev/null -w 'Lokaler HTTP-Status: %{http_code}\n' \
  -H 'Host: ubuntuserver.tail27ed7c.ts.net' \
  http://127.0.0.1:8080/api/state
```

Der `Host`-Header ist hier nötig, weil die aktuelle Konfiguration nur den vorgesehenen Hostnamen bedient. Der lokale Test prüft noch nicht die Verbindung über Tailscale.

### Caddy meldet, dass die Datei nicht formatiert ist

Ein reiner Formatierungshinweis ist kein Startfehler. Maßgeblich sind `Valid configuration`, der Prozessstatus und die Erreichbarkeit.

### Datenbankeinrichtung scheitert

```bash
sudo docker compose logs --tail 100 db migrate
```

In der Mac-Testumgebung gab es einmal einen Fehler beim direkten Ausführen von `db-init.sh`. Falls die Protokolle auf dem GEEKOM ausdrücklich denselben Fehler und eine noch fehlende Rolle `cards` zeigen, erst den Zustand prüfen. Das Initialisierungsskript nicht blind erneut ausführen: Es erzeugt eine Rolle und ist nicht für beliebige Wiederholungen geschrieben.

Bei Authentifizierungsfehlern prüfen, ob eine bestehende Datenbank und nachträglich veränderte `.env`-Passwörter zusammenkommen. Weder das Datenbankvolume löschen noch neue Passwörter generieren, um einen Startfehler zu umgehen.

### SSH: Permission denied (publickey)

Dieser Fehler betrifft SSH, nicht automatisch die App. Auf dem Mac die gespeicherten Einstellungen ansehen:

```bash
ssh -G home-server | grep -E '^(hostname|user|identityfile|identitiesonly) '
```

Den vorhandenen Schlüssel verwenden und bei Bedarf den Hostnamen nur für den Aufruf überschreiben, siehe Abschnitt 3. Nicht zur Fehlerbehebung die Passwortanmeldung am Server einschalten oder private Schlüssel veröffentlichen.

### Push-Erinnerungen kommen nicht an

1. App über das Home-Bildschirm-Symbol öffnen.
2. Benachrichtigungsberechtigung prüfen.
3. Modus und Stunde speichern.
4. Datum und Zeitzone der Testperson prüfen.
5. Sicherstellen, dass der Geburtstag noch nicht abgelaufen ist und eine neue Erinnerung ansteht.
6. Technischen Kontakt `CONTACT` in `.env` prüfen.
7. `sudo docker compose logs --tail 80 worker` ansehen.

Bei `Check push keys and network` sind unter anderem Schlüssel, Internetverbindung und Push-Dienst zu prüfen. Aus der Meldung allein lässt sich die Ursache nicht eindeutig bestimmen.

### Nach längerer Zeit ist Tailscale nicht mehr verbunden

In der Tailscale-App beziehungsweise Geräteverwaltung prüfen, ob eine erneute Anmeldung erforderlich ist. Gerätezugänge können ablaufen. Eine Änderung der Ablaufregeln ist eine eigene Entscheidung, kein notwendiger Schritt dieser Anleitung.

## 14. Wichtige Grenzen

- Dein GEEKOM ist der Server. Wenn er aus ist, schläft oder offline ist, ist die App nicht erreichbar.
- Die Handy-App ist eine installierbare Web-App, keine unabhängige Offline-Kopie der Daten.
- Eine private Kartenadresse kann nicht ohne Weiteres an beliebige Personen außerhalb deines Tailscale-Netzes geschickt werden.
- Für öffentlich lesbare Grußkarten wäre eine gesonderte Planung erforderlich, die private Verwaltung und öffentliche Kartenansicht trennt.
- Docker-Portfreigaben nicht nur mit einer vermeintlich sperrenden Firewall absichern: In diesem Aufbau ist die ausdrückliche Bindung an `127.0.0.1` entscheidend.
- `X-Real-IP` sieht bei der einfachen Proxy-Kette möglicherweise nur den vorgeschalteten Dienst. Die vorhandenen IP-Limits können dann für mehrere Geräte gemeinsam gelten. Für deinen privaten Betrieb kann das ausreichen; es ist keine unverändert übertragbare öffentliche Serverkonfiguration.
- `.env`, Konfigurationsbackups, private Schlüssel und Datenbankdumps nicht ins Repository oder in einen Webordner legen.
- `docker compose down -v` würde die zugehörigen Volumes entfernen und kann deine Datenbank löschen. Für normales Stoppen `docker compose stop` verwenden.
- Tailscale-Konto und App-Zugang schützen unterschiedliche Ebenen. Geräte und Freigaben in der Tailscale-Verwaltung regelmäßig prüfen.

## 15. Befehle zum Nachschlagen und Quellen

**Auf dem GEEKOM:**

```bash
# Projekt öffnen
cd ~/presentcards

# Container und Tailscale prüfen
sudo docker compose ps -a
tailscale status
tailscale serve status

# App starten
sudo docker compose up -d

# App stoppen, Daten behalten
sudo docker compose stop

# Fehler ansehen
sudo docker compose logs --tail 80 api worker web

# App-Passwort ändern
sudo docker compose exec api python -m django changepassword itaxizu
```

**Deine Adresse für Mac, iPhone und Android:**

<https://ubuntuserver.tail27ed7c.ts.net>

### Quellen und Geltungsbereich

- [Docker auf Ubuntu installieren](https://docs.docker.com/engine/install/ubuntu/)
- [Docker-Compose-Konfigurationen zusammenführen](https://docs.docker.com/reference/compose-file/merge/)
- [Tailscale auf Linux installieren](https://tailscale.com/docs/install/linux)
- [Tailscale herunterladen](https://tailscale.com/download)
- [Tailscale Serve](https://tailscale.com/docs/features/tailscale-serve)
- [Serve-Befehlsreferenz](https://tailscale.com/docs/reference/tailscale-cli/serve)
- [Serve-Beispiele](https://tailscale.com/docs/reference/examples/serve)
- [HTTPS-Zertifikate mit Tailscale](https://tailscale.com/docs/how-to/set-up-https-certificates)
- [Django: HTTPS hinter einem Proxy](https://docs.djangoproject.com/en/5.2/ref/settings/#secure-proxy-ssl-header)
- [Caddy: Proxy-Header](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy#headers)
- [Web-App auf Android installieren](https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DAndroid&hl=de)
- [Web-App auf dem iPhone hinzufügen](https://support.apple.com/guide/iphone/iphea86e5236/ios)

Die Presentcards-spezifischen Angaben stammen aus dem Projektcode und deiner bestätigten Einrichtung. Die lokale Docker-Prüfung auf dem Mac ergab erfolgreiche Server- und Web-Builds sowie 23 bestandene Backendtests. Das ist kein zusätzlicher Test aller hier dokumentierten Verwaltungsbefehle auf dem GEEKOM. Das Beispiel für eine weitere Webseite, die Backup-Anleitung und ein vollständiger Restore wurden im Rahmen dieser Dokumentation nicht auf deinem Server ausgeführt.
