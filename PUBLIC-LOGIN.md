# Sealday ohne Tailscale auf dem Laptop

Dieser Modus ist eine ausdrückliche Alternative zur rein privaten Verwaltung. Die Anmeldeseite wird öffentlich über HTTPS erreichbar. Geburtstagsdaten und Verwaltungsaktionen benötigen weiterhin ein bestehendes Benutzerkonto und dessen Passwort. Familienkarten bleiben ohne Anmeldung über ihre vollständigen, zeitlich begrenzten Links erreichbar.

Die Datenschutzerklärung (`web/public/datenschutz.html`) sagt, dass Anmeldung und Verwaltung nur im privaten Tailscale-Netz erreichbar sind. In diesem Modus stimmt das nicht. Den Satz vor der Umstellung anpassen.

| Zweck | Adresse | Schutz |
|---|---|---|
| Anmeldung und Verwaltung | https://ubuntuserver.tail27ed7c.ts.net/ | HTTPS, Benutzername und Passwort, Sitzung, CSRF, Anfragelimits |
| Familienkarten | https://ubuntuserver.tail27ed7c.ts.net:8443/#c/… | Signierter Link, Geburtstags-Zeitfenster; keine Anmeldung |

Der GEEKOM benötigt weiterhin Tailscale. Auf den Geräten der Besucher ist keine Installation erforderlich. Jeder mit einem gültigen Kartenlink kann die betreffende Karte lesen. Die öffentliche Karten-Grundadresse zeigt keine Personenliste.

## Bestehende Installation umstellen

Voraussetzung ist die bereits funktionierende getrennte Kartenfreigabe aus `PUBLIC-CARDS.md`, einschließlich Funnel auf 8443. Das Skript stoppt bei fehlenden Dateien, abweichenden Freigaben oder fehlendem Anmeldeschutz. Eine Fehlerausgabe nicht durch manuelles Freigeben anderer Ports umgehen.

Auf dem GEEKOM im bestehenden Projektordner:

```bash
cd ~/presentcards &&
git pull --ff-only origin main &&
bash scripts/enable-public-login.sh
```

Das Skript sichert die Datenbank, `.env`, `.private`, `compose.override.yaml`, den Git-Stand und die Tailscale-Freigaben unter `~/presentcards-backups/public-login-DATUM-UHRZEIT/`. Diese Sicherung ist nur für dein Benutzerkonto lesbar, aber nicht verschlüsselt. Es verändert keine Passwörter, Konten, Kartenlinks oder Datenbankstruktur. Es prüft die tatsächlichen laufenden Django-Einstellungen sowie anonyme HTTP-Anfragen, bevor es ausschließlich Port 443 von Serve auf Funnel umstellt. Port 8443 bleibt unverändert. Bei einem Fehler in der Aktivierungsphase versucht es, Port 443 wieder privat zu stellen, und meldet das Ergebnis.

Die Umstellung benötigt keinen Neubau der App: Ihre vorhandene Anmeldung enthält bereits den benötigten Zugriffsschutz. Die zusätzlichen Tests in diesem Update überprüfen diesen Schutz ausdrücklich für die öffentliche Nutzung. Verwende für dein Konto ein langes, einzigartiges Passwort; die bisherige Anmeldung erhält durch Funnel keinen zusätzlichen zweiten Faktor. Ein offenes Registrierungsformular gibt es nicht. Neue Konten entstehen nur in der Verwaltung oder über einen Einladungslink, der 14 Tage und für ein Konto gilt. In diesem Modus lässt er sich auch ohne Tailscale einlösen.

Falls Tailscale einen Freigabelink zeigt, diesen im Browser bestätigen. Bei unterbrochener Einrichtung das Skript anschließend erneut ausführen.

## Ergebnis ohne Tailscale prüfen

1. Auf dem Laptop Tailscale ausgeschaltet lassen und die Verwaltungsadresse in einem neuen privaten Browserfenster öffnen. Es muss die Anmeldung erscheinen, keine Namen oder Geburtstage.
2. Mit dem bestehenden Konto anmelden. Die eigenen Personen müssen erscheinen. Anschließend abmelden und neu laden: wieder nur Anmeldung.
3. Ohne Anmeldung `/api/state` öffnen. Erwartet: `user` leer und `people: []`. Ein HTTP-Status 200 ist hier korrekt: Der Endpunkt liefert auch den CSRF-Token für die Anmeldung.
4. Einen vollständigen aktuellen Geburtstagslink mit `:8443/#c/…` auf dem Handy über Mobilfunk ohne Tailscale öffnen. Die Karte muss ohne Anmeldung erscheinen.
5. `https://ubuntuserver.tail27ed7c.ts.net:8443/api/state` muss weiterhin 404 liefern.

Auf dem GEEKOM lassen sich die Freigaben anzeigen:

```bash
tailscale funnel status
tailscale serve status
```

Erwartet: 443 ist öffentlich und zeigt auf `127.0.0.1:8080`; 8443 ist öffentlich und zeigt auf `127.0.0.1:8083`. Eine erfolgreiche lokale Prüfung ersetzt nicht den Test über einen externen Browser. DNS- oder Verbindungsfehler sind keine fehlgeschlagene Anmeldung.

## Wieder nur privat verwalten

```bash
sudo tailscale serve --bg --https=443 http://127.0.0.1:8080
```

Damit wird ausschließlich der Verwaltungszugang wieder auf das Tailscale-Netz begrenzt. Die Familienkarten auf 8443 bleiben öffentlich. Nicht `tailscale funnel reset` verwenden. Danach `tailscale serve status` kontrollieren und ohne Tailscale prüfen, dass die Verwaltung nicht mehr erreichbar ist.

Das alte `enable-public-cards.sh` ist für den ursprünglichen Privatmodus gedacht und verweigert absichtlich eine bereits öffentlich erreichbare Verwaltung. Nach dieser Umstellung für normale Updates die Compose-Build-/Update-Befehle verwenden, nicht das alte Einrichtungsskript erneut starten.

## Grenzen und Prüfungen

Die Zugriffskontrolle liegt jetzt bei der App-Anmeldung; die Verwaltung ist nicht mehr zusätzlich durch das Tailscale-Netz abgeschirmt. Sichere HTTPS-Cookies, HttpOnly-Sitzungen, Strict-SameSite, CSRF-Prüfung, Eigentümerfilter und Begrenzung auf fünf Anfragen pro Minute und Quell-IP für Anmeldung, Registrierung und Kontenverwaltung zusammen bleiben aktiv. Hinter Funnel können Anfragen dieselbe interne Proxy-IP teilen. Dann gelten dieses Limit und das allgemeine von 120 Anfragen pro Minute für alle Besucher gemeinsam (R1 in [ARCHITEKTUR.md](ARCHITEKTUR.md)). Dies schützt nicht gegen beliebig große Überlastung. Bestehende Cookies werden wie bisher zwischen Ports desselben Hosts übertragen; der getrennte Karten-Dienst verwendet keine Sitzungs- oder Authentifizierungs-Middleware und bietet keine Verwaltungsrouten an.

Die automatisierten Prüfungen umfassen anonyme Verwaltungszugriffe, Anmeldung mit falschem Passwort, fremde Ursprünge, CSRF-Wechsel bei Anmeldung, sichere Sitzungscookies, Abmeldung samt ungültiger alter Sitzung, Trennung verschiedener Konten und die getrennten Kartenrouten. Die Freigabe-Prüfung lehnt zusätzliche Pfade und unerwartete Proxyziele ab.

Referenzen: [Tailscale Funnel](https://tailscale.com/docs/features/tailscale-funnel), [Funnel-Befehle](https://tailscale.com/docs/reference/tailscale-cli/funnel), [Django-Anmeldung](https://docs.djangoproject.com/en/5.2/topics/auth/default/).
