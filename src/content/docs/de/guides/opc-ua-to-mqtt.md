---
title: "OPC UA zu MQTT als Sparkplug B per Gateway"
description: "Machen Sie aus einem OPC-UA-Server MQTT Sparkplug B und geben Sie ihn als OPC UA zurück, per Gateway, das abonniert statt pollt. Gratis, ohne Lizenzschlüssel."
sidebar:
  label: "OPC UA zu MQTT"
---

Ihre Maschine betreibt einen OPC-UA-Server, und der Rest des Werks will diese Werte auf MQTT. HotLoop abonniert den Server, veröffentlicht jeden Wert als Sparkplug B neu und stellt ihn wieder als OPC UA bereit.

Einundzwanzig native Treiber bringen OPC UA, Modbus und Sparkplug B in einen Namensraum, der Ihnen gehört. Es ist kostenlos und kommt ohne Lizenzschlüssel. [Richten Sie eine kostenlose Demo ein](https://hotloop.io/free-demo/), auf Ihrem eigenen OPC-UA-Server.

## OPC UA PubSub im selben Datenstrom wie der Rest des Werks halten

OPC UA PubSub läuft im selben Datenstrom wie jeder andere Treiber, sodass ein einziger Namensraum das ganze Werk trägt. [Richten Sie eine kostenlose Demo ein](https://hotloop.io/free-demo/).

## Den Relay auf den Server richten und den ersten Knoten lesen

Tragen Sie Server und Knoten-IDs in einer einzigen Gerätedatei ein, und der Relay liest sie.

```json
{
  "devices": [
    {
      "id": "press-01",
      "name": "Press 1",
      "protocol": "opcua",
      "address": "opc.tcp://press-01.local:4840",
      "enabled": true,
      "pollIntervalMs": 1000
    }
  ],
  "tags": [
    {
      "deviceId": "press-01",
      "name": "Zone1_Temp",
      "address": "ns=2;s=Zone1.Temp",
      "dataType": "float",
      "enabled": true
    }
  ]
}
```

[Installieren Sie den Relay](/de/relay/install/) mit Helm oder Podman Quadlet und tragen Sie Ihren Broker und Ihre Gruppe ein. Die Tags erscheinen dann als Sparkplug-B-Edge-Knoten.

## Den Server jede Änderung senden lassen, statt bei jedem Zyklus abzufragen

Der OPC-UA-Treiber bittet den Server, einen Wert zu senden, sobald er sich ändert. Der Server legt eine Rate fest, die er durchhalten kann, sodass kein Zyklus dieselbe Frage wiederholt.

Ein Server, der ein Abonnement ablehnt, bekommt gebündelte Lesezugriffe, und das Gerät läuft weiter. Liefert ein Abonnement nichts, liest der Treiber, bis sich das Gerät wieder verbindet. Eine verlorene erste Veröffentlichung lässt nie einen Sollwert mit schlechter Qualität zurück.

## Mit Benutzername und Passwort mit einem gesicherten Server verbinden

Der Treiber lief gegen Ignition 8.3.9 in beide Richtungen, mit Benutzername und Passwort über einen gesicherten Kanal. Zertifikat und Trust Store eines gesicherten Servers liegen im Datenvolumen des Relay und überstehen einen Umzug des Pods. [Die Protokollseite](/de/iot/protocols/#opc-ua) listet alles weitere auf, wogegen er lief.

## Die Werte als OPC UA an Ihr SCADA zurückgeben

HotLoop Edge und das Gateway betreiben einen eigenen [OPC-UA-Server](/de/edge/opc-ua-server/). Ein SCADA liest, was sie sammeln, selbst von Geräten, die nie OPC UA gesprochen haben. Nutzen Sie das Gateway als einzigen OPC-UA-Endpunkt für eine ganze Linie.

## Weiter mit Modbus, einem vereinheitlichten Namensraum und Store-and-Forward

- [Modbus zu MQTT](/de/guides/modbus-to-mqtt/), für Geräte, die Modbus sprechen.
- [Ein vereinheitlichter Namensraum auf Sparkplug B](/de/guides/unified-namespace/).
- [Edge-Publish und Store-and-Forward](/de/edge/edge-publish/).
