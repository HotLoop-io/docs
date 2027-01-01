---
title: "Nodepaletten"
description: "Hver nodetype Flow leveres med, merket full, delvis, avvikende eller bare i Flow, med forskjellen fra Node-RED skrevet ned."
---

**117 nodetyper for meldinger og 39 til for FlowLab-diagrammer.**

| Kategori | Noder |
|---|---|
| Vanlige | inject, debug, complete, catch, status, link in, link out, comment, junction |
| Funksjon | function, switch, change, range, template, delay, trigger, exec, rbe |
| Nettverk | ntfy out, gotify out, discord out, discord bot out, kafka out, mqtt in/out, http in, http response, http request, websocket in/out, tcp in/out, tcp request, udp in/out, modbus read/write, s7 read/write, ethernetip read/write, opcua read/write/subscribe, sparkplug in/out/command, hotloop in/state/script/recipe, mcp tool/result/client, e-mail, og Node-REDs noder modbus-read/getter/flex-getter/write/flex-write/server |
| Sekvens | split, join, sort, batch |
| Parser | csv, html, json, xml, yaml |
| Lagring | file, file in, watch, influxdb out, postgres, postgresql |
| Glass (Node-REDs dashbordnoder) | ui_text, ui_numeric, ui_button, ui_switch, ui_text_input, ui_led, ui_gauge, ui_chart, ui_template, og ui_base, ui_tab, ui_group, ui_link og ui_spacer som legger opp siden |
| Oppdagelse | scan, netinfo, for å kartlegge et OT-segment |
| Konfigurasjon | hotloop-flow-ntfy, hotloop-flow-gotify, hotloop-flow-discord-bot, hotloop-flow-kafka, mqtt-broker, websocket-listener, websocket-client, influxdb, postgres, modbus, s7, ethernetip, opcua, sparkplug, hotloop, mcp-server, modbus-client, postgreSQLConfig |
| FlowLab | constant, math, compare, logic, wait, bundle, field, build array, while loop, for loop, body in, body out, serial port, serial read, serial write, parse reading, stable value, log to text file, log to TDMS file, statistics, integral, derivative, filter, read DAQ task, mqtt out, postgres out, control, indicator, chart |

FlowLab-raden er en annen type node. Den kjører på en fane som er et diagram, der en node kjører én gang når hver inngang har en verdi. Den tar aldri imot en melding. Hva FlowLab er, og hvordan løkkene, feilledningen, panelet og feilsøkeren fungerer, står i [FlowLab](/nb/flow/flowlab/). Én flytfil, og dermed ett sett diagrammer, kan sendes til hver Flow-installasjon en tenant kjører i EmberNET. Hver kontrolleres og en som feiler legges tilbake: [Å sende til en tenants stasjoner](/nb/flow/stations/). To installasjoner kan dele jobben til én, med en leie og en sperre på hver skriving til utstyr, så bare én skriver: [En varm standby med leie](/nb/flow/failover/).

## Varsle folk, og Kafka

Fem noder sender det en melding bærer et annet sted og sender meldingen videre. De er **ntfy out**, **gotify out**, **discord out** (en webhook), **discord bot out** og **kafka out**. De bruker de samme innstillingene som HotLoop core sender alarmer og hendelser med. Et anlegg som allerede har et ntfy-emne, en Gotify-applikasjon, en Discord-webhook eller et Kafka-kluster peker Flow mot de samme.

- **ntfy.** En serverkonfigurasjonsnode holder adressen, så et tilgangstoken eller brukernavn og passord, eller ingenting for en server som lar hvem som helst publisere. Hver node legger til et emne, en tittel, en prioritet (min til maks, eller `msg.priority`), tagger og en klikkadresse. Et tomt emne eller en tom tittel tar `msg.topic` eller `msg.title`. På en offentlig server er emnet den eneste hemmeligheten som finnes, så Flow holder det ute av hver feil og status.
- **Gotify.** En serverkonfigurasjonsnode holder applikasjonens token, og hver node legger til en tittel og en prioritet fra 0 til 10.
- **Discord-webhook.** Webhook-URL-en er hele legitimasjonen, på noden. Den vises aldri i en status, en logg eller en feil, ikke engang i en nettverksfeil som nevner adressen. En tittel eller en farge gjør meldingen til en embed. Innholdet kappes ved 2,000 tegn og en embeds beskrivelse ved 4,096, talt slik Discord teller dem. Ingenting i en melding kan pinge noen.
- **Discord-bot.** En botkonfigurasjonsnode med token, og per node en kanal-ID (eller `msg.channel`). Den poster som boten og krever at boten er i kanalen med tillatelse til å sende.
- **Kafka out.** En klyngekonfigurasjonsnode holder meglerne, SASL PLAIN eller SCRAM-SHA-256 eller SCRAM-SHA-512, og TLS. Hver node legger til et emne og en valgfri nøkkel. Verdien er `msg.payload`, som tekst, eller som JSON når det ikke er tekst. Meldingen sendes videre når klyngen har bekreftet den fra hver synkroniserte replika. Den bruker franz-go, klienten kjernens Kafka-utgang bruker.

En server som avviser sier hvorfor i nodens feil, uten noe av det som ble sendt. En grense for frekvens blir ventet ut én gang, så lenge serveren sier opp til ett minutt, og etter det feiler meldingen. Det finnes ingen Slack-node og ingen Teams-node, og ingen UADP-node: HotLoop tar imot UADP, og Flow leser de verdiene gjennom HotLoop-nodene.

Bevist mot en ekte ntfy, en ekte Gotify og en ekte Redpanda: noden publiserer og serveren spørres om hva den inneholder. Discord-nodene følger Discords dokumenterte API for webhooks og boter.

`scan` sveiper et CIDR-område og identifiserer Modbus- og EtherNet/IP-endepunkter. `netinfo` melder grensesnittene kjøretiden faktisk ser, som i macvlan-modus er hvordan en flyt oppdager sin egen adresse på OT-VLAN-et. Nodene Modbus TCP, S7, EtherNet/IP, OPC UA og Sparkplug B kan nå snakke med det `scan` finner, og de står i neste avsnitt.

Én Go-deskriptor per nodetype deklarerer egenskapene, portene, standardverdiene og hjelpeteksten. Editoren tegner dialogen fra den, så en node kan ikke leveres med en dialog som er uenig med kjøretiden.
