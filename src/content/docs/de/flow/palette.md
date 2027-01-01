---
title: "Die Knotenpalette"
description: "Jeder Knotentyp, den Flow mitbringt, als vollständig, teilweise, abweichend oder nur in Flow gekennzeichnet, mit dem Unterschied zu Node-RED festgehalten."
---

**117 Knotentypen für Nachrichten und 39 weitere für FlowLab-Diagramme.**

| Kategorie | Knoten |
|---|---|
| Allgemein | inject, debug, complete, catch, status, link in, link out, comment, junction |
| Funktion | function, switch, change, range, template, delay, trigger, exec, rbe |
| Netzwerk | ntfy out, gotify out, discord out, discord bot out, kafka out, mqtt in/out, http in, http response, http request, websocket in/out, tcp in/out, tcp request, udp in/out, modbus read/write, s7 read/write, ethernetip read/write, opcua read/write/subscribe, sparkplug in/out/command, hotloop in/state/script/recipe, mcp tool/result/client, e-mail, und die Node-RED-Knoten modbus-read/getter/flex-getter/write/flex-write/server |
| Sequenz | split, join, sort, batch |
| Parser | csv, html, json, xml, yaml |
| Speicher | file, file in, watch, influxdb out, postgres, postgresql |
| Glass (Dashboard-Knoten von Node-RED) | ui_text, ui_numeric, ui_button, ui_switch, ui_text_input, ui_led, ui_gauge, ui_chart, ui_template, und die Knoten ui_base, ui_tab, ui_group, ui_link und ui_spacer, die die Seite anordnen |
| Erkennung | scan, netinfo, zum Inventarisieren eines OT-Segments |
| Konfiguration | hotloop-flow-ntfy, hotloop-flow-gotify, hotloop-flow-discord-bot, hotloop-flow-kafka, mqtt-broker, websocket-listener, websocket-client, influxdb, postgres, modbus, s7, ethernetip, opcua, sparkplug, hotloop, mcp-server, modbus-client, postgreSQLConfig |
| FlowLab | constant, math, compare, logic, wait, bundle, field, build array, while loop, for loop, body in, body out, serial port, serial read, serial write, parse reading, stable value, log to text file, log to TDMS file, statistics, integral, derivative, filter, read DAQ task, mqtt out, postgres out, control, indicator, chart |

Die FlowLab-Zeile ist eine andere Art von Knoten. Er läuft auf einem Tab, der ein Diagramm ist, in dem ein Knoten einmal läuft, wenn jeder Eingang einen Wert hat. Er nimmt nie eine Nachricht an. Was FlowLab ist und wie seine Schleifen, die Fehlerverbindung, das Panel und der Debugger funktionieren, steht unter [FlowLab](/de/flow/flowlab/). Eine Flow-Datei, und damit ein Satz Diagramme, lässt sich an jede Flow-Installation schicken, die ein Tenant in EmberNET betreibt. Jede wird geprüft, und eine fehlgeschlagene wird zurückgesetzt: [An die Stationen eines Tenants übertragen](/de/flow/stations/). Zwei Installationen können sich die Aufgabe einer teilen, mit einem Lease und einer Sperre bei jedem Schreiben auf Anlagen, sodass nur eine schreibt: [Ein Warm-Standby mit Lease](/de/flow/failover/).

## Menschen benachrichtigen, und Kafka

Fünf Knoten senden, was eine Nachricht trägt, woandershin und reichen die Nachricht weiter. Es sind **ntfy out**, **gotify out**, **discord out** (ein Webhook), **discord bot out** und **kafka out**. Sie nehmen dieselben Einstellungen, mit denen HotLoop core seine Alarme und Ereignisse sendet. Eine Anlage, die schon ein ntfy-Topic, eine Gotify-Anwendung, einen Discord-Webhook oder einen Kafka-Cluster hat, richtet Flow auf dieselben.

- **ntfy.** Ein Server-Konfigurationsknoten hält die Adresse, dann ein Zugriffstoken oder Benutzername und Passwort, oder nichts für einen Server, auf dem jeder veröffentlichen darf. Jeder Knoten ergänzt ein Topic, einen Titel, eine Priorität (min bis max oder `msg.priority`), Tags und eine Klick-Adresse. Ein leeres Topic oder ein leerer Titel nimmt `msg.topic` oder `msg.title`. Auf einem öffentlichen Server ist das Topic das einzige Geheimnis, das es gibt, deshalb hält Flow es aus jedem Fehler und Status heraus.
- **Gotify.** Ein Server-Konfigurationsknoten hält das Token der Anwendung, und jeder Knoten ergänzt einen Titel und eine Priorität von 0 bis 10.
- **Discord-Webhook.** Die Webhook-URL ist die ganze Zugangsdatei, am Knoten. Sie wird nie in einem Status, Log oder Fehler angezeigt, auch nicht in einem Netzwerkfehler, der die Adresse nennt. Ein Titel oder eine Farbe macht die Nachricht zu einem Embed. Der Inhalt wird bei 2,000 Zeichen gekappt und die Beschreibung eines Embeds bei 4,096, gezählt, wie Discord zählt. Nichts in einer Nachricht kann jemanden anpingen.
- **Discord-Bot.** Ein Bot-Konfigurationsknoten mit seinem Token, und pro Knoten eine Kanal-ID (oder `msg.channel`). Er postet als der Bot und setzt voraus, dass der Bot im Kanal ist und Sendeberechtigung hat.
- **Kafka out.** Ein Cluster-Konfigurationsknoten hält die Broker, SASL PLAIN oder SCRAM-SHA-256 oder SCRAM-SHA-512 und TLS. Jeder Knoten ergänzt ein Topic und einen optionalen Schlüssel. Der Wert ist `msg.payload`, als Text oder als JSON, wenn es kein Text ist. Die Nachricht wird weitergereicht, sobald der Cluster sie von jedem synchronen Replikat bestätigt hat. Er nutzt franz-go, den Client, den auch die Kafka-Ausgabe des Cores verwendet.

Ein Server, der ablehnt, sagt im Fehler des Knotens, warum, ohne etwas von dem, was gesendet wurde. Ein Ratenlimit wird einmal abgewartet, so lange, wie der Server sagt, bis zu einer Minute, danach schlägt die Nachricht fehl. Es gibt keinen Slack- und keinen Teams-Knoten und keinen UADP-Knoten: HotLoop nimmt UADP entgegen, und Flow liest diese Werte über die HotLoop-Knoten.

Geprüft gegen ein echtes ntfy, ein echtes Gotify und ein echtes Redpanda: Der Knoten veröffentlicht, und der Server wird gefragt, was er enthält. Die Discord-Knoten folgen der dokumentierten Discord-API für Webhooks und Bots.

`scan` durchsucht einen CIDR-Bereich und erkennt Modbus- und EtherNet/IP-Endpunkte. `netinfo` meldet die Schnittstellen, die die Laufzeit tatsächlich sieht, und im macvlan-Modus entdeckt ein Flow so seine eigene Adresse im OT-VLAN. Die Knoten Modbus TCP, S7, EtherNet/IP, OPC UA und Sparkplug B können jetzt mit dem sprechen, was `scan` findet, und sie stehen im nächsten Abschnitt.

Ein Go-Deskriptor pro Knotentyp deklariert Eigenschaften, Ports, Standardwerte und Hilfetext. Der Editor zeichnet den Dialog daraus, sodass ein Knoten nicht mit einem Dialog erscheinen kann, der seiner Laufzeit widerspricht.
