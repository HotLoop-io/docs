---
title: "Shelly-enheter"
description: "Legg til en Shelly av hvilken som helst generasjon med adressen. Hver bryter, lys, persienne, inngang, måler og sensor blir en tagg, uten sky imellom."
---

Koble til en Shelly og gi HotLoop adressen. Hver bryter, lys, persienne, inngang, strømmåler og sensor den har dukker opp som en tagg. Det er ingen broker og ingen sky imellom. Slå av et relé på veggen, og HotLoop vet det i samme øyeblikk.

Alle generasjoner fungerer. Enheter av Gen2, Gen3 og Gen4 snakker HotLoops egen tilkobling (et HTTP-kall og en live websocket). De første Gen1-enhetene leses over sitt eget HTTP-grensesnitt. Det gjelder Shelly 1, 1PM, 2.5, Plug S, Dimmer og resten av den første serien.

## Legg til en

1. Legg til en enhet med protokollen `shelly` og vertsnavnet eller IP-adressen til Shellyen.
2. Hvis du har satt en pålogging på den, legg `{"password":"..."}` i enhetens alternativer. Brukeren er `admin`. En Gen2-enhet eller nyere svarer med sin egen digest-pålogging og en Gen1-enhet med Basic.
3. Taggene legger seg til selv ved neste polling. Ingenting er gitt skrivetilgang før en person gir det.

## Det du får

| Komponent | Tagger |
|---|---|
| Bryter (Gen2+) | `switch:0.output`, `.apower`, `.voltage`, `.current`, `.freq`, `.pf`, `.aenergy.total`, `.temperature.tC` |
| Relé (Gen1) | `relay:0.output`, `.overpower` |
| Strømmåler | `meter:0.power`, `.total` (Gen1), `pm1:0.apower` og `em:0.total_act_power` (Gen2+), `emeter:0.power` for en Gen1 EM eller 3EM |
| Lys og dimmer | `light:0.output`, `.brightness` |
| Persienne eller dekke | `cover:0.current_pos` (Gen2+), `roller:0.current_pos` (Gen1) |
| Inngang | `input:0.state`, og `event_cnt` på Gen1 |
| Sensorer | `temperature`, `humidity`, `illuminance`, `smoke`, `flood`, batterinivå |
| Enheten | `sys.uptime`, `wifi.rssi` |

Et felt en enhet ikke sender blir ikke en tagg. Så en Shelly uten strømmåler har ingen effekttagger.

Energitellere fra en Gen1-enhet (som teller wattminutter) oppgis i Wh som alle de andre.

## Styring

Gi en tagg skrivetilgang, så sender HotLoop kommandoen gjennom Safe writes som enhver annen skriving. Det gjelder `output` på en bryter eller et relé og `output` og `brightness` på et lys. Det gjelder også `current_pos` på et dekke og settpunktet på en termostat. En verdi enheten ville avvist (en lysstyrke på 140) avvises før den forlater HotLoop.

## I samme øyeblikk det skjer

En Gen2-Shelly eller nyere holder en websocket åpen mot HotLoop. En endring i en hvilken som helst komponent når taggen med en gang. Et knappetrykk ("input:0 double push") står i loggboken under enheten. Så lenge websocketen er oppe, koster den vanlige pollingen Shellyen ingenting. Faller websocketen, leser HotLoop enheten over HTTP til den er tilbake. Så en tagg blir aldri utdatert av en grunn ingen så.
