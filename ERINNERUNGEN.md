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
- **Karte endet vor der gewählten Uhrzeit:** Bei 20:00 Uhr in Berlin und einer Person in Shanghai lag die Uhrzeit nach dem Kartenablauf. Es kam nie eine Erinnerung, ohne Hinweis. Jetzt gilt dieselbe Uhrzeit am letzten Tag, der noch in die Kartenzeit fällt.
- **Doppelversand:** Ein Wechsel des Zeitzonen-Modus und eine reine Korrektur der Zeitzone einer Person schickten eine schon übergebene Erinnerung erneut. Auch eine Nachricht, die das Gerät schon bestätigt hatte, ging nach einer verlorenen Antwort des Push-Dienstes noch einmal raus.
- **Absturz bei „Heute erneut erinnern“:** Die neu geplante Erinnerung galt nach dem Neustart als übergeben und ging verloren.
- **Alte Uhrzeit im Durchlauf:** Der Worker rechnete einen ganzen Durchlauf lang mit dessen Startzeit. Bei langsamem Push-Dienst liefen Reservierungen zu früh ab (mit zwei Workern war Doppelversand möglich) und es wurden falsche Ausfälle gezählt.
- **Uhrzeit während einer Wiederholung geändert:** Die Erinnerung kam trotzdem zur alten Zeit.
- **Ein unlesbarer Datensatz** (etwa eine unbekannte Zeitzone) stoppte den Versand für alle folgenden Personen.
- **Ausfall länger als die Karte:** Die Erinnerung verschwand spurlos. Jetzt wird sie als abgelaufen eingetragen und auf dem Gerät eine Woche lang genannt.
- **Beendetes Abo:** Das Gerät blieb stumm, ohne es zu merken. Jetzt meldet die App es beim Öffnen.
- **Absturz des Worker-Prozesses:** Ein Fehler in einem Durchlauf beendete den Prozess. Jetzt wird er protokolliert und der nächste Durchlauf startet nach 30 Sekunden.

## Lebenszyklus einer Erinnerung

Pro Gerät, Geburtstag (Person und Jahr) und Art (`local` = deine Uhrzeit, `recipient` = Ortszeit der Person) gibt es höchstens eine Zeile in `cards_notice`. Für weitere Anlässe gilt dasselbe in `cards_occasionnotice`, für den Vorlauf (Art `early`) in `cards_earlynotice` bei Geburtstagen und `cards_leadnotice` bei persönlichen Anlässen. Für Feiertage gibt es höchstens eine Zeile je Gerät, Feiertag und Jahr in `cards_holidaynotice`, egal wie viele Karten dazugehören (Abschnitt „Feiertage“).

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
- **Kartenende vor der Uhrzeit:** Lebt die Person so weit östlich, dass ihre Karte vor deiner Uhrzeit abläuft, kommt die Erinnerung zur selben Uhrzeit am letzten Tag innerhalb der Kartenzeit, meist am Tag davor. Umgekehrt kann sie bei einer Person weit westlich kommen, bevor deren Karte gilt; dafür gibt es den kombinierten Modus.
- **Umstellung der Uhr:** Eine Uhrzeit, die es im Frühjahr nicht gibt (02:00), wird zu 03:00. Eine doppelte im Herbst zählt nur beim ersten Mal.
- **Nachholen:** War der Server oder der Worker aus, holt der nächste Durchlauf fällige Erinnerungen nach, solange die Karte gilt. Ausfälle über 2 Minuten zählt der Worker in `cards_workerstate`. Ist die Karte bis dahin abgelaufen, entsteht eine Zeile `expired` mit dem Grund `outage` (bis 60 Tage zurück), gesendet wird nichts.
- **Reservierung:** Der Worker reserviert jede Erinnerung atomar (Insert bzw. Compare-and-Set auf Status und Versuchszahl). Zwei Worker können denselben Versuch nicht gleichzeitig senden. Direkt vor jedem Versand liest der Worker Gerät und Person neu, damit Änderungen während eines langen Durchlaufs zählen.
- **Wiederholungen:** bis zu 6 Versuche, Wartezeiten 30 s, 2 min, 8 min, 30 min, 60 min. Ein Retry-After des Push-Dienstes (Sekunden oder HTTP-Datum, höchstens 24 h) verlängert die Wartezeit. Wiederholt wird bei Netzfehlern, Zeitüberschreitung, 408, 425, 429 und 5xx. Andere 4xx-Antworten gelten als endgültig. Liegt der nächste Versuch nach dem Kartenablauf, wird die Erinnerung `expired`.
- **Ungültige Abos:** Bei 404 oder 410 wird das Gerät entfernt und gezählt. Auf dem Gerät Erinnerungen dann neu aktivieren.
- **TTL:** Sekunden bis zum Kartenablauf, minus 20 Sekunden für die Übertragung. In den letzten 20 Sekunden wird nicht mehr gesendet. Ein ausgeschaltetes Gerät bekommt die Nachricht, wenn es bis dahin wieder online ist, sofern der Push-Dienst sie so lange aufbewahrt.
- **Zweite Ablaufprüfung auf dem Gerät:** Die Nachricht enthält den Ablauf (`x`, Unix-Sekunden). Kommt sie trotz TTL später an, zeigt der Service Worker nichts und bestätigt nichts. Nachrichten ohne `x` werden wie bisher angezeigt.
- **Empfangsbestätigung:** Sie gilt nur für die Planung, zu der sie gehört. Kommt sie an, obwohl Sealday die Antwort des Push-Dienstes nie bekam, gilt die Erinnerung als übergeben und wird nicht wiederholt.
- **Stabile Kennungen:** Header `Topic: sealday<notice-id>` (der Push-Dienst ersetzt eine noch nicht zugestellte Kopie desselben Reminders) und Mitteilungs-Tag `sealday-<person>-<jahr>-<art>` (eine doppelt angekommene Nachricht ersetzt die erste still).
- **Uhrzeit oder Modus ändern:** Noch nicht versendete Erinnerungen folgen der neuen Einstellung sofort, auch wenn gerade eine Wiederholung aussteht und die neue Uhrzeit noch kommt. Schon übergebene werden nicht automatisch erneut gesendet. „Heute erneut erinnern“ plant übergebene oder fehlgeschlagene Erinnerungen von heute neu: zur gewählten Uhrzeit, wenn sie noch kommt, sonst sofort. Weitere Änderungen an Uhrzeit oder Zeitzone verschieben eine so geplante Erinnerung mit. Nach Kartenablauf plant die Schaltfläche nichts.
- **Weitere Anlässe:** gleiche Regeln, gleiche Uhrzeit, gleicher Modus. Statt der Kartenzeit zählt der Tag des Anlasses in der Zeitzone des Empfängers, also der Person oder, ohne Person, des Anlasses selbst. `Topic` und Tag tragen ein `o` (`sealdayo<id>`, `sealday-o<anlass>-<jahr>-<art>`), damit Mitteilungen desselben Tages sich nicht ersetzen. Art und Bezeichnung stehen nur in der Nachricht, wenn das Gerät Namen anzeigen darf. Gesendet wird nur an Geräte, deren Service Worker sich mit Version 2 oder höher gemeldet hat, weil ältere jede Nachricht für einen Geburtstag halten. Die App meldet die Version beim Öffnen.
- **Neue Arten von Anlässen:** Einmalige Anlässe werden nur in ihrem Jahr erinnert, Muttertag und Vatertag am berechneten Datum. Erinnert wird immer am Tag selbst, auch wenn der Kartenlink länger gilt. An Feiertage wird je Gerät nur einmal erinnert, siehe „Feiertage“. Öffentliche Feiertage nennt die Nachricht auch ohne Namen, die Bezeichnung eigener Anlässe nur mit. Ein Tipp öffnet die Karte (`/#occasion/<id>`) oder bei Feiertagen alle Karten dazu (`/#occasions/<feiertag>`).
- **Wiederholung nach Regel:** Der Worker sucht Anlässe sonst nach Tag und Monat. Bei einer Regel ist der gespeicherte Tag nur der des letzten Speicherns, deshalb prüft er diese Einträge immer und rechnet den Tag aus. Anlässe alle paar Jahre erinnern nur in ihren Jahren, auch vorher.
- **Weihnachten:** Erinnert wird am 25. Dezember, an Heiligabend am 24. Eine Karte zu Weihnachten, an die schon am 24. erinnert wurde, meldet sich am 25. nicht noch einmal.
- **Silvester und Jahreswechsel:** Die Erinnerung kommt zur gewählten Uhrzeit am 31. Dezember und bleibt bis 01:00 Uhr am Neujahrstag (Zeitzone des Empfängers) beim Push-Dienst. So kann ein Gerät sie noch bekommen, das erst nach Mitternacht wieder eingeschaltet wird. Um Mitternacht entsteht keine weitere Erinnerung. Der Text sagt nicht „heute“, weil er nach dem Jahreswechsel ankommen kann. Für vorhandene Neujahrskarten kommt weiterhin am 1. Januar eine eigene. Service Worker, die Silvester oder Heiligabend noch nicht kennen, zeigen „Heute ist ein Anlass aus deiner Liste.“
- **Eigene Einstellungen je Eintrag:** Bei jeder Person und jedem persönlichen Anlass lässt sich unter „Erinnerung“ eine andere Uhrzeit wählen oder der Tag selbst stumm schalten (`choices.py`, Tabelle `cards_reminderchoice`). Ohne Auswahl gibt es keine Zeile, und es gilt die Uhrzeit des Geräts. Die Auswahl gehört zum Eintrag und zählt auf allen Geräten. Sie ersetzt nur die Stunde: Modus, Zeitzone, Nachholen und die Regel für Karten, die vorher enden, bleiben. Die zweite Erinnerung um 8 Uhr bei der Person bleibt ebenfalls. Offene Erinnerungen ziehen auf allen Geräten sofort mit, schon übergebene kommen nicht noch einmal. Ein stiller Tag lässt „Vorher erinnern“ bestehen und zählt nicht als „Nicht erinnert“. Die Erinnerungsseite listet alle Abweichungen.
- **Feiertage:** haben keine eigenen Einstellungen je Karte, weil sich alle Karten eine Erinnerung teilen.
- **Vorlauf:** Ist bei einer Person oder einem persönlichen Anlass „Vorher erinnern“ gewählt, kommt 3, 7 oder 14 Tage vor dem Tag eine zusätzliche Erinnerung, immer in der Zeitzone des Geräts und zur eigenen Uhrzeit des Eintrags, sonst zu der des Geräts. Für Anlässe braucht das Gerät Service Worker Version 4, `Topic` ist dort `sealdayl<id>`. Der Text nennt das Datum statt „heute“. Neu angelegt wird sie nur bis 24 Stunden nach der geplanten Zeit, sonst käme sie beim späten Einschalten sofort. Wiederholungen und die Aufbewahrung beim Push-Dienst reichen bis zum Beginn des Geburtstags. Bei einem längeren Ausfall entfällt sie ohne Eintrag unter „Nicht erinnert“. Gesendet wird nur an Geräte mit Service Worker ab Version 3. `Topic` ist `sealdaye<id>`, der Tag endet auf `-early`.
- **Kartenregeln unverändert:** Karte gültig von 00:00 des Geburtstags bis 00:01 des Folgetags in der Zone der Person, eigener Link pro Jahr, abgelaufene Karten bleiben gesperrt.

## Feiertage: eine Erinnerung für alle Karten

Bis zum 25.12.2026 schickte Sealday für jede Weihnachtskarte einen eigenen Push. Nur `Topic` und Tag sollten sie zusammenfassen, und darauf ist kein Verlass: Nicht jedes Gerät ersetzt eine Mitteilung still, und bereits zugestellte Nachrichten kann der Push-Dienst nicht mehr zusammenfassen.

Jetzt bündelt der Server (`holidays.py`):

- **Eine Zeile je Gerät, Feiertag und Jahr** in `cards_holidaynotice`, durch die Datenbank erzwungen. Uhrzeit, Modus, Zeitzone, Zahl der Karten, Neustarts und parallele Worker ändern daran nichts. Versuche, Wartezeiten, Nachholen und Empfangsbestätigung laufen wie bei anderen Erinnerungen, nur einmal für alle Karten.
- **Welche:** alle Arten mit gemeinsamem Datum (`SHARED` in `celebrations.py`), also Valentinstag, Heiligabend, Weihnachten, Silvester, Neujahr, Muttertag, Vatertag und chinesisches Neujahr. Neue Feiertage dort sind ohne weiteres Zutun dabei. Vatertag zählt je Land, weil er auf verschiedene Tage fällt. Geburtstage und persönliche Anlässe werden nie gebündelt, auch nicht bei gleichem Datum und gleicher Bezeichnung.
- **Wann:** zu der Uhrzeit einer der Karten, und zwar so, dass keine Karte bis dahin abgelaufen ist und möglichst viele schon geöffnet sind. Bei gleichem Ergebnis zählt der frühere Zeitpunkt. Eine zweite Erinnerung um 8 Uhr beim Empfänger gibt es an Feiertagen nicht. Ist zur eigenen Uhrzeit noch gar keine Karte offen, wartet dieser Modus auf den Morgen des ersten Empfängers.
- **Neue Anmeldung am Feiertag:** wie bei allen Erinnerungen, siehe „Änderungen an der Planung“.
- **Antippen** öffnet `/#occasions/<feiertag>`, also den Bereich Anlässe bei allen Karten dieses Feiertags.
- **Übergang:** Beim Start übernimmt der Worker, was der vorige Stand je Karte verschickt hat (`adopt`), damit nach einem Update nichts doppelt kommt. Die alten Zeilen bleiben erhalten, nur offene werden geschlossen.
- **Rückweg:** Der vorige Stand kennt die neue Tabelle nicht. Am Feiertag selbst würde er nach einem Rückweg noch einmal je Karte erinnern.

## Änderungen an der Planung

Erinnerungen schaltest du je Gerät einmal ein. Es gibt keinen gespeicherten Plan, der veralten könnte: Der Worker berechnet alle 30 Sekunden aus den Personen, Anlässen und Geräteeinstellungen, was fällig ist. Gespeichert wird nur, was schon verschickt oder gescheitert ist.

| Änderung | Wirkung |
|---|---|
| Neue Person oder neuer persönlicher Anlass | zählt sofort. Ist die Uhrzeit am selben Tag schon vorbei, kommt die Erinnerung innerhalb von etwa 30 Sekunden |
| Neue Karte zu einem Feiertag | gehört zur gemeinsamen Erinnerung. War sie schon verschickt, kommt keine zweite |
| Neues Datum | eigene Erinnerung am neuen Tag. Was für das alte Datum verschickt war, wird beiseitegelegt (`local@0315`) und gilt wieder, falls das Datum zurückgeändert wird |
| Name, Text, Motiv, Zeitzone | keine Wiederholung |
| Löschen, „Vorher erinnern“ auf Nein | keine Erinnerung mehr |
| Eigene Uhrzeit oder „Nicht erinnern“ bei einem Eintrag | gilt auf allen Geräten, nur für noch nicht verschickte Erinnerungen |
| Neue Uhrzeit oder neuer Modus | nur für noch nicht verschickte Erinnerungen |
| Aus- und wieder einschalten | nötig ist es nie. Was zur gewählten Uhrzeit schon vorbei war, wird nicht noch einmal verschickt (Status `passed`). „Heute erneut erinnern“ schickt es auf Wunsch, und eine spätere Uhrzeit am selben Tag zählt |

Die Erinnerungsseite liest den Stand jede Minute und beim Zurückkehren in die App neu.

**Bis zum 25.12.2026 falsch:** Ein hin und zurück geändertes Datum und das Aus- und Einschalten verschickten dieselbe Erinnerung noch einmal. Ein abgelehntes Speichern löschte den Versandverlauf. Antwortete der Service Worker beim Speichern der Einstellungen nicht rechtzeitig, verlor das Gerät seine Versionsangabe und bekam bis zum nächsten Öffnen der App keine Anlässe und keinen Vorlauf mehr. „Nächste Erinnerung“ blieb auf dem Stand vom Öffnen der Seite.

**Grenzen:** Feiertage lassen sich nicht einzeln stummschalten und haben keinen Vorlauf. Uhrzeiten gibt es nur in vollen Stunden. Auf Reisen gilt die neue Zeitzone erst, wenn Sealday dort einmal geöffnet war. Nach einem Rückweg auf den vorigen Stand gelten eigene Uhrzeiten und stille Tage nicht, und Anlässe haben keinen Vorlauf; die Auswahl bleibt gespeichert. Wer den Vorlauf am Tag seiner Erinnerung ausschaltet und wieder einschaltet oder eine Person löscht und neu anlegt, bekommt eine neue Erinnerung.

## Diagnose

- **Erinnerungen → Heute:** Status jeder heutigen Erinnerung auf diesem Gerät, geplante Zeit, Übergabezeit, Empfangsbestätigung, nächster Versuch und Fehlergrund.
- **Erinnerungen → Nächste Erinnerung:** vom Server nach denselben Regeln berechnet, die der Worker nutzt.
- **Erinnerungen → Nicht erinnert:** Personen der letzten 7 Tage, deren Karte ablief, ohne dass auch nur eine Erinnerung übergeben wurde. Wer während eines Ausfalls mit einem schon vergangenen Geburtstag neu eingetragen wird, kann hier ebenfalls stehen, weil Sealday kein Anlagedatum speichert. Steht der Worker länger als 5 Minuten, sagt der Status das ebenfalls.
- **Übersicht:** Eine Zeile nennt die nächste Erinnerung dieses Geräts, mit derselben Antwort vom Server wie im Bereich „Erinnerungen“. Waren Erinnerungen hier an und sind es nicht mehr, steht das dort. Ist die heutige Erinnerung fehlgeschlagen oder wird wiederholt, steht das unter dem Namen, mit Link zu den Erinnerungen.
- **Admin → Statistik → Zustellung:** übergeben, offen, fehlgeschlagen, abgelaufen, mit Wiederholung, Median und Maximum der Verzögerung (geplant bis übergeben), Empfangsbestätigungen, Fehlercodes, ungültige Abos, letzter Heartbeat und Ausfälle des Workers. Nur Zahlen, keine Namen, Push-Adressen oder Schlüssel.
- **Worker-Protokoll:** `sudo docker compose logs --tail 100 worker`. Einträge enthalten Notice-ID, Versuch, Fehlercode und Verzögerung. Keine Namen, Grußtexte, Push-Adressen oder Schlüssel.

So unterscheidest du Sealday und Gerät:

1. Übergabezeit deutlich nach der geplanten Zeit: Sealday war spät (Worker, Server, Push-Dienst nicht erreichbar).
2. Übergabe pünktlich, Empfangsbestätigung deutlich später: Gerät oder Push-Dienst hat verzögert (ausgeschaltet, offline, Energiesparen).
3. Übergabe pünktlich, keine Empfangsbestätigung: Die Nachricht kam nie beim Service Worker an, oder die Bestätigung scheiterte (offline, alte App-Version). Auf dem Gerät die Mitteilungseinstellungen prüfen.

## Was Sealday bestimmt und was nicht

| Schritt | Verantwortlich | Was Sealday darüber weiß |
|---|---|---|
| Fälligkeit, Reservierung, Wiederholung, Übergabe | Sealday | alles, mit Zeitpunkt |
| Annahme der Nachricht | Push-Dienst (Apple, Google, Mozilla, Microsoft) | HTTP-Antwort |
| Aufbewahren, solange das Gerät aus ist | Push-Dienst | nichts. Die TTL ist eine Obergrenze, kein Versprechen. Apple nennt höchstens 30 Tage und begrenzt die Zahl gespeicherter Nachrichten |
| Zeitpunkt der Auslieferung | Push-Dienst, Netz, Energiesparen | nichts bis zur Bestätigung. `Urgency: high` ist eine Bitte |
| Start des Service Workers | Browser, Betriebssystem | Empfangsbestätigung, wenn das Gerät online ist |
| Anzeige, Ton, Sperrbildschirm, Fokus | Betriebssystem, Einstellungen | nichts |
| Gesehen oder gelesen | Mensch | nichts |

Sealday arbeitet in Durchläufen von 30 Sekunden und sendet nacheinander. Eine Übergabe liegt daher meist innerhalb einer Minute nach der gewählten Uhrzeit, bei vielen gleichzeitigen Erinnerungen oder langsamem Push-Dienst später. Eine sekundengenaue Zustellung gibt es nicht.

Quellen: [Apple, Sending web push notifications](https://developer.apple.com/documentation/usernotifications/sending-web-push-notifications-in-web-apps-and-browsers), [WebKit, Enforce silent push quota](https://webkit.googlesource.com/WebKit/+/108ccb442e40e9705d212e74c1f213e3b5a0ea05), [Chrome, Budget API](https://developer.chrome.com/blog/budget-api).

## Grenzen

- Auf dem Gerät wird die Ablaufprüfung mit dessen Uhr gemacht. Geht sie Stunden vor, kann eine gültige Erinnerung verworfen werden.
- Browser erwarten zu jeder Push-Nachricht eine sichtbare Mitteilung. WebKit entfernt ein Abo laut Quellcode nach drei stillen Nachrichten, Chrome kann stattdessen einen eigenen Hinweis anzeigen. Weil die TTL verspätete Nachrichten fast immer vorher stoppt, sollte das selten vorkommen. Erkennt Sealday das beendete Abo, meldet es die App beim nächsten Öffnen.
- Zwischen Annahme durch den Push-Dienst und dem Speichern des Ergebnisses kann der Worker abstürzen. Dann wird erneut gesendet, außer das Gerät hat den Empfang schon bestätigt. Genau einmal lässt sich mit Web Push nicht garantieren.
- 401 und 403 gelten als endgültig, weil sie meist an den VAPID-Schlüsseln liegen. Nach der Korrektur hilft „Heute erneut erinnern“.
- Deaktivieren und neu aktivieren legt ein neues Gerät an. Ist heute Geburtstag und die Uhrzeit vorbei, kommt die Erinnerung dann erneut.
- Kein Push-Dienst garantiert die Zustellung. Apple und Google können Nachrichten verwerfen, drosseln oder bündeln.
- iPhone: Web Push nur in der zum Home-Bildschirm hinzugefügten App (iOS 16.4 oder neuer). Fokus-Modi und „Zusammenfassung“ können Mitteilungen zurückhalten.
- Samsung und andere Android-Geräte: Energiesparen, „Schlafende Apps“ und Akkuoptimierung für den Browser können Push trotz hoher Dringlichkeit verzögern.
- Ein Gerät, das bis nach Kartenablauf aus bleibt, bekommt die Erinnerung nicht mehr. Das ist gewollt, weil die Karte dann nicht mehr gilt.
- Die Empfangsbestätigung kommt nur, wenn das Gerät nach dem Empfang kurz online ist und die aktuelle `sw.js` geladen hat.
- Bricht die Verbindung ab, nachdem der Push-Dienst angenommen hat, aber bevor Sealday die Antwort bekam, wird erneut gesendet. Topic und Tag verhindern dann meist eine zweite sichtbare Mitteilung.
- Mehrere Geräte pro Konto: Jedes Gerät hat eigene Uhrzeit, Zeitzone, Modus und Erinnerungen. „Heute erneut erinnern“ wirkt nur auf das Gerät, auf dem man tippt.

## Tests

`api/cards/test_reliability.py` deckt die 16 zuerst geforderten Fälle ab, `api/cards/test_delivery.py` die weiteren Randfälle, `scripts/test_service_worker.mjs` die Logik der `sw.js`, `api/cards/test_migrations.py` die Migration mit bestehenden Zeilen. Der Push-Dienst ist überall simuliert. `TransportTests` nutzt dabei die echte Push-Bibliothek gegen einen lokalen HTTP-Server. Die Tests prüfen, was Sealday wann übergibt, nicht die echte Zustellung.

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

| Weitere Randfälle | Test |
|---|---|
| TTL und Versand kurz vor Ablauf | `test_ttl_never_reaches_past_the_card`, `test_card_expiring_during_a_tick_is_not_sent` |
| Verspätete Nachricht auf dem Gerät | `test_service_worker.mjs`: „reminder after the card expired …“ |
| Langsamer Push-Dienst | `test_slow_push_service_does_not_age_leases_retries_or_heartbeat` |
| Vier echte parallele Worker | `test_real_parallel_workers_send_each_reminder_once` |
| Änderung während eines Durchlaufs | `test_settings_changed_during_a_tick_count` |
| Kein versehentlicher Doppelversand | `test_mode_change_after_handover_sends_nothing`, `test_correcting_only_the_time_zone_sends_nothing_again`, `test_confirmation_without_an_answer_stops_the_retry` |
| Zusätzliche Erinnerungen bleiben | `test_second_reminder_of_the_smart_mode_still_comes`, `test_late_confirmation_does_not_cancel_a_planned_reminder` |
| Absturz, langer Ausfall, Jahreswechsel | `test_reminder_asked_for_again_survives_a_crash`, `test_outage_beyond_the_card_leaves_a_trace`, `test_outage_over_new_year` |
| Unlesbarer Datensatz, totes Abo | `test_one_unreadable_record_does_not_stop_the_others`, `test_one_dead_subscription_does_not_affect_other_devices`, `test_app_learns_that_its_subscription_is_gone` |
| Neue Uhrzeit bei offener Wiederholung | `test_new_hour_moves_a_waiting_retry`, `test_earlier_hour_keeps_a_waiting_retry`, `test_mode_change_replaces_an_open_reminder` |
| 10 × 10 Zeitzonen, alle Stunden und Modi | `test_every_zone_and_hour_gets_exactly_one_main_reminder`, `test_card_that_ends_before_the_chosen_hour` |
| Fehlende und doppelte Stunde | `test_missing_and_repeated_hours` |
| Absturz direkt nach dem Heartbeat, Fehler beim Nachtragen | `test_crash_right_after_the_heartbeat_leaves_a_trace`, `test_tracing_an_outage_never_blocks_sending` |
| „Nicht erinnert“ nennt nur wirklich Vergessene | `test_missed_never_lists_someone_already_reminded`, `test_missed_lists_a_person_once` |
| Konten getrennt, neue Felder | `test_new_fields_and_actions_stay_within_the_account` |
| Verschlüsselung, Header, Antworten des Push-Dienstes | `TransportTests` |
| Migration 0008 und Rückweg zur vorigen Version | `NoticeLifecycleMigrationTests` |
| Weitere Anlässe: Versand, Texte, alte Service Worker, Schaltjahr, Zeitzonen, Ausfall, Trennung von Geburtstagen | `test_occasions.py`, `test_own_recipient.py`, `test_service_worker.mjs` |
| Heiligabend, Weihnachten und Silvester: alle IANA-Zeitzonen, vorhandene Neujahrskarten, Jahreswechsel, 00:59:59 und 01:00:00 Uhr, Nachholen, Textlöschung | `test_holidays.py` |
| Neue, geänderte und gelöschte Einträge, Uhrzeit, Aus- und Einschalten: ohne Doppelung, ohne neue Anmeldung | `test_plan_updates.py` |
| Eine Erinnerung je Gerät, Feiertag und Jahr: zehn Karten, zehnmal öffnen, Neustart, parallele Worker, Wiederholung, Nachholen, Zeitzonen, Übergang vom vorigen Stand | `test_holiday_reminders.py` |
| Wiederholungsregeln gegen veröffentlichte Daten und Kalenderblätter, Schalttag, Tagesgrenzen in allen Zeitzonen, doppelte Anlässe, Vorschau gegen echten Versand | `test_repeats.py`, `repeats.spec.ts` |
| Eigene Uhrzeit, stiller Tag, Vorlauf vor Anlässen | `test_choices.py`, `reminders.spec.ts` |
| Vorlauf: Versand, Texte, alte Service Worker, Jahreswechsel, Schaltjahr, Zeitzonen, spätes Einschalten, Ausfall | `test_early.py`, `test_service_worker.mjs` |
| Keine Personendaten im Protokoll | `test_logs_hold_no_personal_data` |

**Ergebnis vom 22.12.2026**, Branch mit übernommenem `main` (`4400bd3`) nach dem Review: `sh test.sh` erfolgreich (7 Prüfungen der Bereitstellung, 133 Django-Tests mit PostgreSQL, öffentliches und privates Gateway), 5 Service-Worker-Tests, Frontend-Build, Kartentexte und ShellCheck erfolgreich. Der Bereich „Erinnerungen“ wurde mit simuliertem Push bei 320, 768 und 1280 Pixeln angesehen.

Echte Geräte prüft nur der [Gerätetest](GERAETETEST.md). Der Betreiber hat ihn am 22.12.2026 als bestanden gemeldet, Einzelergebnisse sind nicht festgehalten.

## Deployment auf dem GEEKOM

Alle Befehle laufen auf dem GEEKOM in bash, der Reihe nach. Bei einer Fehlermeldung stoppen. Bis zum Neustart in Schritt 5 läuft die alte Version weiter. Am besten an einem Tag ohne Geburtstag aktualisieren (Grund unter „Was das Update an den Daten ändert“).

Ohne öffentliche Karten `public-api public-web` in den Befehlen weglassen.

### 1. Ausgangslage prüfen

```bash
cd ~/presentcards && git status --short && git log --oneline -1 && df -h / && sudo docker compose ps
```

Die Zeile mit dem Commit notieren. Zeigt `git status` geänderte Dateien (`M`), stoppen. `?? .private/` und `?? compose.override.yaml` sind in Ordnung: Das ist die private Serverkonfiguration, seit dem 22.12.2026 blendet `.gitignore` sie aus. Für die neuen Images sollten einige GB frei sein.

### 2. Alte Version für den Rückweg merken

Vor dem Pull den aktuellen Stand noch einmal bauen und unter `vorher` ablegen. Die laufende App bleibt unberührt:

```bash
sudo docker compose build && for i in $(sudo docker compose config --images | grep -v postgres | sort -u); do sudo docker image tag "$i" "$i:vorher"; done
```

Das Bauen ist nötig, weil die Image-Namen nicht immer auf die laufende Version zeigen. Zu erkennen ist das an `sha256:…` in der Spalte IMAGE von `docker compose ps`. Den Befehl nach dem Pull nicht wiederholen, sonst zeigt `vorher` auf die neue Version.

### 3. Neuen Stand holen

```bash
git pull --ff-only origin main
```

Das ändert nur Dateien, noch nicht die laufende App.

### 4. Sichern

Gibt es die automatische Sicherung noch nicht, jetzt einrichten. Das Skript macht sofort eine Sicherung und spielt sie zur Probe in eine Wegwerf-Datenbank ein:

```bash
sudo bash scripts/install-backup.sh
```

Danach die Passphrase in den Passwortmanager übernehmen, siehe [BACKUP.md](BACKUP.md).

Ist sie schon eingerichtet, stattdessen von Hand sichern und zur Probe einspielen:

```bash
sudo systemctl start sealday-backup.service && sudo bash scripts/restore-backup.sh --test
```

Nur weitermachen, wenn „Probe erfolgreich“ erscheint und die Zahl der Konten und Geburtstage stimmt.

### 5. Bauen, migrieren, neu starten

```bash
sudo docker compose build --pull migrate api worker web public-api public-web && sudo docker compose run --rm --no-deps migrate && sudo docker compose up -d --no-deps api worker web public-api public-web
```

### 6. Prüfen

```bash
sudo docker compose ps
```

```bash
sudo docker compose logs --tail 40 worker
```

- Alle Dienste stehen auf „Up“, der Worker meldet keine Fehler.
- In den Logs von `api` steht beim Start „Control server error … Read-only file system“. Das ist harmlos: Der Container darf absichtlich nicht auf seine Festplatte schreiben.
- Anmelden: Alle Geburtstage sind da.
- Admin → Statistik → Zustellung zeigt „Worker zuletzt aktiv: vor … s“.
- Auf jedem Handy die App einmal öffnen, damit die neue `sw.js` geladen wird. Danach folgt der [Gerätetest](GERAETETEST.md).

### Rückweg

Die gemerkten Images wieder verwenden. Datenbank und Migrationen bleiben, wie sie sind:

```bash
for i in $(sudo docker compose config --images | grep -v postgres | sort -u); do sudo docker image tag "$i:vorher" "$i:latest"; done && sudo docker compose up -d --no-deps --no-build api worker web public-api public-web
```

Der alte Code kann mit den neuen Spalten weiter lesen und schreiben. Eine Sicherung zurückzuspielen ist dafür nicht nötig. Nach einem Rückweg auf eine Version vor `0007_phase_one` das nächste Update nicht an einem Geburtstag machen: Die alte Version hält die Übergabe nicht fest, die neue würde die Erinnerung dieses Tages deshalb noch einmal senden.

Hat die alte Version noch keine `healthcheck.py`, zeigt Docker ihre Dienste danach als „unhealthy“. Sie laufen trotzdem.

### Was das Update an den Daten ändert

Die Migrationen ergänzen nur Spalten, Tabellen und Indizes. `0008_notice_lifecycle` ordnet vorhandene Erinnerungen ein: übergeben bleibt übergeben, wartende Wiederholungen bleiben wartend, alle anderen gelten als fehlgeschlagen. Nichts davon wird nachträglich gesendet. `0009_occasions` und `0010_occasion_cascade` legen zwei neue Tabellen an und ändern keine vorhandene, `0011_early_reminder` und `0012_early_cascade` ebenso. `0013_occasion_cards` und `0014_signature` ergänzen Spalten für die Karten. `0015_signer` und `0016_signer_cascade` legen eine neue Tabelle für Absender an. `0017_occasion_recipient` und `0018_occasion_account_cascade` ergänzen Anlässe ohne gespeicherte Person, `0019_occasion_plural` die Anrede auf der Karte. `0020_occasion_voice` ergänzt „Sie“ und „wir“ und hält bei vorhandenen Hochzeits- und Hochzeitstagskarten die Anrede „ihr“ fest.

Versionen vor `0007_phase_one` haben die Übergabe noch nicht festgehalten. Kommt der Server von einem solchen Stand, zeigt die App eine heute schon gesendete Erinnerung bis zum Ende des Tages als fehlgeschlagen an. An einem Tag ohne Geburtstag fällt das nicht auf.

### Was geprobt ist

Am 22.12.2026 lokal mit erfundenen Daten: Update von den Ständen `4a2004f` und `47700ee` (beide 20.12.) mit der Zusatzkonfiguration aus [TAILSCALE-HOSTING-ANLEITUNG.md](TAILSCALE-HOSTING-ANLEITUNG.md), Sicherung mit Probe-Wiederherstellung, Rückweg und erneutes Update. Anmeldung, Geburtstage und Kartenlinks blieben erhalten. Am selben Tag auf dem GEEKOM von `47700ee` auf `f58e3aa` aktualisiert, mit eingerichteter Sicherung und erfolgreicher Probe-Wiederherstellung. Der Betreiber hat danach den Gerätetest als bestanden gemeldet. Noch nicht bestätigt: der erste nächtliche Lauf der Sicherung.
