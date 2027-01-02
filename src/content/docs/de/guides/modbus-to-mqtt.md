---
title: "Modbus-TCP-Gateway und Modbus zu MQTT"
description: "Modbus-TCP-Gateway für SPSen, Antriebe und Zähler: vier Wortreihenfolgen, 40001-Nummerierung und Modbus zu MQTT in einem Schritt. Gratis, ohne Lizenzschlüssel."
sidebar:
  label: "Modbus zu MQTT"
---

Ihr Zähler, Antrieb oder Ihre SPS spricht Modbus, und etwas weiter oben will diese Werte auf MQTT. HotLoop ist der kürzeste Weg und arbeitet weiter, wenn das Netz ausfällt. Wählen Sie einen von drei Wegen danach, wofür die Box gedacht ist.

| Weg | Nutzen Sie ihn, wenn |
|---|---|
| [Relay](/de/relay/overview/) | Sie wollen eine kopflose Box an der Maschine, die abfragt und weiterleitet, ohne Datenbank und ohne Bildschirm. |
| [Gateway, Edge oder IoT](/de/gateway/overview/) | Sie wollen Bildschirme, Alarme und einen Historian neben der Abfrage, und einen Broker im selben Prozess. |
| [Flow](/de/flow/overview/) | Sie wollen es selbst verdrahten, mit einer Transformation zwischen Register und Topic. |

## Ein Modbus-zu-MQTT-Gateway für die Linie, die Sie schon betreiben

Bringen Sie Modbus in einem Schritt auf MQTT und behalten Sie die Tags in einem Namensraum, der Ihnen gehört. [Richten Sie eine kostenlose Demo ein](https://hotloop.io/free-demo/).

## Modbus-TCP-Gateway: die Wortreihenfolge wählen, die Ihr Handbuch druckt

Die Hersteller sind sich nicht einig, welches Register in einem float32 zuerst kommt. HotLoop unterstützt alle vier Wortreihenfolgen, ABCD, CDAB, BADC und DCBA, unter den Namen, die die Herstellerhandbücher drucken. Setzen Sie einen Standard für das Gerät und überschreiben Sie ihn pro Tag. Das Ergebnis ist der Float, den das Gerät hält, schon beim ersten Lesen.

[Probieren Sie Ihre eigenen zwei Register in der Wortreihenfolge-Demo aus.](https://hotloop.io/integrations/modbus/#wo-title)

## Modbus zu MQTT in einem Schritt

HotLoop liest Modbus-TCP- und RTU-Geräte und veröffentlicht sie auf Ihrem MQTT-Broker, als einfache Topics oder als Sparkplug B. Es stellt dieselben Werte auch über OPC UA bereit. Setzen Sie den kopflosen Relay auf eine beliebige günstige Box neben der Maschine. Messwerte werden auf der Platte zwischengespeichert, wenn der Uplink ausfällt, und wieder abgespielt, wenn er zurückkehrt. Sie behalten die Daten und sparen sich den Klebecode.

[Modbus zu MQTT, Schritt für Schritt.](https://hotloop.io/modbus-to-mqtt/)

## Ein SPS-Gateway für das ganze Werk

Modbus ist seit 1979 das Arbeitstier der Anlagendaten. HotLoop ist ein SPS-Gateway mit einundzwanzig nativen Treibern. Dieselbe Box liest neben Modbus auch OPC UA, EtherNet/IP, S7comm, MTConnect und mehr. Der Modbus-Treiber wurde gegen echte Modbus-Server über TCP auf Bare Metal verifiziert, getestet am 2026-11-17. Jeder Treiber nennt, wogegen er getestet wurde. Ergänzen Sie Historie und Alarme im HotLoop Gateway, und ein einziges Werkzeug deckt den Standort ab.

[Lernen Sie das HotLoop Gateway kennen.](https://hotloop.io/gateway/)

## Modbus von einem Relay aus mit einer einzigen Gerätedatei veröffentlichen

Geben Sie dem Relay einen Broker zum Veröffentlichen und eine Sparkplug-Gruppen-ID. Es liest eine Gerätedatei, und `protocol` und `address` machen das Gerät zu einem Modbus-Gerät.

```json
{
  "devices": [
    {
      "id": "meter-01",
      "name": "Line meter",
      "protocol": "modbus",
      "address": "10.0.1.50:502",
      "enabled": true,
      "pollIntervalMs": 1000
    }
  ],
  "tags": [
    {
      "deviceId": "meter-01",
      "name": "Voltage",
      "address": "holding:100:float32:CDAB",
      "dataType": "float",
      "enabled": true
    }
  ]
}
```

Installieren Sie den Relay mit [Helm oder Podman Quadlet](/de/relay/install/) und richten Sie ihn auf den Broker. Jeder Messwert geht dann als Sparkplug-B-Edge-Knoten hinaus, mit Births, Sequenznummern und Deaths nach Spezifikation.

## Die Registeradresse so schreiben, wie das Handbuch sie druckt

Modbus-Fehler bleiben leise. Ein Float über zwei Register mit falscher Wortreihenfolge ist eine plausible Zahl, die nicht stimmt. Lesen Sie diese vier Zeilen, bevor Sie einem Bildschirm trauen.

```
holding:100:float32:CDAB    a float across registers 100-101, word-swapped
holding:40:bit3             bit 3 of register 40
input:12:int16              a signed input register
coil:5                      a single coil
```

- **Wortreihenfolge.** Alle vier Reihenfolgen, `ABCD`, `CDAB`, `BADC` und `DCBA`, werden unterstützt. Setzen Sie mit `byteOrder` einen Standard für das Gerät und überschreiben Sie ihn pro Tag mit dem vierten Feld.
- **Nummerierung.** Adressen sind roh und nullbasiert. Wenn Ihre Pläne die Nummerierung im Stil 40001 verwenden, setzen Sie `oneBased: true` und schreiben Sie die Nummern aus den Plänen.
- **Blöcke.** Benachbarte und nahezu benachbarte Register werden zu einer Anfrage zusammengefasst, sodass sechzig Tags nur eine Handvoll Lesezugriffe sind.

Die [Protokollseite](/de/iot/protocols/#modbus-tcprtu) enthält die vollständige Referenz und nennt, wogegen der Treiber getestet wurde.

## Jeden Messwert behalten, wenn der Uplink ausfällt

Der Relay legt Messwerte in einer Datei auf der Platte in die Warteschlange. Kehrt der Broker zurück, wird die Warteschlange beginnend mit den ältesten Werten abgearbeitet, bevor Live-Messwerte hinausgehen. Jeder wiedergegebene Messwert ist mit `is_historical` markiert, sodass der Host weiter oben eine Wiedergabe nie für den aktuellen Wert des Tags hält. Die Warteschlange fasst standardmäßig bis zu 64 MiB. Die Zustellung erfolgt mindestens einmal, stellen Sie also sicher, dass alles, was sie verarbeitet, nach einem Absturz mitten in der Wiedergabe ein Duplikat akzeptiert.

## Über den Broker des Gateways veröffentlichen, ohne etwas zusätzlich bereitzustellen

HotLoop betreibt einen MQTT-Broker im selben Prozess, standardmäßig aktiv und auf Port 1883 lauschend. Fügen Sie das Modbus-Gerät zum Gateway hinzu und veröffentlichen Sie mit [Edge-Publish](/de/edge/edge-publish/) auf diesem Broker. Eine kleine Installation muss nichts Zusätzliches bereitstellen. Für viele Standorte oder starkes Fan-out richten Sie es auf Mosquitto, EMQX oder einen anderen dedizierten Broker. [Die Seite zum eingebetteten Broker](/de/iot/broker/) sagt, wann welcher passt.

## Den Wert mit Flow umformen, bevor er das Topic erreicht

Flow hat Modbus-Lese- und -Schreibknoten und MQTT-5-Knoten. Verdrahten Sie einen Modbus-Lesezugriff mit einem MQTT-Ausgang, mit einem Function- oder Change-Knoten dazwischen, um den Wert umzuformen. Der [Schnellstart](/de/flow/quick-start/) bringt Flow zum Laufen.

## Weiter mit einem vereinheitlichten Namensraum, OPC UA und dem Relay

- [Bauen Sie einen vereinheitlichten Namensraum auf Sparkplug B](/de/guides/unified-namespace/) mit demselben Relay.
- [OPC UA zu MQTT](/de/guides/opc-ua-to-mqtt/), für Geräte, die OPC UA sprechen.
- [Installieren Sie den Relay](/de/relay/install/).

## Antworten auf die Fragen, die Käufer zuerst stellen

### Was ist ein Modbus-TCP-Gateway?

Ein Modbus-TCP-Gateway liest Register von SPSen, Antrieben und Zählern und gibt die Werte an alles weiter, was sie braucht. HotLoop macht das mit einem nativen Modbus-Treiber. Es stellt die Werte über OPC UA, MQTT und Sparkplug B bereit.

### Wie bringe ich Modbus auf MQTT?

HotLoop fragt Modbus-TCP- und RTU-Geräte ab und veröffentlicht sie auf einem MQTT-Broker, als einfache Topics oder als Sparkplug B. Der kopflose Relay erledigt dieselbe Aufgabe auf einer günstigen Box neben der Maschine. Er legt Messwerte auf der Platte in die Warteschlange, bis der Uplink zurückkehrt.

### Ist HotLoop ein SPS-Gateway für mehr als Modbus?

Ja. HotLoop liefert einundzwanzig native Treiber mit. Dazu gehören OPC UA, Modbus TCP und RTU, MQTT und Sparkplug B, EtherNet/IP, S7comm, MTConnect, BACnet/IP und SNMP. Jeder Treiber nennt, wogegen er getestet wurde.
