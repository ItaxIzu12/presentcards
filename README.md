# Presentcards

## Private Verwaltung mit öffentlichen Grußkarten

Für eine bestehende private Tailscale-Installation gibt es jetzt einen getrennten,
optionalen Karten-Zugang über Funnel. Verwaltung und Geburtstagsliste bleiben privat;
über **Teilen** erzeugte Kartenlinks verwenden nach Einrichtung die öffentliche Adresse.
Einrichtung, Prüfung und Abschalten: [PUBLIC-CARDS.md](PUBLIC-CARDS.md).

Der öffentliche Dienst wird ohne Aktivierung des Profils `public-cards` nicht gestartet.
Keine Änderung der Datenbankstruktur erforderlich.

Private Geburtstagsverwaltung und öffentliche Grußkarten. Angular 21, Django 5.2 mit JSON-API, PostgreSQL 17, Caddy, Web Push. Ein Worker prüft alle 30 Sekunden die fälligen Erinnerungen. Docker Compose startet fünf Dienste inklusive einmaliger Migration.

## Auf dem Ubuntu-Mini-PC

Vorausgesetzt sind Docker Engine mit Compose v2, OpenSSL, eine eigene Domain mit DNS zum Server und freie Ports 80 und 443. Nur Caddy veröffentlicht Ports. Vorhandene Reverse Proxys oder CGNAT erfordern Anpassungen. Der Start veröffentlicht die Seite unter der angegebenen Domain. Zuerst mit Testdaten arbeiten.

1. ZIP entpacken und im Ordner Presentcards ein Terminal öffnen.
2. Mit `sh test.sh` beide Images bauen, die Caddy-Konfiguration prüfen und Tests mit einer isolierten, temporären Datenbank starten. Das Skript benötigt keine .env und löscht seine Testdatenbank.
3. Domain und Kontaktadresse im folgenden Beispiel durch eigene Werte ersetzen. Der Setup-Befehl erstellt die .env mit getrennten Datenbankpasswörtern, Signaturschlüssel und VAPID-Schlüsseln. Anschließend fragt er nach dem ersten Benutzer. Ein langes, einzigartiges Passwort verwenden.

```sh
sh setup.sh cards.example.org mail@example.org
docker compose ps
docker compose logs --tail 40 worker api web
```

Die Kontaktadresse wird den Push-Diensten als technischer Kontakt mitgeteilt. Keine echten Schlüssel auf GitHub hochladen. .env verschlüsselt sichern. Das Setup überschreibt keine bestehende Datei. Bei unterbrochenem Start mit vorhandener .env zunächst `docker compose config -q`, dann `docker compose up -d --build` und bei fehlendem Konto `docker compose exec api python -m django createsuperuser` ausführen. Kein offenes Registrierungsformular.

4. HTTPS-Adresse aufrufen, anmelden, zum Home-Bildschirm hinzufügen und die installierte App öffnen. Unter Erinnerungen den Modus und die Stunde wählen und Push erlauben. Auf Reisen die App am Ziel öffnen, damit sie die Gerätezeitzone synchronisiert. Die Empfängerzone wird pro Person von Hand gesetzt.
5. Mit einer Testperson und heutigem Datum prüfen. Eine bereits verstrichene Erinnerungsstunde wählen, Benachrichtigung öffnen, Nachricht eingeben und speichern. Über Teilen die Karte in einem privaten Browserfenster prüfen. Link erneuern und prüfen, dass der alte Link gesperrt ist. Nach dem Test Person löschen. Auf gemeinsam genutzten Geräten vor dem Abmelden Push deaktivieren. Die Abmeldung allein beendet das Abo nicht.

## Verhalten

- Keine Geburtsjahre. Der 29. Februar wird in normalen Jahren am 28. Februar berücksichtigt. Der Kalender ist eine nach Monat und Tag sortierte Liste.
- Verfügbar ab 00:00 Uhr am Geburtstag, gesperrt ab 00:01 Uhr des Folgetags, jeweils am Empfängerort. Die Minute nach Mitternacht gehört bewusst dazu. Die API prüft bei jedem Aufruf die Zeit. Persönliche Texte werden ab Ablauf ausgeblendet und beim nächsten Worker-Lauf gelöscht. Name, Tag, Monat, Zone und Design bleiben gespeichert. Jedes Jahr hat einen eigenen Link. Bearbeitete Texte erscheinen auch unter dem aktiven Link.
- Drei Designs, deutsche Oberfläche. Der Empfänger öffnet den Umschlag ohne Anmeldung. Jeder mit dem Link kann die Karte im Zeitfenster lesen. Bereits geladene Inhalte und Screenshots lassen sich nicht zurückholen.
- Standard ist 08 Uhr in der zuletzt gemeldeten Gerätezone. Im kombinierten Modus folgt eine weitere Erinnerung um 08 Uhr am Empfängerort, falls das mehr als eine Stunde später ist. China im März vor deutscher Sommerzeit ergibt 08 und 15 Uhr in Shanghai für Berlin. Wenn deine Erinnerung vor Freischaltung ankommt, ist nur die Vorschau verfügbar. Bei extremen Zeitunterschieden den Empfängermodus wählen. Nach Ablauf wird keine Erinnerung nachgeholt.
- Push ist vom jeweiligen Browserdienst abhängig. Sperrbildschirmtexte enthalten keine Namen. Teilen erfolgt manuell per Systemdialog oder Zwischenablage. Keine Offline-Kopie der Karten.

## Betrieb und Sicherung

```sh
umask 077
docker compose exec -T db pg_dump -U postgres -Fc cards > "cards-$(date +%F-%H%M%S).dump"
```

Dump und .env getrennt verschlüsselt sichern, Löschfristen auch auf Backups anwenden und die Wiederherstellung auf einem separaten Testsystem prüfen. Kein automatischer Backupdienst. Vor Updates sichern, dann `docker compose up -d --build`. Mit `docker compose down` stoppen. Volumes behalten. Datenbankpasswörter nach dem ersten Start auch in PostgreSQL ändern, falls rotiert. Ein Wechsel des Signaturschlüssels entwertet Links und Sitzungen.

Details zu Requests, Grenzen und Prüfergebnissen stehen in SECURITY.md.

## Überarbeitete Oberfläche

Über das Mond- oder Sonnensymbol wechselst du zwischen heller und dunkler Verwaltung. Die Einstellung bleibt im Browser gespeichert. Beim ersten Start folgt sie dem System. Das Kartendesign für den Empfänger wird separat im Formular gewählt. Über den Stift kannst du einen Geburtstag bearbeiten, über die Vorschau den Link erneuern oder die Person löschen. Der Kalender bietet eine Namenssuche. In der Übersicht erscheint diese ab sechs Personen. Schriften und Icons werden beim Build mit den zugehörigen Lizenztexten lokal in dist abgelegt.

Die Bilder im Ordner Vorschau zeigen Beispieldaten. Für die neue Oberfläche wurden ein Angular-Build, npm audit und Chromium-Tests mit simulierten API-Antworten durchgeführt. Der frühere Sicherheitsbericht betrifft die Basisversion. Backend und Docker-Konfiguration blieben unverändert.

## Version 3 – Karten zuweisen

Unter „Person hinzufügen“ oder über den Stift eine Vorlage in der Galerie auswählen und speichern. Der Name stammt aus dem Namensfeld. Die Galerie schlägt beim Anlegen ein möglichst selten genutztes Motiv vor. Bei Gleichstand entscheidet die Reihenfolge der Galerie. Das ausgewählte Motiv bleibt auch nach dem Geburtstag bestehen. Eine Änderung wird beim erneuten Öffnen eines gültigen Links sichtbar. Bisherige Vorlagen bleiben den Personen zugeordnet und erhalten die neuen Illustrationen. Für die sechs Motive genügt das vorhandene Feld theme. Frontend und API zusammen aktualisieren. Die ZIP enthält keine Datenbank und keine privaten Schlüssel.

Getestet mit 18 Django-Tests unter PostgreSQL und Chromium mit simulierten API-Antworten bei 320, 375 und 650 Pixel Breite. Die Bilder im Ordner Vorschau verwenden Beispieldaten.

## Version 4 – Jährliche Kartenrotation

Bestehende Personen behalten ihre Karte. Über den Stift unter Kartenwahl pro Person „Immer diese Karte“, „Luxuskollektion“ (Onyx, Perlmutt, Jade, Art déco) oder „Alle Karten“ (neun Motive) wählen. Bei neuen Personen ist die Luxusrotation voreingestellt. Das ausgewählte Motiv gilt für den aktuell offenen oder nächsten Geburtstag. Nach Ablauf um 00:01 Uhr in der Zeitzone der Person zeigt die App automatisch das folgende Motiv an. Nach vier bzw. neun Geburtstagen beginnt der Zyklus erneut. Änderungen vor dem Teilen speichern. Bei einer offenen Karte ist die Änderung auch über den bisherigen Link beim Neuladen sichtbar. Der Versand bleibt manuell.

Die Berechnung verwendet das Jahr des ersten Kartenanlasses und den gewählten Zyklus. Sie braucht weder Geburtsjahr noch jährlichen Serverjob. Auch ausgelassene Geburtstage zählen. Die persönliche Nachricht wird nicht übernommen.

Upgrade von v3 auf demselben Server nach Sicherung von Datenbank und .env im gleichen Compose-Projekt durchführen. Bestehende .env und Volumes beibehalten, den Projektcode ersetzen und docker compose up -d --build ausführen. Der Dienst migrate führt Migration 0004 durch. Status mit docker compose ps -a und docker compose logs migrate prüfen. Bei einer Neuinstallation die Anleitung oben verwenden. Kein Docker-Gesamttest in der Entwicklungsumgebung. 21 Backendtests mit PostgreSQL bestanden. Browserprüfungen mit simulierten API-Antworten.

## Version 5 – Textauswahl

Über den Stift bei einer Person „Textvorlagen ansehen“ öffnen. Sechs Stile mit je zwei Varianten stehen zur Auswahl. „Text übernehmen“ ersetzt die beiden Textfelder. Bis zum Verlassen des Formulars lässt sich der letzte Entwurf wiederherstellen. Überschrift (90 Zeichen) und Nachricht (1.200 Zeichen) können auch direkt bearbeitet werden. Der Name erscheint automatisch. Vor dem Teilen speichern. Leere Felder verwenden den Standardtext. Eigene Überschriften und Nachrichten gelten für einen Geburtstag und werden danach gelöscht. Die Motivrotation bleibt unabhängig davon aktiv.

Upgrade wie bei v4 im gleichen Compose-Projekt mit bestehender .env und vorheriger Sicherung. Der Migrationsdienst ergänzt mit 0005 das Feld headline. Frontend, API und Worker gemeinsam aktualisieren. 23 Django-Tests mit PostgreSQL bestanden. In Chromium mit simulierten Antworten wurden die Auswahl, die Wiederherstellung und der Inhalt des Speicherrequests getestet.

## Version 7 – Texte nach Anlass

In der Übersicht und im Kalender „Textvorlagen nach Anlass“ aufklappen. Anlass wählen, Stil wechseln, zweite Variante ansehen und Überschrift mit Nachricht kopieren. In der Personenbearbeitung kann die Vorlage auch übernommen und angepasst werden. Die 44 Texte sind unabhängig von der Terminplanung verfügbar. Erinnerungen und Linkfreigabe bleiben auf Geburtstage beschränkt. Keine zusätzliche Migration gegenüber v6.
