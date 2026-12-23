# Weitere Anlässe: Stufe 2

Stand: 23.12.2026. **Freigegeben am 23.12.2026. Unterbau (Teil 1) und Oberfläche (Teil 2) sind umgesetzt.** Grundlage sind [ROADMAP.md](ROADMAP.md) (Stufe 2) und [ARCHITEKTUR.md](ARCHITEKTUR.md) (Zielarchitektur).

## Ziel

Zu einer Person lassen sich neben dem Geburtstag weitere jährliche Anlässe eintragen. Sealday zeigt sie in Übersicht und Kalender und erinnert daran.

Nicht enthalten: Karten und Links für Anlässe, ein Jahr („10. Hochzeitstag“), einmalige Termine, Vorlauf, Notizen, ein Namenstagskalender.

## Was sich gegenüber dem bisherigen Plan ändert

Drei Annahmen aus der ersten Fassung von Roadmap und Architektur wurden vor der Umsetzung gegen den Code und eine Wegwerf-Datenbank geprüft. Alle drei stimmten nicht.

| Bisherige Annahme | Ergebnis des Versuchs | Umsetzung |
|---|---|---|
| Anlass-Erinnerungen stehen in `Notice`, mit einer leeren Spalte `occasion` | Nach einem Rückweg hält die alte Version eine Anlass-Zeile für die Geburtstagserinnerung derselben Person und desselben Jahres. Sie zeigt „übergeben“ und **sendet die Geburtstagserinnerung nicht** | eigene Tabelle `OccasionNotice`, die die alte Version nicht sieht |
| Die neue Tabelle stört den vorigen Stand nicht | Die alte Version kann Personen und Geräte nicht mehr löschen, sobald Anlass-Zeilen auf sie verweisen. Django löscht abhängige Zeilen selbst und kennt die neue Tabelle dort nicht | Fremdschlüssel in der Datenbank mit `ON DELETE CASCADE`. Im Versuch funktioniert das Löschen damit |
| Der Service Worker braucht nur zusätzliche Felder | Ein noch nicht aktualisierter Service Worker macht aus jeder Anlass-Mitteilung „Lena hat heute **Geburtstag**“ | Anlass-Erinnerungen gehen nur an Geräte, deren Service Worker sich als aktuell gemeldet hat |

## Datenmodell

```text
Occasion
  person      → Person (löscht mit)
  kind        wedding | nameday | custom
  label       nur bei custom, 1 bis 60 Zeichen
  day, month

OccasionNotice
  occasion    → Occasion (löscht mit)
  device      → Device (löscht mit)
  year, kind, status, attempts, due_at, retry_at, lease_until,
  delivered, received, error         wie bei Notice
  eindeutig: device, occasion, year, kind
```

- Höchstens 10 Anlässe je Person.
- `Notice` und `OccasionNotice` erben ihre Felder von einer gemeinsamen abstrakten Klasse. `Notice` bleibt in der Datenbank unverändert.
- Die Zeitzone ist die der Person. Ein Anlass liefert `day`, `month` und `zone`, mehr braucht `calendar.window()` nicht. Der 29. Februar fällt damit wie bei Geburtstagen auf den 28., auch das ist ausprobiert.
- Migration `0009` legt nur die zwei Tabellen an. Django 5.2 kann `ON DELETE CASCADE` nicht selbst setzen, das erledigt `0010` mit etwas SQL. Die Schlüssel entstehen erst am Ende von `0009`, deshalb sind es zwei Migrationen. Ein Test löscht Person, Gerät und Konto am ORM vorbei und prüft, dass nichts übrig bleibt.

## Schnittstelle

Neues Modul `api/cards/occasions.py`, nur private Routen:

| Route | Eingabe | Antwort |
|---|---|---|
| `POST /api/occasions/save` | `person`, `kind`, `label`, `day`, `month`, beim Ändern `id` | neuer Kontostand |
| `POST /api/occasions/delete` | `id` | neuer Kontostand |

- Alles wird nach `person__owner=r.user` gefiltert, Fremdes ergibt 404. Beide Routen kommen in `test_isolation.py`.
- `/api/state` liefert je Person `occasions` mit Beginn und Ende des nächsten Termins. Das steht nur im Zweig `private` von `show()`. Ältere Oberflächen ignorieren das Feld.
- Das ETag von `/api/state` muss Anlässe einschließen. Sonst sieht ein zweites Gerät Änderungen erst verspätet.
- `/api/push-status` kennzeichnet Anlässe in „Heute“, „Nächste“ und „Nicht erinnert“.
- Export: Anlässe samt Erinnerungen stehen unter der jeweiligen Person.
- `public_urls.py` und `Caddyfile.public` bleiben unverändert. Der Gateway-Test erwartet 404 für die neuen Routen.

## Erinnerungen

- **Dieselben Regeln:** Uhrzeit, Modus, Wiederholungen, Nachholen, Ablauf und Empfangsbestätigung wie bei Geburtstagen. Die Funktionen in `reminders.py` und `worker.py` arbeiten dann mit Person oder Anlass, statt ein zweites Mal geschrieben zu werden.
- **Zwei Anlässe am selben Tag** ergeben zwei Mitteilungen mit eigener Kennung, damit keine die andere ersetzt.
- **Geändertes Datum:** Erinnerungen für das alte Datum werden verworfen. Bei geänderter Zeitzone der Person werden nur noch nicht gesendete neu geplant.
- **Empfangsbestätigung:** gleiches Format, aber eigener Signaturzweck. Sonst könnte eine Bestätigung die gleich nummerierte Zeile der anderen Tabelle treffen.
- **Aktueller Service Worker:** Die App fragt ihn beim Start nach seiner Version und meldet sie mit `sync`. Gespeichert wird sie bei den Geräteschlüsseln, wie heute `showName`. Bis dahin steht unter „Erinnerungen“: „An Anlässe erinnert dieses Gerät noch nicht. Schließe Sealday ganz und öffne es noch einmal.“
- **Überwachung:** Der Betriebsbericht zählt überfällige Anlass-Erinnerungen mit.

### Mitteilungstexte

| Fall | Mit Name | Ohne Name (Standard) |
|---|---|---|
| Hochzeitstag | Heute ist der Hochzeitstag von Lena. | Heute ist ein Anlass aus deiner Liste. |
| Namenstag | Heute ist der Namenstag von Lena. | Heute ist ein Anlass aus deiner Liste. |
| Eigener Anlass | Heute bei Lena: Todestag von Opa | Heute ist ein Anlass aus deiner Liste. |

Die Texte sind bewusst neutral, denn ein eigener Anlass kann auch ein trauriger sein. Die Bezeichnung erscheint nur, wenn „Namen in Benachrichtigungen anzeigen“ auf dem Gerät eingeschaltet ist. Ein Tipp öffnet wie bisher die Person über `/#person/<id>`.

## Bedienung

**Editor:** Abschnitt „Weitere Anlässe“ unter der Zeitzone, sobald die Person gespeichert ist. Jeder Anlass wird für sich gespeichert, ungespeicherte Änderungen an der Karte bleiben dabei stehen. Ist ein Anlass noch offen, speichert „Speichern“ die Person nicht, sondern weist darauf hin. Der Stift in einer Liste öffnet den Editor direkt bei diesem Anlass.

```text
Weitere Anlässe
Sealday erinnert dich daran. Eine Karte gibt es nur zum Geburtstag.

  Hochzeitstag            12. Juni       [Ändern] [Löschen]
  Todestag von Opa         3. November   [Ändern] [Löschen]

  [+ Anlass hinzufügen]
      Art    ( Hochzeitstag | Namenstag | Eigener Anlass )
      Name   nur bei „Eigener Anlass“
      Tag, Monat
      [Speichern] [Abbrechen]
```

**Übersicht:** Der große Umschlag oben bleibt dem nächsten Geburtstag vorbehalten, denn dort geht es um die Karte. Anlässe von heute stehen direkt darunter in einer eigenen Zeile. Kommende Anlässe reihen sich nach Datum in die Monatslisten ein, mit einem Kalendersymbol statt des Umschlags und ohne „Teilen“.

```text
Juni
  12  Fr   [✉]  Mira                In 9 Tagen          [Bearbeiten]
  12  Fr   [▦]  Lena                Hochzeitstag, in 9 Tagen   [Bearbeiten]
```

**Kalender:** Anlässe erscheinen im Tag mit Name und Art. Ein leeres Quadrat unterscheidet sie auch ohne Farbe vom Geburtstag, auf dem Handy steht dort für Geburtstage ein gefüllter Punkt. Die Überschrift zählt „3 Geburtstage, 1 Anlass“.

**Suche:** findet auch Bezeichnungen.

**Erinnerungen:** kein neuer Schalter. Wer an Anlässe nicht erinnert werden will, trägt sie nicht ein. Die Hilfe nennt sie mit.

## Datenschutz

- `datenschutz.html` nennt vor dem ersten Eintrag Art, Bezeichnung, Tag und Monat.
- Hinweis am Feld: „Bezeichnungen liegen lesbar auf dem Server. Schreib nichts hinein, was andere nicht sehen sollen.“ Private Notizen kommen weiterhin erst mit Stufe 3 und der Entscheidung zum zweiten Faktor.
- Bezeichnungen erscheinen nie in Protokollen, Statistik oder Überwachung. Tests prüfen das.

## Umsetzung in zwei Pull Requests

1. **Unterbau:** Tabellen, Routen, Export, Erinnerungen, Service Worker, Datenschutztext. Noch nichts davon ist sichtbar, und es gibt noch keine Anlässe. Die Handys holen sich in dieser Zeit den neuen Service Worker.
2. **Oberfläche:** Editor, Übersicht, Kalender, Suche, Bereich „Erinnerungen“.

Beide erfüllen die Pflichtteile aus `ROADMAP.md`. Vor dem ersten Update auf dem GEEKOM gehört eine geprüfte Sicherung dazu.

### Tests

- Alle vorhandenen Geburtstagstests bestehen unverändert.
- Schaltjahr, Sommerzeit, Wechsel der Zeitzone, Geburtstag und zwei Anlässe am selben Tag
- Trennung der Konten, vollständiger Export, Löschen ohne Reste
- **Rückweg:** Der Code des vorigen Stands läuft gegen das neue Schema mit Anlass-Zeilen. Er sendet Geburtstage, zeigt den richtigen Stand und kann Personen, Geräte und Konten löschen.
- Alter und neuer Service Worker, neutrale Texte ohne Name
- Browsertests für Anlegen, Ändern, Löschen, Tastatur, 320 Pixel und Barrieren

### Rückweg

Voriger Commit und neue Images, geprobt mit dem Stand `3394119`: Er sendet Geburtstage, zeigt den richtigen Stand und löscht Personen, Geräte und Konten samt Anlass-Zeilen. Anlässe bleiben gespeichert, werden dort aber nicht angezeigt und nicht erinnert. Nach dem nächsten Update sind sie wieder da. Anlässe, die in dieser Zeit lagen, werden nicht nachgeholt.

## Entscheidungen

| Frage | Empfehlung | Warum |
|---|---|---|
| Jahr speichern? | nein | weniger persönliche Daten. Ein freiwilliges Feld lässt sich später ergänzen |
| Großer Umschlag nur für Geburtstage? | ja | er steht für die Karte, und die gibt es für Anlässe nicht |
| Gleiche Uhrzeit und gleicher Modus wie bei Geburtstagen? | ja | keine weitere Einstellung, die man verstehen muss |
| Hochzeitstag eines Paares: bei beiden Personen? | bei einer Person eintragen | sonst kommen zwei Mitteilungen. Eine Verknüpfung zweier Personen wäre ein eigenes Thema |
