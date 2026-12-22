# Gerätetest: Erinnerungen auf iPhone und Android

Die automatischen Tests simulieren den Push-Dienst. Ob eine Mitteilung auf einem echten Gerät erscheint, zeigt nur dieser Test von Hand. **Stand 22.12.2026: noch auf keinem Gerät durchgeführt.**

## Vorbereitung

- Der zu prüfende Stand läuft auf dem Server, und Admin → Statistik zeigt „Worker zuletzt aktiv: vor … s“.
- Testkonto mit erfundener Person, Geburtstag heute, Zeitzone wie das Gerät.
- App auf jedem Gerät einmal öffnen, damit die aktuelle `sw.js` geladen wird.
- Datum und Uhrzeit des Geräts auf „automatisch“. Eine stark falsche Geräteuhr kann eine gültige Erinnerung als abgelaufen verwerfen.
- „Übergabe“ und „Empfang“ ablesen unter Erinnerungen → Heute → „Status aktualisieren“.

**iPhone:** iOS 16.4 oder neuer. Sealday vom Home-Bildschirm öffnen, nicht im Safari-Tab. Einstellungen → Mitteilungen → Sealday: erlaubt, Sperrbildschirm und Banner an. Fokus und geplante Zusammenfassung aus.

**Android:** App über Chrome oder Samsung Internet installieren. Mitteilungen für Browser und Website erlauben. Bei Samsung zusätzlich Einstellungen → Apps → Browser → Akku auf „Nicht eingeschränkt“, und der Browser darf nicht unter „Schlafende Apps“ stehen.

## Matrix

Ergebnis eintragen: ok, Fehler oder nicht geprüft, dazu Übergabe- und Empfangszeit.

| Nr. | Ablauf | Erwartet | iPhone | Samsung | Anderes Android |
|---|---|---|---|---|---|
| 1 | Nächste volle Stunde speichern, Gerät gesperrt liegen lassen | Übergabe innerhalb etwa einer Minute, eine Mitteilung | nicht geprüft | nicht geprüft | nicht geprüft |
| 2 | Wie 1, App dabei geöffnet | eine Mitteilung, Empfang bestätigt | nicht geprüft | nicht geprüft | nicht geprüft |
| 3 | Gerät vor der Uhrzeit ausschalten, 1 bis 2 Stunden danach einschalten und entsperren | Übergabe pünktlich, Mitteilung nach dem Einschalten, Empfang später | nicht geprüft | nicht geprüft | nicht geprüft |
| 4 | Wie 3, aber Flugmodus statt aus | wie 3 | nicht geprüft | nicht geprüft | nicht geprüft |
| 5 | Gerät vor der Uhrzeit ausschalten, erst nach 00:01 Uhr des Folgetags einschalten | keine Mitteilung | nicht geprüft | nicht geprüft | nicht geprüft |
| 6 | Uhrzeit vor dem Versand um eine Stunde nach hinten stellen | nur eine Mitteilung, zur neuen Uhrzeit | nicht geprüft | nicht geprüft | nicht geprüft |
| 7 | Nach dem Empfang Uhrzeit und Zeitzonen-Modus ändern | keine zweite Mitteilung | nicht geprüft | nicht geprüft | nicht geprüft |
| 8 | „Heute erneut erinnern“ antippen | eine weitere Mitteilung, sie ersetzt die erste | nicht geprüft | nicht geprüft | nicht geprüft |
| 9 | Drei Personen mit Geburtstag heute | drei getrennte Mitteilungen | nicht geprüft | nicht geprüft | nicht geprüft |
| 10 | Mitteilung antippen | die richtige Person öffnet sich | nicht geprüft | nicht geprüft | nicht geprüft |
| 11 | „Namen anzeigen“ aus, dann an | Name nur im zweiten Fall sichtbar | nicht geprüft | nicht geprüft | nicht geprüft |
| 12 | Energiesparmodus an | Mitteilung kommt, Verspätung notieren | nicht geprüft | nicht geprüft | nicht geprüft |
| 13 | Gerät mindestens 8 Stunden unbenutzt (über Nacht) | Mitteilung kommt, Verspätung notieren | nicht geprüft | nicht geprüft | nicht geprüft |
| 14 | Fokus oder „Nicht stören“ an | still einsortiert, Verhalten notieren | nicht geprüft | nicht geprüft | nicht geprüft |
| 15 | Mitteilungen im System verbieten, App öffnen | App zeigt „blockiert“ oder den Hinweis, dass Erinnerungen nicht mehr aktiv sind | nicht geprüft | nicht geprüft | nicht geprüft |
| 16 | Worker vor der Uhrzeit stoppen, 10 Minuten danach starten | App meldet, dass der Versand stillsteht; danach kommt die Mitteilung | nicht geprüft | nicht geprüft | nicht geprüft |
| 17 | Server vor der Uhrzeit neu starten | eine Mitteilung, keine doppelte | nicht geprüft | nicht geprüft | nicht geprüft |
| 18 | Testperson in Shanghai, Uhrzeit 20:00, Gerät in Deutschland | Mitteilung um 20:00 am Tag davor | nicht geprüft | nicht geprüft | nicht geprüft |

Zu jedem Durchlauf notieren: Datum, Gerät, Systemversion, Browserversion, Commit.

## Ergebnis lesen

- Übergabe zu spät: Ursache bei Sealday. `sudo docker compose logs --tail 100 worker` ansehen.
- Übergabe pünktlich, Empfang spät: Gerät oder Push-Dienst hat verzögert.
- Übergabe pünktlich, Mitteilung da, kein Empfang: Die Bestätigung kam nicht durch, etwa weil das Gerät sofort wieder offline war.
- Übergabe pünktlich, beides fehlt: Systemeinstellungen prüfen, dann Erinnerungen aus- und einschalten.
