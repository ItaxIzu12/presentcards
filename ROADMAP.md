# Roadmap

Stand: 23.12.2026. Grundlage sind die Befunde (F1 bis F7, R1 bis R10) und die Zielarchitektur in [ARCHITEKTUR.md](ARCHITEKTUR.md).

Jede Stufe ist für sich nutzbar und wird einzeln freigegeben. Eine Stufe beginnt erst, wenn die vorige auf dem GEEKOM läuft und ihre Abnahme erfüllt ist. Innerhalb einer Stufe bekommt jede Funktion einen eigenen Branch und Pull Request.

## Überblick

| Stufe | Ergebnis | Migration | Status |
|---|---|---|---|
| 0 | Erinnerungen zuverlässig, belegte Fehler behoben | 0008 (PR 1) | erledigt |
| 1 | Nutzer verwalten ihr Konto selbst, Tests schützen das Frontend | keine erwartet | in Arbeit |
| 2 | Weitere Anlässe mit Erinnerung | 0009 und 0010, nur neue Tabellen | erledigt, abgenommen am 23.12.2026 |
| 3 | Persönlicher Kontext: Notizen, Vorlauf, Rückblick | 0011 und 0012 für den Vorlauf, 0025 und 0026 für Beziehung, Sprache und Anrede, nur ergänzend | in Arbeit |
| 4 | Eigener Bereich „Anlässe“ mit Karten, Unterschriften mehrerer Absender | 0013 und 0014 nur neue Spalten, 0015 und 0016 eine neue Tabelle, 0017 bis 0020 fünf Spalten | umgesetzt, noch nicht installiert |
| 5 | Bereit für Nutzer außerhalb des Bekanntenkreises | offen | nur nach Entscheidung |

## Stufe 0: Stabiler Stand

1. **PR 1 abschließen:** Durchsicht, Merge und Installation auf dem GEEKOM (22.12.2026, Stand `f58e3aa`) sind erledigt. Den Gerätetest nach `GERAETETEST.md` (R9) hat der Betreiber am 22.12.2026 als bestanden gemeldet und Stufe 1 freigegeben.
2. **F1 (erledigt, PR 3):** `/marble.svg` ist öffentlich freigegeben, der Gateway-Test prüft sie.
3. **F2 (erledigt, PR 1):** Der Server liefert die nächste Erinnerung, die eigene Rechnung im Frontend ist entfallen.
4. **F3 (erledigt, PR 1):** Der Worker nimmt für jede Erinnerung die aktuelle Zeit und erneuert den Heartbeat auch während langer Durchläufe.
5. **Doku angleichen (erledigt):** `DESIGN.md`, `ADMINISTRATION.md`, `PUBLIC-LOGIN.md` und `SECURITY.md` entsprechen dem Code. Private Serverdateien stehen in `.gitignore` (R8).

**Abnahme:** Regressionstest für F1, F2 und F3 (vorhanden). Eine Marmor-Karte sieht über die öffentliche Adresse aus wie in der Vorschau. Beide Handys bestehen den Gerätetest, auch nach dem Einschalten.

**Rückweg:** voriger Commit, neue Images. Migration 0008 bleibt bestehen.

## Stufe 1: Fundament

1. **Eigenes Konto (R2, umgesetzt):** Passwort ändern, Daten als JSON herunterladen, Konto mit allen Daten löschen. Löschen verlangt Passwort und Bestätigung. Administratorkonten bleiben geschützt.
2. **Browsertests (R6, umgesetzt):** Anmelden, Person anlegen, Karte öffnen, Erinnerungsbereich, eigenes Konto, Tastaturbedienung und automatische Prüfung auf Barrieren, mit Playwright und axe in `browser-tests/`.
3. **Limits hinter Funnel (R1, umgesetzt):** zählen je Besucher und bei Passwörtern zusätzlich je Konto. Der weitergereichten Adresse vertraut Caddy nur an Ports, die allein Tailscale auf demselben Rechner erreicht.
4. **Eigener Einstieg für die Karte (umgesetzt):** Empfänger laden `card.js` statt `app.js` und damit keinen Verwaltungscode mehr. Der Kartendienst liefert `app.js` nicht mehr aus.
5. **Abgleich der Motivzyklen (umgesetzt):** `scripts/check_designs.py` vergleicht in der CI Backend, Frontend und den ausgelieferten Stand.

**Abnahme:** Ein Testkonto kann sich vollständig exportieren und löschen, danach ist in keiner Tabelle eine Zeile davon übrig, ausgenommen anonyme Summen. Vorhandene Kartenlinks und Push-Abos funktionieren weiter.

## Stufe 2: Weitere Anlässe

Entwurf und Entscheidungen: [ANLAESSE.md](ANLAESSE.md).

1. **Datenmodell (umgesetzt):** `Occasion` für Hochzeitstag, Namenstag und eigene Anlässe.
2. **Oberfläche (umgesetzt):** Eingabe im bestehenden Personeneditor, Anzeige in Übersicht, Kalender, Suche und „Erinnerungen“. Kein neuer Hauptbereich.
3. **Erinnerungen (umgesetzt)** über `reminders.py` mit allen Regeln aus PR 1, nur an Geräte mit aktuellem Service Worker.
4. **Export, Löschung und Datenschutzhinweis (umgesetzt).**

**Abnahme:** Die vorhandenen Tests für Geburtstage bestehen unverändert. Neue Tests decken Schaltjahr, Sommerzeit, Zeitzonenwechsel, zwei Anlässe am selben Tag und die Trennung der Konten ab. Die öffentliche API kennt keine Anlässe. Der Betreiber hat am 23.12.2026 die Installation auf dem GEEKOM und den Gerätetest für Anlässe (Zeilen 19 bis 21 in `GERAETETEST.md`) als bestanden gemeldet.

**Rückweg:** Voriger Commit, neue Images. Die Tabellen aus 0009 und 0010 bleiben bestehen. Der vorige Stand kennt sie nicht, sendet Geburtstage wie bisher und kann Personen, Geräte und Konten löschen (geprobt mit `3394119`). Anlässe werden dort nicht angezeigt und nicht erinnert.

## Stufe 3: Persönlicher Kontext

Entwurf, Reihenfolge und Entscheidungen: [PERSOENLICHER-KONTEXT.md](PERSOENLICHER-KONTEXT.md).

1. **Notiz zur Person:** ein freies Feld, zum Beispiel für Geschenkideen. Vorher Datenschutzhinweis ergänzen und R3 (zweiter Faktor) entscheiden.
2. **Vorlauf (umgesetzt):** optionale Erinnerung einige Tage vorher, etwa um ein Geschenk zu besorgen. Standard ist aus.
3. **Rückblick** (umgesetzt am 27.12.2026): in welchen Jahren die Karte geteilt wurde, aus `CardEvent`.
4. **Beziehung, Sprache und Anrede (umgesetzt am 27.12.2026):** freiwillig je Person, dazu ein Filter, die Anlässe direkt bei der Person und ein Schutz vor doppelten Einträgen. Einzelheiten in [PERSOENLICHER-KONTEXT.md](PERSOENLICHER-KONTEXT.md).
5. **Import und Export von Personen (umgesetzt am 27.12.2026):** aus Kontakten, Kalendern und Tabellen, mit Vorschau und Auswahl, dazu Dateien für andere Programme. Keine Migration. Offen: Exporte echter iPhones und Android-Geräte sowie das Öffnen der Dateien in Kontakte-, Kalender- und Tabellenprogrammen.

**Abnahme:** Notizen tauchen in keiner öffentlichen Antwort, keiner Mitteilung, keinem Protokoll und keiner Statistik auf. Die Tests prüfen das ausdrücklich.

## Stufe 4: Karten für weitere Anlässe

Umgesetzt am 23.12.2026 auf Wunsch des Betreibers. Regeln, Aufbau und Rückweg: [ANLAESSE.md](ANLAESSE.md). Geburtstagskarten bleiben unverändert auf ihr Fenster begrenzt.

**Rückweg:** Voriger Commit, neue Images, die Spalten aus 0013 bleiben (geprobt mit `0e5d55f`). Der vorige Stand kennt keine Anlasskarten: Deren Links öffnen sich dort nicht. Er erinnert auch an einmalige Termine jedes Jahr und nimmt für Muttertag und Vatertag das zuletzt gespeicherte Datum.

**Empfänger:** Seit dem 24.12.2026 geht eine Anlasskarte an eine gespeicherte Person oder an einen eigenen Empfänger ohne Geburtstagseintrag, etwa eine Familie. Der vorige Stand (geprobt mit `cedef78`) zeigt Anlässe ohne Person nicht und erinnert nicht an sie, sie bleiben aber gespeichert.

**Feiertage:** Am 24.12.2026 neu geregelt: Weihnachten gilt am 25. und 26. Dezember, Neujahr ist Teil von „Silvester und Jahreswechsel“. Vorhandene Neujahrskarten und ihre Links bleiben ([ANLAESSE.md](ANLAESSE.md), Abschnitt „Übergang“).

**Kulturelle Feiertage:** Umgesetzt am 26.12.2026: Valentinstag, chinesisches Neujahr und „Meine Feiertage & Traditionen“. Offen: weitere Feiertage ([ANLAESSE.md](ANLAESSE.md), Abschnitt „Anlassregister“).

**Wiederholung:** Umgesetzt am 29.12.2026: alle paar Jahre, Wochentag im Monat, Abstand zu Ostern, Vorschau der Termine, keine doppelten Anlässe (Migration 0031, drei neue Spalten, [ANLAESSE.md](ANLAESSE.md), Abschnitt „Wiederholung“).

**Sprachen:** Am 28.12.2026 kamen Kartensprachen, Schriften, Namen und Zeitzonen für die ganze Welt dazu (Migration 0030, nur eine breitere Spalte). Offen vor einer Veröffentlichung: Prüfung aller Texte außer Deutsch und Englisch durch Muttersprachler ([ANLAESSE.md](ANLAESSE.md), Abschnitt „Sprachen“). Die Oberfläche der App bleibt vorerst deutsch.

**Bereiche nach der Anmeldung:** Am 01.01.2027 neu gestaltet: Übersicht, Kalender, Anlässe, Erinnerungen und „Mein Konto“ auf Milchglas, Navigation am Rechner waagerecht oben. Funktionen, Daten und Kartenlinks sind unverändert. Offen: Scrollen und Lesbarkeit auf einem echten iPhone.

**Startseite:** Umgesetzt am 29.12.2026: Vorstellung für Besucher, Karte zum Ausprobieren mit dem echten Umschlag, Fragen und Antworten, Einladungslink zum Einfügen. Die Probekarte wandert nach dem Anlegen des Kontos ins Formular. Am selben Tag neu gestaltet: farbige Papierbögen mit ausgestanztem Siegel, Probekarte direkt nach dem Auftakt, Auswahl der Anlässe, Umschlag zum Öffnen im ersten Bildschirm. Offen: Tippen mit der Bildschirmtastatur auf einem echten iPhone. Suchmaschinen bleiben ausgesperrt: Beide Webserver senden weiter `X-Robots-Tag: noindex, nofollow`. Vor dem Aufheben in `web/Caddyfile` nötig: Impressum und Datenschutz (Stufe 5), eine feste Adresse, dann auch `canonical`, `og:url` und ein Vorschaubild. Ohne feste Adresse lassen sich diese Angaben nicht richtig setzen.

**Abschluss-Audit:** Am 29.12.2026 vier Fehler behoben, darunter eine Überlastung durch wenige langsame Verbindungen (F9). Bewertung, offene Risiken und Handprüfungen: [ABSCHLUSS-AUDIT.md](ABSCHLUSS-AUDIT.md).

**Private Beta:** Umgesetzt am 29.12.2026: Rückmeldungen und Fehlerberichte, Einladungen durch freigeschaltete Konten, Freigaben je Konto, Summen vom Konto zur Karte (Migrationen 0032 und 0033, zwei neue Tabellen). Keine Preise und keine Zahlungen. Ablauf, möglicher Mehrwert und offene Rechtsfragen: [BETA.md](BETA.md).

**Karte beim Empfänger:** Umgesetzt am 27.12.2026: Schriften und Papier laden, bevor der Umschlag aufgeht, ein Hinweis steht schon vor dem Start der Seite, nach einem Abbruch der Verbindung gibt es einen neuen Versuch. Dazu der Rückblick auf geteilte Karten. Ein Öffnungsstatus für Absender bleibt bewusst draußen ([PERSOENLICHER-KONTEXT.md](PERSOENLICHER-KONTEXT.md)).

**Gratulationslogik:** Umgesetzt am 27.12.2026: „ihr“ und „wir“ auch bei Geburtstagen, Vorlagen nach Beziehung und Stil, Namen im Zweifel als eine Person ([ANLAESSE.md](ANLAESSE.md)).

**Eigene Erinnerungen:** Umgesetzt am 27.12.2026: Uhrzeit und stiller Tag je Person und persönlichem Anlass, Vorlauf auch für Anlässe ([ERINNERUNGEN.md](ERINNERUNGEN.md)).

**Gestaltung der Karten:** Umgesetzt am 30.12.2026: gemeinsame Maße und Schriften für alle Karten, gerade Kanten, zehn weitere Motive und der Wechsel mit 15 Motiven (`all3`). Einzelheiten in [DESIGN.md](DESIGN.md). Nach einem Rückweg kennt der vorige Stand die neuen Motive nicht und zeigt solche Karten ohne Zeichnung, bis das Motiv geändert oder der neue Stand wieder installiert ist. Am selben Tag kam die Bewegung dazu: Fische schwimmen, Raketen steigen, Gläser füllen sich, jede Karte in Ruhe und mit festem Ende (Abschnitt „Öffnen“ in DESIGN.md).

**Absender:** Umgesetzt am 24.12.2026: bis zu sechs Absender je Karte, drei Handschriften oder selbst gezeichnet. Gemeinsames Unterschreiben über Einladungslinks ist vorbereitet, aber nicht umgesetzt ([ARCHITEKTUR.md](ARCHITEKTUR.md), Abschnitt 9). Nach einem Rückweg zeigt der vorige Stand nur die Namen. Gezeichnete Unterschriften abgelaufener Karten löscht erst wieder der neue Stand.

## Stufe 5: Größerer Nutzerkreis

Impressum und Datenschutzerklärung ausfüllen und rechtlich prüfen lassen, zweiter Faktor (R3), festgelegte Imageversionen (R7), Überwachung von außen und ein ausfallsicherer Standort (R10). Die Überwachung von Worker und Backup auf dem Server ist umgesetzt ([BETRIEB.md](BETRIEB.md)). Die eigene Datenbankrolle (R4) und Karten unter eigener Domain ([EIGENE-DOMAIN.md](EIGENE-DOMAIN.md)) sind vorbereitet, auf dem Server aber noch nicht eingeschaltet. Vor diesem Schritt keine offene Registrierung.

## Offene Entscheidungen

| Frage | Nötig vor | Empfehlung |
|---|---|---|
| Darf für Jubiläen ein Jahr gespeichert werden? | Stufe 2 | entschieden am 23.12.2026: nur bei einmaligen Anlässen, für jährliche weiterhin nicht |
| Zweiter Faktor vor privaten Notizen? | Stufe 3 | entschieden am 23.12.2026: ja, freiwillig je Konto |
| Karten für andere Anlässe? | Stufe 4 | entschieden am 23.12.2026: ja, umgesetzt |

## Pflichtteile jeder Erweiterung

Diese Liste gehört ausgefüllt in die Beschreibung des Pull Requests:

- [ ] Bestandsanalyse: Was gibt es schon, was wird erweitert statt neu gebaut?
- [ ] Betroffene Verträge aus ARCHITEKTUR.md
- [ ] Migration mit Rückweg, oder „keine“
- [ ] Validierung im Backend und Eigentümerprüfung
- [ ] Oberfläche bei 320, 390, 768 und 1440 Pixeln, hell und dunkel
- [ ] Lade-, Fehler- und Leerzustand
- [ ] Tastatur, Fokus, Beschriftungen, reduzierte Bewegung
- [ ] Regressionstests, auch für die öffentliche API
- [ ] Doku und, bei neuen Daten, `datenschutz.html`
- [ ] Ausgeführte Befehle mit Ergebnis
- [ ] Was nicht getestet wurde und bekannte Grenzen
