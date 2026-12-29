# Private Beta und mögliche Monetarisierung

Stand: 29.12.2026. Es gibt keinen Preis, keinen Tarif und keine Zahlungsfunktion. Dieses Dokument beschreibt, was für die Beta vorhanden ist, wofür Menschen vielleicht zahlen würden und was vorher zu klären ist. Einschätzungen sind als solche gekennzeichnet: Es gibt bisher keine Befragung und keine Zahlen dazu.

## Was es gibt

| Grundlage | Umsetzung | Grenze |
|---|---|---|
| Einladungen | Administratoren erstellen Links, sehen offene und ziehen sie zurück (`invites.py`) | kein Versand durch Sealday |
| Weiterempfehlung | Ein freigeschaltetes Konto vergibt bis zu 3 Einladungen. Benutzte und offene zählen, zurückgezogene und abgelaufene nicht | keine Belohnung, keine Aufforderung, keine Rangliste |
| Rückmeldungen | Formular unter „Mein Konto“, Eingang unter „Konten“ (`feedback.py`) | keine Antwort in der App, höchstens 50 je Konto |
| Fehlerberichte | Bei einem Serverfehler bietet die Meldung „Problem melden“ an. Technische Angaben sind sichtbar und nicht vorausgewählt | Skriptfehler im Browser und fehlende Verbindung bieten das nicht an |
| Produktanalyse | Summen aus gespeicherten Einträgen: Konto, erster Eintrag, Erinnerung auf einem Gerät, erste und zweite geteilte Geburtstagskarte | keine Klicks, keine Besuche, keine Verläufe je Konto. Anlasskarten zählen nicht |
| Freigaben | `features.py` entscheidet als einzige Stelle, ein Administrator schaltet je Konto | heute eine Funktion: `invite` |

## Ablauf der Beta

Vorschlag, keine festen Zahlen:

1. **Bekannte, 5 bis 10 Konten.** Frage: Kommt jede Erinnerung an, und wird aus ihr eine Karte?
2. **Freunde von Bekannten, bis etwa 30 Konten.** Dafür wenigen Konten das Einladen freischalten. Frage: Kommen Menschen ohne Hilfe zur ersten Karte?
3. **Pause und Entscheidung.** Erst danach über mehr Konten oder einen Preis sprechen.

Vor Schritt 1 gehört der aktuelle Stand auf den Server, mit Gerätetest. Vor Schritt 2 müssen Impressum und Datenschutzerklärung stimmen, und der zweite Faktor (R3) sollte entschieden sein. Offene Registrierung bleibt aus, bis Stufe 5 der [ROADMAP.md](ROADMAP.md) erledigt ist.

**Woran sich der Nutzen zeigt:** Jemand teilt eine zweite Karte. Die Statistik zeigt das als „Mindestens zwei geteilt“. Ein Geburtstag kommt einmal im Jahr, deshalb sagen Wochen wenig aus. Bei wenigen Konten lassen Summen Rückschlüsse auf Einzelne zu, also nicht weitergeben.

**Fragen an Tester, im Gespräch:** An wen hättest du ohne Sealday nicht gedacht? Wie hast du bisher gratuliert? Hast du für etwas Ähnliches schon Geld ausgegeben? Was hat dich beim ersten Mal aufgehalten? Nach getanem Verhalten fragen. „Würdest du zahlen?“ bekommt höfliche Antworten.

## Was kostenlos bleibt

Diese Liste ist ein Vorschlag für ein Versprechen. Sie nennt, was heute alle haben:

- Personen, Geburtstage und Anlässe eintragen, auch per Import
- alle Erinnerungen, auch Vorlauf, eigene Uhrzeit und stille Tage
- Karten schreiben, teilen und öffnen, alle heutigen Motive, Sprachen und Unterschriften
- der Rückblick auf geteilte Karten
- Export und Löschung der eigenen Daten
- alles für Empfänger: kein Konto, keine Werbung, kein Preis auf der Karte

Regel für später: Was jemand schon nutzt, wird nicht nachträglich kostenpflichtig. Geschriebene Karten und geteilte Links bleiben auch nach dem Ende eines Abos wie sie sind.

## Wofür Menschen zahlen könnten

Der Kern ist, an jemanden zu denken und etwas Persönliches zu schicken. Eine Einschätzung der Kandidaten, stärkste zuerst:

| Kandidat | Warum jemand zahlen könnte | Aufwand und Risiko | Einschätzung |
|---|---|---|---|
| **Gemeinsame Karte**: Familie oder Kollegen unterschreiben über einen Link | löst eine echte Mühe, und mehrere haben etwas davon | mittel, Entwurf in [ARCHITEKTUR.md](ARCHITEKTUR.md), Abschnitt 9. Neue öffentliche Schreibwege | am aussichtsreichsten, zuerst kostenlos erproben |
| **Gedruckte Karte per Post** | greifbar, Einzelkauf ohne Abo, Preis ist verständlich | hoch: Druckdienst, Postadressen, Reklamationen | gut verständlich, aber ein eigenes Geschäft |
| **Zusätzliche Kartendesigns** | Geschmack, sofort sichtbar | gering, die Technik ist da. Laufende Gestaltung | brauchbar als neue Reihen, nie durch Sperren heutiger Motive |
| **Mehr Personalisierung**: Foto oder Sprachnachricht | macht die Karte einmalig | mittel bis hoch: Speicher, Fotos Dritter, Missbrauch | gefragt, aber erst nach der Datenschutzprüfung |
| **Rückblick als Andenken**: eigene Karten eines Jahres als Datei oder Heft | Erinnerungswert | mittel: Kartentexte werden heute nach dem Tag gelöscht. Aufheben wäre eine neue, bewusste Wahl | nur auf Wunsch, nicht als Standard |
| **Unterstützerbeitrag** | Betrieb ohne Werbung mittragen | gering, rechtlich zu klären | ehrlich, aber wohl kleine Beträge |
| **Mehr Erinnerungseinstellungen** | kaum: Wer eine Erinnerung verpasst, weil sie kostet, verliert das Vertrauen | gering | nicht verkaufen |
| **Längere Kartenhistorie** | kaum: eigene Daten | gering | nicht verkaufen |

Zuverlässigkeit ist kein Zusatz, sondern Voraussetzung. Heute hängt der Dienst an einem Mini-PC und einem Internetanschluss ([BETRIEB.md](BETRIEB.md)). Vor bezahlter Nutzung gehört er auf einen ausfallsicheren Standort.

**Empfehlung:** In der Beta nichts verkaufen und keine Preise andeuten. Die gemeinsame Karte ist der nächste sinnvolle Versuch. Sie bringt auch neue Menschen zu Sealday, ohne dass jemand werben muss.

**Was wir nicht tun:** künstliche Grenzen für vorhandene Funktionen, ablaufende Angebote, vorausgewählte Käufe, Schaltflächen für Funktionen, die es nicht gibt, Belohnungen für Einladungen, erschwerte Kündigung.

## Technische Anknüpfungspunkte

- **Eine neue Freigabe:** Name in `FEATURES` (`features.py`) eintragen, im Backend `features.allowed(user, name)` prüfen, in der Oberfläche `state().features` lesen. Die Verwaltung kennt bisher nur `invite` und braucht für weitere Freigaben eine Auswahl.
- **Bezahlung, falls je gewünscht:** Ein eigenes Modul würde nach einer bestätigten Zahlung dieselben Einträge in `Release` anlegen und wieder entfernen. Dann braucht `Release` eine Herkunft und ein Ende, als ergänzende Migration. Beides fehlt absichtlich, weil das Geschäftsmodell offen ist.
- **Prüfung immer im Backend.** Die Oberfläche blendet nur aus.
- **Eine Freigabe zurücknehmen** löscht nichts. Offene Einladungen gelten weiter, bis sie jemand zurückzieht.

## Offene Fragen für die Beratung

Das sind Fragen, keine Auskünfte. Sie gehören zu Steuerberatung, Rechtsberatung und Datenschutzberatung im Land des Betreibers.

**Steuern und Unternehmen**
- Ab wann ist der Betrieb ein Gewerbe, auch schon bei freiwilligen Beiträgen?
- Welche Rechtsform passt, und wer haftet bei Datenverlust oder Ausfall?
- Gilt eine Kleinunternehmerregelung, und was heißt das für Rechnungen?
- Wie wird Umsatzsteuer für digitale Leistungen an Privatkunden in anderen Ländern abgeführt? Hilft das One-Stop-Shop-Verfahren?
- Wer ist Verkäufer, wenn ein Zahlungsdienst oder ein App-Store dazwischensteht?
- Welche Belege sind wie lange aufzubewahren, und wie passt das zur Kontolöschung?

**Datenschutz**
- Trägt die heutige Rechtsgrundlage auch bei Fremden und bei bezahlter Nutzung, besonders für die Daten eingetragener Personen, die nichts davon wissen?
- Ist eine Datenschutz-Folgenabschätzung nötig, etwa wegen Beziehungen und Feiertagen, die auf Religion schließen lassen?
- Welche Verträge zur Auftragsverarbeitung fehlen (Hosting, Sicherungen, Druck, Zahlung)?
- Wie sind Push-Dienste und Tailscale außerhalb der EU einzuordnen?
- Rückmeldungen sind mit dem Konto verknüpft und werden 12 Monate nach „Erledigt“ gelöscht. Ist die Frist angemessen, auch für offene Meldungen ohne Frist?
- Ist die Verknüpfung „wer hat wen eingeladen“ nötig, und wie lange?
- Ab welchem Alter darf jemand ein Konto anlegen?

**Verbraucherrecht**
- Pflichtangaben im Bestellvorgang, eindeutig beschriftete Kaufschaltfläche, Preisangaben mit Steuern
- Widerruf bei digitalen Inhalten und bei Druckprodukten
- Kündigung so einfach wie der Abschluss, Regeln zur Verlängerung
- Nutzungsbedingungen: Verfügbarkeit, Verantwortung für Karteninhalte, Umgang mit Missbrauch
- Pflichten zur Barrierefreiheit für digitale Dienste, sobald es ein Angebot an Verbraucher ist

**Geschäft und Marke**
- Ist der Name „Sealday“ frei, als Marke und als Domain?
- Welche Lizenzen haben Schriften, Icons und Zeichnungen bei kommerzieller Nutzung und im Druck?
- Was kosten Betrieb, Sicherung, Überwachung und Support im Monat, und wie viele zahlende Menschen deckt das?
- Wer übernimmt den Betrieb bei Krankheit, und was passiert mit den Daten, wenn Sealday endet?

## Was als Nächstes zu entscheiden ist

| Frage | Nötig vor | Empfehlung |
|---|---|---|
| Wer bekommt die ersten Konten? | Schritt 1 | 5 bis 10 Bekannte mit verschiedenen Handys |
| Dürfen Tester einladen? | Schritt 2 | wenige Konten, einzeln freigeschaltet |
| Gilt die Liste „Was kostenlos bleibt“ öffentlich? | jedem Preis | ja, vorher veröffentlichen |
| Gemeinsame Karte erproben? | nach Schritt 1 | ja, kostenlos |
