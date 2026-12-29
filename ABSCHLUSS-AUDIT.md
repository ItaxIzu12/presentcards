# Abschluss-Audit

Stand: 29.12.2026, geprüft auf Grundlage von `e7970a4` mit den Korrekturen aus `feature/production-audit`. Alles lief in Wegwerf-Installationen mit erfundenen Personen und simuliertem Push. **Der GEEKOM, echte Handys und echte Netze im Ausland wurden nicht geprüft.** Es war eine eigene Prüfung, kein externer Penetrationstest.

## Ergebnis

| Einsatz | Bereit? | Was fehlt |
|---|---|---|
| **Private Nutzung**, du und wenige Vertraute | ja, nach der Installation | Diesen Stand installieren und `scripts/enable-visitor-limits.sh` noch einmal ausführen, dann Gerätetest |
| **Private Beta**, 5 bis 30 eingeladene Personen | noch nicht | dazu Impressum und Datenschutzerklärung ausfüllen, zweiter Speicherort, Meldung bei Totalausfall |
| **Öffentliche Beta** | nein | dazu zweiter Faktor, Rechtsprüfung, Lasttest auf dem Zielserver, Tests aus anderen Ländern, muttersprachliche Durchsicht, eigene Domain |
| **Kommerzielle Veröffentlichung** | nein | dazu Standort im Rechenzentrum, Support, Verträge, Steuern, Zahlung, externer Sicherheitstest |

Die Software ist weiter als ihr Betrieb. Die meisten offenen Punkte lassen sich nicht mit Code lösen.

## Bewertung

1 bis 10, bezogen auf eine private Beta. Es sind Einschätzungen, keine Messwerte.

| Kategorie | Wert | Begründung |
|---|---|---|
| Funktionalität | 9 | Alle geforderten Abläufe sind vorhanden und automatisch geprüft. „Passwort vergessen“ geht nur über einen Administrator |
| Erinnerungen, Logik | 9 | Ausfall, Doppelstart, Zeitzonen, Sommerzeit, Schaltjahr und abgelaufene Anmeldungen sind getestet |
| Erinnerungen, echte Zustellung | 5 | Der letzte Gerätetest war am 23.12. ohne Gerätemodelle und Zeiten. Seither kamen Vorlauf, Feiertagsbündelung und Silvester dazu |
| Sicherheit der Anwendung | 8 | Trennung der Konten vollständig getestet, keine bekannten Lücken in npm- und Python-Paketen. Abzug für den fehlenden zweiten Faktor und für F9, das bis zu diesem Audit unbemerkt war |
| Betrieb | 5 | Sicherung, Probe und Überwachung funktionieren im Test. Ein Heimserver, kein bestätigter zweiter Speicherort, niemand meldet einen Totalausfall |
| Internationale Erreichbarkeit | 4 | Karten brauchen kein Konto und keinen fremden Dienst. Aus dem Ausland wurde nichts getestet, Port 8443 ist in manchen Netzen gesperrt |
| Oberfläche und Bedienung | 8 | Fünf Breiten, hell und dunkel, ohne Überlauf. Kein Test mit Menschen, die die App nicht kennen |
| Barrierefreiheit | 8 | axe ohne Befund, Tastatur geprüft. Kein Durchgang mit VoiceOver oder TalkBack |
| Leistung | 7 | Karte in 1,4 bis 2,4 s auf 4G, 8 s auf langsamem 3G |
| Sprachen | 6 | Neun Kartensprachen. Sieben davon hat kein Muttersprachler gelesen, die App selbst ist nur deutsch |
| Recht und Datenschutz | 3 | Impressum und Datenschutzerklärung enthalten noch Platzhalter. Keine Rechtsprüfung |
| Geschäftliche Reife | 2 | Keine Befragung, kein Preis, keine Rechtsform, kein Support |

## Gefunden und behoben

| # | Fehler | Folge | Nachweis |
|---|---|---|---|
| **F9** | Der Webserver gab Anfragen weiter, bevor sie vollständig waren. Die API hat zwei Prozesse | **Sechs stockende Verbindungen blockierten App und Kartendienst für alle, ohne Konto.** Eine normale Anfrage blieb über 45 s ohne Antwort | nach der Korrektur 0,05 s. `check_slow_requests.py` läuft in `test.sh` und im Betriebstest. **Auf dem GEEKOM erst nach erneutem Aufruf von `enable-visitor-limits.sh` wirksam**, denn dort gilt eine eigene Caddyfile |
| F10 | Nach dem Öffnen von „Anmelden“ holte die Seite den Fokus verspätet zurück | Auf langsamen Geräten ging Getipptes verloren, „Anmelden“ blieb gesperrt. Passt zum roten Browsertest auf `main` nach PR 50 | mit verzögertem Zeitgeber nachgestellt, neuer Test in Chromium und WebKit |
| F11 | Meldete sich auf einem Gerät ein zweites Konto an, ließen sich dort keine Erinnerungen einschalten | Fehlermeldung ohne Ausweg | neuer Test. Die App erneuert die Anmeldung, das vorige Konto erreicht das Gerät danach nicht mehr |
| F12 | Sehr lange Namen liefen bei 320 Pixel aus der Überschrift | Text abgeschnitten | neuer Test misst den Text selbst |

## Ausgeführte Prüfungen

| Prüfung | Ergebnis |
|---|---|
| `test.sh`: Django mit PostgreSQL, Bereitstellung, Kartendienst | bestanden, 454 Django-Tests |
| `test_operations.sh`: Überwachung, Sicherung, Wiederherstellung | im zweiten Lauf bestanden. Im ersten war ein neuer Prüfaufruf falsch geschrieben |
| `test_staging.sh` | bestanden |
| `browser-tests/run.sh`: Chromium und WebKit, axe hell und dunkel | 315 bestanden, 1 übersprungen, 1 gescheitert. Der gescheiterte bestand danach 16 von 16 Wiederholungen |
| Build, Kartentexte, Motive, Service Worker, ShellCheck | bestanden |

**Eigens für diesen Audit:**

- **Oberfläche:** Startseite, Übersicht, Vorschau, Personen-Editor, Kalender, Anlässe, Anlass-Editor, Erinnerungen, Konten, Mein Konto, Umschlag und Karte in 320, 390, 768, 1024 und 1440 Pixel, hell und dunkel, in Chromium. Mit Namen von 80 Zeichen, Nachrichten von 1.190 Zeichen und Namen auf Chinesisch, Vietnamesisch und Französisch. Gemessen: seitliches Scrollen, abgeschnittener Text, Bedienflächen unter 44 Pixel. Angesehen habe ich eine Auswahl der Bilder.
- **Last:** 40 gleichzeitige Nutzer, 100 Personen im Konto, auf einem stark ausgelasteten Entwicklungsrechner ohne Webserver davor. Übersicht 24 Antworten je Sekunde, im Mittel 2,1 s. Karte 67 je Sekunde, 0,6 s. Keine Fehler. Für den GEEKOM sagt das wenig.
- **Schwachstellen:** `scan_images.sh`.

| Verbindung, simuliert | Karte sichtbar | Startseite bedienbar |
|---|---|---|
| schnelles 4G | 1,4 s | 1,0 s |
| 4G mit 300 ms Verzögerung | 2,0 s | 1,9 s |
| langsames 4G | 2,4 s | 2,9 s |
| langsames 3G | 8,1 s | 9,7 s |

Geladen werden 335 KB für die Karte und 533 KB für die Startseite, ohne Zwischenspeicher.

## Abdeckung der Funktionen

| Bereich | Geprüft durch |
|---|---|
| Registrierung, Anmeldung, Ersteinrichtung | `account.spec`, `start-page.spec`, `beta.spec`, `test_accounts` |
| Personen, Geburtstage, Kalender | `people.spec`, `overview.spec`, `relations.spec`, `tests.py` |
| Anlässe, Wiederholungen, Feiertage | `occasions.spec`, `repeats.spec`, `celebrations.spec`, `test_occasions`, `test_repeats`, `test_lunar` |
| Karten, Textbibliothek, Unterschriften, Empfänger | `card.spec`, `senders.spec`, `languages.spec`, `check_wishes.py` |
| Links, Freischaltung, Ablauf | `card.spec`, `test_occasion_cards`, Gateway-Test |
| Import und Export | `import.spec`, `test_people_import`, `test_own_account` |
| Konten, Einladungen, Freigaben | `test_accounts`, `test_beta`, `test_isolation` |

| Benachrichtigungen | Test |
|---|---|
| Neue Person bei aktiven Erinnerungen | `new_people_and_occasions_are_planned_without_signing_up_again` |
| Gerät ausgeschaltet | `phone_off_keeps_message_until_card_expires` (simulierter Push-Dienst) |
| Nachträgliche Zustellung | `server_outage_is_caught_up_and_recorded`, `outage_over_new_year` |
| Geänderte Uhrzeit | `hour_change_before_sending`, `hour_change_after_sending_sends_nothing_automatically` |
| Doppelter Scheduler | `real_parallel_workers_send_each_reminder_once`, `workers_at_the_same_moment_send_one_push` |
| Mehrere Geburtstage am Tag | `many_reminders_due_at_once` |
| Mehrere Karten zu einem Feiertag | `ten_christmas_cards_are_one_push_per_device` |
| Zeitzonen | `every_zone_and_hour_gets_exactly_one_main_reminder`, `daylight_saving_time`, `farthest_zones_are_found_by_the_worker` |
| Ungültige Anmeldung | `gone_subscription_and_unreachable_service`, `one_dead_subscription_does_not_affect_other_devices` |

## Verbleibende Risiken

**Sicherheit und Betrieb**

| Risiko | Schwere | Nächster Schritt |
|---|---|---|
| F9 auf dem GEEKOM, bis Update und Skript gelaufen sind | hoch | als Erstes installieren |
| Kein bestätigter zweiter Speicherort für Sicherungen | hoch | [BACKUP.md](BACKUP.md) |
| Totalausfall meldet niemand | hoch | Prüfung von einem zweiten Gerät |
| Kein zweiter Faktor bei öffentlicher Anmeldung (R3) | mittel, für Fremde hoch | vor der öffentlichen Beta |
| Viele Verbindungen von vielen Adressen legen einen Heimserver weiterhin lahm | mittel | Standort mit vorgeschaltetem Schutz, vor der kommerziellen Nutzung |
| Images: `web` 21 hohe Funde mit Korrektur, `db` 32 hohe und 1 kritischer. `api` keiner | niedrig bis mittel | Es sind die neuesten Fassungen der Basisimages. Die meisten Funde der Datenbank stecken im Startprogramm `gosu`, das kein Netz nutzt. Nach jedem neuen Basisimage erneut prüfen |
| Basisimages nicht auf feste Fassungen gesetzt (R7) | mittel | vor der kommerziellen Nutzung |

**Bedienung**

- **Nach dem Abmelden kommen Erinnerungen weiter auf das Gerät**, mit Namen, wenn das eingeschaltet war. Auf dem eigenen Handy ist das gewollt, auf einem geteilten nicht, und die App sagt es nicht. Vorschlag: ein Satz beim Abmelden mit der Möglichkeit, sie auszuschalten.
- Die Bestätigung nach dem Einschalten der Erinnerungen ist lang und verdeckt auf kleinen Handys bis zur Hälfte des Bildschirms.
- Bei 320 Pixel stehen die fünf Einträge der Navigation für Administratoren sehr dicht. Andere Konten haben vier.
- Wer sein Passwort vergisst, muss einen Administrator fragen. Die Anmeldeseite sagt das nicht.

**Technik**

- Drei Browsertests sind am 29.12. je einmal gescheitert, alle in WebKit. Einer hatte F10 als wahrscheinliche Ursache. Bei den beiden anderen, im Anlass-Editor, kam einmal ein Klick nicht an und einmal fehlte die Meldung „Anlass gespeichert“. Zwölf und sechzehn Wiederholungen bestanden. Der Mac war dabei stark ausgelastet, die Ursache ist aber nicht belegt.
- Annahme: Zwei API-Prozesse reichen für die Beta. Vor mehr Nutzern auf dem GEEKOM messen.

## Von Hand zu prüfen

**Echte Geräte**, nach [GERAETETEST.md](GERAETETEST.md): alle 28 Abläufe auf einem iPhone und einem Android-Gerät, diesmal mit Modell, Systemversion und Zeiten. Besonders wichtig sind 3, 5, 16, 22, 24, 26 und 27. Dazu:

- App auf dem iPhone und auf Android installieren, neu starten und nach einem Update öffnen
- eine Karte in Safari und Chrome öffnen, auch aus WhatsApp und Instagram heraus
- einmal mit VoiceOver und einmal mit TalkBack eine Karte öffnen und eine Person anlegen

**Internationale Netze.** Simulierte Verzögerung ersetzt das nicht. Je Ort eine Karte und die Vorschau im Messenger testen:

| Wo | Worauf achten |
|---|---|
| Mobilfunk in Deutschland, ohne WLAN und ohne Tailscale | öffnet sich der Link überhaupt |
| Firmen-, Schul- oder Hotelnetz | Port 8443 ist dort oft gesperrt |
| Festland-China, mit örtlicher SIM-Karte | ob der Server erreichbar ist, ist unbekannt. Kein VPN benutzen |
| USA, Indien, Brasilien oder Australien, je nach Empfängern | Dauer bis zum Umschlag, Ziel unter 5 s |
| Türkei, Vereinigte Arabische Emirate | Sperren einzelner Adressen |

Zu jedem Test notieren: Land, Netz, Gerät, Browser, Uhrzeit, Dauer, Ergebnis. Eigene Domain und Port 443 sind vorbereitet, aber nicht eingerichtet ([EIGENE-DOMAIN.md](EIGENE-DOMAIN.md)).

**Abhängigkeiten von außen:** Karten laden nichts von fremden Servern, ein Test prüft das. Erinnerungen brauchen die Push-Dienste von Apple, Google, Mozilla oder Microsoft. Beides läuft über deinen Internetanschluss und Tailscale.

## Recht und Geschäft

- Impressum und Datenschutzerklärung haben Platzhalter für Name, Anschrift und Kontakt. Nur du kannst sie ausfüllen.
- Beide Texte sind nicht rechtlich geprüft.
- Die Fragen zu Steuern, Verbraucherrecht, Datenschutz und Marke stehen in [BETA.md](BETA.md).

## Reihenfolge

1. Diesen Stand installieren, `sudo bash scripts/enable-visitor-limits.sh` ausführen
2. Gerätetest mit Protokoll
3. Impressum und Datenschutzerklärung ausfüllen
4. Zweiter Speicherort und Meldung bei Totalausfall
5. Private Beta mit 5 bis 10 Bekannten, Ablauf in [BETA.md](BETA.md)
6. Danach über zweiten Faktor, eigene Domain und Standort entscheiden
