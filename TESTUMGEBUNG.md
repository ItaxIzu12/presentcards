# Testumgebung

Eine zweite Installation von Sealday auf dem GEEKOM, in der du einen Branch ausprobierst, bevor er in die echte App kommt.

| | Echte App | Testumgebung |
|---|---|---|
| Ordner | `~/presentcards` | `~/sealday-test` |
| Adresse | `https://…ts.net` | `https://…ts.net:9443` |
| Karten | Port 8443, öffentlich | Port 9444, mit Tailscale |
| Compose-Projekt | wie bisher | `sealday-staging` |
| Datenbank, Schlüssel, Konten | wie bisher | eigene |

Die Testumgebung trägt oben ein gelbes Schild „Testumgebung“ und heißt auf dem Home-Bildschirm „Sealday Test“. Sie ist nur im Tailscale-Netz erreichbar, solange du sie nicht öffentlich schaltest. Sicherung und Überwachung betreffen weiter nur die echte App.

Nur erfundene Personen eintragen und keine Sicherung der echten App einspielen. Der Worker läuft mit: Wer in der Testumgebung Erinnerungen einschaltet, bekommt von dort echte Mitteilungen.

## Einmalig einrichten

Auf dem GEEKOM, nachdem dieser Stand auf `main` ist:

```bash
git clone https://github.com/ItaxIzu12/presentcards.git ~/sealday-test
```

```bash
cd ~/sealday-test && bash scripts/staging.sh start
```

Das Skript ohne `sudo` starten, es fragt selbst nach dem Passwort. Es erzeugt eigene Schlüssel, baut und startet die Dienste, gibt die beiden Adressen im Tailscale-Netz frei und fragt nach einem Konto. Dafür ein anderes Passwort als in der echten App nehmen. Danach legt es sechs erfundene Personen an, eine davon hat heute Geburtstag.

## Einen Branch ausprobieren

Der Branch muss auf GitHub liegen. Beispiel:

```bash
cd ~/sealday-test && bash scripts/staging.sh start feature/occasions-ui
```

Derselbe Befehl holt später auch neue Commits dieses Branches. Zurück auf den Stand der echten App geht es mit `start main`.

Branches, die älter als die Testumgebung sind, brauchen zuerst den aktuellen `main`. Das Skript sagt das dann.

## Ohne Tailscale testen lassen

Für Tester ohne Tailscale:

```bash
cd ~/sealday-test && bash scripts/staging.sh public
```

Die Testumgebung ist dann zusätzlich unter `https://…ts.net:10000` aus dem Internet erreichbar, geschützt durch die Anmeldung. Verwaltung und Karten laufen über diese eine Adresse. Tester lädst du wie in der echten App unter „Konten“ ein, während du die Seite über Port 10000 geöffnet hast. Zeigt Tailscale einen Freigabelink, ihn im Browser bestätigen und den Befehl wiederholen.

Nach dem Test wieder abschalten:

```bash
cd ~/sealday-test && bash scripts/staging.sh private
```

Der öffentliche Zugang bleibt bis dahin an, auch nach einem Neustart und nach dem Wechsel des Branches. Eine Lücke in einem neuen Branch wäre damit sofort von außen erreichbar. `start` und `status` zeigen an, ob die Testumgebung öffentlich ist.

Kartenlinks mit Port 10000 funktionieren nach dem Abschalten nicht mehr. Den getrennten Kartendienst der echten App testest du nur im privaten Betrieb.

## Der Weg in die echte App

1. Branch pushen, die CI läuft.
2. Branch in der Testumgebung starten und ausprobieren, auch auf dem Handy.
3. Pull Request nach `main` mergen.
4. Die echte App aktualisieren, siehe [ERINNERUNGEN.md](ERINNERUNGEN.md) unter „Deployment auf dem GEEKOM“.

Ein Merge ändert die echte App nicht. Das geschieht erst mit Schritt 4 im Ordner `~/presentcards`.

## Weitere Befehle

Alle in `~/sealday-test`:

| Befehl | Wirkung |
|---|---|
| `bash scripts/staging.sh status` | Dienste, Adressen und Stand anzeigen |
| `bash scripts/staging.sh logs` | Protokolle von API und Worker |
| `bash scripts/staging.sh stop` | anhalten, Daten bleiben |
| `bash scripts/staging.sh reset` | Testdaten löschen, fragt vorher nach |

Nach dem Wechsel von einem Branch mit neuer Migration auf einen älteren kann die Datenbank zu neu sein. Dann `reset` und `start`.

Alle Adressen abschalten, falls die Testumgebung wegkommt (vorher `private` ausführen):

```bash
sudo tailscale serve --https=9443 off && sudo tailscale serve --https=9444 off
```

## Schutz vor Verwechslung

`scripts/staging.sh` bricht ab, wenn im Ordner die Konfiguration der echten App liegt (`compose.override.yaml`, `.private` oder eine fremde `.env`). Vor jedem Start prüft es Projektname, Datenbank-Volume und Ports, vor der Freigabe die Tailscale-Adressen.

Beide Installationen teilen sich den Rechner. Ist die Festplatte voll oder der GEEKOM aus, betrifft das auch die echte App.
