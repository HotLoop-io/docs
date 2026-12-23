---
title: "Utgivelsesnotater HotLoop for CODESYS 0.3.11"
description: "OPC UA-serveren, store and forward, MQTT-brokeren og sikkerhetskopi er på."
sidebar:
  label: "0.3.11"
---

## Hva som er endret

- OPC UA-serveren er på. Et SCADA, en HMI eller en historiker leser HotLoops tagger, og EmberNet-dashbordet leser boksens helse. Innlogging kreves, uten anonym økt.

- Store and forward er på. Gi den en Sparkplug-vert, så beholdes hver avlesning på disk mens verten er borte. Den sendes i rekkefølge når verten er tilbake.

- MQTT-brokeren er på, klar for innloggingene du lager i HotLoop.

- Sikkerhetskopi er på: et øyeblikksbilde hver 24. time på chartets eget volum, med de siste 7 beholdt.

- Installer den fra hotloop.io/hotloop-codesys/ eller fra EmberCORE App Store. En oppgradering fra 0.3.10 beholder databasen din.

Del det HotLoop leser med SCADA-et ditt, Sparkplug-verten din og en daglig sikkerhetskopi. Det er ingenting å sette. 0.3.11 slår på de fire delene et anlegg bruker. Hver virker med en gang du installerer chartet.

Den ble installert på en ekte klynge ved siden av en ekte CODESYS-runtime. Hver pod kom opp klar. En klient logget inn på OPC UA-serveren og leste taggene. Brokeren avviste en klient uten innlogging og lot en med innlogging publisere og motta. En sikkerhetskopi ble skrevet, og store and forward holdt køen sin på disk mens verten var borte. En oppgradering fra 0.3.10 beholdt databasen og startet alle fire.
