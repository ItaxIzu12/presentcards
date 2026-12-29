# Sealday

Sealday erinnert an die Geburtstage der Menschen, die dir wichtig sind, und macht aus dem Glückwunsch eine Karte im Umschlag, die der Empfänger am Geburtstag ohne Anmeldung öffnet. Für Heiligabend, Weihnachten, Silvester und den Jahreswechsel, Hochzeiten, Hochzeitstage, Muttertag, Vatertag und eigene Anlässe gibt es einen eigenen Bereich mit eigenen Karten, Texten und Erinnerungen, auf Deutsch und Englisch. Karten lassen sich von mehreren Absendern unterschreiben, in Handschrift oder selbst gezeichnet. Auf Wunsch kommt eine zusätzliche Erinnerung einige Tage vor dem Geburtstag. Verwaltung und Geburtstagsliste sind privat, nur die Kartenlinks sind öffentlich.

Das Repository heißt aus historischen Gründen noch `presentcards`, ebenso Compose-Projekt, Images und Skripte. Sichtbar für Nutzer ist nur der Name Sealday.

Stand: private Testphase mit eingeladenen Testern. Konten gibt es nur über Einladungslinks, von Administratoren oder einzeln freigeschalteten Konten, ein offenes Registrierungsformular gibt es nicht. Besucher ohne Konto sehen eine Startseite mit einer Karte zum Ausprobieren.

## Aufbau

- **Frontend** in `web/`: Angular 21 ohne Zone.js, Signals, eigener Build mit `ngc` und esbuild. `web/main.ts` ist die Wurzelkomponente mit Kontostand, API, Navigation und Meldungen. Jeder Bildschirm ist eine eigene Komponente in `web/app/` (Startseite, Anmeldung, Übersicht und Kalender, Editor, Textvorlagen, Erinnerungen, Mein Konto, Karte, Meldung) und erreicht den gemeinsamen Zustand über das Token `APP`. Die Empfängerkarte ist eine eigene Seite mit eigenem Einstieg (`web/card.ts`) und lädt keinen Code der Verwaltung. Reine Hilfsfunktionen für Datum und Designs liegen in `web/app/dates.ts` und `web/app/designs.ts`. Die Styles liegen nach Bereichen getrennt in `web/styles/` und werden beim Build in Dateinamen-Reihenfolge zu einer `style.css` zusammengefügt. Schriften und Icons kommen lokal mit, nichts lädt von fremden Servern.
- **API** in `api/`: Django 5.2 mit JSON-API, PostgreSQL 17.
- **Worker**: prüft alle 30 Sekunden fällige Erinnerungen, reserviert jede atomar, verschickt Web Push mit Wiederholungen und holt nach Ausfällen nach. Planung und Status liegen in `api/cards/reminders.py`, Einzelheiten in [ERINNERUNGEN.md](ERINNERUNGEN.md).
- **Caddy** liefert Frontend und API aus, mit strenger Content-Security-Policy.
- **Öffentlicher Kartendienst** (optional, Profil `public-cards`): eigener Caddy und eigene API, die nur Karten ausliefern. Siehe [PUBLIC-CARDS.md](PUBLIC-CARDS.md).

Bestand, Befunde und Zielbild stehen in [ARCHITEKTUR.md](ARCHITEKTUR.md), die nächsten Schritte in [ROADMAP.md](ROADMAP.md), die Entwicklungsregeln in [CLAUDE.md](CLAUDE.md).

## Betrieb auf dem Heimserver

Die laufende Installation steht auf einem Mini-PC im Tailscale-Netz. Anmeldung und Verwaltung sind nur dort erreichbar, solange der öffentliche Login ([PUBLIC-LOGIN.md](PUBLIC-LOGIN.md)) nicht eingeschaltet ist. Kartenlinks laufen über Tailscale Funnel.

- Einrichtung über Tailscale: [TAILSCALE-HOSTING-ANLEITUNG.md](TAILSCALE-HOSTING-ANLEITUNG.md)
- Öffentliche Kartenlinks: [PUBLIC-CARDS.md](PUBLIC-CARDS.md)
- Karten unter eigener Domain (vorbereitet): [EIGENE-DOMAIN.md](EIGENE-DOMAIN.md)
- Konten, Einladungen und Statistik: [ADMINISTRATION.md](ADMINISTRATION.md)
- Reife, offene Risiken und Handprüfungen: [ABSCHLUSS-AUDIT.md](ABSCHLUSS-AUDIT.md)
- Private Beta, kostenloser Kern und offene Geschäftsfragen: [BETA.md](BETA.md)
- Tägliche verschlüsselte Sicherung und Wiederherstellung: [BACKUP.md](BACKUP.md)
- Überwachung, Updates und Notfälle: [BETRIEB.md](BETRIEB.md)
- Branches vor dem Update ausprobieren: [TESTUMGEBUNG.md](TESTUMGEBUNG.md)
- Stand der Betriebsreife und offene Risiken: [PRODUCTION-READINESS.md](PRODUCTION-READINESS.md)
- Sicherheitsmodell und Grenzen: [SECURITY.md](SECURITY.md)

Neuinstallation mit eigener Domain statt Tailscale:

```bash
sh setup.sh cards.example.org mail@example.org
```

Das Skript erzeugt die `.env` mit Datenbankpasswörtern, Signaturschlüssel und VAPID-Schlüsseln, startet alle Dienste und fragt nach dem ersten Konto. Die Kontaktadresse geht als technischer Kontakt an die Push-Dienste. Die `.env` nie committen.

Updates: erst sichern, dann bauen.

```bash
sudo systemctl start sealday-backup.service && git pull --ff-only origin main && docker compose build --pull && docker compose pull db && docker compose up -d
```

`--pull` holt die Basisimages neu. Ohne das kommen deren Sicherheitskorrekturen nie an. Der letzte Schritt startet auch die Datenbank kurz neu.

Migrationen laufen beim Start automatisch im Dienst `migrate`. Ein Wechsel des Signaturschlüssels entwertet alle Kartenlinks und Sitzungen.

## Tests

Bei jedem Push auf `main` und bei Pull Requests laufen auf GitHub:

- `scripts/check_wishes.py` prüft die Kartentexte: Länge, keine Ausrufezeichen, keine Floskeln, wenige Anfänge mit „Ich wünsche“
- `web/check-notices.mjs` vergleicht bei jedem Build die Vorschau der Benachrichtigung (`web/app/notice.ts`) mit dem, was `sw.js` anzeigt.
- `web/check-files.mjs` prüft bei jedem Build das Lesen und Schreiben von Kontakt-, Kalender- und Tabellendateien.
- `web/check-texts.mjs` prüft bei jedem Build, dass Standardtexte und Vorlagen in allen Kombinationen aus Anlass, Sprache, Anrede und Absender stimmen.
- ShellCheck für alle Skripte
- Frontend-Build und `scripts/test_service_worker.mjs` für die Logik der `sw.js`
- `test.sh`: Backend-Tests mit einer Wegwerf-Datenbank, Caddy-Konfiguration und der öffentliche Kartendienst samt Pfadsperren
- `browser-tests/`: Anmelden, Personen, weitere Anlässe, Karte, Erinnerungen, „Mein Konto“, Bedienung per Tastatur und Barrieren (axe, WCAG 2.2 AA) in Chromium und WebKit
- `scripts/test_operations.sh`: Health-Checks, Überwachung, Sicherung und Wiederherstellung mit der echten `compose.yaml`
- `scripts/scan_images.sh` (nur von Hand): bekannte Schwachstellen in Paketen und Images
- `scripts/test_staging.sh`: Testumgebung startet und bleibt von der echten Installation getrennt

Lokal:

```bash
sh test.sh
```

```bash
sh scripts/test_operations.sh
```

Browsertests einmalig einrichten:

```bash
cd browser-tests && npm ci && npx playwright install chromium-headless-shell webkit
```

Danach im Projektordner:

```bash
sh browser-tests/run.sh
```

Das Skript startet eine Wegwerf-Installation mit erfundenen Personen auf den lokalen Ports 18443 und 18444 und entfernt sie wieder. Push ist simuliert. Playwright und axe liegen in einem eigenen Ordner und kommen in kein Image. WebKit ist die Technik hinter Safari, ersetzt aber keinen Test auf einem iPhone.

## Verhalten

- Gespeichert werden Name, Tag und Monat, nie ein Geburtsjahr. Der 29. Februar fällt in normalen Jahren auf den 28.
- Eine Karte ist am Geburtstag von 00:00 bis 00:01 Uhr des Folgetags gültig, jeweils in der Zeitzone der Person. Jedes Jahr hat einen eigenen Link.
- Persönliche Überschrift und Nachricht werden nach dem Geburtstag gelöscht. Leere Felder zeigen den Standardgruß.
- Textvorlagen für Geburtstage in `web/wishes.ts`, geordnet nach Beziehung und Situation, für Anlässe je Art, Sprache, Anrede („du“, „ihr“, „Sie“) und Zahl der Absender („ich“, „wir“) in `web/occasion-texts*.ts`, zusammen 1149 Texte. Geburtstagstexte für „ihr“ und „wir“ stehen in `web/birthday-texts.ts`, für weitere Sprachen in `web/birthday-texts-world.ts`. Vorlagen behaupten keine gemeinsamen Erlebnisse, weil mehrere Absender denselben Text verwenden können.
- Die Übersicht beginnt mit dem, was heute ansteht, sonst mit dem nächsten Tag. Karten von heute lassen sich direkt teilen. Darunter stehen Geburtstage und Anlässe in einer Liste nach Datum, mit dem Hinweis, ob ein eigener Text steht. Mehrere Karten zum selben Anlass sind dort eine Zeile.
- Persönliche Anlässe wiederholen sich jedes Jahr, alle paar Jahre oder gar nicht. Eigene Anlässe gehen auch nach Regel, etwa „dritter Samstag im Juli“ oder „Pfingstmontag“. Der Editor zeigt vor dem Speichern Tag, Kartenfenster und Erinnerung.
- Erinnerungen kommen zu einer Uhrzeit je Gerät. Freiwillig bekommen einzelne Personen und persönliche Anlässe eine eigene Uhrzeit, keine Erinnerung oder einen Hinweis 3, 7 oder 14 Tage vorher.
- Die App ist deutsch, die Karte hat eine eigene Sprache: Geburtstagskarten auf Deutsch, Englisch, Französisch, Spanisch, Italienisch, Chinesisch (vereinfacht und traditionell), Japanisch und Koreanisch, Anlasskarten je nach Anlass. Alle außer Deutsch und Englisch **müssen vor einer Veröffentlichung noch von Muttersprachlern geprüft werden** ([ANLAESSE.md](ANLAESSE.md), Abschnitt „Sprachen“).
- Zu einer Person genügen Name und Geburtstag. Freiwillig sind Beziehung (auch mit eigener Bezeichnung), Sprache, Anrede („du“, „ihr“, „Sie“) und ob eine Person oder mehrere schreiben. Die Beziehung filtert die Liste und zeigt nur passende Vorlagen, alle bleiben mit einem Klick erreichbar. Sprache und Anrede gelten für die Geburtstagskarte und als Vorauswahl für neue Anlässe. Dieselbe Person mit demselben Geburtstag lässt sich nicht zweimal anlegen.
- Geburtstage lassen sich aus Kontakten (VCF), Kalendern (ICS), Tabellen (CSV) und dem eigenen Export übernehmen. Der Browser liest die Datei, gespeichert wird nur, wen man auswählt. Geburtsjahre, Telefonnummern und Adressen bleiben außen vor. Vorhandene Einträge ändert ein Import nie. Direkt auf das Adressbuch greift Sealday nicht zu: Die Contact Picker API kennt keine Geburtstage und fehlt in Safari.
- Erinnerungen kommen zur gewählten Stunde in der Gerätezone. Im kombinierten Modus folgt eine zweite um 8 Uhr am Ort der Person. Ob Mitteilungen den Namen zeigen, ist einstellbar.
- Ist das Gerät aus oder offline, soll der Push-Dienst eine Erinnerung bis zum Kartenablauf aufbewahren. Fehlgeschlagene Versuche werden bis zu sechsmal wiederholt. Eine neue Uhrzeit gilt für noch nicht versendete Erinnerungen; schon übergebene lassen sich mit „Heute erneut erinnern“ neu planen. Der Bereich Erinnerungen zeigt für heute, wann Sealday übergeben hat und ob das Gerät den Empfang bestätigt hat. Eine Zustellgarantie gibt Web Push nicht, siehe [ERINNERUNGEN.md](ERINNERUNGEN.md). Die Prüfliste für echte Geräte steht in [GERAETETEST.md](GERAETETEST.md).
- Unter „Mein Konto“ ändert jeder sein Passwort, lädt seine Geburtstage als VCF, ICS oder CSV und alle Daten als JSON herunter oder löscht sein Konto mit allen Daten. Administratorkonten lassen sich nicht löschen.
- Für die Testphase zählt Sealday an den Push-Dienst übergebene Erinnerungen sowie geteilte und geöffnete Karten, je Karte und Jahr einmal, ohne Empfängerdaten.
- Datenschutzerklärung und Impressum: `web/public/datenschutz.html` und `web/public/impressum.html`. Vor einem öffentlichen Start die markierten Platzhalter ausfüllen.
