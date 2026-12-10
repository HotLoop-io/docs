---
title: "Anwesenheit und Haushalt"
description: "Personen- und Zonen-Entitäten, die jedem Telefon folgen, Zonen mit Radius, Haushaltsrollen und Regeln wie wenn Kim nach Hause kommt."
---

Wo die Menschen des Haushalts sind. Ein Telefon meldet, wo seine Person ist, HotLoop ermittelt, welche Zone das ist, und die Entitäten `person.<id>` und `zone.<id>` folgen. Eine Regel, ein Dashboard und der Sprachassistent lesen sie wie jeden anderen Zustand. Probieren Sie „wenn Kim nach Hause kommt“, „ist jemand da?“ und „wer ist in der Schule?“.

## Was es gibt

| Entität | Zustand | Attribute |
|---|---|---|
| `person.kim` | die Zone, in der Kim ist: `home`, die ID einer anderen Zone, `not_home` oder `unknown`, bis ihr Telefon einmal gemeldet hat | `friendly_name`, `zone_name`, `since`, `last_report`, `gps_accuracy`, `battery`, `source`, `user` |
| `zone.home` | wie viele Personen darin sind | `persons` (ihre IDs), `radius` |

Keine nimmt Services an. Niemand wird durch einen Aufruf bewegt. Die Meldung des Telefons ist das Einzige, was eine Person bewegt. **Koordinaten sind keine Attribute.** Jede Rolle, die Entitäten liest, würde meterweise lesen, wo jemand ist. Sie stehen in `GET /api/presence`. Diese Route verlangt `presence.read`. Ein adult und ein admin haben sie. Ein kid oder ein guest nicht.

## Zonen

`home` existiert, sobald die Anlage einen Standort hat. Setzen Sie ihn mit `HOTLOOP_SITE_LATITUDE` und `HOTLOOP_SITE_LONGITUDE`. Es ist ein Kreis von 100 m um diesen Punkt. Zeichnen Sie ihn neu und fügen Sie die Schule, das Büro und die Hütte hinzu, mit `PUT /api/presence/zones` ([Die HTTP-API](/de/iot/api/#anwesenheit)). Eine Zone ist ein Mittelpunkt und ein Radius von 10 m bis 100 km. Wo sich Zonen überlappen, liegt eine Position in der kleinsten, die sie enthält. So ist ein Gebäude auf einem Campus das Gebäude.

## Was ein Telefon sendet

`POST /api/presence/report` mit einem von beiden:

- **eine Position**: `latitude`, `longitude` und `accuracyM`. HotLoop ermittelt die Zone.
- **eine Zone**: `zone` ist eine Zonen-ID oder `not_home`. Das ist für ein Telefon, dessen eigener Geofence schon entschieden hat. Ein iPhone-Kurzbefehl oder eine Android-Automation, die beim Ankommen und Verlassen läuft, erledigt das.

und optional `battery` und `source`. Eine Messung, die schlechter als 200 m ist, könnte auf beiden Seiten der Zonengrenze liegen. Sie wird als letzte Messung behalten und bewegt niemanden. Sie antwortet mit `202` und `zoneChanged: false`. Ein Telefon meldet für die Person, mit der sein Konto verknüpft ist; nur ein admin meldet für jemand anderen.

`since` ist der Zeitpunkt, an dem die Person in die Zone kam, in der sie ist. So überlebt „zu Hause seit 17:40“ ein Telefon, das alle paar Minuten meldet.

## Einen Haushalt einrichten

`PUT /api/presence/persons` legt die Personen an. Jede kann mit dem HotLoop-Konto verknüpft werden, mit dem sie sich anmeldet. Zwei Personen können kein Konto teilen. Die Rolle des Kontos entscheidet, was sie dürfen ([Authentifizierung und Benutzer](/de/iot/authentication/#haushaltsrollen)); die Verknüpfung entscheidet, wessen Telefon für sie meldet.

## Regeln

Eine Person ist eine Entität, also liest jeder Trigger, der einen Zustand liest, eine Person.

| Wann | Trigger |
|---|---|
| Kim kommt nach Hause | Zustand von `person.kim` auf `home` |
| Kim geht | Zustand von `person.kim` von `home` aus |
| niemand ist zu Hause | Zustand von `zone.home` auf `0` |
| jemand kommt an | Zustand von `zone.home` von `0` aus |
| Ben erreicht die Schule | Zustand von `person.ben` auf `school` |

## Verlauf

Jeder Zonenwechsel einer Person ist ein Zustandswechsel. Er steht im Logbuch („Person Kim wechselte zu home (war not_home)“) und im Historian. Der Sprachassistent liest ihn als gesprochene Zeitleiste vor. Die Meldungen selbst werden nur bis zur letzten aufbewahrt.

## Wo es liegt

Personen, Zonen und die letzten Positionen liegen in den Einstellungen der Datenbank. So sehen das Gateway und ein Agentenprozess daneben denselben Haushalt. Das Gateway nimmt die Meldungen entgegen; jeder Prozess liest alle drei Sekunden neu.

Der Fernzugriff läuft nur über das EmberNet-Mesh. Ein Telefon außer Haus erreicht HotLoop mit seiner eigenen Mesh-Identität. Am Haus ist kein Port offen.
