# Erinnerungen: wie sie geplant, versendet und geprüft werden

Stand: 22.12.2026, Branch `feature/notification-reliability`.

Sealday schickt Geburtstagserinnerungen per Web Push. Sealday kann nur sicherstellen, dass eine Erinnerung pünktlich beim Push-Dienst ankommt (Apple, Google oder Mozilla). Ob und wann das Gerät sie anzeigt, entscheiden Push-Dienst und Betriebssystem. Eine Zustellgarantie gibt es mit Web Push nicht.

## Ursachen der beobachteten Probleme

| Beobachtung | Ursache | Wo | Behoben durch |
|---|---|---|---|
| Erinnerung für 07:00 kam nicht, als das Handy um 09:00 eingeschaltet wurde | Die Push-TTL war auf höchstens 3600 Sekunden begrenzt. Der Push-Dienst verwarf die Nachricht nach einer Stunde, weil das Gerät nicht erreichbar war. Sealday hatte sie pünktlich übergeben. | Sealday (Versandparameter) | TTL bis zum Kartenablauf (00:01 Uhr des Folgetags am Ort der Person) |
| Neue Uhrzeit 10:00 bzw. 11:00 brachte keine Erinnerung | Gewollt gegen Doppelversand: pro Gerät, Geburtstag und Art gibt es genau eine Erinnerung. Die von 07:00 galt als übergeben. Es gab aber keinen Weg, sie bewusst neu zu planen. | Sealday (Bedienung) | Schaltfläche „Heute erneut erinnern“, ohne Push neu zu aktivieren |
| Nach Aus- und Einschalten kam die 12:00-Erinnerung erst um 12:23 | Aus dem Code allein nicht eindeutig. Zwei Erklärungen passen: (a) die alten Wartezeiten zwischen Versuchen (1, 4 und 16 Minuten ergeben etwa 21 Minuten), falls die ersten Versuche scheiterten; (b) normale Dringlichkeit: Android im Doze-Modus und iOS dürfen solche Nachrichten bis zum nächsten Wartungsfenster zurückhalten. Bisher wurde der Übergabezeitpunkt nicht gespeichert, deshalb ließ sich das nicht unterscheiden. | Sealday oder Gerät | `Urgency: high`, kürzere erste Wartezeiten (30 s, 2 min), gespeicherte Übergabe- und Empfangszeit |

Gefundene Fehler, die noch nicht aufgefallen waren:

- **Worker-Abbruch mitten im Versand:** Die Erinnerung war schon reserviert, aber nicht versendet. Sie blieb für immer hängen. Jetzt läuft die Reservierung nach 2 Minuten ab und wird erneut versucht.
- **Retry-After als HTTP-Datum:** Der Versuch wurde komplett aufgegeben. Jetzt werden beide Formate (Sekunden und Datum) gelesen.
- **Geändertes Geburtsdatum im selben Jahr:** Eine schon versendete Erinnerung für das alte Datum blockierte die für das neue. Jetzt beginnt ein neues Datum mit leerer Erinnerungsgeschichte.
- **Absturz des Worker-Prozesses:** Ein Fehler in einem Durchlauf beendete den Prozess. Jetzt wird er protokolliert und der nächste Durchlauf startet nach 30 Sekunden.

## Lebenszyklus einer Erinnerung

Pro Gerät, Geburtstag (Person und Jahr) und Art (`local` = deine Uhrzeit, `recipient` = Ortszeit der Person) gibt es höchstens eine Zeile in `cards_notice`.

| Status | Bedeutung | Anzeige |
|---|---|---|
| (keine Zeile, Zeit in der Zukunft) | geplant | „Geplant für 07:00 Uhr“ |
| (keine Zeile, Zeit erreicht) | fällig, der Worker nimmt sie im nächsten Durchlauf | „Fällig, geht in der nächsten Minute raus“ |
| `scheduled` | ausdrücklich neu geplant | „Neu geplant für 11:00 Uhr“ |
| `sending` | reserviert, Versand läuft (Reservierung 2 min) | „Wird gerade versendet“ |
| `retry` | Versuch gescheitert, nächster geplant | „Neuer Versuch um 07:02 Uhr“ |
| `delivered` | **an den Push-Dienst übergeben**, nicht „angezeigt“ oder „gelesen“ | „Um 07:00 Uhr an den Push-Dienst übergeben“ |
| `failed` | endgültig gescheitert (abgelehnt oder 6 Versuche) | „Versand fehlgeschlagen“ mit Grund |
| `expired` | Karte abgelaufen, bevor die Erinnerung raus war | „Nicht mehr gesendet, die Karte ist abgelaufen“ |

Zusätzlich kann `received` gesetzt sein: Der Service Worker des Geräts hat bestätigt, dass die Nachricht angekommen ist und er die Mitteilung angefordert hat. Auch das beweist nicht, dass jemand sie gesehen hat.

## Regeln

- **Planung:** Die Uhrzeit gilt am Geburtstag in der Zeitzone des Geräts (Modus „Meine Ortszeit“) oder der Person („Ortszeit der Person“). Im kombinierten Modus folgt eine zweite Erinnerung um 8 Uhr bei der Person, wenn das mehr als eine Stunde später ist. Diese zweite wird nur innerhalb ihrer Stunde erstellt.
- **Nachholen:** War der Server oder der Worker aus, holt der nächste Durchlauf fällige Erinnerungen nach, solange die Karte gilt. Ausfälle über 2 Minuten zählt der Worker in `cards_workerstate`.
- **Reservierung:** Der Worker reserviert jede Erinnerung atomar (Insert bzw. Compare-and-Set auf Status und Versuchszahl). Zwei Worker können denselben Versuch nicht gleichzeitig senden.
- **Wiederholungen:** bis zu 6 Versuche, Wartezeiten 30 s, 2 min, 8 min, 30 min, 60 min. Ein Retry-After des Push-Dienstes (Sekunden oder HTTP-Datum, höchstens 24 h) verlängert die Wartezeit. Wiederholt wird bei Netzfehlern, Zeitüberschreitung, 408, 425, 429 und 5xx. Andere 4xx-Antworten gelten als endgültig. Liegt der nächste Versuch nach dem Kartenablauf, wird die Erinnerung `expired`.
- **Ungültige Abos:** Bei 404 oder 410 wird das Gerät entfernt und gezählt. Auf dem Gerät Erinnerungen dann neu aktivieren.
- **TTL:** Sekunden bis zum Kartenablauf. Ein ausgeschaltetes Gerät bekommt die Nachricht, wenn es bis dahin wieder online ist, sofern der Push-Dienst sie so lange aufbewahrt.
- **Stabile Kennungen:** Header `Topic: sealday<notice-id>` (der Push-Dienst ersetzt eine noch nicht zugestellte Kopie desselben Reminders) und Mitteilungs-Tag `sealday-<person>-<jahr>-<art>` (eine doppelt angekommene Nachricht ersetzt die erste still).
- **Uhrzeit ändern:** Noch nicht versendete Erinnerungen folgen der neuen Uhrzeit oder Zeitzone sofort. Schon übergebene werden nicht automatisch erneut gesendet. „Heute erneut erinnern“ plant übergebene oder fehlgeschlagene Erinnerungen von heute neu: zur gewählten Uhrzeit, wenn sie noch kommt, sonst sofort. Weitere Änderungen an Uhrzeit oder Zeitzone verschieben eine so geplante Erinnerung mit. Nach Kartenablauf plant die Schaltfläche nichts.
- **Kartenregeln unverändert:** Karte gültig von 00:00 des Geburtstags bis 00:01 des Folgetags in der Zone der Person, eigener Link pro Jahr, abgelaufene Karten bleiben gesperrt.

## Diagnose

- **Erinnerungen → Heute:** Status jeder heutigen Erinnerung auf diesem Gerät, geplante Zeit, Übergabezeit, Empfangsbestätigung, nächster Versuch und Fehlergrund.
- **Übersicht:** Ist die heutige Erinnerung fehlgeschlagen oder wird wiederholt, steht das unter dem Namen, mit Link zu den Erinnerungen.
- **Admin → Statistik → Zustellung:** übergeben, offen, fehlgeschlagen, abgelaufen, mit Wiederholung, Median und Maximum der Verzögerung (geplant bis übergeben), Empfangsbestätigungen, Fehlercodes, ungültige Abos, letzter Heartbeat und Ausfälle des Workers. Nur Zahlen, keine Namen, Push-Adressen oder Schlüssel.
- **Worker-Protokoll:** `sudo docker compose logs --tail 100 worker`. Einträge enthalten Notice-ID, Versuch, Fehlercode und Verzögerung. Keine Namen, Grußtexte, Push-Adressen oder Schlüssel.

So unterscheidest du Sealday und Gerät:

1. Übergabezeit deutlich nach der geplanten Zeit: Sealday war spät (Worker, Server, Push-Dienst nicht erreichbar).
2. Übergabe pünktlich, Empfangsbestätigung deutlich später: Gerät oder Push-Dienst hat verzögert (ausgeschaltet, offline, Energiesparen).
3. Übergabe pünktlich, keine Empfangsbestätigung: Die Nachricht kam nie beim Service Worker an, oder die Bestätigung scheiterte (offline, alte App-Version). Auf dem Gerät die Mitteilungseinstellungen prüfen.

## Grenzen

- Kein Push-Dienst garantiert die Zustellung. Apple und Google können Nachrichten verwerfen, drosseln oder bündeln.
- iPhone: Web Push nur in der zum Home-Bildschirm hinzugefügten App (iOS 16.4 oder neuer). Fokus-Modi und „Zusammenfassung“ können Mitteilungen zurückhalten.
- Samsung und andere Android-Geräte: Energiesparen, „Schlafende Apps“ und Akkuoptimierung für den Browser können Push trotz hoher Dringlichkeit verzögern.
- Ein Gerät, das bis nach Kartenablauf aus bleibt, bekommt die Erinnerung nicht mehr. Das ist gewollt, weil die Karte dann nicht mehr gilt.
- Die Empfangsbestätigung kommt nur, wenn das Gerät nach dem Empfang kurz online ist und die aktuelle `sw.js` geladen hat.
- Bricht die Verbindung ab, nachdem der Push-Dienst angenommen hat, aber bevor Sealday die Antwort bekam, wird erneut gesendet. Topic und Tag verhindern dann meist eine zweite sichtbare Mitteilung.
- Mehrere Geräte pro Konto: Jedes Gerät hat eigene Uhrzeit, Zeitzone, Modus und Erinnerungen. „Heute erneut erinnern“ wirkt nur auf das Gerät, auf dem man tippt.

## Tests

`api/cards/test_reliability.py` deckt die 16 geforderten Fälle ab. Dort ist der Push-Dienst simuliert. Die Tests prüfen, was Sealday wann übergibt, nicht die echte Zustellung.

| Fall | Test |
|---|---|
| 1 Pünktlicher Versand | `test_on_time_handover` |
| 2 Ausgeschaltetes Handy, TTL | `test_phone_off_keeps_message_until_card_expires` |
| 3 Serverausfall | `test_server_outage_is_caught_up_and_recorded` |
| 4 Worker-Neustart im Versand | `test_worker_restart_during_send` |
| 5 Uhrzeit vor dem Versand geändert | `test_hour_change_before_sending` |
| 6 Uhrzeit nach dem Versand geändert | `test_hour_change_after_sending_sends_nothing_automatically` |
| 7 Ausdrücklich neu planen | `test_explicit_reschedule` |
| 8 Mehrere gleichzeitig fällig | `test_many_reminders_due_at_once` |
| 9 Keine Doppelversendung | `test_parallel_workers_send_once` |
| 10 Push-Dienst vorübergehend gestört | `test_temporary_push_service_failures`, `test_retry_after_date_rejected_message_and_expired_subscription`, `test_retries_are_limited` |
| 11 Zeitzonenwechsel | `test_time_zone_change` |
| 12 Sommer- und Winterzeit | `test_daylight_saving_time` |
| 13 Schaltjahr | `test_leap_years` |
| 14 Kartenablauf 00:01 | `test_card_expiry_at_one_past_midnight` |
| 15 Konten getrennt | `test_accounts_are_separated`, `test_reschedule_requires_csrf_and_login`, `test_receipt_is_signed_and_only_records_a_time` |
| 16 Öffentliche und private API getrennt | `PublicApiSeparationTests`, `scripts/test_public_gateway.py` |

## Deployment auf dem GEEKOM

Erst nach Freigabe des Branches und Merge nach `main`. Die Migration `0008_notice_lifecycle` ergänzt Spalten in `cards_notice` und die Tabelle `cards_workerstate`. Alte Zeilen werden eingeordnet: übergeben bleibt übergeben, wartende Wiederholungen bleiben wartend, hängengebliebene gelten als fehlgeschlagen. Nichts wird nachträglich gesendet.

```bash
cd ~/presentcards
git status --short
```

Bei lokalen Änderungen stoppen. Dann sichern und aktualisieren:

```bash
sudo systemctl start sealday-backup.service
```

```bash
sudo systemctl status sealday-backup.service --no-pager
```

```bash
git pull --ff-only origin main
```

```bash
sudo docker compose build migrate api worker web public-api public-web && sudo docker compose run --rm --no-deps migrate && sudo docker compose up -d --no-deps api worker web public-api public-web
```

Ohne öffentliche Karten `public-api public-web` weglassen. Danach prüfen:

```bash
sudo docker compose ps
```

```bash
sudo docker compose logs --tail 40 worker
```

In der App: Admin → Statistik → Zustellung zeigt „Worker zuletzt aktiv: vor … s“. Auf jedem Handy die App einmal öffnen, damit die neue `sw.js` geladen wird.

Zurück zur vorigen Version, falls nötig: vorigen Commit auschecken, Images neu bauen, Dienste starten. Die neuen Spalten stören den alten Code nicht. Ein Zurückrollen der Migration ist nicht nötig.

## Praxistest auf iPhone und Samsung

Vorbereitung: eine Testperson mit Geburtstag heute anlegen, in deiner Zeitzone.

**iPhone (Safari, App auf dem Home-Bildschirm):**

1. Sealday vom Home-Bildschirm öffnen (nicht im Safari-Tab). Einstellungen → Mitteilungen → Sealday: erlaubt, Sperrbildschirm und Banner an. Fokus aus.
2. Erinnerungen → Aktivieren. Uhrzeit auf die nächste volle Stunde stellen und speichern.
3. Zur Uhrzeit: Mitteilung prüfen. In Erinnerungen → Heute stehen Übergabe- und Empfangszeit.
4. Ausgeschaltet-Test: eine Stunde planen, das iPhone vorher ausschalten, 1 bis 2 Stunden nach der Uhrzeit wieder einschalten. Die Mitteilung sollte kurz nach dem Einschalten kommen. Unter „Heute“: Übergabe pünktlich, Empfang beim Einschalten.
5. „Heute erneut erinnern“ antippen: Die Mitteilung kommt erneut, zur gewählten Uhrzeit oder in der nächsten Minute.

**Samsung (Chrome oder Samsung Internet, App installiert):**

1. Einstellungen → Apps → Chrome (bzw. Samsung Internet) → Akku: „Nicht eingeschränkt“. Unter Akku → Hintergrundnutzungslimits darf der Browser nicht bei „Schlafende Apps“ stehen.
2. Mitteilungen für den Browser und die Website erlauben.
3. Schritte 2 bis 5 wie beim iPhone. Zusätzlich mit Energiesparmodus an testen und unter „Heute“ die Empfangszeit mit der Übergabezeit vergleichen.

Eine Verzögerung zwischen Übergabe und Empfang liegt an Gerät oder Push-Dienst. Eine verspätete Übergabe liegt bei Sealday und steht im Worker-Protokoll.
