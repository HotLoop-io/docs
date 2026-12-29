---
title: "Perspective-Import"
description: "Geben Sie HotLoop ein Ignition-Perspective-Projekt. Jede View wird zur Glass-Bildschirmseite mit Layout, Bindings, Schaltflächen, Faceplates und Rollen."
---

Ihre Bediener fahren die Linie bereits aus einem Ignition-Perspective-Projekt. Geben Sie HotLoop das Projekt, und jede View kommt als Glass-Bildschirmseite herüber. Sie behält ihr Layout, ihre Komponenten sowie ihre Farben und Texte, die der Anlage folgen. Sie behält ihre schreibenden Schaltflächen, ihre Faceplates und Popups, ihre Seitennavigation und ihre Rollenprüfungen. Die Linie läuft aus HotLoop Edge, Gateway oder IoT. Die alten Bildschirmseiten sind die Daten des Kunden, importiert und nie Teil des Produkts.

## So nutzen Sie es

Nehmen Sie eine Gateway-Sicherung (die `.gwbk`, die Ignition schreibt) oder exportieren Sie das Projekt aus dem Designer (eine `.zip`). Der Import ist ein API-Aufruf und ein MCP-Werkzeug, keine Bildschirmseite. Er legt Dutzende Bildschirmseiten auf einmal an.

```sh
curl -X POST -H "Authorization: Bearer $TOKEN" --data-binary @gateway.gwbk \
  'https://gateway/api/dashboards/import/perspective?provider=edge:plc-1&dryRun=true'
```

`provider` sagt, welches HotLoop-Gerät jeder Ignition-Tag-Provider ist. Zum Beispiel ist `[edge]Motor1/Sts_Run` das Tag `Motor1/Sts_Run` am Gerät `plc-1`. Führen Sie ihn zuerst mit `dryRun=true` aus. Der Bericht sagt alles und speichert nichts. Führen Sie ihn danach ohne aus. Er prüft jede Bildschirmseite und jedes Tag, bevor er die erste speichert. Ein Import mit irgendeinem Problem speichert nichts. Die Route ist [`POST /api/dashboards/import/perspective`](/de/iot/api/). Ein Agent hat `perspective_import` ([Agentenzugriff](/de/iot/mcp/)), das ein Probelauf ist, sofern nichts anderes gesagt wird.

Der Import braucht zwei Dinge von der Installation. Erstens die Tags, die die Bildschirmseiten lesen und schreiben, zuvor am Gerät importiert. Die Tags des Projekts kommen mit dem Tag-Import des Geräts. Zweitens ein Gerät für jeden Provider. Ein Tag, das nicht da ist, steht im Bericht, jedes einzelne.

## Was mitkommt

| Perspective | In HotLoop |
|---|---|
| Eine View | Eine Glass-Bildschirmseite mit einer **Panel**-Karte ([HotLoop Glass](/de/iot/dashboards/)) |
| Eine Seite und ihre Adresse | Die `route` des Panels; die Navigation findet die Seite darüber |
| Gemeinsame obere und untere Docks (Kopfzeile, Navigationsleiste) | `docks`, auf jeder Seite gezeichnet |
| Koordinatencontainer, prozentual und fest | Boxen, die ihre Kinder nach Bruchteil oder Pixel platzieren |
| Beschriftungen, Schaltflächen, Kippschalter, Textfelder, numerische Eingabe, Bilder, Fortschrittsbalken | Dieselben Elemente, so gestaltet wie zuvor |
| Alarmstatus- und Journaltabellen | Die Live-Alarmliste und der Alarmverlauf |
| Eine eingebettete View | Ein Panel, im Panel gezeichnet, mit seinen Parametern |
| Ausdrucks- und Eigenschafts-Bindings | Die Ausdruckssprache, die das Panel live auswertet: `tag()`, `if()`, `isGood()`, `getBit()`, `numberFormat()`, `isAuthorized()` und der Rest |
| Skript-Transformationen an einem Binding | Dasselbe Skript, auf den gebundenen Wert angewendet |
| Ereignishandler (Drücken, Loslassen, Änderung, Start) | Dasselbe Python, im Browser ausgeführt |
| `system.tag.readBlocking`, `writeBlocking`, `writeAsync` | Lesen und Schreiben des Tags über `POST /api/write`, mit dem Namen der Person |
| `system.perspective.openPopup`, `closePopup`, `navigate` | Ein Faceplate öffnet sich mit seinen Parametern, schließt sich, und die Seite wechselt |
| `system.perspective.isAuthorized` | Eine Prüfung der Sicherheitsstufen, die die Person hält |
| `system.alarm.queryStatus`, `system.date.*`, `time.sleep`, `invokeAsynchronous` | Dasselbe |
| Ein Bild im Bilderordner des Gateways | Im Panel (ein für eine Bildschirmseite zu großes Bild wird verkleinert, und der Bericht sagt es) |

Ein Faceplate, das jeden Motor einer Linie bedient, ist ein einziges Panel. Es öffnet sich mit den Parametern jedes Motors, wie zuvor.

## Der Bericht

Nichts wird stillschweigend verworfen. Der Bericht listet, mit View und Element:

* jede Komponente ohne Entsprechung (zum Beispiel ein `ia.display.gauge`),
* jede Eigenschaft und jeden Stil, die ein Panel nicht setzt,
* jeden Handler, der etwas aufruft, das Glass nicht ausführt (`system.net.httpGet`, `system.db.runQuery`, `system.perspective.login`), mit Namen,
* jedes Binding oder jede Transformation, die sich nicht lesen lässt,
* jedes Bild, das zum Einpassen verkleinert wurde,
* jeden Tag-Provider ohne Gerät und jedes Tag, das nicht da ist.

Er sagt auch, was herübergekommen ist. Das sind Elemente nach Typ, Bindings und Handler. Er listet die Sicherheitsstufen, die das Projekt prüft, und an wie vielen Stellen jede geprüft wird. Er listet, welche Tags die Bildschirmseiten schreiben.

## Tags, die die Schaltflächen schreiben

Ignition-Tags sind les- und schreibbar, sofern nichts anderes dasteht. HotLoop importiert die Tags eines Geräts schreibgeschützt, weil ein paar tausend Punkte nicht auf einmal freigegeben werden sollten. Der Import findet die Tags, die die Bildschirmseiten schreiben, indem er jeden Handler mit den Parametern ausführt, die ihm sein Öffner gibt. Ein Motor-Faceplate baut `devicePath/OCmd_Start` aus dem Pfad, mit dem es geöffnet wurde, daher nennt kein Handler es direkt. Der Import markiert genau diese Tags als beschreibbar. Die Antwort listet sie als `armed`. Ein Punkt an einem entdeckten Gerät, das niemand akzeptiert hat, wird nicht freigegeben; akzeptieren Sie zuerst das Gerät. Ein Tag, das Ignition als Read_Only markiert, bleibt schreibgeschützt.

Jeder Schreibvorgang trifft weiterhin auf das Write Gate, den Bereich des Tags, die Rolle und das Audit-Protokoll. Eine Schaltfläche ist kein Weg daran vorbei.

## Sicherheitsstufen

`isAuthorized` von Ignition prüft die Sicherheitsstufen einer Person. HotLoop hat dasselbe ([Authentifizierung und Benutzer](/de/iot/authentication/)). Eine Person hält benannte Stufen, etwa den Pfad `Authenticated/Roles/Maintenance`. Eine Person, die eine Stufe hält, erfüllt auch die Stufen darüber auf ihrem Pfad.

Der Import liest, was die Absicherung jedes Handlers verlangt. Ein Tag, das ein Handler nur für eine berechtigte Person schreibt, erhält diese Stufen als `writeLevels`. Der Server weist dann einen Schreibvorgang darauf von jedem ab, der keine davon hält. Das gilt, gleich von welcher Bildschirmseite oder welchem Client der Schreibvorgang kam. Ein Wartungstechniker bekommt genau die Wartungsschreibvorgänge. Ein Bediener bekommt die Schreibvorgänge, vor denen keine Absicherung stand. Ein Administrator hält jede Stufe. Der Bericht listet sie als `levelled`. Geben Sie einer Person ihre Stufen unter Einstellungen, Benutzer oder mit `securityLevels` über die API. Die Namen sind die, die das Projekt schon benutzt.

## Was der Import zurücklässt

* Benutzer und Rollen des Gateways: Der Bericht zählt die verwendeten Stufen. Personen werden in HotLoop und Vord angelegt.
* Gateway-Skripte (die Projektbibliothek): Ein Handler, der eines aufruft, wird aufgelistet.
* Vision-Fenster und Client-Tags.
* Alarm-Pipelines und Benachrichtigungsprofile: HotLoop hat eine eigene Alarmverwaltung und Benachrichtigungen, die auf ihren Bildschirmseiten eingerichtet werden.
* Tag-Verlauf: Bringen Sie ihn mit dem Verlaufsimport (HISTORIAN-IMPORT.md) herüber, aus dem SQL-Historian von Ignition oder aus einem Export davon.

## Grenzen

Eine Gateway-Sicherung bis 64 MB. Eine Bildschirmseite mit einem Panel hat höchstens 4 MiB mit ihren Bildern darin. Ein Bild hat höchstens 2 MiB und wird bei Überschreitung zum Einpassen verkleinert. Ein Panel hat bis zu 6.000 Elemente, bis zu 12 Ebenen tief verschachtelt. Ein Handler führt höchstens 200.000 Schritte aus.
