# Sicherheitsprüfung · 16.12.2026

## Ergänzung: getrennte öffentliche Karten · 18.12.2026

Das optionale Profil `public-cards` ergänzt eine separate API mit ausschließlich
`GET /api/csrf` und `POST /api/card`, ohne Session- oder Authentifizierungs-Middleware.
Ein eigener Webserver lässt nur diese Routen und die Kartenansicht samt benötigten
statischen Dateien durch. Die private Verwaltungs-API wird nicht als öffentliches
Proxy-Ziel verwendet. Die Datenbank bleibt gemeinsam; die Trennung erfolgt auf
Prozess-, Routing- und Netzwerkebene, nicht über eine separate Datenbankrolle.

Kartenname, Grußtext, Design und Ablaufzeit werden nur mit gültiger Signatur im
bestehenden Zeitfenster ausgegeben. Ein weitergeleiteter gültiger Kartenlink erlaubt
auch dem neuen Empfänger das Lesen. Geburtstagsliste und Bearbeitungsrouten bleiben
gesperrt. Private Sitzungs-Cookies werden von der öffentlichen API nicht ausgewertet.
Öffentliche CSRF-Cookies und Ratenlimits sind von der privaten Verwaltung getrennt.

30 Django-Tests sowie ein HTTP-Integrationstest mit PostgreSQL und beiden Web/API-
Zugängen wurden lokal ausgeführt. Darin enthalten sind Zugriffssperren, private
Anmeldung, Gastabruf, CSRF, Linkwiderruf und Ablauf. Die Prüfung umfasst keine
Freigabe auf dem GEEKOM und keinen externen Penetrationstest. Deployment und
Abschalten stehen in [PUBLIC-CARDS.md](PUBLIC-CARDS.md).

Der folgende Bericht beschreibt die ursprüngliche Basisversion.

Manuelle Prüfung von Datenfluss und Code plus automatisierte Tests in einer lokalen Entwicklungsumgebung. Kein externer Penetrationstest oder Sicherheitszertifikat.

## API

Nur gleiche Herkunft. GET /api/state liefert CSRF-Token, angemeldeten Benutzern zusätzlich eigene Kontakte und Links. GET /api/csrf liefert nur das Token für Gäste. POST mit application/json, Sitzungs-Cookie und X-CSRFToken aus dem letzten GET oder der letzten Zustandsantwort. Login rotiert das Token. Kein CORS. Schreibzugriff erfordert Anmeldung außer beim Login. Kartenabruf erfordert einen gültigen Link.

| POST unter /api/ | Eingabe | Zweck |
|---|---|---|
| login | username, password | Sitzung öffnen |
| logout | leeres Objekt | Sitzung schließen |
| save | name, day, month, zone, theme, optional message und id | hinzufügen oder bearbeiten |
| delete, revoke | id | Kontakt löschen oder Link ersetzen |
| card | link | öffentlicher Abruf ohne Konto |
| device | endpoint, keys, zone, mode, hour | Push registrieren |
| sync | endpoint, zone | Zeitzone aktualisieren, meldet ob das Abo noch bekannt ist |
| disable | endpoint | Abo entfernen |
| push-status | endpoint | Einstellungen, heutige, nächste und nicht gesendete Erinnerungen dieses Geräts (nur eigenes Gerät) |
| push-reschedule | endpoint | heutige übergebene oder fehlgeschlagene Erinnerungen neu planen (6 pro Minute) |
| push-receipt | r (signiertes Token) | Empfangsbestätigung des Service Workers, ohne Sitzung und CSRF (30 pro Minute) |

Caddy begrenzt den Body auf 16 KB und setzt X-Real-IP neu. Nur direkt am Netz vorgesehen. Den API-Port niemals separat freigeben. Vorgeschaltete Proxys erfordern eine angepasste Vertrauenskette. Gemeinsame öffentliche IPs teilen sich die Limits. Pro fester UTC-Minute und IP gelten 120 API-Anfragen insgesamt, davon höchstens 5 Loginversuche und 30 Kartenabrufe. Bei Überschreitung HTTP 429 mit Retry-After in Sekunden. Datenbankzähler sind atomar und IP-Schlüssel per HMAC pseudonymisiert. Der Worker entfernt alte Zähler. Die Grenzen erlauben kurze Spitzen am Minutenwechsel. Keine Abwehr verteilter Überlastung. Für öffentliche Nutzung zusätzlich vorgelagerten Schutz gegen Überlastung prüfen.

- Signierte Links im URL-Fragment, Abruf im POST-Body. Keine Body- oder Header-Protokollierung aktivieren. Antworten ohne Cache. Private Kontaktdaten sind nach Besitzer gefiltert. Django-Sitzungen mit Secure, HttpOnly und SameSite Strict. Keine Anzeigenamen oder Nachrichtentexte als HTML.
- Nur freigegebene Push-Hosts. Pro Erinnerung höchstens sechs Zustellversuche mit Wartezeiten von 30 s, 2, 8, 30 und 60 Minuten, nie über den Kartenablauf hinaus. Retry-After in Sekunden oder als HTTP-Datum verlängert die Pause (höchstens 24 h). Abgelaufene Abos bei 404/410 entfernen. Jede Erinnerung wird atomar reserviert; eine Reservierung läuft nach 2 Minuten ab, damit ein Worker-Abbruch keine Erinnerung verschluckt. Bei Timeouts nach Annahme durch den Push-Dienst sind doppelte Zustellungen möglich; Topic-Header und Mitteilungs-Tag fassen sie meist zu einer Anzeige zusammen. TTL bis 20 Sekunden vor Kartenablauf, Urgency high. Der Service Worker verwirft abgelaufene Nachrichten zusätzlich.
- Empfangsbestätigung: Der Service Worker sendet nach dem Anzeigen ein HMAC-Token aus der verschlüsselten Push-Nachricht an `/api/push-receipt`, ohne Cookie. Das Token gilt nur für die Planung, zu der es gehört. Gespeichert werden nur der Zeitpunkt und, falls die Antwort des Push-Dienstes fehlte, die Übergabe. Der Endpunkt ist CSRF-befreit, weil er keine Sitzung nutzt; ein gefälschtes Token wird mit 404 abgelehnt. Er existiert nur auf dem privaten Gateway, nicht in `cards.public_urls` und nicht im öffentlichen Caddyfile. „Übergeben“ und „bestätigt“ heißen nie „gesehen“ oder „gelesen“.
- Diagnose: Worker-Protokoll und Admin-Statistik enthalten Notice-IDs, Status- und Fehlercodes, Zeitpunkte und Zähler, aber keine Namen, Grußtexte, Push-Adressen, Schlüssel oder Zugangsdaten. Fehler im Worker werden nur mit ihrem Typ und den internen Nummern von Person und Gerät protokolliert. Die Zustellstatistik sieht nur der Statistik-Inhaber unter den Superusern.
- PostgreSQL bleibt intern. Die Anwendung nutzt eine eigene Rolle ohne Clusteradministration. Diese darf für Migrationen das Anwendungsschema ändern. Secrets liegen lokal in .env und im Container-Environment. Docker-Zugriff beschränken.

## Verifikation und offene Punkte

17 Tests mit PostgreSQL 16 bestanden, u. a. Zugriffstrennung, Eingabeprüfung, CSRF, Login- und Kartenlimits, Tageswechsel, Sommerzeit, Schaltjahr, Shanghai/Berlin, Linkwiderruf, Bereinigung und Push-Wiederholungen mit simuliertem Versand. Angular-Build und Chromium-Test über lokalen Testserver mit simuliertem HTTPS-Protokollheader bestanden. Mobile Breite 375 px, Login, Anlegen, Vorschau und Gastabruf in separater Sitzung. Ein Fehler im Angular-Build wurde durch den Angular-Linker behoben. Gastabruf verwendet einen separaten CSRF-Abruf.

Bandit ohne gemeldete Befunde im Anwendungscode. npm audit und pip-audit ohne bekannte Treffer zum Prüfzeitpunkt. Keine Aussage über künftige Schwachstellen. Django check --deploy meldete W005 und W021. HSTS für Unterdomains und Preload bleiben aus, solange die Domainstruktur ungeklärt ist.

Docker, Caddy im Livebetrieb, Produktions-PostgreSQL 17, TLS-Zertifikate, Container-Images, Hardware, DNS und echte Smartphone-Zustellung sind noch nicht verifiziert. Vor Freigabe mit Testdaten und echtem Gerät prüfen. Kein MFA, kein Schutz gegen verteilte Loginversuche, keine Garantie der Push-Zustellung. Für private Verwaltung möglichst zusätzliche Zugangsbeschränkung auf Netzwerkebene einplanen, ohne die Gastansicht und /api/csrf sowie /api/card zu sperren.
