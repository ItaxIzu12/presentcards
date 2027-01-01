# Architektur: Bestand und Ziel

Stand: 22.12.2026, geprüft am Code von `9fbd04a`. Die Angaben zu Erinnerungen und zu F1 bis F3 sind nach dem Merge von [PR 1](https://github.com/ItaxIzu12/presentcards/pull/1) auf den Stand von `main` (`afaed19`) gebracht. Die Reihenfolge der Umsetzung steht in [ROADMAP.md](ROADMAP.md), die Entwicklungsregeln in [CLAUDE.md](CLAUDE.md).

## Produktrahmen

Sealday hilft Menschen, persönliche Beziehungen zu pflegen: an besondere Anlässe denken und Wertschätzung persönlich ausdrücken. Heute deckt es Geburtstage und andere Anlässe ab, beide mit eigenen Karten.

Sealday ist kein soziales Netzwerk, kein Messenger, kein CRM und kein allgemeiner Kalender. Daraus folgt für jede Erweiterung:

- Es gibt keine Profile, Kontaktanfragen oder Feeds zwischen Konten.
- Sealday verschickt keine Nachrichten an Empfänger. Der Absender teilt den Link selbst.
- Es gibt keine Bewertung von Beziehungen, keine Pipelines und keine Serien.
- Es gibt keine beliebigen Termine und keine Aufgabenlisten.

## Bestand

### Dienste

| Dienst | Aufgabe | Erreichbar |
|---|---|---|
| `web` | Caddy mit statischem Frontend, leitet `/api/*` an `api` | privat, optional öffentlich per Funnel mit Anmeldung |
| `api` | Django 5.2 mit gunicorn (2 Prozesse), `settings.py` | nur über `web` |
| `worker` | Endlosschleife alle 30 s: Erinnerungen, Bereinigung | gar nicht |
| `public-web`, `public-api` | Empfängerkarten, Profil `public-cards`, `public_settings.py` ohne Sitzung und Anmeldung | öffentlich, Port 8443 |
| `migrate` | Migrationen beim Start | gar nicht |
| `db` | PostgreSQL 17 | nur intern |

Die private Serverkonfiguration (`compose.override.yaml`, `.private/`) liegt nur auf dem GEEKOM und ist nicht im Repository.

### Backend (`api/`)

| Modul | Inhalt |
|---|---|
| `cards/calendar.py` | Geburtstagsfenster, Schaltjahr, Kartenlink-Signatur, Motivzyklen |
| `cards/reminders.py` | Fälligkeit und Lebenszyklus der Erinnerungen, genutzt von Worker und API |
| `cards/celebrations.py`, `cards/lunar.py` | Register aller Anlassarten und geprüfte Daten des chinesischen Kalenders |
| `cards/views.py` | Zustand, Karten, Personen, Geräte, Push. `action()` verteilt fast alle POST-Aktionen |
| `cards/accounts.py` | Kontenverwaltung für Superuser, Einladungen |
| `cards/own_account.py` | eigenes Passwort ändern, eigene Daten exportieren, eigenes Konto löschen |
| `cards/statistics.py` | Zähler, Zustelldiagnose |
| `cards/occasions.py` | Arten von Anlässen, ihre Karten, anlegen, ändern, löschen, Link erneuern |
| `cards/early.py` | zusätzliche Erinnerung einige Tage vor dem Geburtstag oder einem persönlichen Anlass |
| `cards/choices.py` | eigene Uhrzeit oder stiller Tag je Person und je persönlichem Anlass |
| `cards/zones.py` | Zeitzonen nach IANA, ältere Namen aus Browsern werden übersetzt |
| `cards/relations.py` | freiwillige Angaben zur Person: Beziehung, Sprache, Anrede. Verhindert doppelte Einträge |
| `cards/people_import.py` | mehrere neue Personen auf einmal: `POST /api/people/import`, höchstens 100 je Anfrage, alle oder keine. Ändert nie vorhandene Einträge und lehnt unbekannte Felder ab, auch ein Geburtsjahr |
| `cards/features.py` | Freigaben je Konto. Einzige Stelle, die entscheidet, wer eine nicht allgemeine Funktion nutzen darf. Kennt keine Preise |
| `cards/invites.py` | Einladungen von Administratoren und freigeschalteten Konten |
| `cards/feedback.py` | Rückmeldungen an den Betreiber, nur von Hand gesendet |
| `cards/limit.py` | Anfragelimits pro IP und Minute in PostgreSQL |
| `cards/public_urls.py` | die drei öffentlichen Routen: `csrf`, `card`, `card-interest` |
| `db_tuning` | PostgreSQL-Indizes, getrennt von den Modellmigrationen |

### Datenmodell

| Tabelle | Zweck | Personenbezug |
|---|---|---|
| `Person` | Name, Tag, Monat, Zeitzone, Motiv, Gruß, Sprache, Anrede und Absenderform der Geburtstagskarte, `salt` | ja, gehört genau einem Konto |
| `Relation` | Beziehung zur Person: Art und bei eigenen die Bezeichnung. Keine Zeile heißt: keine Angabe | ja, gehört zur Person, nie öffentlich |
| `Device` | Push-Abo mit Uhrzeit, Zeitzone, Modus | ja |
| `Notice` | eine Erinnerung je Gerät, Person, Jahr und Art | indirekt |
| `Occasion` | Anlass mit seiner Karte: Art, Bezeichnung, Datum, Motiv, Sprache, Texte. Für eine Person oder für einen eigenen Empfänger mit Name und Zeitzone | ja, gehört zur Person oder zum Konto |
| `OccasionNotice` | wie `Notice`, für einen persönlichen Anlass | indirekt |
| `Release` | eine Freigabe für ein Konto (`features.py`) | direkt |
| `Feedback` | Rückmeldung: Art, Text, freiwillige technische Angaben, erledigt am | direkt, vom Nutzer selbst geschrieben |
| `HiddenHoliday` | ein Feiertag, den ein Konto nicht vorgeschlagen haben will (`traditions.py`) | direkt |
| `HolidayNotice` | wie `Notice`, eine je Gerät, Feiertag und Jahr für alle Karten (`holidays.py`) | indirekt |
| `EarlyReminder` | wie viele Tage vor dem Geburtstag zusätzlich erinnert wird. Keine Zeile heißt: gar nicht | ja, gehört zur Person |
| `OccasionLead`, `LeadNotice` | dasselbe für persönliche Anlässe und der Versand dazu | ja, gehört zum Anlass |
| `ReminderChoice` | eigene Stunde oder stiller Tag. Keine Zeile heißt: wie auf dem Gerät eingestellt | ja, gehört zur Person oder zum Anlass |
| `EarlyNotice` | wie `Notice`, für diese zusätzliche Erinnerung | indirekt |
| `CardEvent` | geteilt (auch für den Rückblick), geöffnet, Interesse: einmal je Karte und Jahr | nur Bezug zur Person des Absenders |
| `Invite` | Einladung, nur als SHA-256-Digest | nein |
| `ThemeTotal`, `StatisticsOwner`, `WorkerState`, `Bucket` | Zähler, Rechte, Heartbeat, Limits | nein bzw. pseudonym |

### Frontend (`web/`)

- Angular 21 ohne Zone.js, eigener Build mit `ngc` und esbuild. Eine Seite, kein Router.
- `main.ts` hält den gemeinsamen Zustand, `app/` je Bildschirm eine Komponente. Sie erreichen die Wurzel über das Token `APP`.
- Zwei Seiten mit eigenem Einstieg: `index.html` lädt `app.js` (`main.ts`), `card.html` lädt `card.js` (`card.ts`, Wurzel `PublicCard`). `build.mjs` bricht ab, wenn Module der Verwaltung in `card.js` landen. Beide teilen sich `style.css`.
- Öffnet jemand `/#c/` auf der Adresse der App, leitet `theme.js` vor dem Start auf `card.html` um.
- `app/people-files.ts` liest Kontakte (VCF), Kalender (ICS), Tabellen (CSV) und den eigenen JSON-Export und schreibt VCF, ICS und CSV. Alles im Browser: Die Datei geht nie an den Server, nur ausgewählte Personen. `check-files.mjs` prüft das bei jedem Build mit Beispielen und auf dem Hin- und Rückweg.
- Der Service Worker behandelt nur Push. Es gibt keinen Offline-Modus und keinen Cache.

## Verträge, die nicht brechen dürfen

Diese Werte stecken in verschickten Links, installierten Apps oder gespeicherten Daten. Eine Änderung ist erst sichtbar, wenn sie bei Nutzern schon Schaden angerichtet hat.

| Vertrag | Wo | Was bei Änderung passiert |
|---|---|---|
| `SECRET_KEY` | `.env` | alle Kartenlinks und Sitzungen ungültig |
| Signatur `birthday` über `pk:salt:jahr`, Format `pk.jahr.hmac` | `calendar.token` | alle Kartenlinks ungültig |
| URL `/#c/<token>` und `/#person/<id>` | `theme.js`, `public-card.ts`, `main.ts`, `sw.js` | geteilte Links und Mitteilungen führen ins Leere |
| Adressen der Startseite (`#demo`, `#anmelden`, `#einladung` …) und `/#invite/<code>` | `main.ts`, `theme.js`, `index.html` | Links der Startseite und verschickte Einladungen führen ins Leere |
| VAPID-Schlüsselpaar | `.env` | alle Push-Abos ungültig |
| Reihenfolge in `CYCLES` | `calendar.py`, gespiegelt in `designs.ts` | Karten wechseln rückwirkend ihr Motiv. Neue Editionen als neuer Zyklus. `scripts/check_designs.py` hält den ausgelieferten Stand fest |
| Motiv-IDs | beide Seiten, CSS | gespeicherte Karten ohne Gestaltung |
| Push-Nutzlast mit `id` | `worker.py`, `sw.js` | alte Service Worker zeigen falsche Mitteilungen. Nur Felder ergänzen. Neue Arten von Mitteilungen nur an Geräte, die eine passende Version melden (`keys["sw"]`) |
| Signaturzwecke `push-receipt`, `push-receipt-occasion`, `push-receipt-early` und `push-receipt-lead` | `reminders.receipt` | Empfangsbestätigungen gehen verloren oder treffen die falsche Tabelle |
| App-Label `cards`, Volume `database`, Compose-Projektname | Django, Compose | Tabellen oder Datenbestand werden nicht mehr gefunden |

`salt` wird bewusst neu gesetzt, wenn Name, Datum oder Zeitzone sich ändern oder jemand den Link erneuert.

## Befunde

### Belegte Fehler

| # | Befund | Beleg | Stand |
|---|---|---|---|
| F1 | `/marble.svg` fehlte in der Freigabeliste von `Caddyfile.public` | Abruf über die öffentliche Konfiguration lieferte 404 | **Behoben** in [PR 3](https://github.com/ItaxIzu12/presentcards/pull/3). Der Gateway-Test prüft die Datei |
| F2 | „Nächste Erinnerung“ wurde im Frontend eigens berechnet und wich vom Worker ab | Person in Shanghai, Gerät in Berlin: Anzeige rechnete mit 13.02., der Worker sendete am 14.02. | **Behoben** in [PR 1](https://github.com/ItaxIzu12/presentcards/pull/1). Der Server liefert sie (`reminders.upcoming`), Test `test_next_reminder_uses_the_worker_rules` |
| F3 | Der Worker nutzte für einen ganzen Durchlauf die Startzeit | Probe mit 20 Zeitüberschreitungen zu je 10 s: 8 Reservierungen waren beim Vergeben schon abgelaufen, dazu ein falscher Worker-Ausfall | **Behoben** in [PR 1](https://github.com/ItaxIzu12/presentcards/pull/1), Test `test_slow_push_service_does_not_age_leases_retries_or_heartbeat` |
| F4 | Eine Sicherung von vor einem Update ließ sich nicht brauchbar zurückspielen | nachgestellt mit 0007 auf 0008: Skript meldet Erfolg, Migration scheitert | **Behoben** in `restore-backup.sh`, Test in `scripts/test_operations.sh` |
| F5 | Die Probe-Wiederherstellung ließ entschlüsselte Daten in einem Docker-Volume zurück | nachgestellt: ein Volume mehr je Lauf | **Behoben**, die Probe läuft im Arbeitsspeicher. Alte Reste siehe [PRODUCTION-READINESS.md](PRODUCTION-READINESS.md) |
| F6 | Serverfehler der API standen in keinem Protokoll | Fehler 500 ohne Ausgabe | **Behoben** mit `cards/logs.py` |
| F7 | Container-Protokolle ohne Größengrenze | `compose.yaml` ohne Angabe | **Behoben**, 30 MB je Dienst |

Behoben heißt: im Code auf `main`. Auf dem GEEKOM läuft seit dem 23.12.2026 ein Stand mit Anlässen (PR 17), der genaue Commit ist nicht festgehalten. Weitere behobene Fehler beim Versand stehen in `ERINNERUNGEN.md`.

### Risiken

| # | Risiko | Einordnung |
|---|---|---|
| R1 | Hinter Tailscale Funnel teilten sich alle Besucher eine IP. 120 Anfragen und 5 Anmeldungen pro Minute galten für alle zusammen | **Behoben** in `cards/limit.py` und `Caddyfile.public`. Für die Anmeldeseite muss auf dem Server einmal `scripts/enable-visitor-limits.sh` laufen |
| R2 | Nutzer konnten ihr Passwort nicht selbst ändern, ihr Konto nicht löschen und ihre Daten nicht exportieren | **Behoben** mit `cards/own_account.py` und dem Bereich „Mein Konto“. `test_deleting_leaves_no_row_in_any_table` vergleicht alle Tabellen |
| R3 | Kein zweiter Faktor, obwohl die Anmeldung öffentlich erreichbar sein kann | wird mit privaten Notizen wichtiger |
| R4 | `public-api` nutzte dieselbe Datenbankrolle wie die Verwaltung | **Behoben** mit der Rolle `cards_public`, Rechte in `cards/public_role.py`. Bestehende Installationen brauchen einmal `scripts/enable-public-db-role.sh`. Den `SECRET_KEY` kennt der Dienst weiter, er prüft damit die Links |
| R5 | Der Push-Versand läuft nacheinander mit 10 s Zeitlimit | reicht für den aktuellen Umfang. Bei vielen gleichzeitigen Erinnerungen und langsamem Push-Dienst kommen die hinteren später |
| R6 | Für die Oberfläche gab es keine automatischen Tests, nur Typprüfung und Build | **Behoben** mit `browser-tests/` (Chromium und WebKit, echtes Backend, simulierter Push). Nicht abgedeckt: Installation als App, echter Push, Screenreader |
| R7 | Basisimages und Angular sind nur auf Haupt- bzw. Nebenversion festgelegt | Images ändern sich zwischen zwei Builds; `package-lock.json` hält die npm-Pakete fest. Seit 26.12.2026 holen die Update-Befehle sie mit `--pull` neu, `scripts/scan_images.sh` prüft sie von Hand |
| R8 | `compose.override.yaml` und `.private/` standen nur in `.git/info/exclude` des Servers | **Behoben:** beide stehen in `.gitignore` |
| R9 | Echte Zustellung auf iPhone und Android ist nur von Hand prüfbar | Der Betreiber hat den Gerätetest am 22.12.2026 als bestanden gemeldet. Einzelergebnisse der 18 Abläufe in `GERAETETEST.md` fehlen |
| R10 | Ein Heimserver ohne Ersatz: SSD, Strom und Internet sind einzelne Ausfallpunkte. Fällt er ganz aus, meldet das niemand | Folgen und Abhilfe in [BETRIEB.md](BETRIEB.md) |

### Doppelte und überholte Teile

| Teil | Zustand | Umgang |
|---|---|---|
| Wortlaut der Benachrichtigung in `sw.js` und `notice.ts` | doppelt | Ein Service Worker kann keine Module der Seite nutzen. `web/check-notices.mjs` vergleicht beide bei jedem Build |
| Motivzyklen in `calendar.py` und `designs.ts` | doppelt | `scripts/check_designs.py` vergleicht sie in der CI, keine Zusammenlegung nötig |
| `worker.due()` | nur noch von Tests benutzt | Tests auf `plan()` umstellen, Funktion entfernen |
| `action()` in `views.py` | ein Verteiler für sehr verschiedene Aufgaben | nicht weiter wachsen lassen, neue Bereiche in eigene Module |
| Registrierung und Push-Test mit eigenem `fetch` | umgehen `app.api()` | beim nächsten Eingriff zusammenführen |
| `style.css` mit rund 70 KB (unkomprimiert) auch für Empfänger | enthält die Gestaltung der Verwaltung, keine Daten | erst trennen, wenn die Ladezeit stört |
| CSS-Klassen `sheet-note`, `stars` | ohne Treffer in Templates und Code | nach Sichtprüfung entfernen |

## Zielarchitektur

Der modulare Monolith bleibt: eine Django-Anwendung, eine Datenbank, ein Worker, ein Angular-Frontend. Die Last und die Teamgröße rechtfertigen keine weiteren Dienste, keine Warteschlange und kein anderes Framework.

```text
Absender ──► web ──► api ──┐
                           ├──► Fachmodule in cards/ ──► PostgreSQL
Worker ────────────────────┤
                           │
Empfänger ─► public-web ─► public-api   (nur gültige Karten, eigene Freigabeliste)
```

### 1. Person bleibt der Anker

`Person` steht schon heute für die Beziehung. Es kommt keine zweite Kontakttabelle dazu. `Relation` ist nur eine private Angabe zu einer Person und liegt für sich, weil der öffentliche Kartendienst jede Spalte von `Person` lesen darf. Der Geburtstag bleibt in `Person`, damit Links, Erinnerungen und Backups unverändert funktionieren.

### 2. Weitere Anlässe als eigene Tabelle

Umgesetzt. Einzelheiten stehen in [ANLAESSE.md](ANLAESSE.md).

```text
Occasion
  person   → Person (löscht mit), oder leer. Dann stattdessen:
  account  → Konto (löscht mit), own_zone und recipient
  kind     siehe KINDS in occasions.py
  label    nur bei custom und milestone, höchstens 60 Zeichen, nie öffentlich
  day, month
  year     nur bei einmaligen Anlässen
  rule     statt des Tages: Wochentag im Monat oder Abstand zu Ostern
  every    Jahre bis zum nächsten Mal, 1 heißt jedes Jahr. Dann ist since leer
  since    Jahr des nächsten Mals, von dem aus gezählt wird
  region   nur beim Vatertag
  recipient, theme, language, plural, formal, we, headline, message, closing, signature, message_until, salt
```

- **Jahr:** steht nur bei Anlässen, die einmal stattfinden. Für „10. Hochzeitstag“ wäre eines nötig, das wird weiterhin nicht gespeichert. `since` ist das nächste Mal, nicht das Hochzeitsjahr.
- **Empfänger:** gespeicherte Person oder eigener Name mit eigener Zeitzone, nie beides. Das prüft auch die Datenbank. `Occasion.zone`, `.name` und `.owner_id` liefern den passenden Wert, `Occasion.of(user)` alle Anlässe eines Kontos.
- **Datum:** Muttertag, Vatertag und Regeln wie „dritter Samstag im Juli“ rechnet `calendar.day_in()` für jedes Jahr aus.
- **Zeitfenster:** `calendar.window()` arbeitet nur mit Tag, Monat und Zeitzone und lässt sich wiederverwenden. Schaltjahr und Sommerzeit bleiben an einer Stelle.
- **Erinnerungen:** eigene Tabelle `OccasionNotice`. In `Notice` hielte die vorige Version nach einem Rückweg eine Anlass-Zeile für die Geburtstagserinnerung und würde diese nicht senden. `reminders.py` und `worker.py` arbeiten mit Person oder Anlass, die Regeln stehen nur einmal da.
- **Löschen:** Die Fremdschlüssel beider Tabellen löschen in der Datenbank mit (`ON DELETE CASCADE`, Migrationen `0010` und `0018`). Sonst könnte die vorige Version Personen und Geräte nicht mehr löschen. Neue Tabellen, die auf vorhandene verweisen, brauchen dasselbe.
- **Karten:** Links beginnen mit `o` und haben eine Signatur mit eigenem Zweck. Geburtstagslinks bleiben unberührt. Renderer, Umschlag und Öffnen sind dieselben, Texte, Motive und Verzierung nicht.

### 3. Privates bleibt privat

Notizen, Geschenkideen und Anlässe gehören nur dem Absender. `show()` baut die öffentliche Antwort als feste Feldliste auf (`name`, `theme`, `headline`, `message`, `signature`, `senders`, `expires`; bei Geburtstagen dazu `language`, `formal`, `plural` und `we`, wenn sie von Deutsch mit „ich“ und „du“ abweichen; bei Anlässen dazu `kind`, `language`, `plural`, `formal`, `we`, `closing`). Neue Felder kommen ausschließlich in den privaten Teil, und der Gateway-Test vergleicht die öffentlichen Felder exakt.

Texte liegen unverschlüsselt in der Datenbank. Wer den Server verwaltet, kann sie lesen. Das muss in der Datenschutzerklärung stehen, bevor es Notizen gibt. Der Entwurf dafür steht in [PERSOENLICHER-KONTEXT.md](PERSOENLICHER-KONTEXT.md).

### 4. Vorhandene Historie nutzen

`CardEvent` weiß je Person und Jahr, ob eine Karte geteilt wurde. Editor und Kartenvorschau zeigen daraus „Karte geteilt: 2026“, ohne neue Tabelle. Gelesen werden nur Jahreszahlen (`shared_years` in `views.py`), Links und Fristen bleiben davon unberührt.

### 5. Regeln rechnet der Server

Fälligkeit, Gültigkeit und Jahreszyklus werden im Backend berechnet und fertig ausgeliefert. Das Frontend formatiert nur. So entsteht kein weiterer Fall wie F2.

### 6. API nach Bereichen

Bestehende Pfade bleiben, weil installierte Apps sie nutzen. Neue Bereiche bekommen eigene Module und ausdrückliche Pfade vor dem Auffangmuster `api/<str:op>`. Neue Routen sind privat, außer sie werden in `public_urls.py`, `Caddyfile.public` und im Gateway-Test bewusst freigegeben.

### 7. Frontend

- Je Bildschirm eine Komponente, kein Router-Umbau. Die Bereiche haben heute Nummern (`tab === 2`). Vor einem fünften Bereich bekommen sie Namen.
- Die Empfängerkarte hat einen eigenen Einstieg ohne Verwaltungscode (umgesetzt).
- Die Startseite für Besucher besteht aus zwei Teilen: Erster Bildschirm, Demo und Anlässe sind Angular (`landing.ts`), alles darunter ist festes HTML in `index.html`. Der Umschlag im ersten Bildschirm und „Karte öffnen“ in der Demo zeigen beide `pc-opening`, dieselbe Öffnung wie beim Empfänger, ohne Link und ohne Anfrage an den Server. Fällt der Server aus, bleibt die Startseite ohne Fehlermeldung. Nur die Zeichnung im Abschnitt über Zeitzonen setzt `landing.ts` dort ein. Jede Farbfläche ist ein `.leaf` und bestimmt die Farben ihrer Bedienelemente selbst, die Ausschnitte (`.cut`) zeigen dieselben Zeichnungen wie die Karten und haben die Form des Siegels (`seal.svg`, Innenschatten `seal-edge.svg`). So ist sie vor dem Start der App und ohne JavaScript lesbar. `check-site.mjs` bricht den Build ab, wenn der erste Bildschirm in beiden Dateien verschieden lautet oder Zahlen und Anlässe nicht mehr zur App passen.
- Umschlag und Öffnen sind eine Komponente (`opening.ts`), gemeinsam für die Empfängerseite und die Demo.
- Das Designsystem bleibt: Farbvariablen aus `01-base.css`, DM Sans für die Oberfläche, Fraunces und Great Vibes für Karten, dazu Caveat und Sacramento nur für Unterschriften, höchstens fünf Einträge in der Navigation.
- Die Bereiche für angemeldete Personen liegen auf rosafarbenem Papier mit einem großen Umschlag (`.behind` in `app.html`), darüber Flächen aus Milchglas. Farben, Glas und Anordnung stehen in `23-glass.css`. Die Navigation ist ab 900 Pixel eine waagerechte Leiste oben, darunter eine Leiste am unteren Rand. `backdrop-filter` nur auf Flächen, unter denen etwas liegt. Formulare und Dialoge sind deckend. Ohne Unterstützung im Browser oder mit „Transparenz reduzieren“ werden alle Flächen deckend.

### 8. Bewusst nicht vorgesehen

- KI-Texte, Tracker, externe Schriften oder Analysedienste
- Kontaktimport vom Telefon oder aus sozialen Netzwerken
- Offline-Cache für private Daten, weil gemeinsam genutzte Geräte sie sonst behalten
- native Apps
- öffentliche Registrierung ohne Einladung, bis R3 gelöst ist

### 9. Unterschriften und Absender

Umgesetzt in `api/cards/senders.py`, `web/app/senders.ts` und `web/app/ink.ts`.

```text
Signer
  person | occasion   → genau eine Karte (Prüfregel in der Datenbank, löscht mit)
  position
  name                höchstens 60 Zeichen, auch bei einer Zeichnung Pflicht
  style               vibes, caveat, sacramento oder drawn
  drawing             nur bei drawn, höchstens 1.400 Zeichen
```

- **Reine Gestaltung:** keine elektronische Signatur im rechtlichen Sinn. Der Editor sagt das.
- **Zeichnung als Linien:** kein Bild, kein SVG vom Nutzer. Gespeichert werden Punkte auf einem Raster von 2000 mal 1000, zwei Zeichen je Zahl. Druck, Geschwindigkeit und Zeit werden nicht erfasst. Der Server prüft Format und Wertebereich, die Karte rechnet daraus einen Pfad in ihrer Schriftfarbe.
- **Grenzen:** sechs Absender. Damit passt auch die größte Karte in eine Anfrage von 16 KB.
- **Altes Feld `signature`:** enthält die Namen als Text, gekürzt auf 60 Zeichen. Weicht es von den Absendern ab, hat eine ältere Version zuletzt geschrieben, und der Text gilt.
- **Löschen:** zusammen mit den Texten, sobald die Karte abgelaufen ist.

**Gemeinsam unterschreiben (vorbereitet, nicht umgesetzt).** Andere sollen später über einen geschützten Link selbst unterschreiben können. Dafür ist jeder Absender eine eigene Zeile. Es fehlen noch:

1. eine Tabelle für Einladungen nach dem Muster von `Invite`: nur der SHA-256-Wert des Tokens, Karte, Kartenjahr, Ablauf spätestens mit der Karte, widerrufbar
2. eine leere Spalte an `Signer`, die auf die Einladung zeigt. `store()` ersetzt heute alle Zeilen der Karte und muss solche Zeilen dann stehen lassen
3. eigene öffentliche Routen mit Besucherlimit, freigegeben in `public_urls.py`, `Caddyfile.public` und im Gateway-Test. Eingeladene sehen den Namen auf der Karte, aber weder Nachricht noch andere Absender
4. eine Freigabe durch den Ersteller, bevor eine fremde Unterschrift auf der Karte erscheint
5. eine eigene Seite. `ink.ts` und `ink-pad.ts` hängen nicht an der Verwaltung und lassen sich dort verwenden

## Migrationen und Rückweg

1. **Erweitern:** neue Tabellen oder Spalten, leer erlaubt oder mit `db_default`. Der vorige Stand muss mit dem neuen Schema weiter schreiben können.
2. **Umstellen:** Code nutzt die neuen Spalten. Datenübernahme in eigener, wiederholbarer Migration.
3. **Aufräumen:** Entfernen erst in einem späteren Release und nur mit ausdrücklicher Freigabe.

Zurück geht es über den vorigen Commit und neu gebaute Images, ohne die Migration zurückzudrehen. Für den Notfall gibt es `scripts/restore-backup.sh --live` ([BACKUP.md](BACKUP.md)). Dabei gehen alle Änderungen seit der Sicherung verloren.
