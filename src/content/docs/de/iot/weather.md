---
title: "Wetter"
description: "Eine Dachwetterstation als eine Entität, mit Taupunkt, Hitzeindex und Windchill auf der Box berechnet und ohne Cloud-Dienst."
---

Eine Wetterstation auf dem Dach des Werks erscheint auf dem Bildschirm als ein einziges Ding. HotLoop ruft niemanden an, um zu erfahren, dass es regnet, denn die Station sagt es. Eine Ecowitt oder eine Tempest meldet sich über MQTT. Eine Davis oder eine Vaisala meldet sich über Modbus, und alles andere meldet sich über OPC UA. Ein Messwert von jeder davon ist schon ein Tag. Eine Wetter-Entität sind die Tags einer Station, jedes in seiner Rolle. Die Rollen sind Temperatur, Luftfeuchtigkeit, Luftdruck, Wind, Regen und Sonnenlicht.

Kein Wetterdienst, kein API-Schlüssel, kein Internet. Ein Standort, dessen Uplink vor drei Wochen ausgefallen ist, zeigt trotzdem die Temperatur auf seinem eigenen Dach. Wo die Sonne steht, steht unter [die Sonne](/de/iot/sun/). HotLoop berechnet das aus Breiten- und Längengrad des Standorts und braucht dafür gar keine Station.

## Eine Station aufbauen, indem Sie ihre Tags benennen

Ein Administrator baut eine Wetter-Entität so, wie ein Motor gebaut wird (siehe [Entitäten](/de/iot/entities/#zusammengesetzte-anlagen)): indem er die Tags benennt. Wählen Sie auf dem Bildschirm Entitäten Neue Anlage, dann Wetter. Oder nutzen Sie die API:

```json
POST /api/entities
{
  "domain": "weather",
  "name": "Roof station",
  "bindings": [
    {"role": "temperature", "device_id": "roof", "tag_name": "Temp"},
    {"role": "humidity",    "device_id": "roof", "tag_name": "Humidity"},
    {"role": "wind_speed",  "device_id": "roof", "tag_name": "Wind"},
    {"role": "wind_bearing","device_id": "roof", "tag_name": "Bearing"}
  ]
}
```

Nur `temperature` ist erforderlich. Eine Station ohne Regenmesser hat kein `rain_rate` und zeigt keine Regenzeile. Jede Rolle nimmt ein Zahlen-Tag, und keine davon wird geschrieben. Eine Station wird gelesen und nie befehligt, also muss kein Tag scharf geschaltet werden, und die Entität nimmt keinen Dienst an.

| Rolle | <span class="sr-only">Details</span> | Attribut, das entsteht |
|---|---|---|
| `temperature` | Pflicht, der Zustand | `unit_of_measurement` |
| `humidity` | relative Luftfeuchtigkeit, in Prozent | `humidity` |
| `pressure` | Luftdruck, in der Einheit des Tags | `pressure` |
| `wind_speed` | mittlerer Wind | `wind_speed` |
| `wind_gust` | stärkste jüngste Böe | `wind_gust` |
| `wind_bearing` | woher der Wind kommt, 0 bis 360 Grad | `wind_bearing` |
| `rain_rate` | wie stark es gerade regnet | `rain_rate` |
| `rain_today` | Regen seit Mitternacht | `rain_today` |
| `solar_radiation` | Sonnenlicht am Sensor, meist in W/m² | `solar_radiation` |
| `uv_index` | der UV-Index | `uv_index` |

Jedes Attribut trägt außerdem `<name>_unit` mit der Einheit seines Tags. Ein Bildschirm muss nie raten, ob der Luftdruck in hPa oder inHg ist.

## Taupunkt, Hitzeindex und Windchill werden auf der Box berechnet

Eine Station sendet selten drei Werte, also berechnet HotLoop sie aus ihren eigenen Messwerten:

| Attribut | Aus | Wie |
|---|---|---|
| `dew_point` | Temperatur, Luftfeuchtigkeit | Die Magnus-Formel (Sonntag 1990), gehalten an den psychrometrischen Tabellen von 0 bis 30 °C |
| `heat_index` | Temperatur, Luftfeuchtigkeit | Die Rothfusz-Regression des National Weather Service mit ihren zwei veröffentlichten Anpassungen. Es gibt ihn erst ab 80 °F (26,7 °C), denn ab da verwendet ihn der NWS |
| `wind_chill` | Temperatur, Windgeschwindigkeit | Der NWS-Index von 2001. Es gibt ihn nur bei 50 °F (10 °C) oder darunter mit Wind über 3 mph, dem Bereich, für den er angepasst wurde |

Sie kommen in der eigenen Einheit der Temperatur zurück. Eine Station in Grad Fahrenheit bekommt einen Taupunkt in Grad Fahrenheit. HotLoop rechnet diese Einheiten um und liest sie aus der Einheit des Tags:

* Temperatur: °C, °F und K.
* Wind: m/s, km/h, mph, Knoten und ft/s.

Ein Temperatur-Tag ohne Einheit wird nicht durch Raten umgerechnet. Die eigene `unit_of_measurement` der Entität kann sagen, was es ist, und ohne beides wird nichts daraus berechnet.

Ein fehlender Hitzeindex oder Windchill ist kein Fehler:

* Unter 80 °F gibt es keinen Hitzeindex.
* In ruhiger oder warmer Luft gibt es keinen Windchill.

Die Karte hat für keinen von beiden eine Zeile.

## Ein fehlender Messwert wird nie als null angezeigt

Eine Wetter-Entität ist nie optimistisch und füllt nie eine Lücke mit einer Zahl:

* Ein Sensor, der nicht gebunden ist, ist keine Zeile.
* Ein gebundener Sensor, der gerade nicht gelesen werden kann, wird in `unavailable` genannt und aus den Attributen weggelassen. Sein Tag kann schlecht sein, sein Gerät kann ausgefallen sein, oder es ist noch nichts angekommen. Die Karte sagt **Nicht verfügbar**, wo seine Zahl stünde.
* Ein Messwert, der keine Messung sein kann, wird genauso behandelt. Eine Luftfeuchtigkeit über 105 Prozent ist einer. Ebenso eine Richtung außerhalb von 0 bis 360 Grad und ein negativer Niederschlag oder eine negative Windgeschwindigkeit.
* Eine Luftfeuchtigkeit von 101 oder 102, die ein Sensor im Nebel liest, wird als 100 angezeigt. Ein kleiner negativer Messwert eines Pyranometers in der Nacht wird als 0 angezeigt.
* Ein Wert, der aus einem nicht verfügbaren Messwert berechnet wird, ist ebenfalls nicht verfügbar und wird genannt. Keine Luftfeuchtigkeit bedeutet kein `dew_point` und kein `heat_index`.
* Lässt sich die Temperatur nicht lesen, ist der Zustand `unknown`. Er ist `unavailable`, wenn das Gerät ausgefallen ist. Der Rest der Karte zeigt weiterhin, was die anderen Sensoren sagen.

## Eine Kachel zeigt jeden Messwert, den die Station liefert

Eine Wetterstation ist eine Kachel auf dem Bildschirm Entitäten. Sie zeigt die Temperatur in großer Schrift, dann eine Zeile für jeden Messwert in fester Reihenfolge:

* Luftfeuchtigkeit.
* Luftdruck.
* Wind und Windrichtung.
* Böen.
* Regenrate und Regen heute.
* Sonnenlicht und UV-Index.
* Taupunkt, Hitzeindex und Windchill.

Die Temperatur hat die übliche Trendlinie. Die Karte liest sich in jeder Sprache der Oberfläche und ist im Arabischen von rechts nach links aufgebaut.

## Agenten lesen und bauen eine Station über fünf MCP-Werkzeuge

Agenten nutzen die Werkzeuge, die jede Entität hat, plus eines, das auflistet, was eine Station annimmt:

| Werkzeug | Tut |
|---|---|
| `list_composite_entities` | Liest, was `create_entity` anlegen kann, jede Domäne mit ihren Rollen, welche Pflicht sind und welche ein Service schreibt. Wetter hat zehn Rollen, eine Pflicht, und keine Services |
| `create_entity` | Baut eine Station aus Tags, wie `POST /api/entities`. Es braucht einen Grund und den MCP-Schreibschalter wie jede Änderung |
| `get_states` | Liest eine: Der Zustand ist die Temperatur, und der Text, den ein Modell liest, listet alle Attribute daneben auf, `unavailable` eingeschlossen |
| `list_entities` | Findet Stationen mit `domain: weather` |
| `delete_entity` | Entfernt eine |

`call_service` auf einer Wetter-Entität wird abgelehnt, denn sie nimmt keinen Dienst an.

## Was Sie von einer Wetterstation bekommen

* **Die Messwerte Ihrer eigenen Station.** Wetter ist, was Ihre Station misst, ohne Vorhersagedienst dazwischen.
* **Der Verlauf ist der des Tags.** Die Trendlinie auf der Kachel ist die des Temperatur-Tags. Jedes andere Tag ist wie jedes andere im Historian.
* **Die Station kommt zuerst als Tags.** Fügen Sie ihr Gerät hinzu (MQTT, Modbus oder OPC UA) und binden Sie dann die Tags.
