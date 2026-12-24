# Gerätetest: Erinnerungen auf iPhone und Android

Die automatischen Tests simulieren den Push-Dienst. Ob eine Mitteilung auf einem echten Gerät erscheint, zeigt nur dieser Test von Hand. **Stand 23.12.2026: vom Betreiber als bestanden gemeldet**, die Abläufe 1 bis 18 am 22.12., die Abläufe 19 bis 21 zu Anlässen am 23.12. Geräte, Systemversionen, Zeiten und Einzelergebnisse sind nicht festgehalten, deshalb steht in der Matrix „keine Angabe“. Beim nächsten Durchlauf bitte eintragen.

## Vorbereitung

- Der zu prüfende Stand läuft auf dem Server, und Admin → Statistik zeigt „Worker zuletzt aktiv: vor … s“.
- Testkonto mit erfundener Person, Geburtstag heute, Zeitzone wie das Gerät.
- App auf jedem Gerät einmal öffnen, damit die aktuelle `sw.js` geladen wird.
- Datum und Uhrzeit des Geräts auf „automatisch“. Eine stark falsche Geräteuhr kann eine gültige Erinnerung als abgelaufen verwerfen.
- „Übergabe“ und „Empfang“ ablesen unter Erinnerungen → Heute → „Status aktualisieren“.

**iPhone:** iOS 16.4 oder neuer. Sealday vom Home-Bildschirm öffnen, nicht im Safari-Tab. Einstellungen → Mitteilungen → Sealday: erlaubt, Sperrbildschirm und Banner an. Fokus und geplante Zusammenfassung aus.

**Android:** App über Chrome oder Samsung Internet installieren. Mitteilungen für Browser und Website erlauben. Bei Samsung zusätzlich Einstellungen → Apps → Browser → Akku auf „Nicht eingeschränkt“, und der Browser darf nicht unter „Schlafende Apps“ stehen.

## Matrix

Ergebnis eintragen: ok, Fehler oder nicht geprüft (bisher „keine Angabe“), dazu Übergabe- und Empfangszeit.

| Nr. | Ablauf | Erwartet | iPhone | Samsung | Anderes Android |
|---|---|---|---|---|---|
| 1 | Nächste volle Stunde speichern, Gerät gesperrt liegen lassen | Übergabe innerhalb etwa einer Minute, eine Mitteilung | keine Angabe | keine Angabe | keine Angabe |
| 2 | Wie 1, App dabei geöffnet | eine Mitteilung, Empfang bestätigt | keine Angabe | keine Angabe | keine Angabe |
| 3 | Gerät vor der Uhrzeit ausschalten, 1 bis 2 Stunden danach einschalten und entsperren | Übergabe pünktlich, Mitteilung nach dem Einschalten, Empfang später | keine Angabe | keine Angabe | keine Angabe |
| 4 | Wie 3, aber Flugmodus statt aus | wie 3 | keine Angabe | keine Angabe | keine Angabe |
| 5 | Gerät vor der Uhrzeit ausschalten, erst nach 00:01 Uhr des Folgetags einschalten | keine Mitteilung | keine Angabe | keine Angabe | keine Angabe |
| 6 | Uhrzeit vor dem Versand um eine Stunde nach hinten stellen | nur eine Mitteilung, zur neuen Uhrzeit | keine Angabe | keine Angabe | keine Angabe |
| 7 | Nach dem Empfang Uhrzeit und Zeitzonen-Modus ändern | keine zweite Mitteilung | keine Angabe | keine Angabe | keine Angabe |
| 8 | „Heute erneut erinnern“ antippen | eine weitere Mitteilung, sie ersetzt die erste | keine Angabe | keine Angabe | keine Angabe |
| 9 | Drei Personen mit Geburtstag heute | drei getrennte Mitteilungen | keine Angabe | keine Angabe | keine Angabe |
| 10 | Mitteilung antippen | die richtige Person öffnet sich | keine Angabe | keine Angabe | keine Angabe |
| 11 | „Namen anzeigen“ aus, dann an | Name nur im zweiten Fall sichtbar | keine Angabe | keine Angabe | keine Angabe |
| 12 | Energiesparmodus an | Mitteilung kommt, Verspätung notieren | keine Angabe | keine Angabe | keine Angabe |
| 13 | Gerät mindestens 8 Stunden unbenutzt (über Nacht) | Mitteilung kommt, Verspätung notieren | keine Angabe | keine Angabe | keine Angabe |
| 14 | Fokus oder „Nicht stören“ an | still einsortiert, Verhalten notieren | keine Angabe | keine Angabe | keine Angabe |
| 15 | Mitteilungen im System verbieten, App öffnen | App zeigt „blockiert“ oder den Hinweis, dass Erinnerungen nicht mehr aktiv sind | keine Angabe | keine Angabe | keine Angabe |
| 16 | Worker vor der Uhrzeit stoppen, 10 Minuten danach starten | App meldet, dass der Versand stillsteht; danach kommt die Mitteilung | keine Angabe | keine Angabe | keine Angabe |
| 17 | Server vor der Uhrzeit neu starten | eine Mitteilung, keine doppelte | keine Angabe | keine Angabe | keine Angabe |
| 18 | Testperson in Shanghai, Uhrzeit 20:00, Gerät in Deutschland | Mitteilung um 20:00 am Tag davor | keine Angabe | keine Angabe | keine Angabe |
| 19 | Person mit Geburtstag und zwei Anlässen heute, Namen aus | drei getrennte Mitteilungen, bei den Anlässen „Heute ist ein Anlass aus deiner Liste.“ | keine Angabe | keine Angabe | keine Angabe |
| 20 | Wie 19, Namen an, „Heute erneut erinnern“ | die Mitteilungen nennen Name und Anlass, keine nennt einen Anlass Geburtstag | keine Angabe | keine Angabe | keine Angabe |
| 21 | Mitteilung zu einem Anlass antippen | die Karte im Bereich „Anlässe“ öffnet sich | keine Angabe | keine Angabe | keine Angabe |
| 22 | Bei einer Person mit Geburtstag in 3 Tagen vor der eingestellten Uhrzeit „3 Tage vorher“ wählen, auf einem Gerät Namen aus, auf dem anderen an | Mitteilung zur Uhrzeit mit dem Datum des Geburtstags, Name nur auf dem zweiten Gerät, nie „heute“ | keine Angabe | keine Angabe | keine Angabe |
| 23 | „7 Tage vorher“ bei einer Person mit Geburtstag in 3 Tagen wählen | heute keine Mitteilung, am Geburtstag wie gewohnt | keine Angabe | keine Angabe | keine Angabe |
| 24 | Drei Personen mit Weihnachten, am 25. Dezember | eine Mitteilung „Heute ist Weihnachten.“, am 24. Dezember keine, ein Tipp öffnet den Bereich „Anlässe“ | keine Angabe | keine Angabe | keine Angabe |
| 25 | Karte eines Anlasses teilen und auf einem anderen Handy über mobile Daten öffnen | Umschlag und Karte des Anlasses, in der gewählten Sprache, ohne Geburtstagstext | keine Angabe | keine Angabe | keine Angabe |
| 26 | Silvester eintragen, das Handy am 31. Dezember vor der eingestellten Uhrzeit ausschalten und zwischen 00:00 und 01:00 Uhr wieder einschalten | eine Mitteilung „Deine Karten zu Silvester und zum neuen Jahr sind bereit.“, um Mitternacht keine weitere | keine Angabe | keine Angabe | keine Angabe |
| 27 | Silvesterkarte am 1. Januar um 00:30 Uhr und nach 01:00 Uhr öffnen | um 00:30 Uhr geht sie auf, danach nicht mehr | keine Angabe | keine Angabe | keine Angabe |
| 28 | Eigenen Anlass heute für „Familie Müller“ ohne gespeicherte Person, Namen an, „Heute erneut erinnern“ und die Mitteilung antippen | die Mitteilung nennt „Familie Müller“ und den Anlass, ein Tipp öffnet die Karte | keine Angabe | keine Angabe | keine Angabe |

Zu jedem Durchlauf notieren: Datum, Gerät, Systemversion, Browserversion, Commit.

## Ergebnis lesen

- Übergabe zu spät: Ursache bei Sealday. `sudo docker compose logs --tail 100 worker` ansehen.
- Übergabe pünktlich, Empfang spät: Gerät oder Push-Dienst hat verzögert.
- Übergabe pünktlich, Mitteilung da, kein Empfang: Die Bestätigung kam nicht durch, etwa weil das Gerät sofort wieder offline war.
- Übergabe pünktlich, beides fehlt: Systemeinstellungen prüfen, dann Erinnerungen aus- und einschalten.
