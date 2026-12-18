# Sicherheitsprüfung · 16.12.2026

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
| sync | endpoint, zone | Zeitzone aktualisieren |
| disable | endpoint | Abo entfernen |

Caddy begrenzt den Body auf 16 KB und setzt X-Real-IP neu. Nur direkt am Netz vorgesehen. Den API-Port niemals separat freigeben. Vorgeschaltete Proxys erfordern eine angepasste Vertrauenskette. Gemeinsame öffentliche IPs teilen sich die Limits. Pro fester UTC-Minute und IP gelten 120 API-Anfragen insgesamt, davon höchstens 5 Loginversuche und 30 Kartenabrufe. Bei Überschreitung HTTP 429 mit Retry-After in Sekunden. Datenbankzähler sind atomar und IP-Schlüssel per HMAC pseudonymisiert. Der Worker entfernt alte Zähler. Die Grenzen erlauben kurze Spitzen am Minutenwechsel. Keine Abwehr verteilter Überlastung. Für öffentliche Nutzung zusätzlich vorgelagerten Schutz gegen Überlastung prüfen.

- Signierte Links im URL-Fragment, Abruf im POST-Body. Keine Body- oder Header-Protokollierung aktivieren. Antworten ohne Cache. Private Kontaktdaten sind nach Besitzer gefiltert. Django-Sitzungen mit Secure, HttpOnly und SameSite Strict. Keine Anzeigenamen oder Nachrichtentexte als HTML.
- Nur freigegebene Push-Hosts. Pro Erinnerung maximal vier Zustellversuche mit Wartezeiten von 1, 4 und 16 Minuten. Numerische Retry-After-Werte werden als Mindestpause berücksichtigt. Abgelaufene Abos bei 404/410 entfernen. Nach Prozessabbruch zwischen Reservierung und Versand kann eine Zustellung ausfallen. Bei Timeouts sind doppelte Zustellungen möglich.
- PostgreSQL bleibt intern. Die Anwendung nutzt eine eigene Rolle ohne Clusteradministration. Diese darf für Migrationen das Anwendungsschema ändern. Secrets liegen lokal in .env und im Container-Environment. Docker-Zugriff beschränken.

## Verifikation und offene Punkte

17 Tests mit PostgreSQL 16 bestanden, u. a. Zugriffstrennung, Eingabeprüfung, CSRF, Login- und Kartenlimits, Tageswechsel, Sommerzeit, Schaltjahr, Shanghai/Berlin, Linkwiderruf, Bereinigung und Push-Wiederholungen mit simuliertem Versand. Angular-Build und Chromium-Test über lokalen Testserver mit simuliertem HTTPS-Protokollheader bestanden. Mobile Breite 375 px, Login, Anlegen, Vorschau und Gastabruf in separater Sitzung. Ein Fehler im Angular-Build wurde durch den Angular-Linker behoben. Gastabruf verwendet einen separaten CSRF-Abruf.

Bandit ohne gemeldete Befunde im Anwendungscode. npm audit und pip-audit ohne bekannte Treffer zum Prüfzeitpunkt. Keine Aussage über künftige Schwachstellen. Django check --deploy meldete W005 und W021. HSTS für Unterdomains und Preload bleiben aus, solange die Domainstruktur ungeklärt ist.

Docker, Caddy im Livebetrieb, Produktions-PostgreSQL 17, TLS-Zertifikate, Container-Images, Hardware, DNS und echte Smartphone-Zustellung sind noch nicht verifiziert. Vor Freigabe mit Testdaten und echtem Gerät prüfen. Kein MFA, kein Schutz gegen verteilte Loginversuche, keine Garantie der Push-Zustellung. Für private Verwaltung möglichst zusätzliche Zugangsbeschränkung auf Netzwerkebene einplanen, ohne die Gastansicht und /api/csrf sowie /api/card zu sperren.
