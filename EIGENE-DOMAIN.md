# Karten unter eigener Domain auf Port 443

Stand: 26.12.2026. Vorbereitet und im Betriebstest geprüft, aber nirgends eingeschaltet. Ohne die Schritte unten ändert sich an der Installation nichts.

## Wozu

Geteilte Karten liegen heute auf Port 8443, weil Tailscale Funnel nur die Ports 443, 8443 und 10000 kennt und 443 die Verwaltung belegt. Manche Firmen-, Schul- und Hotelnetze sperren 8443, dort öffnet die Karte nicht. Eine eigene Domain lässt sich mit Funnel nicht verwenden, es gehen nur Namen unter `ts.net` ([Tailscale](https://tailscale.com/docs/features/tailscale-funnel)). Nötig ist deshalb ein eigener Weg ins Internet.

## Was vorbereitet ist

| Teil | Aufgabe |
|---|---|
| Dienst `edge` in `compose.yaml`, Profil `own-domain` | nimmt Port 80 und 443 an, holt das Zertifikat selbst und reicht nur an `public-web` weiter |
| `web/Caddyfile.domain` | seine Konfiguration. Was öffentlich ist, steht weiter nur in `Caddyfile.public` |
| `CARD_DOMAIN` | der Name der Karten, etwa `karten.example.org` |
| `EDGE_ADDRESS` | die Adresse des Servers im Heimnetz. Ohne Angabe ist `edge` nur auf dem Server selbst erreichbar |
| `PUBLIC_CARD_ORIGIN` | diese Adresse steht in neu geteilten Links |
| `PUBLIC_CARD_OLD_ORIGINS` | weitere Adressen, unter denen Karten öffnen, durch Leerzeichen getrennt |
| `scripts/check_domain.py` | prüft Adresse, Zertifikat und Sperren von außen |

Die Verwaltung bleibt unter ihrer bisherigen Adresse. Sie ist über die neue Domain nicht erreichbar.

## Vorher entscheiden

**Weg ins Internet.** Den passenden Weg bestimmt dein Anschluss:

| Weg | Voraussetzung | Nachteil |
|---|---|---|
| A: Portfreigabe im Router, hier beschrieben | eigene öffentliche IPv4-Adresse | die Adresse deines Anschlusses steht im DNS |
| B: kleiner Server im Rechenzentrum davor | keine, geht auch bei DS-Lite | laufende Kosten, ein weiterer Rechner. Nicht vorbereitet |

Die öffentliche IPv4-Adresse zeigt der Router in seiner Übersicht. Beginnt sie mit `100.64` bis `100.127` oder steht dort „DS-Lite“, geht Weg A nicht. Manche Anbieter schalten auf Nachfrage eine eigene IPv4-Adresse frei.

**Domain.** Kaufen musst du sie selbst. Der Name wird mit dem Zertifikat in öffentlichen Verzeichnissen sichtbar, also keinen Familiennamen wählen, der dort nicht stehen soll.

## Schritte

Alle Befehle auf dem GEEKOM, erst nach einem Update auf diesen Stand und nach einer Sicherung.

1. **Feste Adresse im Heimnetz** für den GEEKOM im Router einstellen. Im Beispiel `192.168.1.20`.
2. **DNS:** beim Anbieter der Domain einen A-Eintrag `karten` auf die öffentliche IPv4-Adresse legen. Wechselt sie, den DynDNS-Dienst des Anbieters im Router eintragen. Noch keinen AAAA-Eintrag anlegen: Über IPv6 sieht Docker in der Grundeinstellung nur seine eigene Adresse statt der des Besuchers, dann teilen sich alle ein Anfragelimit.
3. **Freie Ports prüfen.** Der Befehl darf nur Zeilen von `tailscaled` zeigen:

   ```bash
   sudo ss -ltnp 'sport = :80 or sport = :443'
   ```

4. **Einstellungen** in `.env` ergänzen. `PUBLIC_CARD_ORIGIN` bleibt zuerst unverändert. `own-domain` hinter die vorhandenen Profile setzen:

   ```text
   CARD_DOMAIN=karten.example.org
   EDGE_ADDRESS=192.168.1.20
   PUBLIC_CARD_OLD_ORIGINS=https://karten.example.org
   COMPOSE_PROFILES=public-cards,own-domain
   ```

5. **Prüfen**, bevor etwas startet:

   ```bash
   sudo docker compose config --format json | python3 scripts/check_private_config.py
   ```

6. **Portfreigabe** im Router: TCP 80 und TCP 443 auf `192.168.1.20`, dieselben Ports. Keine anderen. Docker öffnet seine Ports an `ufw` vorbei, eine Regel dort schützt also nicht.
7. **Starten:**

   ```bash
   sudo docker compose up -d --build public-api edge
   ```

8. **Von außen prüfen**, mit einem Laptop über den Hotspot eines Telefons ohne WLAN:

   ```bash
   python3 scripts/check_domain.py karten.example.org
   ```

9. **Umstellen**, erst wenn Schritt 8 nichts meldet. In `.env` die beiden Adressen tauschen:

   ```text
   PUBLIC_CARD_ORIGIN=https://karten.example.org
   PUBLIC_CARD_OLD_ORIGINS=https://ubuntuserver.tail27ed7c.ts.net:8443
   ```

   ```bash
   sudo docker compose up -d api worker public-api
   ```

10. Eine Karte neu teilen und auf einem fremden Gerät öffnen. Danach einen alten Link mit `:8443` öffnen.
11. Den Abschnitt zu Tailscale in `web/public/datenschutz.html` anpassen, denn Karten laufen dann nicht mehr nur darüber.

**Funnel auf Port 8443 eingeschaltet lassen.** Bereits verschickte Links enthalten die alte Adresse. Die Signatur hängt nicht am Namen, deshalb gelten sie dort weiter.

## Rückweg

In `.env` die beiden Adressen zurücktauschen, `own-domain` aus den Profilen nehmen und die Portfreigabe im Router löschen:

```bash
sudo docker compose up -d api worker public-api && sudo docker compose --profile own-domain rm -sf edge
```

Daten ändern sich dabei nicht. Links, die schon mit der neuen Domain verschickt wurden, öffnen danach nicht mehr.

## Verwaltung unter eigener Domain

Das ist absichtlich nicht vorbereitet. Installierte Apps und Push-Anmeldungen hängen an der Adresse: Nach einem Umzug müsste jeder die App neu installieren und Erinnerungen neu einschalten. Dazu fehlt der zweite Faktor (R3). Eine ganz neue Installation auf einem Server im Rechenzentrum kann mit `setup.sh` direkt eine Domain auf Port 443 verwenden ([README.md](README.md)).

## Erreichbarkeit

Geprüft am 26.12.2026 von einem Rechner in einem Netz, nur lesend:

| Prüfung | Ergebnis |
|---|---|
| Name der heutigen Kartenadresse bei drei öffentlichen DNS-Diensten | gleiche öffentliche IPv4- und IPv6-Adressen |
| Kartenseite auf Port 8443 | antwortet, gültiges Zertifikat |
| Verwaltungspfade auf Port 8443 | gesperrt (404) |
| Verwaltung auf Port 443 | antwortet, wie gewollt öffentlich |
| Karte in Chromium und WebKit | Browsertests, ohne echtes Internet dazwischen |

**Nicht geprüft:** andere Länder, Mobilfunk, Firmen- und Schulnetze, IPv6 von außen, echte Telefone, der neue Weg mit echter Domain, echtem Zertifikat und echtem Router. Eine weltweite Erreichbarkeit ist damit nicht belegt.

Bekannte Grenzen:

- Funnel hat Bandbreitengrenzen, die sich nicht einstellen lassen ([Tailscale](https://tailscale.com/docs/features/tailscale-funnel)).
- Ein Netz kann `ts.net` oder neue Domains sperren. Darauf hat Sealday keinen Einfluss.
- Erinnerungen in Chrome laufen über Google. In Festlandchina ist das unzuverlässig oder gesperrt, die Angaben dazu widersprechen sich ([Pushy](https://support.pushy.me/hc/en-us/articles/360043920371), [Messung von 2023](https://corpus.lantern.io/findings/2023-xue-use__fcm-globally-unblocked-china-exception/)). Karten selbst brauchen kein Push.
- Alle Dateien der Karte kommen vom eigenen Server. Gesperrte fremde Dienste können sie also nicht stören.
