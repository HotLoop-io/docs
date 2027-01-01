---
title: "Perspective-Import"
description: "Geben Sie HotLoop ein Ignition-Perspective-Projekt. Jede View wird zur Glass-Bildschirmseite mit Layout, Bindings, Schaltflächen, Faceplates und Rollen."
---

:::note[Enthält auch, was noch kommt]
Diese Seite beschreibt auch einiges, das neuer ist als HotLoop core 4.33.1, die aktuelle Version. Manches davon steckt vielleicht noch nicht in Ihrer Installation. Die [Versionshinweise](/de/releases/) zeigen, was sich bewegt hat.
:::

Ihre Bediener fahren die Linie schon aus einem Ignition-Perspective-Projekt, und niemand will jede View von Hand neu bauen. Geben Sie HotLoop das Projekt, und jede View kommt als Glass-Bildschirm herüber. Jede behält ihr Layout und ihre Komponenten, und ihre Farben und Texte folgen weiter der Anlage. Ihre Tasten schreiben, und ihre Faceplates, Popups, Seitennavigation und Rollenprüfungen bleiben erhalten. Die Linie läuft auf HotLoop Edge, Gateway oder IoT. Die alten Bildschirme sind die Daten des Kunden, importiert und nie Teil des Produkts.

## HotLoop das Projekt geben: erst ein Probelauf, dann der Import

Nehmen Sie eine Gateway-Sicherung (die `.gwbk`, die Ignition schreibt) oder exportieren Sie das Projekt aus dem Designer (eine `.zip`). Der Import ist ein API-Aufruf und ein MCP-Werkzeug, keine Bildschirmseite. Er legt Dutzende Bildschirmseiten auf einmal an.

```sh
curl -X POST -H "Authorization: Bearer $TOKEN" --data-binary @gateway.gwbk \
  'https://gateway/api/dashboards/import/perspective?provider=edge:plc-1&dryRun=true'
```

`provider` sagt, welches HotLoop-Gerät jeder Ignition-Tag-Provider ist. Zum Beispiel ist `[edge]Motor1/Sts_Run` das Tag `Motor1/Sts_Run` am Gerät `plc-1`. Starten Sie zuerst mit `dryRun=true`, denn der Bericht sagt alles und speichert nichts. Dann starten Sie ohne. Es prüft jeden Bildschirm und jedes Tag, bevor es den ersten speichert, sodass ein Import mit einem Problem nichts speichert. Die Route ist [`POST /api/dashboards/import/perspective`](/de/iot/api/), und ein Agent hat `perspective_import` ([Agentenzugriff](/de/iot/mcp/)), das ein Probelauf ist, wenn nichts anderes gesagt wird.

Der Import braucht zwei Dinge von der Installation. Das erste sind die Tags, die die Bildschirme lesen und schreiben, zuerst am Gerät importiert. Die Tags des Projekts kommen mit dem Tag-Import des Geräts. Das zweite ist ein Gerät für jeden Provider. Jedes Tag, das nicht da ist, steht im Bericht.

## Views, Bindings, Handler und Popups kommen so herüber, wie sie waren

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

## Der Bericht nennt jede View und jedes Element, das nicht herüberkam

Nichts wird stillschweigend verworfen. Der Bericht listet, mit View und Element:

* jede Komponente ohne Entsprechung (zum Beispiel ein `ia.display.gauge`),
* jede Eigenschaft und jeden Stil, die ein Panel nicht setzt,
* jeder Handler, der etwas aufruft, das Glass nicht ausführt (`system.net.httpGet`, `system.db.runQuery`, `system.perspective.login`), mit Namen,
* jedes Binding oder jede Transformation, die sich nicht lesen lässt,
* jedes Bild, das zum Einpassen verkleinert wurde,
* jeden Tag-Provider ohne Gerät und jedes Tag, das nicht da ist.

Er sagt auch, was herübergekommen ist, Sie sehen also Elemente nach Typ, Bindings, Handler und welche Tags die Bildschirme schreiben. Er listet die Sicherheitsstufen, die das Projekt prüft, und an wie vielen Stellen jede geprüft wird.

## Der Import schaltet genau die Tags scharf, die Ihre Tasten schreiben

Ignition-Tags sind les- und schreibbar, wenn nichts anderes dasteht. HotLoop importiert die Tags eines Geräts nur lesbar und schaltet nie ein paar Tausend Punkte auf einmal scharf. Der Import findet die Tags, die die Bildschirme schreiben, indem er jeden Handler mit den Parametern ausführt, die sein Öffner ihm gibt. So wird eine Motor-Faceplate, die `devicePath/OCmd_Start` aus dem Pfad baut, mit dem sie geöffnet wurde, gefunden, obwohl kein Handler das Tag ausdrücklich nennt. Er markiert genau diese Tags als beschreibbar, und die Antwort listet sie als `armed`. Ein Punkt an einem entdeckten Gerät, das niemand akzeptiert hat, wird nicht scharfgeschaltet, akzeptieren Sie das Gerät also zuerst. Ein Tag, das Ignition als Read_Only markiert, bleibt schreibgeschützt.

Jeder Schreibzugriff trifft weiterhin auf das Write Gate, den Bereich des Tags, die Rolle und den Audit-Trail. Eine Taste ist nie ein Weg daran vorbei.

## Sicherheitsstufen

Das `isAuthorized` von Ignition prüft die Sicherheitsstufen einer Person. HotLoop hat dasselbe ([Anmeldung, Rollen und Benutzer](/de/iot/authentication/)). Stufen haben Namen, eine Person hält sie, und eine Stufe ist ein Pfad wie `Authenticated/Roles/Maintenance`. Wer eine Stufe hält, erfüllt auch die Stufen darüber auf ihrem Pfad.

Der Import liest, was die Guard jedes Handlers verlangt. Ein Tag, das ein Handler nur für eine berechtigte Person schreibt, bekommt diese Stufen als `writeLevels`. Der Server lehnt dann einen Schreibzugriff von jedem ab, der keine davon hält, gleich welcher Bildschirm oder Client ihn gesendet hat. Ein Wartungstechniker bekommt genau die Wartungs-Schreibzugriffe, ein Operator die Schreibzugriffe, vor denen keine Guard stand, und ein Admin hält jede Stufe. Der Bericht listet sie als `levelled`. Geben Sie einer Person ihre Stufen unter Einstellungen, Benutzer oder über die API mit `securityLevels`. Die Namen sind die, die das Projekt schon benutzt.

## Was der Import zurücklässt

* Benutzer und Rollen des Gateways: Der Bericht zählt die verwendeten Stufen. Personen werden in HotLoop und Vord angelegt.
* Gateway-Skripte (die Projektbibliothek): Ein Handler, der eines aufruft, wird aufgelistet.
* Vision-Fenster und Client-Tags.
* Alarm-Pipelines und Benachrichtigungsprofile: HotLoop hat eine eigene Alarmverwaltung und eigene Benachrichtigungen, eingerichtet auf ihren Bildschirmen.
* Tag-Historie: Übernehmen Sie sie mit [dem Historienimport](/de/iot/api/), aus dem SQL-Historian von Ignition oder aus einem Export davon.

## Grenzen: wie groß ein Backup, ein Bildschirm und ein Panel sein dürfen

Ein Gateway-Backup ist bis zu 64 MB groß. Ein Bildschirm, der ein Panel enthält, ist mit seinen Bildern höchstens 4 MiB groß. Ein Bild ist höchstens 2 MiB groß und wird verkleinert, wenn es mehr ist. Ein Panel hat bis zu 6.000 Elemente, bis zu 12 Ebenen tief verschachtelt. Ein Handler läuft höchstens 200.000 Schritte.
