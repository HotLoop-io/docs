---
title: "Shelly-enheter"
description: "Legg til en Shelly av hvilken som helst generasjon med adressen. Hver bryter, lys, persienne, inngang, måler og sensor blir en tagg, uten sky imellom."
---

Koble til en Shelly, gi HotLoop adressen, så dukker hver bryter, lys, persienne, inngang, strømmåler og sensor den har opp som en tagg, uten broker og uten sky imellom. Slå av et relé på veggen, og HotLoop vet det i samme øyeblikk.

Alle generasjoner fungerer: enheter av Gen2, Gen3 og Gen4 snakker HotLoops egen tilkobling (et HTTP-kall og en live websocket), og de første Gen1-enhetene (Shelly 1, 1PM, 2.5, Plug S, Dimmer og resten av den første serien) leses over sitt eget HTTP-grensesnitt.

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

Et felt en enhet ikke sender blir ikke en tagg, så en Shelly uten strømmåler har ingen effekttagger.

Energitellere fra en Gen1-enhet (som teller wattminutter) oppgis i Wh som alle de andre.

## Styring

Gi en tagg skrivetilgang, så sender HotLoop kommandoen gjennom Safe writes som enhver annen skriving: `output` på en bryter eller et relé, `output` og `brightness` på et lys, `current_pos` på et dekke, settpunktet på en termostat. En verdi enheten ville avvist (en lysstyrke på 140) avvises før den forlater HotLoop.

## I samme øyeblikk det skjer

En Gen2-Shelly eller nyere holder en websocket åpen mot HotLoop. En endring i en hvilken som helst komponent når taggen med en gang, et knappetrykk ("input:0 double push") står i loggboken under enheten, og så lenge websocketen er oppe koster den vanlige pollingen Shellyen ingenting. Faller websocketen, leser HotLoop enheten over HTTP til den er tilbake, så en tagg aldri blir utdatert av en grunn ingen så.
