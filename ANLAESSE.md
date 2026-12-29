# Anlässe

Stand: 24.12.2026. Anlässe haben einen eigenen Bereich mit eigenen Karten, Texten und Motiven. Umgesetzt auf dem Branch `feature/occasion-area`, noch nicht installiert. Heiligabend und Silvester sowie Empfänger ohne gespeicherte Person kamen am 24.12.2026 dazu. Der ursprüngliche Entwurf der Stufe 2 steht unten, soweit er die Datenbank und die Erinnerungen erklärt.

## Empfänger

Jede Karte geht an genau einen von zwei Empfängern. Der Editor fragt „Für wen?“:

| | Gespeicherte Person | Individueller Empfänger |
|---|---|---|
| Beispiel | Lena aus der Geburtstagsliste | Familie Müller, Lena & Tom, Team |
| Name | von der Person, für diese Karte änderbar („Mama“) | frei eingegeben, Pflicht |
| Zeitzone | von der Person | eigenes Feld, vorbelegt mit der des Geräts |
| Gehört zu | Person, wird mit ihr gelöscht | Konto |
| Grenze | 10 je Person | 50 je Konto |
| In der Datenbank | `person`, `account` und `own_zone` leer | `account`, `own_zone` und `recipient`, `person` leer |

- Die Prüfregel `cards_occasion_one_recipient` lehnt jede Mischung ab. Name und Zeitzone der Person stehen nie doppelt.
- `occasions/save` nimmt entweder `person` oder `zone`, mit `zone` ist `recipient` Pflicht. `/api/state` und der Export liefern Anlässe ohne Person in einer eigenen Liste `occasions` neben `people`.
- Beim Ändern lässt sich die Art des Empfängers wechseln. Der Link bleibt gültig, wenn Name auf der Karte und Datum gleich bleiben. Ändert sich nur die Zeitzone, plant Sealday noch nicht gesendete Erinnerungen neu.
- Es entsteht kein Eintrag in der Geburtstagsliste.
- „Name auf der Karte“ übernimmt den Namen der gewählten Person. Gespeichert wird nur ein abweichender Name (`recipient`), sonst folgt die Karte der Person. Personendaten, Zeitzone und Erinnerungen ändern sich dadurch nicht. Ein leeres Feld bedeutet wieder den Namen der Person.

Migration `0017` ergänzt die Spalten und die Prüfregel, `0018` das Mitlöschen in der Datenbank, `0019` und `0020` die Anrede und die Zahl der Absender. Vorhandene Anlässe, ihre Personen und ihre Links bleiben unverändert. `0020` setzt bei vorhandenen Hochzeits- und Hochzeitstagskarten `plural`, damit sie weiter „ihr“ sagen. Legt die vorige Version nach einem Rückweg eine neue Hochzeitskarte ohne eigenen Text an, spricht deren Standardtext nach dem nächsten Update eine Person an.

## Arten, Datum und Gültigkeit

Vom Betreiber bestätigt am 23.12.2026. Gerechnet wird in der Zeitzone des Empfängers. Jeder Link endet wie beim Geburtstag um 00:01 Uhr nach dem letzten Tag, nur Silvester endet um 01:00 Uhr am Neujahrstag. Die Regeln für Heiligabend, Weihnachten und den Jahreswechsel hat der Betreiber am 24.12.2026 neu festgelegt.

| Art | Datum | Kartenlink gilt |
|---|---|---|
| Heiligabend | 24. Dezember | nur am Tag |
| Weihnachten | 25. Dezember | 25. und 26. Dezember |
| Silvester und Jahreswechsel | 31. Dezember | 31. Dezember, 00:00 Uhr bis 1. Januar, 01:00 Uhr, also 25 Stunden |
| Neujahr, nur vorhandene Karten | 1. Januar | 1. bis 6. Januar |
| Valentinstag | 14. Februar | nur am Tag |
| Chinesisches Neujahr | nach geprüfter Tabelle, 2026 bis 2060 | vom Vorabend bis zum Ende des dritten Neujahrstags, also 4 Tage |
| Hochzeit | einmal, mit Jahr | ab dem Tag 7 Tage |
| Hochzeitstag, Jahrestag, Namenstag | jedes Jahr | nur am Tag |
| Muttertag | zweiter Sonntag im Mai | nur am Tag |
| Vatertag | Deutschland: Christi Himmelfahrt, Österreich: zweiter Sonntag im Juni, Schweiz: erster Sonntag im Juni | nur am Tag |
| Meilenstein | einmal, mit Jahr | nur am Tag |
| Eigener Anlass | jedes Jahr, alle paar Jahre oder einmal, auch nach einer Regel (siehe „Wiederholung“) | nur am Tag |

Das Geburtstagsfenster ist unverändert. Alle Eigenschaften einer Art stehen in `celebrations.py`, gerechnet wird in `calendar.py`. Erinnert wird immer am ersten Tag. Bei festen Feiertagen zählt nur die Regel, nicht der gespeicherte Tag.

**Silvester** gehört bis 01:00 Uhr am Neujahrstag zum alten Jahr: gleicher Link, gleicher Text. Danach löscht der Worker die Texte, und der Anlass zeigt auf das nächste Jahr. Geplant wird die Erinnerung nur für Silvester selbst, nie für die Stunde nach Mitternacht (`latest_hour`). Die Stunde dient allein dem Nachholen, wenn das Gerät aus war oder ein Versuch fehlschlug. Heiligabend und Weihnachten sind zwei Anlässe mit eigener Mitteilung am 24. und am 25. Dezember.

### Wiederholung

Vier Dinge sind getrennt: wie oft, an welchem Tag, wann die Karte offen ist und wann die Erinnerung kommt.

| Wahl | Gespeichert | Für |
|---|---|---|
| Jedes Jahr | `every` 1 | Hochzeitstag, Jahrestag, Namenstag, eigener Anlass |
| Alle 2 bis 25 Jahre | `every` und `since`, das Jahr des nächsten Mals | dieselben |
| Einmal | `year` | eigener Anlass, Hochzeit, Meilenstein |
| Fester Tag | `day`, `month` | alle mit eingetragenem Tag |
| Wochentag im Monat, etwa dritter Samstag im Juli | `rule` `3-sat`, `last-fri`, dazu `month` | eigener Anlass |
| Abstand zu Ostern, von Rosenmontag bis Fronleichnam | `rule` `easter-48` bis `easter+60` | eigener Anlass |

- **Rechnung:** nur in `calendar.py` (`by_rule`, `happens`, `occurrence`). Ostern meint das Osterfest der westlichen Kirchen. Einen fünften Wochentag gibt es nicht, weil ihn die meisten Monate nicht haben, dafür den letzten.
- **29. Februar:** in normalen Jahren am 28. Wer nur den echten Schalttag will, wählt alle 4 Jahre ab einem Schaltjahr.
- **`since`** ist das nächste Mal, kein Hochzeitsjahr. Ein Jahr, dessen Tag schon vorbei ist, lehnt der Server ab.
- **Vorschau im Editor:** `occasions/dates` nennt vor dem Speichern die nächsten drei Tage, das Kartenfenster in der Ortszeit des Empfängers und die Erinnerungen, die der Worker verschicken wird. Gespeichert wird dabei nichts. Der Editor rechnet nicht selbst.
- **Kalender:** Ein bewegliches Datum erscheint nur im Kalender des Jahres, für das es gilt.
- **Rückweg:** Migration `0031` ergänzt drei Spalten mit Vorgaben der Datenbank. Der vorige Stand kennt sie nicht: Er erinnert jedes Jahr und nimmt bei einer Regel das zuletzt gespeicherte Datum.
- **Ältere App-Version:** Schickt sie die neuen Felder nicht mit, bleibt die gespeicherte Regel.

### Keine doppelten Anlässe

Derselbe Anlass für denselben Namen auf der Karte am selben Tag lässt sich nicht zweimal anlegen, der Server antwortet mit 409. Verglichen werden Person, Name auf der Karte, Art, Bezeichnung (ohne Groß- und Kleinschreibung), Region und Tag oder Regel. Wie oft er wiederkommt, zählt nicht. Eine zweite Weihnachtskarte an dieselbe Person mit anderem Namen bleibt möglich. Doppelte Einträge von früher bleiben stehen und lassen sich ändern. Für Feiertage gibt es ohnehin nur eine Erinnerung je Gerät.

### Übergang

- **Neujahr** lässt sich nicht mehr neu anlegen (`RETIRED` in `occasions.py`). Neujahrsgrüße stehen als Thema „Neues Jahr“ bei „Silvester und Jahreswechsel“, dort gibt es auch die Motive Mitternacht und Erster Morgen.
- Vorhandene Neujahrskarten bleiben, wie sie sind: 1. bis 6. Januar, gleicher Link, gleicher Text, gleiche Unterschriften, eigene Erinnerung am 1. Januar. Sie lassen sich ändern und löschen. Nichts wird automatisch umgewandelt.
- Im Editor lässt sich eine Neujahrskarte auf „Silvester und Jahreswechsel“ umstellen. Text, Motiv und Unterschriften bleiben, der bisherige Link wird ungültig, weil die Karte dann für einen anderen Tag gilt. Der Editor sagt das vorher.
- Vorhandene **Weihnachtskarten** mit dem gespeicherten 24. Dezember gelten jetzt ab dem 25. Dezember. Link und Text bleiben, auch nach dem Bearbeiten. Ein schon geteilter Link öffnet sich also einen Tag später als vorher. Eine am 24. Dezember schon gesendete Erinnerung kommt nicht noch einmal.
- Es gibt keine Migration, in der Datenbank ändert sich nichts.

### Anlassregister

`api/cards/celebrations.py` beschreibt jede Art an einer Stelle: Kategorie, Datumsart, Region, Sprachen, Motive, Öffnungstage, Vorabend, Kulanz. Kalender, Erinnerungen, Prüfung und Vorschläge lesen daraus. Namen, Texte und Animationen stehen in `web/app/occasion-cards.ts`, `scripts/check_designs.py` vergleicht beide Seiten.

| Datumsart | Bedeutung | Beispiele |
|---|---|---|
| `fixed` | jedes Jahr derselbe Tag | Valentinstag, Weihnachten |
| `movable` | Regel in `calendar.py`, auf Wunsch je Region | Muttertag, Vatertag |
| `lunar` | nur aus einer Tabelle geprüfter Daten (`lunar.py`) | Chinesisches Neujahr |
| `yearly` | eingetragener Tag, jedes Jahr oder alle paar Jahre | Hochzeitstag, Namenstag |
| `once` | einmal, mit Jahr | Hochzeit, Meilenstein |
| `either` | wählbar | Eigener Anlass |

**Einen Feiertag ergänzen:** Eintrag in `celebrations.py` und `occasion-cards.ts`, Datum als Tag, Regel oder Tabelle, Texte, mindestens zwei Motive mit Farben, Anordnung und Zeichnung, Text der Benachrichtigung in `sw.js` und `notice.ts`. Build und `check_designs.py` melden, was fehlt. Die Bündelung auf eine Erinnerung gilt von selbst.

**Vorgesehen, noch nicht mit eigenen Motiven und Texten umgesetzt:** Ostern (als eigener Anlass schon möglich, siehe „Wiederholung“), Tết, Seollal, Diwali, Zuckerfest, Abschluss. Tết und Seollal brauchen eigene Tabellen, weil sie nach der Zeit in Hanoi und Seoul gelten und manchmal auf einen anderen Tag fallen. Beim Zuckerfest entscheidet je nach Land die Sichtung des Mondes, dafür braucht es vorher eine Produktentscheidung.

### Chinesisches Neujahr

- **Quelle:** [Umrechnungstabelle des Hong Kong Observatory](https://www.hko.gov.hk/en/gts/time/conversion.htm), gelesen am 26.12.2026. `test_lunar.py` rechnet jedes Datum aus Sonnen- und Mondstand nach (Jean Meeus, Regeln nach GB/T 33661-2017). Beides stimmt für alle Jahre überein.
- **Warum eine Tabelle:** Der Kalender in Node und Chrome (ICU 78.3) nennt für 2027 und 2030 einen falschen Tag. 2027 liegt der Neumond 4 Minuten vor Mitternacht in Peking, 2030 7 Minuten danach.
- **Ohne geprüftes Datum** gibt es keine Karte, keinen Link und keine Erinnerung. Die Tabelle endet 2060.
- **Gültigkeit:** Vorabend bis dritter Neujahrstag ist eine Entscheidung für Sealday, nicht die Dauer des Festes, das traditionell bis zum Laternenfest geht. Sie steht in `celebrations.py` (`eve`, `open`).
- **Erinnerung:** am Vorabend, wenn sich die Karte öffnet, einmal für alle Karten.
- **Tierkreiszeichen:** aus dem Jahr der Tabelle, es steht auf der Karte und im Scherenschnitt.
- **Chinesische Texte** sind übliche Neujahrswünsche in vereinfachten und in traditionellen Zeichen. Mehr im Abschnitt „Sprachen“.

### Meine Feiertage & Traditionen

Unter Anlässe lässt sich je Konto wählen, welche Feiertage Sealday vorschlägt. Am Anfang sind alle an. Gespeichert wird nur, was jemand ausblendet (`cards_hiddenholiday`). Sealday leitet nichts aus Name, Sprache, Wohnort oder Zeitzone ab. Ein vorgeschlagener Feiertag tut von sich aus nichts: Karte und Erinnerung gibt es erst, wenn jemand eine Karte anlegt. Ausblenden löscht nichts: Vorhandene Karten, Texte, Links und Erinnerungen bleiben. Einschalten legt nichts an.

Unabhängig voneinander sind: Sprache der Oberfläche (nur Deutsch), Sprache der Karte, gewählte Feiertage, Region (nur Vatertag) und Zeitzone des Empfängers.

## Sprachen

Stand 28.12.2026. Die App spricht Deutsch. Die Karte hat eine eigene Sprache, die der Absender wählt. Name, Zeitzone und Land schlagen nie eine Sprache oder einen Feiertag vor.

| Sprache | Geburtstag | Anlässe | Anrede | Muttersprachlich geprüft |
|---|---|---|---|---|
| Deutsch | ja | alle | du, ihr, Sie | Ausgangssprache |
| Englisch | ja | alle | you | nicht dokumentiert |
| Französisch | ja | keine | tu, vous (mehrere), vous (höflich) | **nein** |
| Spanisch | ja | keine | tú, vosotros (Spanien), höflich ohne Anrede | **nein** |
| Italienisch | ja | keine | tu, voi, höflich ohne Anrede | **nein** |
| Chinesisch, vereinfacht | ja | Jahreswechsel, chinesisches Neujahr, Meilenstein, eigener Anlass | 你, 你们, 您 | **nein** |
| Chinesisch, traditionell | ja | wie vereinfacht, Wortwahl für Taiwan | 你, 你們, 您 | **nein** |
| Japanisch | ja | Jahreswechsel, Meilenstein, eigener Anlass | です・ます, 敬語 | **nein** |
| Koreanisch | ja | Jahreswechsel, Meilenstein, eigener Anlass | 해요체, 합쇼체 | **nein** |

- **Vor einer Veröffentlichung** muss jede Zeile mit „nein“ von jemandem gelesen werden, der mit der Sprache aufgewachsen ist: `web/birthday-texts-world.ts`, `web/occasion-texts-asia.ts`, `web/app/world-words.ts` und `web/app/page-words.ts`. Bis dahin steht die Sprache in `unchecked` (`web/app/language-names.ts`), und beide Editoren weisen darauf hin.
- **Zu prüfen sind besonders:** 생일 oder 생신 bei Älteren, 敬語 im Geschäftlichen, よいお年を nur vor dem Jahreswechsel, Wortwahl in Taiwan und Hongkong, „vosotros“ für Lateinamerika.
- **Warum nicht jeder Anlass in jeder Sprache:** Hochzeit, Muttertag oder Weihnachten haben andernorts eigene Bräuche und Termine. Japan feiert Neujahr am 1. Januar, das koreanische Seollal kann auf einen anderen Tag fallen als das chinesische Neujahr. Der Editor sagt, wenn es eine Sprache für einen Anlass nicht gibt.
- **Namen:** Reihenfolge und Schreibweise bleiben wie eingegeben. Nur in der sehr höflichen Form ergänzt die Karte 様 oder 님, wenn der Name noch keine Anrede hat. Gespeichert wird das nicht. „ü“ aus einem oder zwei Zeichen ist derselbe Name (Unicode NFC).
- **Schriften:** Für Buchstaben wie Š, Ł oder ş liefert Sealday eigene Dateien, die nur bei Bedarf laden. Chinesisch, Japanisch und Koreanisch nutzen die Schriften des Geräts, denn eigene Dateien wären mehrere Megabyte groß. Die Karte sieht dort je nach Gerät etwas anders aus.
- **Seite um die Karte:** Bis die Karte da ist, gilt die Sprache des Browsers, sonst Englisch. Danach gilt die der Karte. Datenschutz und Impressum gibt es nur auf Deutsch, der Link sagt das. Die Linkvorschau in Messengern bleibt deutsch, sie entsteht ohne Kenntnis der Karte.
- **Datum und Uhrzeit** stehen auf keiner Karte. In der App bleiben sie deutsch.
- **Zeitzonen:** nur Orte aus der IANA-Datenbank (`zones.py`). Ältere Namen aus Browsern wie `Asia/Calcutta` werden zu `Asia/Kolkata`. Die Suche versteht Länder und deutsche Städtenamen.
- **Neue Sprache:** `LANGUAGES` in `relations.py`, `languages.ts`, `language-names.ts`, Texte und Seitenwörter. `scripts/check_designs.py` und `web/check-texts.mjs` melden, was fehlt.
- **Rückweg:** Die vorige Version kennt die neuen Sprachen nicht. Ihre Karten bleiben gespeichert, zeigen dort aber keinen passenden Standardtext (aus dem Code abgeleitet, nicht geprobt).

## Texte

- **Drei unabhängige Fragen:** wer die Karte bekommt (gespeicherte Person oder individueller Empfänger), wie viele angesprochen werden und wie viele schreiben. Keine Antwort legt eine andere fest.

  | Wer schreibt | Eine Person (du) | Mehrere (ihr) | Formell (Sie) |
  |---|---|---|---|
  | Eine Person (ich) | `occasion-texts.ts` | `occasion-texts-plural.ts` | `occasion-texts-formal.ts` |
  | Mehrere (wir) | `occasion-texts-we.ts` | `occasion-texts-plural-we.ts` | `occasion-texts-formal-we.ts` |

- **Vorschlag:** „du“ oder „ihr“ nach dem Namen auf der Karte (`namesSeveral` in `occasion-names.ts`): „ihr“ bei klaren Zeichen wie „Lena & Tom“, „Familie Müller“, „Unser Team“ oder „Die Müllers“, im Zweifel „du“. „Müller, Anna“, „Paul Kinder“ und „Anna (Verein)“ sind eine Person. `web/check-texts.mjs` prüft eine Liste solcher Namen. „ich“ oder „wir“ nach den Unterschriften (`severalSign`): „wir“ bei zwei Namen oder einem wie „Familie Beispiel“. „Sie“ gilt für eine oder mehrere Personen und wird nie vorgeschlagen. Wer selbst wählt, behält seine Wahl. Eine gespeicherte Karte ändert sich beim Öffnen nicht.
- **Paare:** Hochzeit, Hochzeitstag und Jahrestag haben dieselbe Auswahl, denn die Karte kann auch an eine einzelne Person gehen. Vorhandene Hochzeits- und Hochzeitstagskarten sprechen weiter das Paar an (Migration `0020`).
- **Englisch** kennt nur ein „you“ und keine Höflichkeitsform. Dort gibt es „I“ und „we“, und nur bei Paaren die Wahl zwischen einer Person und beiden. Welche Formen eine Sprache hat, steht in `web/app/languages.ts`.
- **Speicherung:** `plural`, `formal` und `we` am Anlass, damit auch der Standardtext stimmt, wenn der eigene Text abgelaufen ist.
- **Beziehung:** Ist sie bei der Person angegeben, zeigt die Auswahl nur passende Vorlagen, die nächstliegenden zuerst (`fitting.ts`): Romantisches nur für Partner, Kollegiales nicht für die Familie. „Alle zeigen“ hebt das auf. Ohne Angabe oder mit eigener Bezeichnung bleibt alles sichtbar. Eine neue Karte beginnt mit einem passenden Text. Er wechselt mit der Person, solange ihn niemand geändert hat.
- **Stil:** Die Auswahl beginnt mit dem zuletzt übernommenen Stil (Herzlich, Elegant, Humorvoll oder Schlicht). Das merkt sich nur das Gerät, bis zum Abmelden.
- **Geburtstage** haben dieselben Formen (`birthday-library.ts`, `birthday-texts.ts`, Migration `0029`). Vorhandene Karten bleiben bei „ich“ und „du“ oder „Sie“.
- **Umschalten:** Vorlagen folgen sofort und bleiben beim selben Thema, wenn es dort eins gibt. Eigener Text bleibt stehen.
- **Keine Wortersetzung:** Jede Form hat eigene Texte. `occasion-library.ts` stellt sie zusammen. Eine Vorlage ohne „ich“ gilt auch für mehrere Absender, außer zwischen Paaren. `web/check-texts.mjs` prüft bei jedem Build alle Kombinationen auf falsche Anreden.
- `web/occasion-texts.ts`: Vorlagen je Art und Sprache (Deutsch, Englisch) mit Tonlagen und Beziehungen, je drei Varianten und Vorschlägen für den Abschluss.
- `web/app/occasion-cards.ts`: Standardtexte, falls der Absender ein Feld leer lässt, und die Zeile auf dem Umschlag. Diese Datei lädt auch die Kartenseite.
- `scripts/check_wishes.py` lässt keinen Geburtstagstext bei anderen Anlässen zu.
- Wechselt der Anlass oder die Sprache, folgen Vorlagen von selbst. Text, der keiner Vorlage gleicht, bleibt stehen, und der Editor fragt: „Eigenen Text behalten“ oder „Passende Vorlage einsetzen“. Ein ersetzter Text lässt sich zurückholen.
- Unterschriften sind freiwillig, von bis zu sechs Absendern, getippt oder gezeichnet ([ARCHITEKTUR.md](ARCHITEKTUR.md), Abschnitt 9). Sie bleiben beim Wechsel des Anlasses stehen.
- Überschrift, Nachricht, Abschluss und Unterschriften löscht der Worker, sobald der Link abgelaufen ist. Ein neues Jahr beginnt also ohne den alten Text.

## Links

`/#c/o<id>.<jahr>.<signatur>`, eigener Signaturzweck, eigenes Salz je Anlass. Ein anderes Datum, eine andere Art oder ein anderer Name auf der Karte macht den alten Link ungültig, „Link erneuern“ ebenso. Die Bezeichnung eigener Anlässe steht nie in der öffentlichen Antwort. Anlasskarten werden nicht in der Statistik gezählt.

## Rückweg

Geprobt mit `0e5d55f` gegen das neue Schema: Der vorige Stand sendet Geburtstage und Anlässe, speichert, löscht einzelne Anlässe, Geräte, Personen und Konten ohne Reste. Karteninhalte bleiben erhalten. Einschränkungen dort:

- Kartenlinks von Anlässen öffnen sich nicht.
- Einmalige Anlässe werden jedes Jahr erinnert.
- Muttertag und Vatertag kommen am zuletzt gespeicherten Datum.
- Neue Arten heißen in der Oberfläche „Anlass“.
- Heiligabend und Silvester, geprobt mit `92ee6d2`: Karten öffnen sich und Erinnerungen kommen, mit neutralem Text. Silvesterlinks enden dort schon um 00:01 Uhr. Beide Anlässe lassen sich dort löschen, aber nicht bearbeiten. Die alte Oberfläche kennt ihre Farben und Zeichnungen nicht (aus dem Code abgeleitet, nicht im Browser geprobt).
- Abgelaufene Texte löscht erst wieder der neue Stand.
- Neue Feiertagsregeln, geprobt mit `d17e945`: Der vorige Stand zeigt und verschickt alles weiter. Weihnachten richtet sich dort wieder nach dem gespeicherten Tag, neu angelegte Karten gelten also bis 28. Dezember, 00:01 Uhr. Silvesterkarten mit Mitternacht oder Erster Morgen öffnen sich, beim Bearbeiten fällt das Motiv auf Wunderkerze zurück (aus dem Code abgeleitet).
- Empfänger ohne Person, geprobt mit `cedef78`: Der vorige Stand zeigt sie nicht, erinnert nicht an sie, und ihre Links öffnen sich nicht. Sie bleiben gespeichert und sind nach dem nächsten Update wieder da. Anlässe von Personen und Geburtstage laufen weiter, Konten lassen sich löschen. Der Export von dort enthält sie nicht.

- Valentinstag und chinesisches Neujahr (aus dem Code abgeleitet, nicht geprobt): Der vorige Stand kennt beide nicht und nennt sie „Eigener Anlass“. Das chinesische Neujahr gilt dort nur am zuletzt gespeicherten Datum, und chinesische Karten zeigen keinen Text. Die Auswahl der Feiertage bleibt gespeichert.

## Grenzen

- Kein Vorlauf für Anlässe (seit dem 27.12.2026 für persönliche Anlässe möglich, siehe [ERINNERUNGEN.md](ERINNERUNGEN.md)), keine Jahreszahl wie „10. Hochzeitstag“.
- Regeln je Region nur für den Vatertag in Deutschland, Österreich und der Schweiz.

# Entwurf der Stufe 2

Überholt sind darin die Bedienung und alles, was Karten für Anlässe ausschließt. Weiter gültig sind Tabellen, Löschen und Erinnerungen.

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
| `POST /api/occasions/dates` | `person` oder `zone`, `kind`, Datum und Wiederholung wie bei `save`, `early`, `remind`, beim Ändern `id` | nächste Tage, Kartenfenster und Erinnerungen, speichert nichts |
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

**Übersicht (ursprünglicher Entwurf, seit dem 27.12.2026 überholt):** Heute steht oben, was gerade ansteht, auch ein Anlass. Geburtstage gehen am selben Tag vor. Danach folgt eine gemeinsame Liste nach Datum, in der mehrere Karten zum selben Anlass eine Zeile sind. Der erste Entwurf sah vor: Der große Umschlag oben bleibt dem nächsten Geburtstag vorbehalten, denn dort geht es um die Karte. Anlässe von heute stehen direkt darunter in einer eigenen Zeile. Kommende Anlässe reihen sich nach Datum in die Monatslisten ein, mit einem Kalendersymbol statt des Umschlags und ohne „Teilen“.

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
