---
title: "Profilen: én fil setter opp skjermene dine"
description: "Gi HotLoop for CODESYS én JSON-fil med en revisjon, enheten og variablene, alarmene og én skjerm, så bygger og holder den oppsettet ditt."
sidebar:
  label: "Profilen"
---

Du beskriver PLS-en din én gang, i en profil, og HotLoop bygger resten. En profil er én JSON-fil i en Secret i installasjonens namespace, under nøkkelen `profile.json`. Den ligger utenfor chartet og provisioner-imaget, så begge forblir generiske og offentlige og ingen av dem navngir noens variabler. Den som installerer appen leverer den. På EmberNET skriver Store den som `<release>-profile`.

Klargjøreren leser den på nytt ved hver runde, slik at en nyere profil når en installasjon som kjører, uten omstart.

## Fire nøkler beskriver hele oppsettet ditt

| Nøkkel | Hva den inneholder |
|---|---|
| `revision` | Et heltall fra 1. Skjermbildet og alarmene erstattes bare når det er høyere enn revisjonen som laget dem. |
| `device` | `id`, `name`, `options` (koblingens alternativer, som `browseRoot`, `arrayElements` og `browseMaxNodes`) og `points`, variabelnavnene HotLoop beholder fra PLS-en. |
| `alarms` | HotLoop-alarmdefinisjoner, hver med en `id`. |
| `dashboard` | Ett HotLoop-skjermbilde, med en `id`. Et [Glass-skjermbilde](/nb/iot/dashboards/) er en liste med kort. |

En profil lager ett skjermbilde. Den lager én enhet fra `device`, eller flere fra `devices`, som beskrives neste. 

## Legg til en liste med enheter for lyttere og flere protokoller

En profil kan ha `devices` ved siden av `device` eller i stedet for den. Hver oppføring er kroppen til HotLoops `POST /api/devices` (`id`, `name`, `protocol`, `address`, `enabled`, `pollIntervalMs`, `timeoutMs` og `config`, protokollens egen blokk) med sine `tags`, beskrivelsene HotLoop importerer for enheten: `name`, `address`, `dataType` og eventuelt `unit`, `description` og `deviceClass`. Det dekker en OPC UA PubSub (UADP)-lytter med sine RawData-`dataSets`, en OPC UA-klient og flere enheter i én profil. Ved hver runde:

- en enhet HotLoop mangler, lages, og en den har, blir latt være, slik at en persons endring blir stående til profilens `revision` er høyere enn den som lagde enheten;
- hver tag i profilen som enheten mangler, importeres, skrivebeskyttet;
- ingenting av dette venter på nodens OPC UA-server, så en lytter bare lytter, og en kjøretid som er nede eller starter på nytt, holder ikke noe annet tilbake (den enkelte `device` leser fortsatt kjøretiden, og en runde med den nede sier det og prøver igjen);
- uten `devices` virker profilen akkurat som før, og med begge til stede gjelder begge.

For deg betyr det at en PubSub-lytter, for eksempel en som mates av [HotLoop Transmitter](/nb/transmitter/overview/), kommer tilbake konfigurert av seg selv uten PLS å lese fra.

## Et fungerende eksempel du kan kopiere

Dette er profilen bak skjermbildene på [oversikten](/nb/codesys/overview/), mot HotLoops demoprogram. `GVL_Demo` er demoprogrammets variabelliste, og etikettene er diktet opp.

```json
{
  "revision": 2,
  "device": {
    "id": "line-2",
    "name": "Line 2 PLC",
    "options": {"browseRoot": "Application.GVL_Demo", "arrayElements": 4, "browseMaxNodes": 500},
    "points": ["GVL_Demo.bRun", "GVL_Demo.rTemp", "GVL_Demo.udiCycles", "GVL_Demo.nEcho", "GVL_Demo.rEcho", "GVL_Demo.rReadOnly"]
  },
  "alarms": [
    {"id": "line-2-mixer-hot", "name": "Mixer temperature high", "tagName": "GVL_Demo.rTemp", "condition": "hi", "limit": 20, "deadband": 0.5, "priority": 2, "message": "{device}/{tag} at {value}, limit {limit}"}
  ],
  "dashboard": {
    "id": "line-2-screen", "name": "Line 2", "description": "The Line 2 screen.", "kind": "cards", "roles": [], "homeFor": [], "screens": [],
    "cards": [
      {"id": "t", "type": "value", "title": "Mixer temperature", "w": 3, "h": 2, "config": {"tag": "line-2/GVL_Demo.rTemp", "decimals": 1}},
      {"id": "tr", "type": "trend", "title": "Mixer temperature, last 15 minutes", "w": 6, "h": 3, "config": {"tags": ["line-2/GVL_Demo.rTemp"], "minutes": 15}},
      {"id": "al", "type": "alarms", "title": "Line 2 alarms", "w": 6, "h": 3, "config": {"outstanding": true, "limit": 8}}
    ]
  }
}
```

Et korts `tag` er enhets-id-en, en skråstrek og punktets navn. Korttypene, alarmbetingelsene og resten av et skjermbildes nøkler er de samme som i HotLoops [Glass-skjermbilder](/nb/iot/dashboards/) og [HTTP-API-et](/nb/iot/api/).

## Hva provisioneren gjør for deg

- **Den lager enheten** hvis det ikke finnes en, og legger til hver variabel i `points` som PLS-en har og enheten ikke har.
- **Den holder PLS-en din skrivebeskyttet.** Hver tag den lager er skrivebeskyttet, og en profil har ingen måte å markere en som skrivbar.
- **Den lager alarmene og skjermbildet** når de mangler, og erstatter dem bare når `revision` er høyere enn den som lagde dem. En endring en person har gjort i skjermbildet i HotLoop, overlever derfor til en nyere profil blir sluppet.
- **Den fortsetter å se etter.** Den ser etter hvert femte minutt, og tidligere etter en runde som ikke ble ferdig fordi runtime eller HotLoop ikke svarte ennå.
