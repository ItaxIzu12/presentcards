# Persönlicher Kontext: Stufe 3

Stand: 23.12.2026. **Freigegeben am 23.12.2026. Der Vorlauf ist umgesetzt, seit dem 27.12.2026 auch Beziehung, Sprache und Anrede (Abschnitt 5) und der Rückblick (Abschnitt 4). Zweiter Faktor und Notiz noch nicht.** Grundlage sind [ROADMAP.md](ROADMAP.md) (Stufe 3) und [ARCHITEKTUR.md](ARCHITEKTUR.md) (Zielarchitektur).

## Ziel

Sealday hilft schon vor dem Geburtstag und merkt sich, was du über einen Menschen wissen willst:

1. **Vorlauf:** eine zusätzliche Erinnerung einige Tage vorher, je Person einschaltbar.
2. **Zweiter Faktor:** ein Code aus einer Authenticator-App bei der Anmeldung (R3).
3. **Notiz:** ein privates Textfeld je Person, zum Beispiel für Geschenkideen.
4. **Rückblick:** in welchen Jahren du die Karte geteilt hast.

Nicht enthalten: Vorlauf für andere Anlässe, mehrere Vorläufe je Person, Aufgabenlisten, Preise oder Links zu Geschenken, Dateien, Suche in Notizen.

## Was sich gegenüber dem bisherigen Plan ändert

Der Stand `53cef44` lief dafür in einer Wegwerf-Datenbank gegen Zeilen und Spalten, wie Stufe 3 sie anlegen könnte.

| Naheliegende Annahme | Ergebnis | Vorschlag |
|---|---|---|
| Der Vorlauf ist eine weitere Art (`kind`) in `Notice` | Die Geburtstagserinnerung geht weiter hinaus. Am Geburtstag gilt die Person aber schon vorher als „übergeben“, und eine verpasste Geburtstagserinnerung fehlt unter „Nicht erinnert“, wenn der Vorlauf in derselben Woche ankam. Nach einem Rückweg löscht der vorige Stand offene Vorläufe | eigene Tabelle, wie bei den Anlässen |
| Der Worker findet den Vorlauf von selbst | Er lädt nur Personen mit Geburtstag gestern, heute oder morgen. Sieben Tage vorher findet er niemanden | eigene Abfrage, um die Vorlauftage verschoben |
| Die Notiz ist eine Spalte in `Person` | Für den Rückweg wäre das in Ordnung, der vorige Stand lässt sie unverändert. Der öffentliche Kartendienst liest aber beim Öffnen einer Karte jede Spalte von `Person`, also auch die Notiz | eigene Tabelle, die der Kartendienst nie abfragt |
| Der Rückblick zeigt sofort etwas | `CardEvent` gibt es erst seit dem 20.12.2026. Ältere Karten sind nicht erfasst | nur Jahre mit Eintrag zeigen, nie „nicht geteilt“ behaupten |

## 1. Vorlauf

### Verhalten

- Im Editor je Person: „Vorher erinnern“ mit Nein, 3, 7 oder 14 Tagen. Standard ist Nein. Die Auswahl wird mit der Person gespeichert und geht deshalb auch beim Anlegen.
- Die Mitteilung kommt zur Uhrzeit des Geräts, in der Zeitzone des Geräts. Der Modus (nach deiner oder ihrer Zeit) spielt keine Rolle, denn hier geht es um deine Vorbereitung.
- Bei einem Ausfall des Servers gilt dieselbe Grenze: Nach mehr als 24 Stunden entfällt der Vorlauf, ohne Hinweis. Die Erinnerung am Geburtstag kommt trotzdem.
- Sie ist zusätzlich. Die Erinnerung am Geburtstag bleibt unverändert.
- Neu angelegt wird sie nur innerhalb von 24 Stunden nach der geplanten Zeit. Wer drei Tage vor dem Geburtstag einen Vorlauf von sieben Tagen einschaltet, bekommt also nicht sofort eine Mitteilung.
- War das Handy aus, liefert der Push-Dienst nach, längstens bis zum Beginn des Geburtstags.

### Mitteilungstexte

| Mit Name | Ohne Name (Standard) |
|---|---|
| Lena hat am 15. März Geburtstag. | Am 15. März hat jemand aus deiner Liste Geburtstag. |

Der Text nennt das Datum statt „in 7 Tagen“, damit er auch bei verspäteter Zustellung stimmt. Die Notiz steht nie in einer Mitteilung.

### Technik

```text
EarlyReminder                     EarlyNotice
  person  → Person, eindeutig       early   → EarlyReminder (löscht mit)
  days    3 | 7 | 14                device  → Device (löscht mit)
                                    übrige Felder wie Notice
                                    eindeutig: early, device, year, kind
```

- Keine Zeile bedeutet: aus. Es gibt keine neue Route. `save` nimmt das Feld `early` an (0, 3, 7 oder 14); fehlt es, weil eine ältere Oberfläche speichert, bleibt die Auswahl unverändert.
- `reminders.py` und `worker.py` arbeiten heute mit Person oder Anlass. Der Vorlauf wird der dritte Fall mit denselben Regeln für Reservierung, Wiederholung und Bestätigung. Sein Zeitfenster berechnet `calendar.py`.
- **Service Worker Version 3:** Version 2 würde „Lena hat heute Geburtstag“ anzeigen. Der Vorlauf geht deshalb nur an Geräte, die Version 3 gemeldet haben. Der Weg dafür besteht seit Stufe 2.
- Eigener Signaturzweck für die Empfangsbestätigung, eigenes Topic und eigene Kennung der Mitteilung.
- Ändern sich Geburtsdatum oder Tage, werden Vorläufe für den alten Termin verworfen. Bei geänderter Zeitzone wird ein schon gesendeter nicht wiederholt.
- „Heute“, „Nicht erinnert“ und „Heute erneut erinnern“ bleiben bei Geburtstagen und Anlässen. „Nächste Erinnerung“ nennt auch den Vorlauf.
- Die Zustellstatistik zählt wie bisher nur Geburtstage.
- Die Überwachung zählt überfällige Vorläufe mit.

## 2. Zweiter Faktor

Die Anmeldeseite ist gewollt aus dem Internet erreichbar. Heute schützt nur das Passwort, was dahinter liegt. Mit Notizen wird das wichtiger.

- **Verfahren:** sechsstelliger Zeitcode (TOTP, RFC 6238). Er braucht nur die Standardbibliothek von Python, also keine neue Abhängigkeit und keinen fremden Dienst.
- **Einrichten** unter „Mein Konto“, mit Passwort und einem ersten gültigen Code. Danach enden alle anderen Sitzungen.
- **Ohne QR-Code:** Ein Link öffnet die Authenticator-App auf demselben Gerät, daneben steht der Schlüssel zum Abtippen. Ein QR-Code bräuchte eine neue Bibliothek oder eigenen Code dafür.
- **Wiederherstellung:** acht Codes zum einmaligen Gebrauch, nur als Hash gespeichert und nur einmal angezeigt.
- **Gerät und Codes verloren:** Ein Administrator entfernt den zweiten Faktor unter „Konten“, mit seinem eigenen Passwort. Für den Administrator selbst gibt es einen Befehl auf dem Server.
- **Limits:** Fehlversuche zählen je Konto, mit dem vorhandenen Zähler. Jeder Code gilt nur einmal.
- **Speicherung:** eigene Tabelle. Das Geheimnis ist mit einem aus `SECRET_KEY` abgeleiteten Schlüssel verschlüsselt. Export, Protokolle und Statistik enthalten es nicht.

**Rückweg:** Der vorige Stand kennt den zweiten Faktor nicht. Nach einem Rückweg genügt wieder das Passwort. Das gehört in die Anleitung.

## 3. Notiz

- Ein Feld je Person, höchstens 2.000 Zeichen, reiner Text. Im Editor ein eigener Abschnitt, sobald die Person gespeichert ist. Er wird wie ein Anlass für sich gespeichert.
- Hinweis am Feld: „Nur in deinem Konto sichtbar. Die Notiz liegt lesbar auf dem Server, wer ihn verwaltet, kann sie lesen.“
- Die Notiz bleibt nach dem Geburtstag stehen. Sie verschwindet, wenn du sie leerst oder die Person oder das Konto löschst, aus den Sicherungen nach spätestens sechs Monaten.
- `/api/state` enthält die Notiz nicht. Der Editor lädt sie erst beim Öffnen. So liegt sie nicht dauerhaft in jeder geöffneten Übersicht.
- Wurde die Notiz inzwischen auf einem anderen Gerät geändert, lehnt der Server das Speichern mit 409 ab. Der eigene Text bleibt im Feld stehen.

| Route | Eingabe | Antwort |
|---|---|---|
| `POST /api/notes/read` | `person` | Text und Stand |
| `POST /api/notes/save` | `person`, `text`, Stand beim Laden | neuer Stand |

Beide Routen sind privat, filtern nach `owner=r.user` und kommen in `test_isolation.py`. Der Gateway-Test erwartet dort 404. Der Export enthält Notizen.

## 4. Rückblick

- Im Editor und in der Kartenvorschau eine Zeile: „Karte geteilt: 2026, 2027“. Ohne Eintrag erscheint nichts.
- Keine neue Tabelle, keine Migration. Die Jahre kommen aus `CardEvent` mit der Art `shared` und stehen nur im privaten Teil von `show()`.
- „Geteilt“ heißt: Das Teilen-Menü wurde abgeschlossen oder der Link kopiert. Ob die Karte ankam, weiß Sealday nicht, und die Zählung kann ausfallen. Deshalb behauptet die App nie, eine Karte sei nicht geteilt worden.
- Ob die Karte geöffnet wurde, bleibt außen vor. Der Empfänger soll nicht nachverfolgt werden, und auch dein eigenes Öffnen des Links zählt mit. Gezählt wird schon der Aufruf der Seite, nicht das Öffnen des Umschlags. Der Eintrag dient nur der Statistik und steht im Datenexport.
- Der Rückblick enthält nur Jahreszahlen, keine Links, Texte oder Unterschriften. Er verlängert keine Karte: Ob ein Link gilt, rechnet allein `calendar.py`. `test_history.py` prüft das.
- Anlasskarten haben keinen Rückblick. `CardEvent` kennt nur Personen, dafür wären eine neue Tabelle und eine Freigabe nötig.
- `datenschutz.html` nennt den Rückblick als eigenen Zweck.

## 5. Beziehung, Sprache und Anrede

Umgesetzt am 27.12.2026 in `api/cards/relations.py` und `web/app/relations.ts`. Alles ist freiwillig und liegt im Formular in einem geschlossenen Abschnitt.

- **Beziehung:** Familie, Partner oder Partnerin, Freunde, Arbeitskollegen, Bekannte oder eine eigene Bezeichnung mit höchstens 30 Zeichen. Sie filtert Übersicht und Kalender, die Suche findet sie, und die Textvorlagen beginnen mit dem passenden Thema. Es gibt keine Rangfolge, keine Punkte und keine Auswertung.
- **Eigene Bezeichnungen** gibt es je Konto nur in einer Schreibweise. Wer „familie“ eintippt, bekommt „Familie“.
- **Sprache und Anrede** gelten für die Geburtstagskarte (neun Sprachen, seit dem 28.12.2026, mit den Anredeformen der jeweiligen Sprache, siehe [ANLAESSE.md](ANLAESSE.md), Abschnitt „Sprachen“) und als Vorauswahl für neue Anlasskarten. Vorhandene Anlasskarten und selbst geschriebene Texte ändern sich nie.
- **Wer schreibt:** „ich“ oder „wir“, vorgeschlagen nach den Unterschriften, gilt nur für die Geburtstagskarte. Es bleibt bestehen, wenn Text und Unterschriften nach dem Geburtstag gelöscht werden.
- **Speicherung:** Sprache, Anrede (`formal`, `plural`) und `we` sind Spalten von `Person`, denn sie stehen auf der Karte. Die Beziehung hat eine eigene Tabelle, die die Datenbankrolle des Kartendienstes nicht lesen darf. Alles gehört zum Export und verschwindet mit der Person.
- **Öffentliche Antwort:** `language`, `formal`, `plural` und `we` nur, wenn sie von Deutsch mit „ich“ und „du“ abweichen. Karten ohne Angabe antworten wie bisher.
- **Keine Doppelten:** Gleicher Name (ohne Groß- und Kleinschreibung) am selben Tag wird mit 409 abgelehnt. Bei gleichem Namen und anderem Tag erscheint nur ein Hinweis. Schon vorhandene Doppelte bleiben bearbeitbar. Wer bei einem Anlass den Namen einer gespeicherten Person eintippt, bekommt diese angeboten.
- **Anlässe bei der Person:** Das Formular listet sie auf und führt nach dem Speichern dorthin zurück.
- **Bewusst nicht dabei:** weitere Erinnerungsarten je Person. Dafür gibt es den Vorlauf.

**Rückweg:** Der vorige Stand kennt Spalten und Tabelle nicht. Er kann Personen weiter anlegen, speichern und löschen. Geburtstagskarten erscheinen dort wieder auf Deutsch mit „du“.

## Datenschutz

`datenschutz.html` wird jeweils im selben Pull Request ergänzt: Vorlauftage, zweiter Faktor, Notiz und Rückblick. Weil Notizen auch Persönliches über andere enthalten können, etwa zur Gesundheit, rät der Text ausdrücklich davon ab.

## Umsetzung in vier Pull Requests

| Reihenfolge | Inhalt | Migration |
|---|---|---|
| 1 | Vorlauf | `0011`, `0012`: zwei Tabellen, dann `ON DELETE CASCADE` |
| 2 | Zweiter Faktor | eine Tabelle, `ON DELETE CASCADE` |
| 3 | Notiz | eine Tabelle, `ON DELETE CASCADE` |
| 4 | Rückblick | keine |

Der Vorlauf steht vorn, weil er am meisten zum Zweck der App beiträgt und nicht vom zweiten Faktor abhängt. Die Notiz kommt erst nach dem zweiten Faktor. Jeder Teil ist für sich nutzbar und erfüllt die Pflichtteile aus `ROADMAP.md`.

Jeder Branch läuft vor dem Merge in der [Testumgebung](TESTUMGEBUNG.md). Vor dem Update der echten App gehört eine geprüfte Sicherung dazu.

### Tests

- Alle vorhandenen Tests für Geburtstage und Anlässe bestehen unverändert.
- **Vorlauf:** Jahreswechsel (Geburtstag am 3. Januar), 29. Februar, Sommerzeit, andere Zeitzone, spätes Einschalten, Ausfall des Workers, Service Worker der Versionen 2 und 3.
- **Zweiter Faktor:** falscher, abgelaufener und schon benutzter Code, Limit, Wiederherstellungscodes, Entfernen durch den Administrator, Anmeldung ohne zweiten Faktor wie bisher.
- **Notiz:** Ein eindeutiger Text wird gespeichert. Danach darf er in keiner öffentlichen Antwort, keiner Mitteilung, keinem Protokoll und keiner Statistik vorkommen.
- **Rückweg:** Der vorige Stand läuft gegen das neue Schema mit Daten. Er sendet Geburtstage und Anlässe, zeigt den richtigen Stand und löscht Personen, Geräte und Konten.
- Browsertests für Bedienung, Tastatur, 320 Pixel und Barrieren.

Nur von Hand prüfbar: der Vorlauf auf echten Handys und der Link zur Authenticator-App.

### Rückweg

Für den Vorlauf geprobt mit dem Stand `53cef44` gegen das neue Schema: Er sendet Geburtstage und Anlässe, speichert Personen und löscht Personen, Geräte und Konten samt der neuen Zeilen. Die Auswahl bleibt gespeichert, Vorläufe sendet er nicht.

## Entscheidungen

| Frage | Empfehlung | Warum |
|---|---|---|
| Zweiter Faktor vor den Notizen? | ja | die Anmeldung bleibt öffentlich |
| Pflicht oder freiwillig? | freiwillig, mit Hinweis am Notizfeld. Für Administratoren dringend empfohlen | wer keine Notizen schreibt, braucht keinen zusätzlichen Schritt |
| Vorlauf je Person oder für alle? | je Person | ein Geschenk besorgst du nur für wenige, sonst kommt zu jedem Geburtstag eine zweite Mitteilung |
| Vorlauf auch für Anlässe? | später, wenn er bei Geburtstagen genutzt wird | hält den ersten Schritt klein |
| Welche Abstände? | 3, 7 und 14 Tage | reicht zum Bestellen, ohne freies Zahlenfeld |
