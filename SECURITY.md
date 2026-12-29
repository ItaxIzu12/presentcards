# Sicherheitsmodell und Grenzen

Stand: 26.12.2026, abgeglichen mit dem Code. Grundlage sind eigene Prüfungen von Code und Datenfluss und automatisierte Tests. Es gab keinen externen Penetrationstest und es gibt kein Sicherheitszertifikat. Offene Risiken stehen als R1 bis R10 in [ARCHITEKTUR.md](ARCHITEKTUR.md).

## Öffentliche Karten

Das optionale Profil `public-cards` startet eine eigene API ohne Session- oder Authentifizierungs-Middleware. Sie kennt genau drei Routen: `GET /api/csrf`, `POST /api/card` und `POST /api/card-interest`. Ein eigener Webserver lässt nur diese Routen und die Kartenansicht samt benötigten statischen Dateien durch. Die private Verwaltungs-API ist kein öffentliches Proxy-Ziel. Die Datenbank bleibt gemeinsam, der Dienst meldet sich dort aber mit einer eigenen Rolle an: Er liest Personen, Anlässe, Absender und ob ein Konto aktiv ist, zählt Öffnungen und Anfragelimits und kann sonst nichts. Passwort-Hashes, Sitzungen, Einladungen und Push-Adressen sind für ihn gesperrt (`cards/public_role.py`). Installationen von vor dem 26.12.2026 brauchen dafür einmal `scripts/enable-public-db-role.sh`. Wer den Dienst übernimmt, könnte trotzdem alle Namen und Grußtexte lesen und mit dem `SECRET_KEY` Kartenlinks erzeugen.

Kartenname, Überschrift, Grußtext, Design und Ablaufzeit werden nur mit gültiger Signatur im bestehenden Zeitfenster ausgegeben. Ein weitergeleiteter gültiger Kartenlink erlaubt auch dem neuen Empfänger das Lesen. Beim ersten Öffnen speichert Sealday je Karte und Jahr, dass sie geöffnet wurde, ohne Angaben zum Empfänger. Private Sitzungs-Cookies wertet die öffentliche API nicht aus. Öffentliche CSRF-Cookies und Ratenlimits sind von der privaten Verwaltung getrennt.

Einrichten und Abschalten stehen in [PUBLIC-CARDS.md](PUBLIC-CARDS.md), die vorbereitete eigene Domain in [EIGENE-DOMAIN.md](EIGENE-DOMAIN.md).

## API

Nur gleiche Herkunft, kein CORS. `GET /api/state` liefert das CSRF-Token, angemeldeten Benutzern zusätzlich eigene Kontakte und Links. `GET /api/csrf` liefert nur das Token für Gäste. POST verlangt `application/json`, das CSRF-Cookie und `X-CSRFToken` aus der letzten Antwort. Die Anmeldung wechselt das Token. Ohne Sitzung gehen nur Anmeldung, Registrierung mit Einladung, Kartenabruf und Empfangsbestätigung.

| POST unter /api/ | Eingabe | Zweck |
|---|---|---|
| login | username, password | Sitzung öffnen |
| register | invite, username, password | Konto mit gültiger Einladung anlegen und anmelden |
| logout | leeres Objekt | Sitzung schließen |
| save | name, day, month, zone, theme, optional rotation, headline, message, senders (name, style, drawing), signature (nur ältere Versionen), early (0, 3, 7 oder 14), remind (`usual`, `never` oder Stunde 0 bis 23), relation, relationLabel, language, formal, plural, we, id, occurrenceYear | hinzufügen oder bearbeiten |
| delete, revoke | id | Kontakt löschen oder Link ersetzen |
| card | link | öffentlicher Abruf ohne Konto |
| card-interest | link | Empfänger möchte Sealday auch nutzen, zählt einmal je Karte und Jahr |
| share-count | theme, kind, optional id | Teilen oder Linkkopie zählen, bei eigenen Personen auch das Jahr für den Rückblick |
| device | endpoint, keys, zone, mode, hour, optional showName | Push registrieren |
| sync | endpoint, zone, optional sw (Version des Service Workers) | Zeitzone aktualisieren, meldet ob das Abo noch bekannt ist |
| disable | endpoint | Abo entfernen |
| push-status | endpoint | Einstellungen, heutige, nächste und nicht gesendete Erinnerungen dieses Geräts (nur eigenes Gerät) |
| push-reschedule | endpoint | heutige übergebene oder fehlgeschlagene Erinnerungen neu planen |
| push-test | endpoint | Testmitteilung an das eigene Gerät, nur Superuser |
| push-receipt | r (signiertes Token) | Empfangsbestätigung des Service Workers, ohne Sitzung und CSRF |
| occasions/save | person oder zone (nie beides), kind, label, day, month, year, rule, every, since, region, theme, language, plural, formal, we, recipient, headline, message, closing, senders, signature (nur ältere Versionen), early und remind wie bei save (bei Feiertagen ohne Wirkung), optional id und occurrence | Anlass mit seiner Karte für eine eigene Person oder, mit zone und recipient, für einen Empfänger ohne Person anlegen oder ändern, höchstens 10 je Person und 50 je Konto ohne Person |
| occasions/dates | person oder zone, kind, day, month, year, rule, every, since, region, early, remind, optional id | nächste Termine, Kartenfenster und Erinnerungen berechnen, ohne zu speichern. Fremde Personen und Anlässe ergeben 404 |
| occasions/delete | id | eigenen Anlass löschen |
| occasions/renew | id | neuen Kartenlink für einen eigenen Anlass, der alte wird ungültig |
| traditions | kind, on | Feiertag im eigenen Konto ausblenden oder wieder zeigen |
| account/password | currentPassword, password | eigenes Passwort ändern, beendet alle anderen Sitzungen |
| account/delete | currentPassword, confirm (Benutzername) | eigenes Konto mit allen Daten löschen, nicht für Superuser und Staff |
| admin/create, status, password, delete, invite, invite-revoke, feature | adminPassword und Angaben zum Konto oder zur Einladung | Kontenverwaltung, nur Superuser |
| feedback/send | kind, text, optional details | Rückmeldung an den Betreiber, höchstens 50 je Konto |
| feedback/delete | id | eigene Rückmeldung löschen |
| feedback/done | id, done | Rückmeldung abhaken, nur Superuser, ohne Passwortabfrage |
| invites/create | leeres Objekt | Einladung erstellen, nur mit Freigabe `invite`, höchstens 3 je Konto |
| invites/revoke | id | eigene offene Einladung zurückziehen |

`GET /api/account/export` liefert angemeldeten Benutzern ihre eigenen Daten als JSON. `GET /api/feedback` und `GET /api/invites` liefern eigene Rückmeldungen und Einladungen, nie den Link und nie, wer ihn benutzt hat. Dazu kommen für Superuser `GET /api/admin/users`, `GET /api/admin/feedback` und für den Statistik-Inhaber `GET /api/admin/statistics`. Die Kontenverwaltung beschreibt [ADMINISTRATION.md](ADMINISTRATION.md).

### Anfragelimits

Pro fester UTC-Minute und Besucher (IP-Adresse), bei Passwörtern zusätzlich pro Konto. Bei Überschreitung HTTP 429 mit Retry-After in Sekunden.

| Anfragen | Höchstens |
|---|---|
| alle zusammen | 120 |
| login, register und Änderungen unter `admin/` und `account/` zusammen | 5 |
| card und card-interest zusammen | 30 |
| Anmeldeversuche je Benutzername, von allen Adressen zusammen | 10 |
| Passwortbestätigungen unter `admin/` und `account/` je Konto | 5 |
| push-receipt | 30 |
| people/import | 30 |
| feedback/send und invites/create zusammen | 5 |
| push-reschedule | 6 |
| push-test | 3 |

Datenbankzähler sind atomar, IP-Adressen und Benutzernamen per HMAC pseudonymisiert. Der Worker entfernt alte Zähler. Die Grenzen erlauben kurze Spitzen am Minutenwechsel und wehren keine verteilte Überlastung ab. Caddy begrenzt den Body auf 16 KB, reicht ihn erst vollständig weiter (`request_buffers`) und setzt X-Real-IP neu. Ohne das Warten hielten sechs stockende Anfragen beide API-Prozesse fest (F9 in `ABSCHLUSS-AUDIT.md`). Den API-Port niemals separat freigeben.

Hinter Tailscale kommt die Adresse des Besuchers aus `X-Forwarded-For`. Tailscale überschreibt diese Kopfzeile, ein Besucher kann sie nicht vorgeben. Caddy vertraut ihr nur dort, wo der Port ausschließlich an `127.0.0.1` gebunden ist: in `Caddyfile.public` und in der privaten Caddyfile nach `scripts/enable-visitor-limits.sh`. In `web/Caddyfile` und `web/Caddyfile.domain`, die selbst am Internet stehen, zählt die Adresse der Verbindung. IPv6-Adressen zählen je /64-Netz.

Mit genügend verschiedenen Adressen kann jemand die zehn Anmeldeversuche eines bekannten Benutzernamens verbrauchen und dieses Konto für die laufende Minute sperren. Bestehende Sitzungen laufen weiter.

## Schutzmaßnahmen

- Konten: Passwörter mit 12 bis 256 Zeichen und den Passwortregeln von Django, gespeichert nur als Hash. Einladungen gelten 14 Tage und für ein Konto; gespeichert ist nur der SHA-256-Digest. Jede Änderung in der Kontenverwaltung verlangt erneut das Administratorpasswort. Sperren, Löschen und ein neues Passwort beenden alle Sitzungen und Push-Anmeldungen des Kontos.
- Eigenes Konto: Passwortwechsel und Löschen verlangen das aktuelle Passwort, Löschen zusätzlich den exakten Benutzernamen. Der Passwortwechsel beendet alle anderen Sitzungen, Push-Anmeldungen bleiben. Wer ein fremdes Gerät mit Push-Anmeldung vermutet, muss die Erinnerungen dort abschalten oder das Passwort vom Administrator zurücksetzen lassen. Löschen entfernt auch abgelaufene Sitzungen und die benutzte Einladung; nur die anonymen Summen je Motiv bleiben. Der Export enthält Namen und Nachrichten im Klartext, aber weder Passwort-Hash noch Push-Adressen, Schlüssel oder Kartenlinks. Er verlangt eine Sitzung, kein erneutes Passwort, weil die Oberfläche fast alle diese Daten ohnehin zeigt.
- Import: Der Browser liest die Datei, der Server bekommt nur ausgewählte Personen mit Name, Tag, Monat, Zeitzone und freiwillig Beziehung, Sprache und Anrede. Andere Felder lehnt er ab. Ein Import legt nur neue Einträge an. In der exportierten Tabelle steht vor `=`, `+`, `-` und `@` ein Apostroph, damit Tabellenprogramme keine Formel ausführen.
- Signierte Links im URL-Fragment, Abruf im POST-Body. Keine Body- oder Header-Protokollierung aktivieren. Antworten ohne Cache. Private Kontaktdaten sind nach Besitzer gefiltert. Django-Sitzungen mit Secure, HttpOnly und SameSite Strict, gültig 14 Tage. Keine Anzeigenamen oder Nachrichtentexte als HTML.
- Nur freigegebene Push-Hosts. Pro Erinnerung höchstens sechs Zustellversuche mit Wartezeiten von 30 s, 2, 8, 30 und 60 Minuten, nie über den Kartenablauf hinaus. Retry-After in Sekunden oder als HTTP-Datum verlängert die Pause (höchstens 24 h). Abgelaufene Abos bei 404/410 entfernen. Jede Erinnerung wird atomar reserviert; eine Reservierung läuft nach 2 Minuten ab, damit ein Worker-Abbruch keine Erinnerung verschluckt. Bei Timeouts nach Annahme durch den Push-Dienst sind doppelte Zustellungen möglich; Topic-Header und Mitteilungs-Tag fassen sie meist zu einer Anzeige zusammen. TTL bis 20 Sekunden vor Kartenablauf, Urgency high. Der Service Worker verwirft abgelaufene Nachrichten zusätzlich.
- Empfangsbestätigung: Der Service Worker sendet nach dem Anzeigen ein HMAC-Token aus der verschlüsselten Push-Nachricht an `/api/push-receipt`, ohne Cookie. Das Token gilt nur für die Planung, zu der es gehört. Gespeichert werden nur der Zeitpunkt und, falls die Antwort des Push-Dienstes fehlte, die Übergabe. Der Endpunkt ist CSRF-befreit, weil er keine Sitzung nutzt; ein gefälschtes Token wird mit 404 abgelehnt. Er existiert nur auf dem privaten Gateway, nicht in `cards.public_urls` und nicht im öffentlichen Caddyfile. „Übergeben“ und „bestätigt“ heißen nie „gesehen“ oder „gelesen“.
- Diagnose: Worker-Protokoll und Admin-Statistik enthalten Notice-IDs, Status- und Fehlercodes, Zeitpunkte und Zähler, aber keine Namen, Grußtexte, Push-Adressen, Schlüssel oder Zugangsdaten. Fehlgeschlagene Anfragen an die API protokolliert `cards/logs.py` mit Zeitpunkt, bekanntem Pfad, Statuscode, Fehlertyp und Stelle im Code, ohne IP-Adresse, Kopfzeilen, Inhalte und Fehlertexte. Docker begrenzt die Protokolle auf 30 MB je Dienst. Fehler im Worker werden nur mit ihrem Typ und den internen Nummern von Person und Gerät protokolliert. Die Zustellstatistik sieht nur der Statistik-Inhaber unter den Superusern.
- PostgreSQL bleibt intern. Die Anwendung nutzt eine eigene Rolle ohne Clusteradministration, der öffentliche Kartendienst eine zweite mit wenigen Rechten. Alle eigenen Container laufen ohne Linux-Sonderrechte, die Webserver behalten nur das für Ports unter 1024. Diese darf für Migrationen das Anwendungsschema ändern. Secrets liegen lokal in .env und im Container-Environment. Docker-Zugriff beschränken.

## Automatische Prüfungen

`sh test.sh` und die CI prüfen unter anderem Zugriffstrennung zwischen Konten, Eingabeprüfung, CSRF, Limits, Kontenverwaltung, Linkwiderruf und Ablauf. Ein HTTP-Test mit PostgreSQL 17 und Caddy prüft, dass das öffentliche Gateway nur die freigegebenen Pfade ausliefert. Der Push-Versand ist dabei simuliert. `test_isolation.py` ruft jede Route und Aktion mit fremden Daten auf und scheitert, sobald eine neue nicht eingetragen ist. `sh scripts/test_operations.sh` prüft mit der echten `compose.yaml` Health-Checks, Überwachung, Sicherung und Wiederherstellung.

Nicht automatisch geprüft werden bekannte Schwachstellen in Abhängigkeiten und Images, das macht `sh scripts/scan_images.sh` von Hand. Ergebnis vom 26.12.2026 in [PRODUCTION-READINESS.md](PRODUCTION-READINESS.md). Die letzte Prüfung mit Bandit war am 16.12.2026. `check --deploy` meldet W005 und W021: HSTS für Unterdomains und Preload bleiben aus, solange die Domainstruktur ungeklärt ist.

## Offene Punkte

- Kein zweiter Faktor (R3) und kein Schutz gegen verteilte Loginversuche. Für die Verwaltung möglichst den Zugang auf Netzwerkebene beschränken.
- Texte und Namen liegen unverschlüsselt in der Datenbank. Wer den Server verwaltet, kann sie lesen.
- Die Zustellung auf echten Geräten hat der Betreiber als bestanden gemeldet, ohne Einzelergebnisse ([GERAETETEST.md](GERAETETEST.md)). Web Push gibt keine Zustellgarantie.
