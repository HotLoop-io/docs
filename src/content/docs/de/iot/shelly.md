---
title: "Shelly-Geräte"
description: "Fügen Sie einen Shelly jeder Generation per Adresse hinzu. Jeder Schalter, jedes Licht, jeder Rollladen, Eingang, Zähler und Sensor wird zum Tag, ohne Cloud."
---

Schließen Sie einen Shelly an und geben Sie HotLoop seine Adresse. Jeder Schalter, jedes Licht, jeder Rollladen, Eingang, Energiezähler und Sensor erscheint als Tag. Es gibt weder Broker noch Cloud dazwischen. Schalten Sie ein Relais an der Wand, und HotLoop weiß es im selben Moment.

Jede Generation funktioniert. Geräte der Gen2, Gen3 und Gen4 sprechen die native Verbindung von HotLoop (ein HTTP-Aufruf und ein Live-Websocket). Die ursprünglichen Gen1-Geräte werden über ihre eigene HTTP-Schnittstelle gelesen. Das umfasst den Shelly 1, 1PM, 2.5, Plug S, Dimmer und den Rest der ersten Reihe.

## Ein Gerät hinzufügen

1. Fügen Sie ein Gerät mit dem Protokoll `shelly` und dem Hostnamen oder der IP-Adresse des Shelly hinzu.
2. Wenn Sie einen Login gesetzt haben, tragen Sie `{"password":"..."}` in die Geräteoptionen ein. Der Benutzer ist `admin`. Ein Gerät ab Gen2 antwortet mit seinem eigenen Digest-Login, ein Gen1-Gerät mit Basic.
3. Die Tags legen sich bei der nächsten Abfrage selbst an. Nichts ist zum Schreiben freigegeben, bis eine Person es freigibt.

## Was Sie bekommen

| Komponente | Tags |
|---|---|
| Schalter (Gen2+) | `switch:0.output`, `.apower`, `.voltage`, `.current`, `.freq`, `.pf`, `.aenergy.total`, `.temperature.tC` |
| Relais (Gen1) | `relay:0.output`, `.overpower` |
| Energiezähler | `meter:0.power`, `.total` (Gen1), `pm1:0.apower` und `em:0.total_act_power` (Gen2+), `emeter:0.power` für einen Gen1-EM oder -3EM |
| Licht und Dimmer | `light:0.output`, `.brightness` |
| Abdeckung oder Rollladen | `cover:0.current_pos` (Gen2+), `roller:0.current_pos` (Gen1) |
| Eingang | `input:0.state`, und `event_cnt` bei Gen1 |
| Sensoren | `temperature`, `humidity`, `illuminance`, `smoke`, `flood`, Batteriestand |
| Das Gerät | `sys.uptime`, `wifi.rssi` |

Ein Feld, das ein Gerät nicht sendet, wird nicht zum Tag. Ein Shelly ohne Energiezähler hat also keine Leistungs-Tags.

Energiezähler eines Gen1-Geräts (die in Wattminuten zählen) werden wie alle anderen in Wh angegeben.

## Steuerung

Geben Sie ein Tag zum Schreiben frei, und HotLoop sendet den Befehl wie jeden anderen Schreibvorgang über Safe writes. Das umfasst den `output` eines Schalters oder Relais sowie `output` und `brightness` eines Lichts. Es umfasst auch die `current_pos` einer Abdeckung und den Sollwert eines Thermostats. Ein Wert, den das Gerät ablehnen würde (eine Helligkeit von 140), wird abgelehnt, bevor er das Haus verlässt.

## Im selben Moment

Ein Shelly ab Gen2 hält einen Websocket zu HotLoop offen. Eine Änderung in irgendeiner Komponente erreicht das Tag sofort. Ein Tastendruck ("input:0 double push") steht im Logbuch unter dem Gerät. Solange der Websocket steht, kostet die reguläre Abfrage den Shelly nichts. Fällt der Websocket aus, liest HotLoop das Gerät über HTTP, bis er zurück ist. So veraltet ein Tag nie aus einem Grund, den keiner gesehen hat.
