# Sealday: Regeln für die Entwicklung

Sealday (Repository `presentcards`) erinnert an Geburtstage und verschickt zeitlich begrenzte Grußkarten. Ziel ist ein Begleiter für persönliche Beziehungen und Anlässe. Kein soziales Netzwerk, kein Messenger, kein CRM, kein allgemeiner Kalender.

Vor größeren Änderungen lesen: [ARCHITEKTUR.md](ARCHITEKTUR.md) (Bestand, Verträge, Befunde, Ziel), [ROADMAP.md](ROADMAP.md) (Reihenfolge, Pflichtteile), [ERINNERUNGEN.md](ERINNERUNGEN.md) (Push), [SECURITY.md](SECURITY.md). Weicht die Doku vom Code ab, gilt der Code. Die Abweichung melden und die Doku korrigieren.

## Befehle

```bash
(cd web && npm ci && npm run build)   # Frontend mit strenger Template-Prüfung
sh test.sh                            # Django, PostgreSQL, Caddy, öffentliches Gateway (braucht Docker)
sh browser-tests/run.sh               # Oberfläche in Chromium und WebKit, Barrieren (braucht Docker)
sh scripts/test_operations.sh         # Health-Checks, Überwachung, Sicherung, Wiederherstellung (braucht Docker)
sh scripts/test_staging.sh            # Testumgebung, getrennt von der echten App (braucht Docker)
sh scripts/scan_images.sh              # Bekannte Schwachstellen, von Hand (braucht Docker und Internet)
python3 scripts/check_wishes.py       # Kartentexte
python3 scripts/check_designs.py      # Motive und Zyklen in Backend und Frontend
shellcheck -S warning scripts/*.sh setup.sh test.sh db-init.sh browser-tests/run.sh staging/web.sh
```

Die CI führt dieselben Prüfungen bei Pull Requests und auf `main` aus.

## Nicht ohne ausdrückliche Freigabe

- Mergen, auf dem Server installieren oder etwas veröffentlichen
- Spalten, Tabellen oder Daten löschen oder umbenennen
- `SECRET_KEY`, VAPID-Schlüssel, Link-Signatur (`calendar.token`), URL-Formate `/#c/` und `/#person/`, bestehende Einträge in `CYCLES` oder Motiv-IDs ändern
- neue Laufzeit-Abhängigkeiten, Dienste oder Frameworks
- Tracker, externe Schriften, KI-Dienste oder andere fremde Server
- weitere Daten über Personen speichern, besonders ein Geburtsjahr

## Produktregeln

- Empfänger brauchen kein Konto.
- Eine Geburtstagskarte gilt von 00:00 Uhr am Geburtstag bis 00:01 Uhr am Folgetag, in der Zeitzone der Person. Der 29. Februar fällt in normalen Jahren auf den 28.
- „An den Push-Dienst übergeben“ und „vom Gerät bestätigt“ nie als „zugestellt“, „gesehen“ oder „gelesen“ bezeichnen.
- Bestehendes erweitern statt daneben neu bauen.

## Backend

- Jede Abfrage auf Nutzerdaten filtert nach `owner=r.user`. Fremde Datensätze ergeben 404.
- Eingaben im Backend prüfen (Typ, Länge, Wertebereich), auch wenn das Formular es schon tut.
- Fälligkeit und Gültigkeit nur in `calendar.py` und `reminders.py` berechnen. Keine zweite Rechnung im Frontend.
- Neue Bereiche bekommen ein eigenes Modul und einen eigenen Pfad vor `api/<str:op>`. `action()` in `views.py` nicht weiter vergrößern.
- Neue Routen und Aktionen in `test_isolation.py` eintragen.
- Neue Routen sind privat. Öffentlich werden sie nur zusammen in `public_urls.py`, `Caddyfile.public` und `scripts/test_public_gateway.py`. Dateien, die eine Karte braucht, ebenfalls dort freigeben, Tabellen in `public_role.py`.
- Neue private Felder in `show()` nur im Zweig `private`.
- Keine Namen, Texte, Push-Adressen, Schlüssel oder Kartenlinks protokollieren.
- Migrationen nur ergänzend, mit `null=True` oder `db_default`, damit die vorige Version nach einem Rückweg weiter schreiben kann. Veröffentlichte Migrationen nicht mehr ändern.

## Frontend

- Je Bildschirm eine Komponente in `web/app/` mit eigenem Template. Gemeinsamer Zustand über das Token `APP`, `main.ts` dort nur als Typ importieren. Neue Elemente ohne eigene Box in `01-base.css` bei `display: contents` eintragen.
- Die Empfängerseite startet über `card.ts` und hängt nicht an `APP`. Was sie mitbenutzt (`greeting`, `symbols`, `designs`, `dates`), darf nichts aus der Verwaltung importieren. `build.mjs` prüft das.
- Zoneless: Asynchron geänderter Zustand gehört in ein Signal, sonst aktualisiert sich die Ansicht nicht.
- CSP ist `default-src 'self'`: keine Inline-Skripte, keine Inline-Styles in HTML-Dateien.
- Styles in `web/styles/`, Reihenfolge nach Dateinamen. Farben über die vorhandenen Variablen, hell und dunkel prüfen.
- Neue Icons in die Liste in `web/build.mjs` aufnehmen.
- Bedienelemente mindestens 44 Pixel hoch, sichtbarer Fokus, Beschriftung für Icon-Schaltflächen, `prefers-reduced-motion` beachten.
- In `sw.js` nur Felder ergänzen und alte Nutzlasten weiter verstehen.

## Texte

- Oberfläche und Doku auf Deutsch mit „du“, Code-Kommentare und Commits auf Englisch.
- Kurz und konkret, keine Ausrufezeichen, keine Werbesprache. Kartentexte behaupten keine gemeinsamen Erlebnisse.
- Sichtbarer Name ist „Sealday“. Technische Namen mit `presentcards` bleiben.

## Arbeitsweise

- Ein Branch pro Funktion, Pull Request nach `main`. Vorher `git fetch`, denn es wird auch parallel gearbeitet. Nur eigene Dateien committen.
- Committen und pushen nur auf Wunsch.
- Jede Erweiterung erfüllt die Pflichtteile am Ende von `ROADMAP.md`. Fehler bekommen einen Regressionstest.
- Tests nur mit erfundenen Personen und simuliertem Push. Echte Konten nicht anfassen.
- Offen berichten, was nicht getestet wurde. Simulierter Push ist kein Gerätetest.
