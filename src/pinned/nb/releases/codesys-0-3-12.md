---
title: "Utgivelsesnotater HotLoop for CODESYS 0.3.12"
description: "Chartet omslutter HotLoop 4.24.7. HotLoop kjører på nodens eget nettverk. OPC UA er på 4840 uten noe å sette."
sidebar:
  label: "0.3.12"
---

## Hva som er endret

- Chartet omslutter HotLoop 4.24.7. Hver funksjon har ett navn. OPC UA-servicen er på 4840.

- HotLoop kjører som standard på nodens eget nettverk. Det hører multicasten fra en OPC UA PubSub-publisher på nodens kort.

- OPC UA-serveren lytter på 4850, og Servicen publiserer 4840. Runtimen beholder sin egen 4840 på noden.

- Kanalene Gotify og Discord er på, og poden venter ikke lenger på en secret ingen har laget.

Runtimen din beholder sin egen 4840 på noden. Klientene dine leser PLS-ens variabler gjennom HotLoops Service på 4840. HotLoop hører publisherens multicast på nodens egne kort.

0.3.12 ble installert på en ekte klynge ved siden av en ekte CODESYS-runtime på nodens nettverk. Provisioneren opprettet enheten, alarmen og skjermbildet uten noe manuelt steg. En klient leste PLS-ens variabler gjennom Servicen på 4840. Brokeren, sikkerhetskopien og store and forward kjørte uten omstarter. Runtimens egen OPC UA-server svarte på nodens 4840 hele tiden.

Installer den fra hotloop.io/hotloop-codesys/ eller fra EmberCORE App Store. Kjører det allerede en broker på 1883? Sett også `hotloop-edge.broker.port` til en ledig port.
