---
title: "Anmeldung, Rollen und Benutzer"
description: "Richten Sie Anmeldungen, Rollen, Tokens und den Benutzerbildschirm ein und sehen Sie, was ein Einsatz hinter einem vertrauenswürdigen Proxy dafür angeben muss."
sidebar:
  label: "Anmeldung und Benutzer"
---

:::note[Enthält auch, was noch kommt]
Diese Seite beschreibt auch einiges, das neuer ist als HotLoop core 4.33.1, die aktuelle Version. Manches davon steckt vielleicht noch nicht in Ihrer Installation. Die [Versionshinweise](/de/releases/) zeigen, was sich bewegt hat.
:::

Jeder Schreibzugriff in Ihrer Anlage sollte den Namen eines Menschen tragen, und die eigenen Anmeldungen, Rollen und Tokens von HotLoop sorgen dafür. Sie sind seit 4.4.0 Teil von HotLoop, und jedes Produkt verlangt jetzt standardmäßig eine Anmeldung. Vor 4.4.0 bildeten der Reverse Proxy des EmberNET-Dashboards und eine NetworkPolicy den gesamten Perimeter. Der Akteur, der zu einem Schreibzugriff vermerkt wurde, stammte aus einem Header, den der Proxy setzte. Alles andere im selben Segment, das den Port erreicht, kann ihn fälschen.

Ein bloßes `helm install` oder eine Podman-Quadlet-Unit startet jetzt mit Anmeldepflicht. Ohne Anmeldung zu laufen ist weiterhin möglich, ausdrücklich, für einen Einsatz, der hinter dem Dashboard isoliert ist: siehe [Ohne Anmeldung betreiben](#ohne-anmeldung-betreiben).

## Kurzfassung: Wer sich anmelden kann und was er darf

- **Lokale Benutzer, bcrypt-Passwörter, serverseitige Sitzungen.** Einen externen Identitätsanbieter gibt es noch nicht. Siehe [Agentenzugang](/de/iot/mcp/) für den getrennten Bearer-Token-Perimeter, der die Agentenschnittstelle schützt und den diese Seite nicht ersetzt.
- **Drei Anlagenrollen, Admin, Operator und Viewer, und drei Haushaltsrollen, Erwachsener, Kind und Gast.** Admin darf alles, auch Benutzer verwalten. Operator liest alles und darf Tags schreiben, Alarme quittieren und Automationen auslösen, Viewer liest alles und sonst nichts. Ein Benutzer kann statt einer Rolle auch eine ausdrückliche Berechtigungsliste bekommen, für alles Engere. Die Haushaltsrollen stehen unter [Haushaltsrollen](#haushaltsrollen).
- **Eine Sitzung ist ein Cookie oder ein Bearer-Token**, je nachdem, was dem Client leichter fällt. Die Browseroberfläche nutzt das Cookie; ein Skript oder ein anderer Dienst nutzt `Authorization: Bearer <token>`.
- **Ein gemeinsames Panel meldet Personen per PIN oder Ausweis an** und meldet sie ab, wenn niemand es berührt. Jeder Schreibzugriff dort trägt den Namen einer Person. Siehe [Kiosk-Bedienfelder](#kiosk-bedienfelder-pin-oder-ausweis-und-automatische-abmeldung).
- **Sitzungen laufen ab.** `HOTLOOP_AUTH_SESSION_TTL`, standardmäßig 12 Stunden. Es gibt kein „Angemeldet bleiben“: Eine Sitzung, die eine Arbeitsschicht überdauert, ist eine Sitzung, die niemand beobachtet.

## Das erste Konto anlegen

Das Chart erzeugt bei der Erstinstallation eines und zeigt es einmal an, in der NOTES-Ausgabe von `helm install`:

```
helm install hotloop ./charts/hotloop \
  --namespace hotloop --create-namespace
```

Wenn Sie die Binärdatei direkt starten, erzeugen Sie einen Hash und setzen zwei Variablen:

```sh
hotloop hash-password
# Password: ********
# Confirm password: ********
# $2a$10$....................................................

export HOTLOOP_AUTH_ENABLED=true
export HOTLOOP_ADMIN_USER=admin
export HOTLOOP_ADMIN_PASSWORD_HASH='$2a$10$....................................................'
```

`hash-password` akzeptiert auch direkt `-password`, für ein Skript, das schon eines hat:

```sh
hotloop hash-password -password 'something-long'
```

Das Admin-Konto, das dabei entsteht, ist ein **Bootstrap**, kein Reset-Schalter. Sobald es existiert, bewirkt eine Änderung von `HOTLOOP_ADMIN_PASSWORD_HASH` mit anschließendem Neustart nichts. `EnsureAdminUser` legt das Konto nur an, wenn dieser Benutzername nicht existiert. Ein Wert hier überschreibt also nie ein Passwort, das ein Operator in der Oberfläche geändert hat. Das zählt am meisten bei einem Helm-Upgrade: Dieselbe `values.yaml` erneut anzuwenden darf das Passwort von jemandem nicht stillschweigend zurücksetzen.

## Rollen bestimmen, was jede Person tun darf

| Rolle | Darf |
|---|---|
| **admin** | Alles: `*`. Auch Benutzer anlegen, deaktivieren und löschen. |
| **operator** | Alle Ansichten lesen. Tags schreiben (`POST /api/write`) und Entitäten ansteuern (`POST /api/services/...`), Helper setzen (`helpers.write`, siehe [Helper](/de/iot/helpers/)), Skripte starten und stoppen (`scripts.run`, siehe [Skripte](/de/iot/scripts/)), Rezepte anwenden (`recipes.apply`, siehe [Sollwert-Rezepte](/de/iot/recipes/)), aus einem Blueprint eine Regel erstellen und aktualisieren (`blueprints.apply`, siehe [Blueprints](/de/iot/blueprints/)), die der Rolle angebotenen Glass-Bildschirmseiten sehen (`dashboards.read`, siehe [HotLoop Glass](/de/iot/dashboards/)), den Energieverbrauch und seine Kosten lesen (`energy.read`, siehe [Energie](/de/iot/energy/); einen Zähler oder einen Tarif anzulegen ist `energy.write`, Sache eines admin), die Tafel umordnen, Alarme quittieren, zurückstellen und wieder aufnehmen, Automatisierungen auslösen. Darf die *Definitionen* von Geräten, Tags, Alarmen, Automatisierungen, Skripten, Rezepten, Blueprints oder Glass-Bildschirmseiten nicht bearbeiten und keine Benutzer verwalten. |
| **viewer** | Alle Ansichten lesen. Sonst nichts. |
| **adult** | Was ein Operator tut, und wo der Haushalt ist (`presence.read`, `presence.report`, siehe [Anwesenheit und Haushalt](/de/iot/presence/)). Kann keine Benutzer verwalten. |
| **kid** | Liest die Räume, Entitäten und Dashboards. Steuert Lichter, Ventilatoren und Schalter und sonst nichts: kein Schloss, keine Abdeckung, kein Ventil, kein Klima, keine Zahl, keine Szene und kein Skript, kein direktes Tag-Schreiben, kein Logbuch, keine Benutzer. Meldet den Standort des eigenen Telefons. |
| **guest** | Liest die Räume und Dashboards und steuert Lichter. Sonst nichts: kein Logbuch, keine Anwesenheit, keine Benutzer. |

Ein Benutzer kann statt einer Rolle eine ausdrückliche `permissions`-Liste bekommen. Die Liste **ersetzt** die Rolle vollständig und ergänzt sie nie. Ein Benutzer ist entweder "die Operator-Rolle" oder "genau diese Berechtigungen". So zeigt eine einzige Stelle, was jemand tun darf.

Berechtigungen haben die Form `resource.action`, `tags.write`, `alarms.ack`, oder einen Ressourcen-Platzhalter, `tags.*`, oder den globalen Platzhalter `*`. So kann sie nicht von dem abweichen, was der Code prüft.

## Haushaltsrollen

Ein Haushalt hat drei Arten von Menschen, und Operator und Viewer der Anlage gehören zu keiner davon. Der Unterschied ist, welche Arten von Entitäten eine Person ansteuern darf, eine eingegrenzte Form von `values.write`:

| Berechtigung | Was sie einer Person zu steuern erlaubt |
|---|---|
| `values.write` | Jede Art von Entität und ein direktes Tag-Schreiben. Jedes Konto, das vor den Haushaltsrollen existierte, hat sie. |
| `values.write.<domain>` | Nur Entitäten dieser Domäne: `values.write.light`, `values.write.fan`, `values.write.switch`. |
| `values.write.*` | Alle Domänen, aber kein direktes Tag-Schreiben. |

Ein kid hat `light`, `fan` und `switch`; ein guest hat `light`. Ein Aufruf auf ein Schloss, eine Abdeckung, ein Ventil oder eine Zahl von einem der beiden antwortet mit `403` und nennt die Berechtigung. Die Ablehnung steht im Eintrag der Entität wie jede andere.

### Aufrufe als die Person, die gesprochen hat

Der Sprachassistent hört eine Person und handelt für sie. Er meldet sich als Dienstkonto an, dessen Berechtigungsliste genau `users.actas` ist. Bei jedem Aufruf sendet er den Kontonamen der Person:

```
Authorization: Bearer <the assistant's token>
X-HotLoop-Act-As: ben
```

Der Aufruf gehört dann Ben. Seine Berechtigungen entscheiden. Sein Name ist der Akteur im Schreib-Audit und im Logbuch, und die Quelle des Schreibzugriffs ist `voice`. Der eigene Name des Dienstkontos ist nur die Tür und wird protokolliert. Nichts am Konto erweitert, was Ben tun darf.

`users.actas` ist nie Teil einer Rolle, und ein Platzhalter enthält es nicht. Eine Admin-Sitzung lässt sich also nicht per Header in jemand anderen verwandeln. Jedes andere Konto, das `X-HotLoop-Act-As` sendet, wird mit `403` abgewiesen. Ebenso ein Name, der kein aktives Konto ist. Ein Aufruf wird nie stillschweigend als die falsche Person ausgeführt. Geben Sie dem Konto des Assistenten keine weitere Berechtigung.

## Eine Sicherheitsstufe wählen

Eine Rolle sagt, was eine Person in HotLoop tun darf. Eine **Sicherheitsstufe** sagt, welche Anlagen-Schreibzugriffe eine Person machen darf, so wie es Ignition tut. Eine Stufe wird durch einen Pfad benannt, `Authenticated/Roles/Maintenance`, und eine Person hält neben der Rolle eine Liste davon. Setzen Sie sie unter **Einstellungen, Benutzer** (Bearbeiten, Sicherheitsstufen) oder mit `securityLevels` bei `POST /api/users` und `PUT /api/users/{username}`. Ein `PUT`, das das Feld weglässt, behält die Stufen der Person; eine leere Liste nimmt sie weg.

Ein Tag kann Stufen verlangen (`writeLevels` am Tag). Der Server lehnt einen Schreibzugriff darauf ab, wenn die Person keine davon hält, gleich welcher Bildschirm, Client oder Token ihn gemacht hat. Die Antwort ist `403` und nennt, welche Stufen nötig sind. Eine gehaltene Stufe erfüllt eine verlangte, wenn sie diese ist oder in ihrem Pfad darunter liegt. Wer `Authenticated/Roles/Engineer` hält, erfüllt also eine Prüfung auf `Authenticated/Roles`. Ein Konto mit der Berechtigung `*` (die Admin-Rolle) erfüllt jede Stufe, sodass kein Admin etwas verliert. Ein Wartungstechniker bekommt genau die Wartungs-Schreibzugriffe.

Ein Tag, das ohne `writeLevels` gespeichert wird, behält seine; eine leere Liste löscht sie. Der Perspective-Import setzt sie aus den Guards, die die alten Bildschirme hatten ([Perspective-Import](/de/iot/perspective-import/#sicherheitsstufen)). Die Stufen stehen in der Anmeldeantwort und in `GET /api/auth/session`, damit ein Bildschirm ein Bedienelement zeigen oder verbergen kann. Abgelehnt wird vom Server.

## Kiosk-Bedienfelder: PIN oder Ausweis und automatische Abmeldung

Ein gemeinsames Panel sollte nie als es selbst schreiben. Auf Ihrem eigenen Rechner haben Sie Ihr Passwort einmal getippt. Ein Schreibzugriff geht direkt durch Safe writes und protokolliert Sie, wie es immer war. Ein Panel an der Wand gehört niemandem. Angemeldet als `panel-3`, sagt der Audit-Trail "panel-3 hat das Ventil geöffnet", was Ihnen nichts sagt. Deshalb meldet ein Panel eine Person per PIN oder Ausweis an. Jeder Schreibzugriff gehört dieser Person, und das Panel meldet sie ab, wenn niemand es berührt.

### Was der Operator sieht

Ein Panel ist ein physischer Bildschirm: HotLoop, geöffnet unter `/?screen=<name>` (siehe [HotLoop Glass](/de/iot/dashboards/#rollen-und-bildschirme)). Ohne angemeldete Person zeigt es ein einziges Feld, "PIN oder Ausweis", und nichts von der Anlage. Tippen Sie die PIN und drücken Sie Enter, oder scannen Sie den Ausweis. Das Panel öffnet dann seinen Glass-Bildschirm mit dem Namen der angemeldeten Person und einer Schaltfläche **Abmelden** in der Ecke. Eine Schreibschaltfläche fragt wie überall nach Bestätigung und Grund. Der Schreibzugriff wird auf diese Person verbucht.

Ein Panel hat keine Tastatur für die PIN, weil sein Browser (Firefox im Kiosk-Modus unter Linux) keine zeichnet. Deshalb zeigt die Anmeldung, sobald das Panel danach fragt, am unteren Bildschirmrand ein **PIN-Pad**. Das Pad zeigt die PIN als Punkte und behält jede Ziffer. Eine PIN, die mit einer Null beginnt, ist nicht dieselbe PIN ohne sie. Seine Enter-Taste meldet an. Ein Ausweisleser, der tippt, tippt weiter in das Feld. Für einen Ausweiswert, der nicht aus Ziffern besteht, gibt es eine Taste **abc**, die das Pad in eine Tastatur verwandelt. Eine falsche PIN leert das Feld und bringt das Pad zurück. Das Pad lässt sich für ein Panel mit `keys=off` in seiner Adresse abschalten; siehe [Bildschirmtastatur](/de/iot/dashboards/#rollen-und-bildschirme).

Nach dem Leerlauflimit meldet das Panel die Person ab und kehrt zum PIN-Feld zurück. Der Server erzwingt das Limit ebenso wie die Seite. Er löscht eine Kiosk-Sitzung, die so lange ruhte. Ein Schreibzugriff, der danach mit ihrem Cookie gesendet wird, wird mit `401` abgewiesen, sodass eine geschlossene oder hängende Seite nie jemanden angemeldet lässt. Um das Panel mit einem Passwort zu nutzen, verwenden Sie "Use a password" unter dem Feld. Das ist die gewöhnliche Anmeldung mit den gewöhnlichen 12 Stunden und ohne Leerlauflimit, weil es das eigene Login von jemandem ist.

Berühren heißt ein Tippen, ein Klick, ein Tastendruck oder ein Schreibzugriff. Dass der Glass-Bildschirm seine Zahlen aktualisiert und der Live-Feed laufen, zählt nicht, denn sie laufen mit oder ohne jemanden davor.

### Einrichtung

Ein admin gibt jeder Person einen Code unter **Einstellungen, Benutzer**: **PIN oder Ausweis** in ihrer Zeile, den Code zweimal, **Setzen**. Oder über die API, was ein Skript nutzen würde, das Ausweise ausgibt:

```sh
curl -X PUT -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"code":"482913"}' https://gateway/api/users/olga/pin

# Take it away (also signs them out of every panel)
curl -X DELETE -H "Authorization: Bearer $TOKEN" https://gateway/api/users/olga/pin
```

- **Eine PIN ist eine Zugangsdaten.** Sie wird als bcrypt-Hash mit denselben Kosten wie ein Passwort gespeichert. Sie erscheint nie im Klartext, im Systemprotokoll oder in einer Antwort. Die Benutzerliste nennt nur `hasPin`. Eine Sicherung hält die Hashes genauso wie die der Passwörter ([Sicherungen und Wiederherstellung](/de/iot/backup/)).
- **Ein Ausweis ist ein Wert, den ein Tastatur-Lesegerät eintippt.** Es gibt keinen Hardware-Treiber. Ein Leser, der sich als Tastatur verhält, tippt die Nummer des Ausweises in das eine Feld des Panels und drückt Enter. Ein Ausweis ist also ein Code wie eine PIN. Es ist das, was der Leser tippt, 6 bis 72 Zeichen ohne Leerzeichen, am Konto gesetzt.
- **Ein Code, ein Konto.** Das Panel findet die Person allein am Code, weil ein Ausweisleser keinen Benutzernamen tippt. Einen Code zu setzen, den schon ein anderes Konto hat, wird daher abgelehnt.
- Der Code wird gegen jedes Konto geprüft, das einen hat, mit demselben bcrypt, das ein Passwort kostet. Ein gesalzener Hash lässt sich nicht nach Wert nachschlagen. Das dauert bei Dutzenden Konten mit Code höchstens ein paar Sekunden. Es dauert gleich lang, ob der Code stimmt oder nicht.
- **Ein Code meldet mit der Rolle des Kontos an.** Geben Sie ihn jemandem, dessen Rolle der entspricht, die er am Panel haben soll. Eine Kiosk-Sitzung hat die eigenen Berechtigungen des Kontos und nichts Engeres. Mit dem Code eines Viewers meldet sich ein Viewer an, dessen Schreibzugriffe das Gate wie immer ablehnt.
- **Ein Konto zu deaktivieren** beendet seine Panel-Sitzungen mit den übrigen, und der Code eines deaktivierten Kontos meldet nicht an. Den Code zu entfernen meldet das Konto von den Panels ab. Sein Passwort und die Sitzung auf seinem eigenen Rechner bleiben.

### Die Zeit bis zur automatischen Abmeldung

Standardmäßig fünfzehn Minuten. Das ist lang genug, um mit einem Klemmbrett einen Auftragswechsel zu fahren oder zum Ventil zu gehen und zu sehen, wie es sich bewegt. Es ist kurz genug, dass ein am Ende eines Auftrags zurückgelassenes Panel nicht noch der Name von jemandem ist, wenn die nächste Person kommt. Das ist meine Einschätzung, keine Zahl, die der Code oder ein Standard vorgibt. Ändern Sie sie unter **Einstellungen, Werk, Kiosk-Abmeldung (Sekunden)**, von 10 Sekunden bis 12 Stunden, ohne Neubereitstellung. Oder setzen Sie einen Standard mit `HOTLOOP_AUTH_KIOSK_IDLE` (eine Dauer, `15m`). Was in den Einstellungen steht, hat Vorrang vor der Variablen. Die Sitzung endet außerdem weiterhin bei `HOTLOOP_AUTH_SESSION_TTL`, wie jede Sitzung.

### Die Sperre nach falschen Passwörtern und PINs

Ein falsches Passwort oder eine falsche PIN wird gegen das **Konto** gezählt, an dem es versucht wurde. Zehn falsche hintereinander sperren dieses Konto fünf Minuten lang, und niemand sonst. Ein richtiges Passwort oder eine richtige PIN vor dem zehnten startet die Zählung neu. Eine abgelaufene Sperre gibt wieder zehn frische. Ein gesperrtes Konto lehnt jede Anmeldung ab, was auch getippt wird, mit einem `429`, das sagt, wie lange zu warten ist. Eine Sperre stoppt neue Anmeldungen und sonst nichts. Eine Sitzung, die das Konto schon hat, läuft weiter, Anfragen und Live-Feed eingeschlossen. Zehn falsche Versuche von jemand anderem können also den Bildschirm eines Operators an der Linie nicht dunkel machen. Die Sperre gilt für Passwort- und PIN-Anmeldung gleichermaßen. Jede Sperre steht im Systemprotokoll (Kategorie `auth`).

- **Woher die Zahlen kommen.** NIST SP 800-63B sagt, dass ein Verifizierer die aufeinanderfolgenden Fehlversuche an einem einzelnen Konto begrenzt. Revision 3, Abschnitt 5.2.2, und Revision 4, Abschnitt 3.2.2, setzen beide höchstens 100. Beide sagen, dass ein Betreiber es niedriger setzen kann, und Revision 4 erlaubt auch, den Antragsteller nach Fehlversuchen warten zu lassen. Das hier ist dieses Warten, keine dauerhafte Deaktivierung. Zehn ist ein Zehntel der Obergrenze von NIST und mehr, als sich jemand versehentlich vertippt. Bei zehn Versuchen pro fünf Minuten brauchen die eine Million Möglichkeiten einer sechsstelligen PIN etwa 350 Tage. Es ist auch kurz genug, dass ein Operator, der sich beim Passwort vertippt hat, nach einem Kaffee wieder drin ist. Sechs Zeichen als Minimum für eine PIN ist die Untergrenze für ein zugewiesenes Geheimnis nach Abschnitt 5.1.1.2 der Revision 3. Ein Admin, der eine PIN vergibt, weist eine zu. Zehn und fünf sind meine Wahl innerhalb der Grenze von NIST, nicht Zahlen von NIST.
- **Beides sind Einstellungen.** **Einstellungen, Werk**: „Konto nach so vielen falschen Passwörtern oder PINs sperren“ (Standard 10, von 1 bis 100, und 0 schaltet es ab) und „Wie lange ein gesperrtes Konto gesperrt bleibt“ (Standard 5 Minuten, von 10 Sekunden bis zu einem Tag). Die Variablen sind `HOTLOOP_AUTH_LOCKOUT_ATTEMPTS` und `HOTLOOP_AUTH_LOCKOUT_DURATION` (eine Dauer, `5m`). Die Einstellung hat Vorrang vor der Variablen.
- **Ein admin kann ein Konto entsperren.** **Einstellungen, Benutzer** zeigt ein gesperrtes Konto als `locked` mit einer Schaltfläche **Entsperren**, oder `DELETE /api/users/{username}/lockout`. Die Zählung beginnt wieder bei null.
- **Nie das Panel.** Ein falscher Code, der an einem Panel getippt wird, wird nie gegen das Panel gezählt, sodass die Fehler einer Person nie die nächste aufhalten.
- **Ein Code allein lässt sich nicht zählen, also wird das Panel gebremst.** Ein Ausweisleser tippt nur den Ausweis, und eine allein getippte falsche PIN passt auf kein Konto, es gibt also kein Konto, gegen das man sie zählen könnte. Sie gegen das Panel zu zählen, würde den nächsten Arbeiter für die Fehler des letzten aussperren, weshalb das Panel nie gesperrt wird. Stattdessen lässt jeder weitere falsche Code in Folge das Panel eine halbe Sekunde länger warten, bevor der nächste geprüft wird: Die Wartezeit beträgt 0,5 Sekunden nach dem ersten Fehlversuch und 1 nach dem zweiten, bis zur Obergrenze von standardmäßig 3 Sekunden. Ein richtiger startet sie neu. So kommt der nächste Arbeiter nach höchstens der Obergrenze hinein. Wer rät, bekommt pro Obergrenze und Panel einen Versuch, eine Million sechsstelliger PINs würden also über einen Monat dauern. Gleichzeitig gesendete Versuche stellen sich an, und jeder wartet auf seine Reihe. Eine PIN, die mit ihrem Benutzernamen getippt wird, wird nicht gebremst. Sie gehört dem Konto und sperrt es wie ein falsches Passwort. Die längste Wartezeit setzen Sie unter **Einstellungen, Werk, Längste Wartezeit eines Panels nach falschen PINs (Sekunden)**, 0 bis 30. `HOTLOOP_AUTH_PANEL_DELAY_CAP` setzt den Standard (eine Dauer, `3s`), und 0 schaltet es ab. Drei Sekunden sind eine Pause, die ein Arbeiter aushält, der sich vertippt hat. Sie sind langsam genug, um für jemanden zu zählen, der jeden Code probiert. Der Schritt von einer halben Sekunde ist fest.
- **Welches Panel welches ist.** Es ist die Client-Adresse: der erste Hop von `X-Forwarded-For`, wenn ein Proxy einen gesetzt hat, sonst die eigene der Verbindung. Die Sitzungsliste erfasst dieselbe Adresse. Etwas Besseres ist vor der Anmeldung nicht bekannt. Es gibt noch keine Sitzung, und ein Client kann ein Cookie wegwerfen, um die Wartezeit neu zu starten. Hinter einem Proxy, der `X-Forwarded-For` setzt, wartet also jedes Panel für sich. Hinter einem, der das nicht tut, teilen sich alle Panels die Adresse des Proxys und bremsen einander, höchstens um die Obergrenze. Und ein Client, der den Port direkt erreicht, kann ein eigenes `X-Forwarded-For` senden und die Wartezeit umgehen. Deshalb ist das eine Bremse, und die Sperre am Konto ist die Kontrolle. Wo Raten zählt, nehmen Sie die Form mit Benutzernamen oder lange zufällige Ausweiswerte.
- **Es verrät, dass das Konto existiert.** Das `429` gilt für ein Konto, das existiert, und sagt damit jemandem, der Namen ausprobiert, welche es gibt. Das ist es, was eine Sperre ist.

### Was das Panel tut

- **Die Sperre folgt dem Konto.** Ein Passwort oder eine PIN mit ihrem Benutzernamen sperrt, wie [Die Sperre](#die-sperre-nach-falschen-passwörtern-und-pins) beschreibt.
- **Es meldet ab, wenn die Zeit um ist.** Das Panel kehrt zum PIN-Feld zurück.
- **Ein Panel, das mit einem Passwort angemeldet ist** (so musste man ein Panel früher betreiben), funktioniert weiter wie bisher und schreibt weiter als dieses Konto. Geben Sie einem gemeinsam genutzten Panel keine dauerhafte Bedieneranmeldung, sondern den Personen daran PINs.
- **Ein Leser, der wie eine Tastatur arbeitet, ist der Badge-Leser.** Die Berechtigungen sind die der angemeldeten Person.

## Benutzer im Benutzerbildschirm verwalten

Nur für Admins. In der Oberfläche ist es **Einstellungen, Benutzer**. Er listet jedes Konto mit seiner Rolle, ob es eingeschaltet ist und wann es sich zuletzt angemeldet hat. Er bietet Benutzer hinzufügen, Bearbeiten (Rolle und Ausschalten), Neues Passwort und Löschen. Für jemanden ohne `users.manage` oder wenn die Authentifizierung aus ist, wird nichts gezeichnet. Ein Konto, dessen Berechtigungen einzeln aufgelistet wurden, erscheint als `custom` mit der Anzahl. Bearbeiten behält die Liste, es sei denn, Sie wählen eine Rolle, die sie ersetzt. Dasselbe über die REST-API:

Ein Passwort hat 8 bis 72 Bytes: 72 ist das eigene Limit von bcrypt, und ein längeres wird mit dieser Begründung abgelehnt. Über OPC UA funktioniert es genauso (siehe [OPC-UA-Server](/de/edge/opc-ua-server/#wer-sich-anmelden-darf)). In früheren Versionen konnte sich ein Passwort über 64 Bytes hier anmelden und dort nicht.

```sh
# List
curl -H "Authorization: Bearer $TOKEN" https://gateway/api/users

# Create
curl -X POST -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"username":"j.smith","password":"something-long","role":"operator"}' \
  https://gateway/api/users

# Disable (does not delete; also revokes every session that account holds)
curl -X PUT -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"role":"operator","disabled":true}' \
  https://gateway/api/users/j.smith

# Reset a password an operator forgot
curl -X POST -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"password":"a-new-one"}' \
  https://gateway/api/users/j.smith/password
```

Zwei Ablehnungen sollte man kennen, bevor sie jemanden überraschen:

- **Sie können Ihr eigenes Konto nicht löschen, solange Sie damit angemeldet sind.** Wechseln Sie zuerst zu einem anderen admin-Konto.
- **Das letzte aktive Admin-Konto lässt sich weder deaktivieren noch löschen.** Befördern Sie ein zweites Konto zum Admin oder lassen Sie eines in Ruhe, bevor Sie das erste entfernen. Ohne diese Prüfung sperrt ein Fehler in einem Skript zum Benutzerabgleich alle aus, ohne dass eine Admin-Sitzung bleibt, um ihn rückgängig zu machen.

Jeder angemeldete Benutzer kann sein eigenes Passwort ohne eine der beiden Einschränkungen ändern:

```sh
curl -X POST -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"currentPassword":"old","newPassword":"new"}' \
  https://gateway/api/auth/password
```

Eine Passwortänderung widerruft jede Sitzung, die dieses Konto hat, auch die, die die Anfrage gestellt hat. Der Client soll sich erneut anmelden.

## Gerätezugangsdaten sind nur schreibbar

Seit 4.15.1. Davor lieferten `GET /api/devices` und `GET /api/devices/{id}` die `config` und die `address` eines Geräts genau so, wie sie gespeichert waren, sodass jeder angemeldete Benutzer, auch Viewer, das MQTT-Broker-Passwort, die HTTP- und MTConnect-Zugangsdaten und alles andere lesen konnte, was in einem Gerät gespeichert war. 4.15.0 verbarg nur das OPC-UA-Passwort. Ab 4.15.1 lassen sich die Zugangsdaten eines Geräts von keiner Rolle über die API zurücklesen, **auch nicht von Admin**. Um eine zu ändern, senden Sie einen neuen Wert.

### Was als Zugangsdaten zählt

| Protokoll | In der Konfiguration verborgen | Außerdem verborgen |
|---|---|---|
| MQTT | `password` | Benutzerinformationen und geheime Query-Werte in der Adresse (`mqtt://user:pass@broker`) |
| HTTP | `password`; jeder Wert in `headers` außer einigen harmlosen (`Accept`, `Accept-Encoding`, `Accept-Language`, `Cache-Control`, `Content-Type`, `User-Agent`); `body` und `writeBody`, wenn sie Zugangsdaten erwähnen (`password`, `token`, `apiKey` und Ähnliches); ein geheim wirkender Query-Wert in `writeUrl` | Benutzerinformationen und geheime Query-Werte in der Adresse und in `writeUrl` |
| MTConnect | `password`; jeder Wert in `headers`, mit denselben Ausnahmen | Benutzerinformationen und geheime Query-Werte in der Adresse |
| OPC UA | `password` | Benutzerinformationen in der Adresse werden ebenfalls verborgen, und der Treiber ignoriert sie, da eine OPC-UA-Endpunkt-URL keine Zugangsdaten trägt |
| Modbus, S7comm, EtherNet/IP | keine ihrer Optionen sind Zugangsdaten | Benutzerinformationen in der Adresse werden verborgen und vom Treiber aus demselben Grund ignoriert |

Ein Pfad zu einer Schlüsseldatei (`keyFile`) ist kein Schlüsselmaterial und wird angezeigt. Ebenso wenig ein Flag wie `allowInsecureCredentials`.

Die Listen oben werden im Code geprüft. Ein Test liest die Options-Struktur jedes Treibers. Er schlägt fehl, wenn eine Option weder auf der Liste der Zugangsdaten noch auf der Liste der Optionen steht, die bekanntermaßen keine sind (`plainConfigKeys`). Er schlägt auch fehl, wenn eine Map mit freien Einträgen oder ein Freitextfeld nicht auf der Zugangsdatenliste steht und wenn eine der Listen etwas nennt, das kein Treiber liest. Eine neue Option kann also nicht erscheinen, bevor jemand entschieden hat, was sie ist.

Als Netz unter den Listen wird jeder Schlüssel in jeder Tiefe der Konfiguration eines Geräts nach Namen verborgen, in jedem Protokoll. Ein Schlüssel wird verborgen, wenn er `password`, `passwd`, `passphrase`, `pwd`, `secret`, `token`, `apikey`, `authorization`, `credential`, `private`, `bearer`, `cookie`, `basicauth`, `signature`, `jwt`, `oauth`, `sessionid` oder `connectionstring` enthält, auf `key` endet oder als ganzes Wort eines von `pass`, `pw`, `pwd`, `passwd`, `auth`, `cred`, `creds`, `sig`, `signature`, `sas`, `jwt`, `otp`, `pin` oder `psk` hat. Wörter werden an Satzzeichen und an Übergängen von Klein- zu Großbuchstaben getrennt, sodass `db_pass`, `smtp_pw`, `apiAuth` und `sasToken` zählen und `bypass`, `compass`, `passive`, `authority` und `pinned` nicht. Groß- und Kleinschreibung und Satzzeichen werden ignoriert, ebenso Schreibweisen, die `encoding/json` noch als denselben Schlüssel läse (ein langes s für s, das Kelvin-Zeichen für k). Die Kurzwort-Regel ist grob: Ein Schlüssel, den niemand geprüft hat, etwa `authMode`, wird verborgen, bis er zu `plainConfigKeys` hinzugefügt wird.

Ein Wert, der nach Namen verborgen wird, und alles unter einem solchen Schlüssel, wird unabhängig vom Typ ersetzt (eine Zahl wird ebenso verborgen wie ein String), außer einem Boolean, der keine Zugangsdaten sein kann. Ein String, der Zugangsdaten in seinem Text trägt, wird überall, wo er steht, ganz verborgen: eine Befehlszeile mit `--password hunter2`, ein Paar `password=...` oder ein Verbindungsstring, `Authorization: Bearer ...`. Ein Gerät ohne gesetzte Zugangsdaten zeigt keine, sodass sich „kein Passwort“ von „ein Passwort, das ich nicht sehen kann“ unterscheiden lässt. Eine Konfiguration, die sich nicht als JSON lesen lässt, wird als `{}` angezeigt statt wie sie ist.

Ein verborgener Wert erscheint als `[redacted]`. In einer Adresse ersetzt er das Passwort und behält den Benutzernamen (`http://svc:[redacted]@meter/api`), oder die gesamten Benutzerinformationen, wenn es keinen Doppelpunkt gibt, und den Wert jedes geheim wirkenden Parameters der Query und des Fragments (`?fmt=json&token=[redacted]`, `#access_token=[redacted]`). Parameter werden durch `&` oder `;` getrennt, oder durch ihre prozentkodierten Formen `%26` und `%3B`, und jeder wird für sich beurteilt, sodass `?fmt=json` lesbar bleibt. Ein Parameter namens `code` gilt in einer Adresse als Geheimnis, wegen des Azure-Functions-Schlüssels in `?code=`, und nirgendwo sonst. Eine Query, die sich nicht sauber lesen lässt (eine ungültige Prozent-Escape-Folge, ein Steuerzeichen), wird ganz verborgen statt geraten.

### Ein Gerät speichern

`POST /api/devices` legt ein Gerät an, wenn die ID neu ist, und ersetzt es, wenn die ID existiert. Es gibt kein separates `PUT`. Für jede Zugangsdaten in der Adresse und der Konfiguration:

| Was die Anfrage sendet | Ergebnis |
|---|---|
| Ein neues Gerät mit einem echten Wert | Der Wert wird wie angegeben gespeichert. |
| Ein neues Gerät mit `[redacted]` | Mit einem 400 abgelehnt. Der Platzhalter wird nie als Zugangsdaten gespeichert. |
| Ein vorhandenes Gerät, `[redacted]` | Der gespeicherte Wert bleibt erhalten. |
| Ein vorhandenes Gerät, Schlüssel weggelassen | Der gespeicherte Wert bleibt erhalten. Ein Client, der nichts von Geheimnissen weiß, kann keines versehentlich löschen. |
| Ein vorhandenes Gerät, ein neuer String oder eine neue Zahl | Er ersetzt den gespeicherten Wert. |
| Ein vorhandenes Gerät, ein leerer String oder `null` | Er löscht den gespeicherten Wert. Das ist der einzige Weg, Zugangsdaten zu entfernen. |
| `[redacted]`, ohne dass etwas Gespeichertes zu behalten wäre | Mit einem 400 abgelehnt. |

Der Platzhalter wird nie gespeichert, wo immer er in einer Konfiguration oder Adresse erscheint: Er wird durch den gespeicherten Wert an derselben Stelle ersetzt oder abgelehnt, wenn es keinen gibt.

Zwei Einzelheiten. In `headers` (einer Map, deren Einträge die Person gewählt hat) ist die Map die Einheit: Ein weggelassener Eintrag wird entfernt, `{}` löscht alle, und das Weglassen des ganzen `headers`-Schlüssels behält sie. Ein Schlüssel wird ohne Beachtung der Groß- und Kleinschreibung verglichen, wie die Treiber ihn vergleichen. Und alles, was keine Zugangsdaten sind, wird wie immer ersetzt: Ein ohne jedes `config` gespeichertes Gerät behält seine Zugangsdaten und sonst nichts.

Der Geräteeditor der Weboberfläche zeigt die Konfiguration eines Geräts so, wie die API sie zurückgibt, einschließlich der Platzhalter, und speichert, was er zeigt. Ein Gerät zu bearbeiten, ohne Zugangsdaten anzufassen, behält sie also. **Um ein Geheimnis in der Oberfläche zu ändern, ersetzen Sie das `[redacted]` in der Konfiguration (oder in der Adresse) durch den neuen Wert.** Nichts wird mit dem alten vorausgefüllt, wer ein Gerät ändert, muss die Zugangsdaten also kennen, um sie zu ändern.

### Ein Gerät zu verschieben nimmt seine Geheimnisse nicht mit

Gespeicherte Zugangsdaten werden an das gesendet, worauf das Gerät zeigt. Wurden sie beim Verschieben eines Geräts behalten, konnte jeder, der ein Gerät speichern darf, eine gespeicherte Zugangsdaten lesen, indem er es auf einen eigenen Listener zeigen ließ und das Gateway sie vorlegen ließ. Ändert ein Speichern also Host oder Port in der Adresse oder in `writeUrl` und würde dabei eine gespeicherte Zugangsdaten behalten (per Platzhalter oder durch Weglassen), wird es mit einem 400 abgelehnt, das die Zugangsdaten nennt. Geben Sie sie erneut ein oder senden Sie einen leeren String zum Löschen. Den Pfad, das Schema oder etwas anderes am Gerät zu ändern, zählt nicht als Verschieben, und ein Gerät ohne gespeicherte Zugangsdaten lässt sich frei verschieben.

### Wo Zugangsdaten nicht erscheinen

Für ein Gerät jedes Protokolls, mit einer Zugangsdaten an jeder möglichen Stelle, suchen die Tests an diesen Stellen danach: jeder Geräte-Endpunkt (Antworten von Liste, Abruf, Anlegen und Aktualisieren) für einen Viewer, einen Operator und einen Admin; jeder andere Lese-Endpunkt; `/api/diagnostics` und `/api/status`; `/api/sites` und die ausgehenden MCP-Server, die es listet; der Live-Ereignisstrom; das Systemprotokoll und das Schreib-Audit; Fehlerantworten; jedes MCP-Tool und jede MCP-Ressource; und das Prozessprotokoll auf Debug-Stufe, von der Runtime und von den Treibern. Der Fehlertext eines Treibers und die Ereignisse und Protokolle der Runtime werden von den Zugangsdaten eines Geräts bereinigt, nach Wert und nach Form, denn ein Fehler kann eine Adresse oder die Antwort eines Servers wiederholen. Eine Zugangsdaten von einem oder zwei Zeichen wird nur dort ersetzt, wo sie als eigenes Wort steht, denn sie überall zu ersetzen würde die Meldung ruinieren.

### Wo Zugangsdaten noch im Klartext liegen

Nur schreibbar betrifft die API. Das Gateway braucht die echten Werte zum Verbinden, und diese Orte halten sie so, wie sie gespeichert sind:

- **Die Datenbank.** Gerätezugangsdaten liegen in den Spalten `config` und `address`. Mit gesetztem `HOTLOOP_SECRET_KEY_FILE` werden die Schlüsselfelder in `config` (jedes `password`, Header-Werte) mit einem Schlüssel verschlüsselt, der außerhalb der Datenbank liegt, ebenso eine Adresse oder eine Option mit Zugangsdaten im Text (`mqtt://user:pass@host`, `?token=`), ganz versiegelt. Siehe [Sicherungen und Wiederherstellung](/de/iot/backup/#gerätezugangsdaten-und-der-geheime-schlüssel).
- **Sicherungen.** `devices.copy` in einer Sicherung enthält sie, verschlüsselt oder nicht genau wie die Datenbank (siehe [Sicherungen und Wiederherstellung](/de/iot/backup/#sicherungsdateien-schützen)).
- **Relay-Gerätedateien.** Das Relay liest eine JSON-Datei, die die Zugangsdaten seiner Geräte trägt, beschrieben in der [Relay-Referenz](/de/relay/reference/#zugangsdaten-in-der-gerätedatei-4150).
- **Konfigurations-Push an die Flotte.** Eine an ein Relay gepushte Gerätedatei wird unverändert auf einem MQTT-Topic veröffentlicht, retained. Siehe [Flottenverwaltung](/de/gateway/fleet/).

Schützen Sie die Datenbank, das Sicherungsvolume, die Gerätedatei des Relays und den Broker entsprechend. Das Schwärzen in der API ändert an keinem davon etwas.

### Wenn nicht vertrauenswürdige Benutzer die API erreichen konnten

Vor 4.15.1 konnte jeder angemeldete Benutzer gespeicherte Gerätezugangsdaten über die API lesen. Ein Betreiber, dessen Gateway für Benutzer erreichbar war, die sie nicht hätten haben dürfen (etwa ein Viewer-Konto, das an einen Auftragnehmer gegeben wurde), sollte die Zugangsdaten der Geräte rotieren, die es hält: den MQTT-Broker, die HTTP- und MTConnect-Endpunkte und die OPC-UA-Konten. Seit 4.3.1 gab es kein öffentliches Release, die Offenlegung beschränkt sich also auf Einsätze mit unveröffentlichten Builds.

## Was der Audit-Trail festhält

Jeder Schreibzugriff ging schon durch `write_audit` mit einer Spalte `actor`, siehe Safe writes im Haupt-README. Diese Spalte kommt jetzt aus der Sitzung, nicht aus einem Header, und an einem Kiosk-Panel ist die Sitzung die Person, die sich mit ihrer PIN oder ihrem Ausweis angemeldet hat:

```
> write_tag tag=press-01/Zone1_Temp value=99 reason="testing"
```

Festgehalten wird `j.smith`, der Benutzername der Sitzung, die den Aufruf gemacht hat, nicht das, was `X-Forwarded-User` gerade sagte. Das Systemprotokoll (`GET /api/events`, Kategorie `auth`) hält Anmeldungen, Kiosk-Anmeldungen, Abmeldungen, Passwortänderungen und jede Benutzerverwaltungsaktion fest, auch das Setzen oder Löschen einer PIN (nie die PIN selbst). Es existiert aus demselben Grund wie das Schreib-Audit: Eine Änderung sollte in sechs Monaten erklärbar sein, nicht nur sichtbar.

## Ohne Anmeldung betreiben

Setzen Sie `HOTLOOP_AUTH_INSECURE=true` (oder `auth.insecure: true` im Chart), um genau wie jede Version vor 4.4.0 zu laufen: keine Sitzung erforderlich, der bei einem Schreibzugriff aufgezeichnete Akteur stammt aus `X-EmberNET-User` oder ähnlichen Proxy-Headern und fällt auf `"operator"` zurück, wenn keiner gesetzt ist.

Das ist eine echte, vertretbare Wahl für einen Einsatz, bei dem die NetworkPolicy des EmberNET-Dashboards der eigentliche Perimeter ist und nichts anderes den Pod erreichen kann. Es ist nicht mehr der Standard. Diese Bedingung ist leicht zu glauben und von innen im Pod schwer zu prüfen. Der ganze Sinn von 4.4.0 ist, dass ein Fehler in einer NetworkPolicy oder ein Einsatz, der sich doch nicht hinter dem Dashboard befindet, nie bedeutet, dass `actor(r)` etwas liefert, das ein Angreifer gewählt hat.

`config.Validate` verweigert den Start, wenn die Authentifizierung weder aktiviert noch auf diese Weise bestätigt ist, gerade damit „keine Authentifizierung“ immer eine Entscheidung ist, die jemand getroffen hat, in der eigenen Konfiguration des Deployments festgehalten, und kein Standard, den niemand gewählt hat.

## Anmeldung über das EmberNET-Dashboard

Ein Tenant, der HotLoop aus dem EmberNET App Store installiert, geht mit LAUNCH bereits als er selbst angemeldet in die App, ohne dass ein Passwort herausgegeben wird. Der App-Host des Dashboards setzt `X-Embernet-Assertion` auf jede Anfrage, die er an diesen Pod weiterreicht: ein ES256-Token, etwa eine Minute gültig, signiert mit einem privaten Schlüssel, den nur das Dashboard besitzt. Es nennt die Person (`email`), den Tenant, die eine App, für die es ausgestellt wurde (`aud`, `<tenant>/<Service name>`), und die HotLoop-Rolle, auf die der Tenant die Dashboard-Rolle dieser Person abbildet (`role`: `admin`, `operator` oder `viewer`).

Es ist aus, solange kein öffentlicher Schlüssel konfiguriert ist, und dann funktioniert alles andere wie bisher: lokale Konten, das Cookie, das Bearer-Token, das Kiosk-Bedienfeld.

| Variable | Chart-Wert | Zweck |
|---|---|---|
| `HOTLOOP_AUTH_ASSERTION_PUBLIC_KEY` | `embernetSignin.publicKey` | der ÖFFENTLICHE Schlüssel des Dashboards, PKIX-PEM, ECDSA P-256. Der Store trägt ihn bei einem Deploy ein. |
| `HOTLOOP_AUTH_ASSERTION_AUDIENCE` | aus Namespace und Release-Name abgeleitet | `<tenant>/<Service name>`. Mit dem Schlüssel erforderlich; ein für eine andere App oder einen anderen Tenant ausgestelltes Token wird abgelehnt. |
| `HOTLOOP_AUTH_ASSERTION_ISSUER` | `embernetSignin.issuer` | `embernet-dashboard` |
| `HOTLOOP_AUTH_ASSERTION_HEADER` | `embernetSignin.header` | `X-Embernet-Assertion` |

Was eine gute Assertion bewirkt: Die Person bekommt hier einen Benutzer, sobald das Dashboard das erste Mal für sie bürgt (benannt nach ihrer Adresse, ohne Passwort, sodass nichts zu erraten ist), die Rolle des Benutzers folgt bei jeder Anfrage dem, was das Dashboard gesendet hat, und der Audit-Trail nennt sie. Was eine schlechte bewirkt: 401, und sie wird nicht stillschweigend zugunsten eines zufällig vorhandenen Sitzungs-Cookies beiseitegelegt. Abgelehnt werden eine falsche Signatur, jeder Algorithmus außer ES256, ein abgelaufenes oder noch nicht gültiges Token, eines, das länger als zehn Minuten lebt, ein falscher Aussteller, die Audience einer anderen App oder eines anderen Tenants, ein Tenant-Claim, der der Audience widerspricht, eine Rolle, die keine der unseren ist, und ein Name ohne Adresse.

Ein lokaler admin behält das letzte Wort über jemanden, den das Dashboard hereingelassen hat: Deaktivieren Sie den Benutzer, und er bleibt draußen, und geben Sie ihm eine ausdrückliche Berechtigungsliste, und er behält sie. Schreibzugriffe brauchen weiterhin die eigenen Schreibschalter des Pods; eine Assertion erweitert sie nie. Das Abmelden von einer vom Dashboard erzeugten Sitzung beendet sie nicht: Der Zugriff endet bei der nächsten Anfrage, die das Dashboard nicht mehr signiert.
