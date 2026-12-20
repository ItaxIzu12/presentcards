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

Einmal im Monat die Probe laufen lassen. Sie spielt die neueste Sicherung in eine Wegwerf-Datenbank ein und zeigt, wie viele Konten und Geburtstage darin sind:

```bash
sudo bash scripts/restore-backup.sh --test
```

Echte Wiederherstellung, zum Beispiel nach einem Fehler in den Daten:

```bash
sudo bash scripts/restore-backup.sh --live /var/backups/sealday/sealday-JJJJ-MM-TT-HHMM.tar.gpg
```

Das Skript fragt nach der Eingabe `WIEDERHERSTELLEN` und sichert vorher den aktuellen Stand. Dann hält es App, Worker und Webserver an, ersetzt die Datenbank in einer einzigen Transaktion und startet alles wieder. Schlägt etwas fehl, bleibt die Datenbank unverändert. `.env` und `.private` ersetzt es nie von selbst.

## Nach einem Totalausfall

1. Projekt neu auschecken. Die Sicherungen vom zweiten Speicherort bereitstellen.
2. Archiv entpacken. Ohne Passphrase-Datei fragt das Skript nach der Passphrase aus dem Passwortmanager:

   ```bash
   sudo PROJECT_DIR=$HOME/presentcards bash scripts/restore-backup.sh --extract /media/backup/sealday/sealday-JJJJ-MM-TT-HHMM.tar.gpg /root/sealday-restore
   ```

3. `.env`, `.private` und `compose.override.yaml` aus `/root/sealday-restore` in den Projektordner kopieren. Mit derselben `.env` gelten die alten Kartenlinks, Sitzungen und Push-Anmeldungen weiter.
4. `sudo docker compose up -d --build` starten und danach `--live` mit demselben Archiv ausführen.
5. `/root/sealday-restore` löschen, denn es enthält die Geheimnisse aus `.env`.

## Datenschutz

Die Sicherungen enthalten dieselben personenbezogenen Daten wie die App: Konten, Namen und Geburtstage. Gelöschte Personen verschwinden nach spätestens sechs Monaten auch aus den Sicherungen. Das Verzeichnis `/var/backups/sealday` und die Passphrase sind nur für root lesbar.
