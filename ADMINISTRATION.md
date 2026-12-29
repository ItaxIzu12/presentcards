# Benutzerverwaltung in Sealday

Nach der Anmeldung sehen aktive Django-Superuser den zusätzlichen Navigationspunkt **Konten**. Normale Benutzer und reine Staff-Konten sehen ihn nicht; die API prüft dieselbe Berechtigung unabhängig von der Oberfläche. Die Familienkarten auf Port 8443 bieten keine dieser Routen an.

## Funktionen

- **Einladung erstellen:** Erzeugt einen Link, mit dem sich genau eine Person selbst ein normales Konto anlegt. Er gilt 14 Tage und wird nur einmal angezeigt; gespeichert ist nur sein SHA-256-Digest. Den Link persönlich weitergeben, denn wer ihn hat, kann das Konto anlegen. Offene Einladungen stehen unter „Offene Einladungen“ mit Ablauf und Ersteller und lassen sich dort zurückziehen. Die eingeladene Person öffnet den Link oder fügt ihn auf der Startseite unter „Einladung einlösen“ ein. Der Link verwendet die Adresse, unter der du gerade angemeldet bist. Ist die Verwaltung nur im Tailscale-Netz erreichbar, braucht auch die eingeladene Person dort Zugang.
- **Einladungen freischalten:** Das Konto darf danach bis zu 3 Menschen einladen. Benutzte und offene Einladungen zählen zusammen. Entziehen verhindert neue Links, offene gelten weiter. Ist das Konto gesperrt, öffnen seine Links kein Konto, bis es wieder freigegeben ist. Wird es gelöscht, sind seine offenen Links ungültig.
- **Rückmeldungen:** Nachrichten der Nutzer mit Benutzername und, wenn mitgeschickt, technischen Angaben. „Erledigt“ sieht auch der Absender. Zwölf Monate danach löscht der Worker die Nachricht. Antworten gehen nur außerhalb der App. Anders als bei Konten fragt „Erledigt“ nicht nach dem Passwort.
- **Konto anlegen:** Benutzername, neues Passwort mit Wiederholung und eigenes Administratorpasswort eingeben. Neue Konten sind immer normale Benutzer ohne Staff-/Superuserrechte. Mindestens zwölf Zeichen und die vorhandenen Django-Passwortregeln sind erforderlich. Zugangsdaten persönlich oder sicher übergeben; es werden keine E-Mails versendet.
- **Sperren:** Das Konto kann sich nicht mehr anmelden; serverseitige Sitzungen und Push-Anmeldungen werden entfernt. Geteilte Karten des Kontos sind gesperrt. Geburtstagsdaten bleiben erhalten. Bereits gelesene oder heruntergeladene Inhalte können dadurch nicht zurückgerufen werden.
- **Freigeben:** Die Anmeldung und noch gültige Kartenlinks funktionieren wieder. Alte Sitzungen werden nicht wiederhergestellt. Push-Erinnerungen müssen auf den Geräten erneut aktiviert werden.
- **Passwort zurücksetzen:** Ein neues Passwort setzen, ohne das bisherige Passwort anzuzeigen. Alte Sitzungen und Push-Anmeldungen werden entfernt. Ein gesperrtes Konto bleibt gesperrt, bis es ausdrücklich freigegeben wird. Wer sein Passwort noch kennt, ändert es selbst unter „Mein Konto“; dabei bleiben die Push-Anmeldungen erhalten.
- **Konto löschen:** Entfernt das Konto mit allen Geburtstagen, Geräten, Erinnerungen und der benutzten Einladung. Die Zahl der genutzten Einladungen in der Statistik sinkt dadurch. Geteilte Kartenlinks funktionieren danach nicht mehr. Zusätzlich zum Administratorpasswort muss der Benutzername exakt eingegeben werden. Das lässt sich nicht rückgängig machen. In den Sicherungen bleiben die Daten bis zu sechs Monate ([BACKUP.md](BACKUP.md)).

Unter **Mein Konto** (Personensymbol oben, am Desktop unten links) ändern Benutzer ihr Passwort, laden ihre Daten als JSON herunter und löschen ihr Konto selbst. Administrator- und Staff-Konten können dort ihr Passwort ändern, sich aber nicht löschen.

Jede Änderung in der Kontenverwaltung benötigt erneut das eigene Administratorpasswort. Anmeldungen, Registrierungen und Änderungen in der Kontenverwaltung und unter „Mein Konto“ sind pro Quell-IP gemeinsam auf fünf Anfragen pro Minute begrenzt. Hinter Funnel können Besucher dieselbe Proxy-IP teilen. Kontolisten zeigen nur Benutzername, Kontostatus, Schutzstatus, Freigaben und letzten Anmeldezeitpunkt in der API; keine Geburtstage und keine Passwörter oder Passwort-Hashes. Änderungen werden mit handelnder Konto-ID, Ziel-ID und Aktion in den API-Logs protokolliert, niemals mit Namen, Passwörtern oder Einladungslinks.

Administratorkonten und Staff-Konten sind in dieser Oberfläche bewusst vor Sperren, Löschen und Passwortänderungen geschützt. Es gibt keine Vergabe von Administratorrechten und keinen automatischen Zugriff auf fremde Geburtstagssammlungen. Die Oberfläche verhindert damit auch das versehentliche Sperren oder Löschen des letzten Administrators. Die Wiederherstellung eines verlorenen Administratorzugangs bleibt beim Serverbetreiber im Terminal.

## Update auf dem GEEKOM

Sicherung, Update und Rückweg stehen in [ERINNERUNGEN.md](ERINNERUNGEN.md) unter „Deployment auf dem GEEKOM“. `.env`, private Overrides, Tailscale-Freigaben und vorhandene Konten bleiben dabei bestehen.

App neu laden und als bisheriger Administrator anmelden. Wenn **Konten** fehlt, den Superuser-Status des eigenen App-Kontos prüfen: Ubuntu-`sudo`-Rechte sind keine App-Rechte. Bestehende Konten werden durch dieses Update nicht automatisch hochgestuft.

## Abnahme

Mit einem normalen Testkonto kann `/api/admin/users` nicht gelesen werden (403). Anonyme Anfragen werden mit 401 abgewiesen. Über den separaten Kartenserver liefern alle `/api/admin/…`-Routen 404. Erst mit einem Superuser und korrektem Administratorpasswort funktionieren Änderungen. Nach Sperren/Freigeben muss ein zuvor angemeldeter Testbrowser erneut nach der Anmeldung fragen. Verwende für Tests ausschließlich erfundene Geburtstage.

## Erinnerungsstatus und Push-Test

Die Erinnerungsseite prüft beim Öffnen Browserberechtigung, lokale Push-Anmeldung und die gespeicherte Anmeldung für das aktuelle Konto auf dem Server. „An“ bestätigt nur die Einrichtung. Darunter steht für heute, was an den Push-Dienst übergeben und was vom Gerät bestätigt wurde. Was diese Angaben bedeuten, erklärt [ERINNERUNGEN.md](ERINNERUNGEN.md). Bei Verbindungsfehlern erscheint ein eigener Status mit „Erneut prüfen“.

„Testbenachrichtigung senden“ ist ausschließlich für aktive Administratoren (Superuser) sichtbar und serverseitig erlaubt. Normale Benutzer und reine Staff-Konten erhalten auch bei direkten API-Anfragen keinen Zugriff (403); ihre regulären Erinnerungen und deren Status bleiben verfügbar. Der Test versendet eine echte Web-Push-Mitteilung ausschließlich an das aktuelle, diesem Konto zugeordnete Gerät. Es werden keine Geburtstagsdaten übertragen oder Termine verändert. Maximal drei Testanfragen pro Minute und Quell-IP sind erlaubt (hinter einem Proxy ggf. gemeinsam). Abgelaufene Push-Anmeldungen werden entfernt und können erneut aktiviert werden. Erfolg bedeutet Annahme durch den Push-Dienst; Betriebssystem, Berechtigungen und Energiesparen können den Empfang beeinflussen.

Nach dem Update die App neu laden, Erinnerungen aktivieren und den Test auf dem gewünschten Handy auslösen. Die Systemmitteilung lautet „Test erfolgreich: Dieses Gerät empfängt Sealday-Mitteilungen.“ Ein Tipp öffnet Sealday.

## Statistik unter Konten

Bei der Migration 0006 übernimmt genau ein vorhandener, aktiver Superuser den Statistikzugriff. Gibt es mehrere Superuser (auch gesperrte), keinen oder nur einen gesperrten, wird niemand zugewiesen. Später hinzugefügte Administratoren haben keinen Zugriff. Für die Zuweisung bei einer Neuinstallation oder mehreren Admins im Projektordner auf dem Server den eigenen Sealday-Benutzernamen eingeben:

```bash
sudo docker compose exec api python -m django shell -c 'from django.contrib.auth.models import User; from cards.models import StatisticsOwner; u=User.objects.get(username=input("Mein Sealday-Benutzername: ").strip(),is_active=True,is_superuser=True); StatisticsOwner.objects.update_or_create(pk=1, defaults={"owner":u})'
```

Dieser Befehl ersetzt eine vorhandene Zuweisung. Er verleiht keine Administratorrechte. Die Beschränkung gilt innerhalb der App. Wer die Serverdatenbank verwaltet, hat technisch Zugriff.

**Testphase, letzte 90 Tage**

- Gezählt werden an den Push-Dienst übergebene Erinnerungen, geteilte und geöffnete Karten sowie Empfänger, die Sealday auch nutzen möchten. Jede Karte zählt pro Geburtstag und Art einmal, egal wie oft sie geteilt oder geöffnet wird.
- Dafür speichert Sealday je Karte und Jahr die Art und den Zeitpunkt (`CardEvent`), aber nichts über den Empfänger. Diese Einträge verschwinden mit der Person oder dem Konto.
- Dazu kommen offene und genutzte Einladungen.

**Vom Konto zur Karte**

- Zählt freigegebene Konten ohne Administratoren: alle, mit mindestens einem Eintrag, mit Erinnerungen auf einem Gerät, mit einer geteilten Geburtstagskarte und mit mindestens zwei. Berechnet aus vorhandenen Einträgen, zusätzlich gespeichert wird nichts.

**Zustellung, letzte 30 Tage**

- Übergaben, Verzögerungen, Wiederholungen, Fehler, Empfangsbestätigungen der Geräte und Ausfälle des Workers. „Übergeben“ und „bestätigt“ heißen nicht, dass jemand die Mitteilung gesehen hat.

**Gesamt und beliebteste Motive**

- Registriert umfasst alle Konten einschließlich gesperrter und eigener Konten. Aktiv bedeutet freigeschaltet und innerhalb von 30 Tagen zuletzt angemeldet. Lange laufende Sitzungen zählen ohne erneute Anmeldung nicht als neuer Login.
- Geburtstage sind alle gespeicherten Einträge. Push-Anmeldungen sind gespeicherte Abonnements aktiver Konten, keine Zustellbestätigungen.
- Teilen-Aktionen und Linkkopien erhöhen je Motiv einen Summenzähler. Mehrfachaktionen zählen mehrfach, abgebrochene nicht. Diese Summen enthalten keine Benutzer- oder Kartenkennungen und keine Zeitstempel und bleiben nach einer Kontolöschung bestehen.

Es gibt keine rückwirkenden Werte. Verbindungsfehler oder manipulierte Anfragen können die Zahlen verfälschen. Bei wenigen Konten lassen sich aus Summen Rückschlüsse auf einzelne Personen ziehen. Anmeldeseite und Datenschutzerklärung informieren über die Zählung.
