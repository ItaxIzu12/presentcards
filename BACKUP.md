# Sicherung und Wiederherstellung

Sealday sichert sich jede Nacht um 3:30 Uhr selbst. Jede Sicherung enthält die Datenbank und die Dateien, ohne die eine Wiederherstellung nicht funktioniert: `.env`, `.private` und `compose.override.yaml`. Alles liegt in einem mit AES-256 verschlüsselten Archiv.

Jeder Lauf prüft, dass der Dump die Tabellen enthält und das Archiv sich wieder öffnen lässt. Aufbewahrt werden die Sicherungen der letzten 14 Tage und die vom Monatsersten für sechs Monate.

## Einrichten

Auf dem GEEKOM im Projektordner:

```bash
cd ~/presentcards && git pull --ff-only origin main && sudo bash scripts/install-backup.sh
```

Das Skript

- legt eine zufällige Passphrase in `/etc/sealday-backup/passphrase` an,
- richtet den systemd-Timer `sealday-backup.timer` ein,
- macht sofort die erste Sicherung,
- spielt sie zur Probe in eine Wegwerf-Datenbank ein. Die echte Datenbank bleibt dabei unberührt.

**Danach die Passphrase in den Passwortmanager übernehmen.** Sie liegt nur auf dem Server. Fällt dessen SSD aus, lassen sich die Sicherungen ohne diese Kopie nicht mehr öffnen.

```bash
sudo cat /etc/sealday-backup/passphrase
```

## Zweiter Speicherort

Ohne zweiten Speicherort liegen die Sicherungen auf derselben SSD wie die Daten. Gegen einen Festplattenausfall hilft das nicht. Mit einem eingehängten USB-Laufwerk oder NAS-Ordner bekommt jeder Lauf eine geprüfte Kopie dorthin:

```bash
sudo bash scripts/install-backup.sh /media/backup/sealday
```

Ist das Laufwerk nachts nicht eingehängt, bricht die Sicherung mit einer Fehlermeldung ab. Sie schreibt die Kopie dann nicht heimlich auf die interne SSD.

Ist das Laufwerk defekt, in `/etc/sealday-backup/config` die Zeile `COPY_DIR=` leeren. Sonst bricht auch die echte Wiederherstellung ab, weil sie vorher den aktuellen Stand sichert.

## Kopie außer Haus

Ein USB-Laufwerk neben dem Server hilft nicht bei Diebstahl, Brand oder Überspannung. Deshalb gehört zusätzlich eine Kopie an einen anderen Ort. Das Archiv ist verschlüsselt, die Passphrase darf nicht daneben liegen.

| Ort | Eignung |
|---|---|
| Laptop, der regelmäßig außer Haus ist | einfach, Kopie von Hand |
| Gerät bei Verwandten im selben Tailscale-Netz | gut, lässt sich später automatisieren |
| USB-Laufwerk, das im Wechsel woanders liegt | gut, braucht Disziplin |
| Cloudspeicher | möglich, weil verschlüsselt. Das ist ein fremder Dienst und gehört dann in die Datenschutzerklärung |

Von Hand, etwa einmal im Monat. Auf dem GEEKOM die neueste Sicherung bereitlegen:

```bash
sudo install -o "$USER" -m 600 "$(sudo sh -c 'ls -1t /var/backups/sealday/sealday-*.tar.gpg | head -1')" ~/sealday-extern.tar.gpg
```

Auf dem Mac abholen (`BENUTZER` ersetzen):

```bash
scp BENUTZER@ubuntuserver:sealday-extern.tar.gpg ~/Documents/
```

Danach auf dem GEEKOM löschen:

```bash
rm ~/sealday-extern.tar.gpg
```

Kopien außer Haus löscht niemand automatisch. Sie nach spätestens sechs Monaten entfernen, damit die Angabe in der Datenschutzerklärung stimmt.

## Prüfen, ob es läuft

```bash
systemctl list-timers sealday-backup.timer
```

```bash
sudo cat /var/backups/sealday/last-success
```

```bash
journalctl -u sealday-backup.service -n 30
```

Eine Sicherung von Hand, etwa vor einem Update:

```bash
sudo systemctl start sealday-backup.service
```

## Wiederherstellen

Die Probe läuft am 2. jedes Monats von selbst, wenn `install-backup.sh` seit diesem Stand noch einmal ausgeführt wurde. Von Hand geht sie jederzeit. Sie spielt die neueste Sicherung in eine Wegwerf-Datenbank ein und zeigt, wie viele Konten und Geburtstage darin sind. Die Wegwerf-Datenbank liegt nur im Arbeitsspeicher:

```bash
sudo bash scripts/restore-backup.sh --test
```

Echte Wiederherstellung, zum Beispiel nach einem Fehler in den Daten:

```bash
sudo bash scripts/restore-backup.sh --live /var/backups/sealday/sealday-JJJJ-MM-TT-HHMM.tar.gpg
```

Das Skript fragt nach der Eingabe `WIEDERHERSTELLEN` und sichert vorher den aktuellen Stand. Dann hält es App, Worker und Webserver an, ersetzt die Datenbank in einer einzigen Transaktion, führt die Migrationen der installierten Version aus und startet alles wieder. So funktioniert auch eine Sicherung von vor einem Update. Schlägt das Einspielen fehl, bleibt die Datenbank unverändert. Schlägt danach die Migration fehl, bleibt die App angehalten und das Skript nennt den Ort des vorigen Stands. `.env` und `.private` ersetzt es nie von selbst.

## Nach einem Totalausfall

1. Projekt neu auschecken. Die Sicherungen vom zweiten Speicherort bereitstellen.
2. Archiv entpacken. Ohne Passphrase-Datei fragt das Skript nach der Passphrase aus dem Passwortmanager:

   ```bash
   sudo PROJECT_DIR=$HOME/presentcards bash scripts/restore-backup.sh --extract /media/backup/sealday/sealday-JJJJ-MM-TT-HHMM.tar.gpg /root/sealday-restore
   ```

3. `.env`, `.private` und `compose.override.yaml` aus `/root/sealday-restore` in den Projektordner kopieren. Mit derselben `.env` gelten die alten Kartenlinks, Sitzungen und Push-Anmeldungen weiter.
4. `sudo docker compose up -d --build` starten und danach `--live` mit demselben Archiv ausführen.
5. `/root/sealday-restore` löschen, denn es enthält die Geheimnisse aus `.env`.
6. Tailscale einrichten und freigeben ([TAILSCALE-HOSTING-ANLEITUNG.md](TAILSCALE-HOSTING-ANLEITUNG.md), [PUBLIC-CARDS.md](PUBLIC-CARDS.md)). Die Freigaben sind nicht Teil der Sicherung. Das Gerät braucht denselben Namen im Tailnet, sonst zeigen alte Kartenlinks und Push-Anmeldungen ins Leere.
7. Sicherung und Überwachung neu einrichten ([BETRIEB.md](BETRIEB.md)). Dabei entsteht eine neue Passphrase, auch sie gehört in den Passwortmanager.

## Datenschutz

Die Sicherungen enthalten dieselben personenbezogenen Daten wie die App: Konten, Namen und Geburtstage. Gelöschte Personen verschwinden nach spätestens sechs Monaten auch aus den Sicherungen. Das Verzeichnis `/var/backups/sealday` und die Passphrase sind nur für root lesbar.
