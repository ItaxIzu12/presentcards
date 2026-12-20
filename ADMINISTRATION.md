# Benutzerverwaltung in Presentcards

Nach der Anmeldung sehen aktive Django-Superuser den zusätzlichen Navigationspunkt **Konten**. Normale Benutzer und reine Staff-Konten sehen ihn nicht; die API prüft dieselbe Berechtigung unabhängig von der Oberfläche. Die Familienkarten auf Port 8443 bieten keine dieser Routen an.

## Funktionen

- **Konto anlegen:** Benutzername, neues Passwort mit Wiederholung und eigenes Administratorpasswort eingeben. Neue Konten sind immer normale Benutzer ohne Staff-/Superuserrechte. Mindestens zwölf Zeichen und die vorhandenen Django-Passwortregeln sind erforderlich. Zugangsdaten persönlich oder sicher übergeben; es werden keine E-Mails versendet.
- **Sperren:** Das Konto kann sich nicht mehr anmelden; serverseitige Sitzungen und Push-Anmeldungen werden entfernt. Geteilte Karten des Kontos sind gesperrt. Geburtstagsdaten bleiben erhalten. Bereits gelesene oder heruntergeladene Inhalte können dadurch nicht zurückgerufen werden.
- **Freigeben:** Die Anmeldung und noch gültige Kartenlinks funktionieren wieder. Alte Sitzungen werden nicht wiederhergestellt. Push-Erinnerungen müssen auf den Geräten erneut aktiviert werden.
- **Passwort zurücksetzen:** Ein neues Passwort setzen, ohne das bisherige Passwort anzuzeigen. Alte Sitzungen und Push-Anmeldungen werden entfernt. Ein gesperrtes Konto bleibt gesperrt, bis es ausdrücklich freigegeben wird.

Jede Änderung benötigt erneut das eigene Administratorpasswort. Anmelde-/Adminbestätigungen werden pro Quell-IP gemeinsam auf fünf Anfragen pro Minute begrenzt. Hinter Funnel können Besucher dieselbe Proxy-IP teilen. Kontolisten zeigen nur Benutzername, Kontostatus, Schutzstatus und letzten Anmeldezeitpunkt in der API; keine Geburtstage und keine Passwörter oder Passwort-Hashes. Änderungen werden mit handelnder Konto-ID, Ziel-ID und Aktion in den API-Logs protokolliert, niemals mit Passwörtern.

Administratorkonten und Staff-Konten sind in dieser Oberfläche bewusst vor Sperren und Passwortänderungen geschützt. Es gibt keine Vergabe von Administratorrechten, keine Löschfunktion und keinen automatischen Zugriff auf fremde Geburtstagssammlungen. Die Oberfläche verhindert damit auch das versehentliche Sperren des letzten Administrators. Die Wiederherstellung eines verlorenen Administratorzugangs bleibt beim Serverbetreiber im Terminal.

## Update auf dem GEEKOM

Vorher wie gewohnt Datenbank und Einstellungen sichern. Dann im bestehenden Projektordner:

```bash
cd ~/presentcards &&
git pull --ff-only origin main &&
sudo docker compose build migrate api worker web public-api public-web &&
sudo docker compose run --rm --no-deps migrate &&
sudo docker compose up -d --no-deps api worker web public-api public-web
```

Dieser Befehl gilt für die bereits eingerichtete öffentliche Familienkarten-Installation. Ohne diesen Dienst beim Bauen und Starten `public-api public-web` weglassen. Die Datenbank muss laufen. Migration 0006 ergänzt zwei Tabellen. `.env`, private Overrides, Tailscale-Freigaben und vorhandene Konten bleiben bestehen.

App neu laden und als bisheriger Administrator anmelden. Wenn **Konten** fehlt, den Superuser-Status des eigenen App-Kontos prüfen: Ubuntu-`sudo`-Rechte sind keine App-Rechte. Bestehende Konten werden durch dieses Update nicht automatisch hochgestuft.

## Abnahme

Mit einem normalen Testkonto kann `/api/admin/users` nicht gelesen werden (403). Anonyme Anfragen werden mit 401 abgewiesen. Über den separaten Kartenserver liefern alle `/api/admin/…`-Routen 404. Erst mit einem Superuser und korrektem Administratorpasswort funktionieren Änderungen. Nach Sperren/Freigeben muss ein zuvor angemeldeter Testbrowser erneut nach der Anmeldung fragen. Verwende für Tests ausschließlich erfundene Geburtstage.

## Erinnerungsstatus und Push-Test

Die Erinnerungsseite prüft Browserberechtigung, lokale Push-Anmeldung und die gespeicherte Anmeldung für das aktuelle Konto auf dem Server. „An“ bestätigt die Einrichtung, nicht die tatsächliche Zustellung. Die Seite prüft den Status beim Öffnen. Bei Verbindungsfehlern erscheint ein eigener Status mit „Erneut prüfen“.

„Testbenachrichtigung senden“ ist ausschließlich für aktive Administratoren (Superuser) sichtbar und serverseitig erlaubt. Normale Benutzer und reine Staff-Konten erhalten auch bei direkten API-Anfragen keinen Zugriff (403); ihre regulären Erinnerungen und deren Status bleiben verfügbar. Der Test versendet eine echte Web-Push-Mitteilung ausschließlich an das aktuelle, diesem Konto zugeordnete Gerät. Es werden keine Geburtstagsdaten übertragen oder Termine verändert. Maximal drei Testanfragen pro Minute und Quell-IP sind erlaubt (hinter einem Proxy ggf. gemeinsam). Abgelaufene Push-Anmeldungen werden entfernt und können erneut aktiviert werden. Erfolg bedeutet Annahme durch den Push-Dienst; Betriebssystem, Berechtigungen und Energiesparen können den Empfang beeinflussen.

Nach dem Update die App neu laden, Erinnerungen aktivieren und den Test auf dem gewünschten Handy auslösen. Die Systemmitteilung lautet „Test erfolgreich: Dieses Gerät empfängt Presentcards-Mitteilungen.“ Ein Tipp öffnet Presentcards. Eine Datenbankmigration ist nicht nötig.

## Statistik unter Konten

Bei der Migration übernimmt genau ein vorhandener, aktiver Superuser den Statistikzugriff. Gibt es mehrere Superuser (auch gesperrte), keinen oder nur einen gesperrten, wird niemand zugewiesen. Später hinzugefügte Administratoren haben keinen Zugriff. Für die Zuweisung bei einer Neuinstallation oder mehreren Admins im Projektordner auf dem Server den eigenen Presentcards-Benutzernamen eingeben:

```bash
sudo docker compose exec api python -m django shell -c 'from django.contrib.auth.models import User; from cards.models import StatisticsOwner; u=User.objects.get(username=input("Mein Presentcards-Benutzername: ").strip(),is_active=True,is_superuser=True); StatisticsOwner.objects.update_or_create(pk=1, defaults={"owner":u})'
```

Dieser Befehl ersetzt eine vorhandene Zuweisung. Er verleiht keine Administratorrechte. Die Beschränkung gilt innerhalb der App. Wer die Serverdatenbank verwaltet, hat technisch Zugriff.

- Registriert umfasst alle Konten einschließlich gesperrter und eigener Konten. Aktiv bedeutet freigeschaltet und innerhalb von 30 Tagen zuletzt angemeldet. Lange laufende Sitzungen zählen ohne erneute Anmeldung nicht als neuer Login.
- Geburtstage sind alle gespeicherten Einträge. Push-Anmeldungen sind gespeicherte Abonnements aktiver Konten, keine Zustellbestätigungen.
- Erfolgreiche Systemfreigaben und Linkkopien im Teilen-Dialog der App erhöhen jeweils nur einen Summenzähler pro Motiv. Die App zählt keine abgebrochenen Aktionen. Mehrfachaktionen zählen mehrfach. Es gibt keine rückwirkenden Werte, keine Empfangskontrolle und keine Öffnungsstatistik. Offlinebetrieb, Verbindungsfehler oder manipulierte Anfragen können die Werte verfälschen.
- Die Zähler enthalten weder Benutzer- noch Kartenkennungen, Namen, Texte, Empfänger oder Zeitstempel. Sie bleiben nach Kontolöschung bestehen. Die Anmeldung informiert über die Zählung. Bei wenigen Konten lassen sich aus Summen dennoch Rückschlüsse ziehen. Die bestehende Kontenliste und technische Serverprotokolle sind davon getrennt.
