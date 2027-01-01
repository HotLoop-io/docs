---
title: "Die Sonne"
description: "Sonnenaufgang, Sonnenuntergang, Dämmerung und Sonnenstand, auf der Box aus Breiten- und Längengrad berechnet, ohne Wetterdienst und ohne Internet."
---

Sagen Sie HotLoop, wo das Werk liegt, und es weiß, wo die Sonne steht. Es berechnet Sonnenaufgang, Sonnenuntergang, Morgen- und Abenddämmerung und den Sonnenhöchststand auf der Box. Es berechnet auch die Höhe der Sonne und ihre Himmelsrichtung. Alles stammt aus einem Breiten- und einem Längengrad. Es gibt keinen Wetterdienst, keinen API-Schlüssel und kein Internet. Ein Standort, dessen Uplink vor drei Wochen ausgefallen ist, schaltet die Hofbeleuchtung trotzdem in der Dämmerung ein. Das ist der ganze Grund, warum dies kein Aufruf in die Cloud von irgendwem ist.

## Zwei Variablen setzen, und die Sonnen-Entitäten erscheinen

Zwei Variablen, in Dezimalgrad, Nord und Ost positiv:

| Variable | Beispiel | <span class="sr-only">Details</span> |
|---|---|---|
| `HOTLOOP_SITE_LATITUDE` | `41.4993` | Nord positiv |
| `HOTLOOP_SITE_LONGITUDE` | `-81.6944` | Ost positiv, ganz Amerika ist also negativ |

Im Chart sind es `plant.latitude` und `plant.longitude`. Setzen Sie beide oder keine. Ein halber Standort, eine Zahl neben dem Planeten oder `41°29'58"N` hält HotLoop beim Start an, mit dem Namen der Variable. Ein Sonnenaufgang, der aus einem Tippfehler berechnet wurde, ist um Stunden falsch und sieht auf einem Bildschirm völlig vernünftig aus. Holen Sie sich die Zahlen von einer beliebigen Karte: Rechtsklick, Koordinaten kopieren.

Lassen Sie sie weg, gibt es keine Sonnen-Entitäten. Eine Regel mit einem Sonnenauslöser wird nicht scharf geschaltet, und das Systemprotokoll sagt, welche zwei Variablen zu setzen sind. Der Bildschirm Einstellungen zeigt beide, schreibgeschützt. Ein Sonnenaufgang ist etwas, worauf Regeln auslösen, also bewegt er sich mit einem geprüften Deploy.

## Drei Entitäten geben Regeln den Zustand der Sonne

| Entität | Zustand | <span class="sr-only">Details</span> |
|---|---|---|
| `binary_sensor.sun_up` | `on` von Sonnenaufgang bis Sonnenuntergang | Attribute `next_dawn`, `next_sunrise`, `next_noon`, `next_sunset`, `next_dusk`, in der Zeitzone des Standorts |
| `sensor.sun_elevation` | Grad über dem Horizont, negativ darunter | ganze Grad |
| `sensor.sun_azimuth` | Grad im Uhrzeigersinn von geografisch Nord, 90 ist Ost | ganze Grad |

Sie haben die Plattform `sun`, sie lesen und nehmen keine Dienste an. `sun_up` wird exakt berechnet. Es kippt in derselben Sekunde, in der die Auslöser für Sonnenaufgang und Sonnenuntergang feuern, und nicht an der gerundeten Höhe.

Höhe und Azimut sind ganze Grad. Die Sonne bewegt sich etwa ein Viertelgrad pro Minute. Ein Zehntelgrad würde alle 24 Sekunden einen neuen Zustand, eine Logbuchzeile und einen Verlaufspunkt bedeuten. Niemand automatisiert auf diese Genauigkeit. Eine Regel, die „die Sonne steht mehr als 10 Grad hoch“ will, bekommt es auf das Grad genau.

Unter der Mitternachtssonne oder in der Polarnacht kann der nächste Sonnenuntergang oder Sonnenaufgang Wochen entfernt sein. Das Attribut sagt, wann. Gibt es innerhalb eines Jahres keinen, steht dort `none within a year`, und es wird nie stillschweigend weggelassen.

## Eine Regel bei Sonnenuntergang auslösen, minus eine halbe Stunde

```json
{"type": "sun", "event": "sunset", "offsetSec": -1800}
```

Das Ereignis ist `dawn`, `sunrise`, `noon`, `sunset` oder `dusk`. `offsetSec` verschiebt es, negativ für davor und höchstens sechs Stunden in jede Richtung (siehe [Automatisierungen](/de/iot/automations/#sonnenauslöser)). `binary_sensor.sun_up` funktioniert auch mit einem gewöhnlichen `state`-Auslöser. In einer Bedingung bedeutet `states['binary_sensor.sun_up'] == 'off'` „nur nach Einbruch der Dunkelheit“.

## Was jede Sonnenzeit bedeutet

* **Sonnenaufgang und Sonnenuntergang** sind der Moment, in dem der obere Rand der Sonne auf dem Horizont liegt. Die übliche Berücksichtigung der Lichtbrechung in der Luft setzt den Mittelpunkt 0,833 Grad unter den Horizont. Das meint jeder Almanach und jedes Telefon mit Sonnenaufgang.
* **Morgen- und Abenddämmerung** sind die bürgerliche Dämmerung, mit dem Mittelpunkt 6 Grad darunter. Außenbeleuchtung wird um diese Linie herum geschrieben, denn nach der bürgerlichen Abenddämmerung braucht man Licht, um draußen zu arbeiten.
* **Der Sonnenhöchststand** ist, wenn die Sonne genau im Süden steht (genau im Norden, südlich des Äquators) und am höchsten ist. Er liegt selten um 12:00 auf der Uhr. Am westlichen Rand einer Zeitzone liegt er im Sommer deutlich nach eins.
* **Die Höhe** ist, wo die Sonne zu sehen ist, korrigiert um die Refraktion. Das Azimut wird von geografisch Nord gemessen, nicht von magnetisch Nord.

Sonnenzeiten gelten für einen Horizont auf Meereshöhe. Ein Werk in einem Tal verliert die Sonne vor dem Sonnenuntergang hinter dem Bergrücken. HotLoop weiß nichts vom Bergrücken, setzen Sie also einen Versatz auf den Auslöser.

## Die Mathematik ist die der NOAA, und sie stimmt mit den veröffentlichten Tabellen der NOAA überein

Die Mathematik ist die der NOAA, aus den Gleichungen hinter ihrem [Solarrechner](https://gml.noaa.gov/grad/solcalc/) des Global Monitoring Laboratory. Diese Gleichungen stammen aus *Astronomical Algorithms* von Jean Meeus. HotLoop übernimmt sie, wie sie sind, die Eigenart eingeschlossen. Der Sonnenhöchststand der NOAA liest die Zeitgleichung um Mitternacht UT statt um Mittag. Das macht Sekunden aus und bleibt erhalten, damit HotLoop der NOAA auf die Sekunde entspricht.

Die Testdaten enthalten die Tabellen, die der Rechner der NOAA für 2026 an sechs Orten veröffentlicht hat, jede Zelle so kopiert, wie sie gedruckt ist. Die Tabellen decken Sonnenaufgang, Sonnenuntergang und Sonnenhöchststand ab. Die sechs Orte sind:

* Cleveland und Austin, auf beiden Seiten einer Zeitumstellung.
* London, auf dem Meridian.
* Sydney, auf der Südhalbkugel.
* Quito, am Äquator.
* Utqiagvik, nördlich des Polarkreises, mit zwei Monaten Polarnacht und fast drei Monaten Mitternachtssonne.

Der Test liest alle 4.380 Zellen für Sonnenaufgang und Sonnenuntergang. Jeder Durchgang muss innerhalb von zwei Sekunden der Minute liegen, die die NOAA gedruckt hat. Jeder der 2.190 Mittage muss innerhalb einer Sekunde liegen, und etwa 97 Prozent runden auf dieselbe Minute. Der Rest liegt eine Sekunde oder so neben einer halben Minute. Das sind zwei Rechner, die in der letzten Ziffer uneins sind, und kein Streit über die Sonne. Jeder Tag, für den die NOAA keinen Sonnenaufgang oder keinen Sonnenuntergang nennt, hat bei HotLoop ebenfalls keinen.

Die NOAA veröffentlicht keine Dämmerungstabelle, darum werden Morgen- und Abenddämmerung an ihrer Definition gemessen. Bei der Abenddämmerung von HotLoop setzt dieselbe Mathematik den Mittelpunkt der Sonne 6 Grad tief, auf ein Fünfzigstel Grad genau.

Die NOAA sagt, ihre Methode sei zwischen den Polarkreisen auf etwa eine Minute genau. Zu den Polen hin wird sie schlechter. Die Sonne streift dort den Horizont, und ein winziger Fehler in ihrer Höhe sind Minuten auf der Uhr. Utqiagvik besteht dieselbe Hürde wie alle anderen Orte. An den Polen selbst kann die Tag-für-Tag-Methode den einen Sonnenaufgang des Jahres verpassen. Wenn Sie ein Werk am Südpol betreiben, legen Sie einen Zeitplan darauf.
