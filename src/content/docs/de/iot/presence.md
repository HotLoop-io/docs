---
title: "Anwesenheit und Haushalt"
description: "Personen- und Zonen-Entitäten, die jedem Telefon folgen, Zonen mit Radius, Haushaltsrollen und Regeln wie wenn Kim nach Hause kommt."
---

Wo die Menschen des Haushalts sind, will eine Regel wissen. Ein Telefon sagt, wo seine Person ist, und HotLoop berechnet, welche Zone das ist. Dann folgen die Entitäten `person.<id>` und `zone.<id>`, und eine Regel, ein Dashboard und der Sprachassistent lesen sie wie jeden anderen Zustand. Probieren Sie „wenn Kim nach Hause kommt“, „ist jemand da?“ und „wer ist in der Schule?“.

## Eine Personen-Entität und eine Zonen-Entität sagen, wer wo ist

| Entität | Zustand | Attribute |
|---|---|---|
| `person.kim` | die Zone, in der Kim ist: `home`, die ID einer anderen Zone, `not_home` oder `unknown`, bis ihr Telefon einmal gemeldet hat | `friendly_name`, `zone_name`, `since`, `last_report`, `gps_accuracy`, `battery`, `source`, `user` |
| `zone.home` | wie viele Personen darin sind | `persons` (ihre IDs), `radius` |

Keine nimmt einen Dienst an. Niemand wird durch einen Aufruf bewegt, und die Meldung des Telefons ist das Einzige, was eine Person bewegt.

**Koordinaten sind keine Attribute.** Jede Rolle, die Entitäten liest, würde sonst auf den Meter genau lesen, wo jemand ist. `GET /api/presence` gibt sie zurück und braucht `presence.read`, das ein Erwachsener und ein Administrator haben. Ein Kind oder ein Gast nicht.

## Zonen sind Kreise, und der kleinste Kreis gewinnt

`home` existiert, sobald der Standort eine Position hat. Setzen Sie sie mit `HOTLOOP_SITE_LATITUDE` und `HOTLOOP_SITE_LONGITUDE`. Es ist ein Kreis von 100 m an dieser Stelle. Zeichnen Sie ihn neu und fügen Sie die Schule, das Büro und die Hütte hinzu, mit `PUT /api/presence/zones` ([Die HTTP-API](/de/iot/api/#anwesenheit)). Eine Zone ist ein Mittelpunkt und ein Radius von 10 m bis 100 km. Wo sich Zonen überlappen, liegt eine Position in der kleinsten, die sie enthält. Ein Gebäude innerhalb eines Campus ist also das Gebäude.

## Ein Telefon meldet eine Position oder eine Zone

`POST /api/presence/report` nimmt eines von beiden:

* **Eine Position**: `latitude`, `longitude` und `accuracyM`. HotLoop berechnet die Zone.
* **Eine Zone**: `zone` ist eine Zonen-ID oder `not_home`. Das ist für ein Telefon, dessen eigener Geofence schon entschieden hat. Eine iPhone-Kurzbefehl- oder Android-Automatisierung, die beim Ankommen und Verlassen läuft, tut das.

Es nimmt auch `battery` und `source` an, beide optional. Eine Ortung, die schlechter als 200 m ist, kann nicht sagen, auf welcher Seite der Kante einer Zone die Person ist. Sie wird als letzte Ortung behalten und bewegt niemanden. Es antwortet mit `202` und `zoneChanged: false`. Ein Telefon meldet für die Person, mit der sein Konto verknüpft ist, und nur ein Administrator meldet für jemand anderen.

`since` ist der Zeitpunkt, an dem die Person in die Zone kam, in der sie ist. So überlebt „zu Hause seit 17:40“ ein Telefon, das alle paar Minuten meldet.

## Einen Haushalt mit einem Aufruf einrichten

`PUT /api/presence/persons` legt die Personen an, und jede kann mit dem HotLoop-Konto verknüpft werden, mit dem sie sich anmeldet. Zwei Personen können sich kein Konto teilen. Die Rolle des Kontos entscheidet, was sie tun können ([Authentifizierung und Benutzer](/de/iot/authentication/#haushaltsrollen)), und die Verknüpfung entscheidet, wessen Telefon für sie meldet.

## Eine Person ist eine Entität, also liest jeder Zustandsauslöser eine Person

| Wann | Trigger |
|---|---|
| Kim kommt nach Hause | Zustand von `person.kim` auf `home` |
| Kim geht | Zustand von `person.kim` von `home` aus |
| niemand ist zu Hause | Zustand von `zone.home` auf `0` |
| jemand kommt an | Zustand von `zone.home` von `0` aus |
| Ben erreicht die Schule | Zustand von `person.ben` auf `school` |

## Jeder Zonenwechsel steht im Logbuch und im Historian

Jeder Zonenwechsel einer Person ist eine Zustandsänderung. Er steht im Logbuch („Person Kim wechselte zu home (war not_home)“) und im Historian. Der Sprachassistent liest ihn als gesprochene Zeitleiste vor. Die Meldungen selbst werden über die letzte hinaus nicht gespeichert.

## Wo HotLoop Anwesenheitsdaten hält und wie ein Telefon sie erreicht

Personen, Zonen und die letzten Positionen werden in den Einstellungen der Datenbank gehalten. Das Gateway und ein Agentenprozess daneben sehen denselben Haushalt. Das Gateway nimmt die Meldungen an, und jeder Prozess liest alle drei Sekunden neu.

Die Nutzung von außen läuft nur über das EmberNET-Mesh. Ein Telefon außer Haus erreicht HotLoop über seine eigene Mesh-Identität, und am Zuhause ist kein Port offen.
