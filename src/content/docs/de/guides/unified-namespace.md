---
title: "Unified-Namespace-Software auf Sparkplug B"
description: "Bauen Sie einen Unified Namespace auf MQTT Sparkplug B: Relays veröffentlichen von den Maschinen, ein Broker ist der Hub, das Gateway der primäre Host."
sidebar:
  label: "Vereinheitlichter Namensraum"
---

Ein vereinheitlichter Namensraum ist ein einziger Ort, meist ein MQTT-Broker, an dem jede Maschine ihre Daten unter einem einheitlichen Namen veröffentlicht. Alles, was einen Wert braucht, liest ihn dort und geht nie ans Gerät. HotLoop liefert Ihnen jede Rolle aus Bausteinen, die es bereits gibt.

| Rolle | HotLoop-Baustein | Was es tut |
|---|---|---|
| Edge-Knoten | [Relay](/de/relay/overview/) | Fragt die Maschinen ab und veröffentlicht sie als Sparkplug B, mit einer Warteschlange auf der Platte für Ausfälle. |
| Hub | [Der eingebettete Broker](/de/iot/broker/) oder Ihr eigener | Trägt den Namensraum. |
| Primärer Host | [Gateway](/de/gateway/overview/) | Verfolgt Births und Deaths, führt die Historie, löst Alarme aus und schreibt Messwerte in Ihre Datenbank. |

## Unified-Namespace-Software, gespeist von 21 nativen Treibern

Schluss mit Daten in getrennten Strömen: HotLoop schreibt sie in einen einzigen Namensraum, der Ihnen gehört. [Richten Sie eine kostenlose Demo ein](https://hotloop.io/free-demo/).

## MQTT-Sparkplug-B-Primärhost, nach Spezifikation umgesetzt

HotLoop tut, was die Spezifikation verlangt und die meisten Integrationen auslassen. Es veröffentlicht einen retained STATE-Birth mit passendem Will, sodass Edge-Knoten den Ausfall des Hosts ohne Timeout bemerken. Es verfolgt die Sequenz jedes Knotens und bittet einen Knoten, sich erneut zu melden, wenn er eine Nummer überspringt oder der Host sich wieder verbindet. Es ordnet jeden Death dem richtigen Birth zu, sodass ein veraltetes Death-Zertifikat nie die aktuelle Sitzung beendet.

[Richten Sie eine kostenlose Demo ein und verbinden Sie Ihren ersten Knoten.](https://hotloop.io/free-demo/)

## Unified-Namespace-Software aus Bausteinen, die heute schon ausgeliefert werden

Die Daten jeder Maschine landen an einem Ort, mit Namen und Zustand. HotLoop liefert Ihnen jeden Baustein. Relays veröffentlichen von der Maschine, und ein MQTT-Broker ist der Hub. Das Gateway dient als Sparkplug-Primärhost und führt die Historie und die Alarme. Betreiben Sie den eingebetteten Broker, oder richten Sie alles auf Mosquitto, EMQX oder einen anderen Broker aus. Installieren Sie mit Helm oder Podman Quadlet.

[Bauen Sie Ihren vereinheitlichten Namensraum, Schritt für Schritt.](https://hotloop.io/unified-namespace/)

## Schritt 1: den Broker wählen, der zu Ihrem Werk passt

Ein Werk mit ein paar Relays braucht nur den eingebetteten Broker, standardmäßig aktiv auf Port 1883. Unabhängige Sparkplug-Hosts, sehr hohes Fan-out, Bridging zwischen Standorten oder Clustering verlangen Mosquitto, EMQX oder einen anderen dedizierten Broker. Richten Sie das Gateway und die Relays darauf aus. [Die Broker-Seite](/de/iot/broker/) zieht die Grenze.

## Schritt 2: einen Relay an jede Maschine hängen und den Namensraum benennen

[Installieren Sie den Relay](/de/relay/install/), setzen Sie `edgePublish.broker`, eine `edgePublish.group` für das Werk und eine stabile `edgePublish.node` pro Maschine. Die Gruppen- und Knotennamen werden zum ersten Teil jedes Topics. Wählen Sie sie so, wie der Namensraum sich lesen soll.

Jeder Relay fragt mit den eigenen Treibern des Gateways ab, darunter OPC UA, Modbus, EtherNet/IP, S7comm, MTConnect und HTTP. Er leitet jeden Wert als Sparkplug-B-Edge-Knoten weiter. Die Gerätedateien stehen in [Modbus zu MQTT](/de/guides/modbus-to-mqtt/) und [OPC UA zu MQTT](/de/guides/opc-ua-to-mqtt/).

## Schritt 3: das Gateway zum primären Host machen und den Namensraum lesen

Fügen Sie den Broker als MQTT-Gerät hinzu und lesen Sie den Namensraum mit `spb:`-Adressen.

```
spb:Plant|press-line-3||Node/Uptime       a node-level metric
spb:Plant|press-line-3|press-01|Zone1_Temp   a device metric
```

Sein retained `STATE`-Birth trägt einen passenden Will, sodass Edge-Knoten den Ausfall des Hosts ohne Timeout bemerken. Es verfolgt die fortlaufende Sequenznummer jedes Knotens und fordert einen Rebirth an, wenn eine fehlt. [Die Protokollseite](/de/iot/protocols/#mqtt-und-sparkplug-b) nennt die Einzelheiten.

## Den Namensraum lückenlos halten, wenn das Netz ausfällt

Ein Relay legt Messwerte in einer Warteschlange auf der Platte ab. Kehrt der Broker zurück, spielt er sie der Reihe nach ab, jeden mit `is_historical` markiert, sodass der Namensraum die Lücke füllt. Die Warteschlange fasst standardmäßig bis zu 64 MiB.

## Die nächste Maschine vom Gateway aus hinzufügen, ohne zur Box zu fahren

Eine vom Gateway gesendete Gerätedatei wird ohne Neustart live auf einem Relay angewendet. Ein Gerät hinzuzufügen ist eine Änderung am Gateway, kein Besuch an der Box. [Die Flottenverwaltung](/de/gateway/fleet/) beschreibt, wie Sie Relays registrieren und Dateien übertragen.

## Antworten auf die Fragen, die Käufer zuerst stellen

### Was ist MQTT Sparkplug B?

Sparkplug B gibt MQTT-Topics und -Payloads eine Struktur. Births melden, was ein Knoten hat, und Deaths melden, dass er weg ist. Über Sequenznummern erkennt ein Host eine Lücke und fordert einen Rebirth an. HotLoop implementiert beide Seiten.

### Arbeitet HotLoop als Sparkplug-B-Primärhost?

Ja. HotLoop arbeitet als vollständige primäre Host-Anwendung. Es veröffentlicht einen retained STATE-Birth mit passendem Will und verfolgt die Sequenz jedes Knotens. Außerdem fordert es Rebirths an und ordnet jeden Death dem richtigen Birth zu.

### Ist HotLoop Unified-Namespace-Software?

Ja. Der Relay ist der Sparkplug-B-Edge-Knoten, und ein MQTT-Broker ist der Hub. Das Gateway ist der primäre Host, der die Historie und die Alarme führt.
