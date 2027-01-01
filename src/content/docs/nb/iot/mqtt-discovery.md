---
title: "MQTT-oppdagelse"
description: "Pek ESPHome, Zigbee2MQTT, Tasmota eller en Shelly mot megleren, så dukker den opp, skrivebeskyttet til en admin godtar den og armerer hvert punkt."
---

:::note[Dekker også det som kommer]
Denne siden dekker også noen ting som er nyere enn HotLoop core 4.33.1, den nyeste utgivelsen. Deler av den er kanskje ikke med i det du har installert. [Utgivelsesnotatene](/nb/releases/) sier hva som har endret seg.
:::

Pek en enhet mot HotLoops megler, så dukker den opp. Sensorene leser, bryterne viser tilstanden sin, entitetene har navnene, enhetene og klassene den kunngjorde. Ingen skriver inn en tag-liste.

Discovery kommanderer aldri noe av seg selv. Hvert punkt den lager, er skrivebeskyttet, og forblir det til en administrator godtar enheten. Deretter aktiverer administratoren hvert punkt for hånd, og ser på nøyaktig hvilket topic kommandoen skal til. En enhet som kunngjør seg selv, forteller deg hva den er. Det er nyttig. Det gir ikke enheten rett til å slå et relé i anlegget ditt.

Det er regelen for et anlegg, og den er standard. Et hjem er det eneste stedet den snus: se [Hjemmeprofilen](#hjemmeprofilen).

## Hjemmeprofilen

En hjeminstallasjon (`profile: home` i chartet, `HOTLOOP_PROFILE=home`) følger ikke regelen over. Den godtar hver enhet den finner og armerer hvert punkt som tar imot en kommando, låser og dører inkludert, og den slår på skriving (`HOTLOOP_ALLOW_WRITES` er true som standard der; en utplassering som sier false beholder false).

Hvorfor. Regelen er riktig der noen på et anlegg vet hvilket av en enhets punkter som flytter stål. I et hjem er den som kobler til lyset den som ville klikket godta og armer, for hvert punkt på hver enhet, og en huseier som må finne en skjerm før «slå av lyset» fungerer, har ikke fått et hjem. Så en hjeminstallasjon styrer hver enhet den finner.

Hva den gjør, nøyaktig:

- Hver oppdaget enhet som er gjort til en enhet (en kilde med `autoCreate`, noe den innebygde megleren er) godtas, som aktøren `home profile`, i løpet av noen sekunder etter første kunngjøring.
- Hvert punkt i en komponent som har et kommandoemne, armeres, med det samme lagerkallet som tagg-editoren gjør, og kontrollentiteten vises. En sensor uten kommandoemne har ingenting å armere og forblir skrivebeskyttet.
- Hver tagg armeres én gang. Et punkt en person slår av, forblir av, og en enhet en person selv godtok, overlates til dem.
- Hver av disse er en revisjonslinje mot enheten, «home profile armed N point(s)», og selve skrivingene går gjennom den samme skriveporten, med de samme områdesjekkene og den samme revisjonen som alle andre.

Det som ikke endres: et anlegg, en Edge-boks og hver installasjon uten profilen beholder regelen ovenfor. De beholder også `safety.allowWrites: false`. Hva en person har lov til å kommandere, avgjøres fortsatt av HotLoops roller. Et barn kan fortsatt ikke låse opp døra, fordi rollen bare har `light`, `fan` og `switch` ([Autentisering og brukere](/nb/iot/authentication/)). Profilen aktiverer punktene, og personens rolle avgjør hvem som får bruke dem.

## Hvilke enheter som kunngjør seg selv

Formatet er det med topics som `homeassistant/sensor/kitchen/power/config`. Det bærer navnet på prosjektet som definerte det. HotLoop snakker det fordi produsentene publiserer det, og det er hele forholdet.

| Publisher | Hvordan den kommer hit | Hva vi tester den mot |
|---|---|---|
| **ESPHome** (`mqtt:`-komponenten) | per komponent, på som standard, retained | innspilt utdata fra ekte noder (se under) |
| **Zigbee2MQTT** | per komponent, med maler på nesten alt | innspilt utdata fra ekte installasjoner |
| **Tasmota** | sitt eget format, under | innspilt utdata fra ni ekte enheter |
| **Shelly** (Gen2, Gen3, Gen4) | ingen kunngjøring i det hele tatt; lært fra statusene den publiserer, under | innspilt utdata fra femten sett med ekte meldinger og produsentens dokumentasjon |
| Alt annet som publiserer formatet | det samme | formatets egne regler |

ESPHome holdes opp mot opptak fra ekte noder, på samme måte som Zigbee2MQTT.

Opptakene er meldinger en ekte installasjon publiserte. Den som drev den, fanget dem opp, med utgiver, versjon og enhet notert og uten annen endring enn JSON-mellomrom.

## Tasmota

Gjeldende Tasmota publiserer ikke `homeassistant/`-formatet, fordi dokumentasjonen sier at det er fjernet fra alle bygg. Det den publiserer, retained, er sitt eget:

- `tasmota/discovery/<MAC>/config`: enheten (topicet, mønsteret for full topic, reléene og lysene, ordene for på og av, ordene for last will);
- `tasmota/discovery/<MAC>/sensors`: hva sensorene leser akkurat da.

Begge skrives av `TasDiscovery` i Tasmotas `xdrv_12_discovery.ino` (lest på arendst/Tasmota `development` 5c295fb, 2026-10-12). HotLoop gjør begge om til de samme komponentene som alle andre utgivere lager. Alt etter det er én kodevei: Discovered-skjermen, godkjenning, aktivering, Safe writes og lesingen. MAC-adressen er enhetens identitet. En enhet som også kunngjør seg i `homeassistant/`-formatet (en gammel firmware med SetOption19), er den samme enheten.

| Tasmota sier | HotLoop lager |
|---|---|
| et relé (`rl` 1) | en bryter: leser `stat/<topic>/POWER` (`POWER1`, `POWER2` og så videre når det er flere), med enhetens egne ord for på og av; kommanderer `cmnd/<topic>/POWER[n]` med ON eller OFF |
| et lys (`rl` 2) | et lys: på og av på samme måte. Med én dimmer er nivået nøkkelen `Dimmer` i `tele/<topic>/STATE`, 0 til 100, og settes med `cmnd/<topic>/Dimmer` |
| hvert tall i sensormeldingen | en sensor hver, lest fra `tele/<topic>/SENSOR` etter stien (`ENERGY` `Power`, `SCD40` `CarbonDioxide`), med enheten og klassen Tasmota gir det navnet. Matrisen fra en trefasemåler blir én sensor per fase |
| last will | tilgjengelighet: `tele/<topic>/LWT`, med enhetens egne ord for Online og Offline |

Topicene bygges slik Tasmota bygger dem: fulltopicet med `%prefix%` og `%topic%` fylt inn. En enhet der eieren har endret fulltopicet, leser og styres på topicene den faktisk bruker. Eksempler er `tasmota/35D7A0/%prefix%/` og `bi/test/%topic%/%prefix%`.

HotLoop sier fra om det den ikke leser, i problemene til kilden, og tier aldri om det. Det gjelder rullegardiner, en bryterinngang, en knapp, en iFan og et kamera. Det gjelder også fargene til et fargelys og lysstyrken til en enhet med mer enn ett lys. Ingenting i opptakene viser at noe av dette virker, så her påstås det ikke at det leses.

**Å spørre.** Tasmota melder et relé når den endrer seg og alt hvert femte minutt. Derfor sender HotLoop én tom melding til `cmnd/<topic>/POWER` når en enhet begynner å leses. Tasmota svarer med tilstanden til hvert relé og flytter ingenting. Uten den leser en enhet som ikke har endret seg, ukjent i opptil fem minutter etter at HotLoop starter. Meldingen er tom og går til et topic som slutter på `POWER`. En kilde som bare lytter, sender ingenting i det hele tatt.

**Lysstyrken til et lys** kommer med telemetrien til Tasmota, hvert femte minutt med mindre `TelePeriod` på enheten er kortere. Den kommer ikke i det øyeblikket den endrer seg. På og av kommer med en gang.

**På hver megler** er formatet en bryter (`tasmota` på megleren, i Settings, MQTT). En megler som legges til nå, har den på, og den innebygde megleren har den alltid. En megler som fantes fra før, lytter akkurat som før, så den står av til noen slår den på. Av betyr at HotLoop ikke en gang abonnerer på `tasmota/discovery/#` der.

En konfigurasjon er ikke til å stole på, som alle andre. HotLoop avviser hver av disse med årsak og lager ingenting:

- en melding publisert under en MAC som ikke er den den oppgir;
- et fulltopic uten `%topic%`, eller med jokertegn;
- et topic med skråstrek i;
- et på-ord med anførselstegn i;
- en versjon den ikke kjenner.

 Et sensornavn med anførselstegn i når aldri en mal.

**Hva dette ble testet mot.** Ekte meldinger fra ni enheter, fanget fra Tasmotas egen konsoll:

| Opptak | Enhet | Kilde |
|---|---|---|
| esp32-8relay-13.4.0 | ESP32-kort, 8 releer, Tasmota 13.4.0 | github.com/arendst/Tasmota/issues/20953 |
| esp32-zigbee-gateway-reboots-15.3.0.1 | ESP32 uten releer, tre oppstarter | github.com/arendst/Tasmota/issues/24487 |
| esp8266-sps30-scd40-airsensor-14.1.0 | CO2- og partikkelsensor, 14.1.0 | github.com/arendst/Tasmota/issues/24780 |
| esp8266-sps30-scd40-airsensor-15.4.0-invalid-json | samme boks på 15.4.0, hvis firmware publiserte JSON med et etterfølgende komma | samme sak |
| nous-a1t-energy-plug-14.5.0 | NOUS A1T-plugg med energimåling | github.com/arendst/Tasmota/issues/23094 |
| olimex-esp32-poe-counter-custom-fulltopic-14.5.0 | tellere og en trefasemåler, full topic endret | github.com/arendst/Tasmota/issues/23775 |
| shelly-dimmer2-15.3.0.3 | Shelly Dimmer 2 som kjører Tasmota | github.com/arendst/Tasmota/issues/24560 |
| tuyamcu-energy-meter-custom-fulltopic-14.5.0 | TuyaMCU-energimåler, full topic endret | github.com/arendst/Tasmota/issues/23165 |
| wemos-2relay-15.1.0.1 | to releer, fra konsolloggen til Tasmotas egen forfatter | github.com/arendst/Tasmota/issues/24006 |

I dag er dette verifisert mot opptak av utdata fra ekte enheter. Opptakene mangler to ting. Det ene er lysstyrken, fordi dimmerens egen `tele/STATE`-linje var ødelagt i kildeloggen. `Dimmer`-nøkkelen står i `STATUS11` i samme opptak, som Tasmota bygger med samme funksjon. Det andre er at strømspørringen blir besvart. Opptakene viser spørsmålet og svaret fra konsollen til Tasmota. De viser ikke at HotLoop spør, så det trinnet er ikke bevist her.

## Shelly

En Shelly Gen2, Gen3 eller Gen4 kunngjør ingenting. Det finnes ikke noe konfigurasjonstopic å vente på. Med MQTT på og statusvarsler på publiserer enheten hele statusen til hver komponent på `<prefix>/status/<component>` hver gang den endrer seg. Komponentene er `switch:0`, `cover:0`, `light:0`, `input:0` og en virtuell `boolean:200`. Siste vilje går på `<prefix>/online`. Så HotLoop lærer enheten å kjenne av det den sier. Det er komponentene den har publisert, feltene hver av dem har båret, og MAC-adressen fra `sys`-statusen. Prefikset er som standard id-en til enheten (`shellyplus2pm-485519968144`), altså modellen og MAC-adressen. En enhet på standardprefikset venter ikke på `sys`. En enhet på et prefiks noen har skrevet selv (`ShellyLichtGarten`) må publisere `sys` først. Før det kan HotLoop ikke skille den fra en annen, så problemene til kilden nevner den, og HotLoop lager ingenting.

Det som er lært, lagres per prefiks og vokser bare. En komponent som blir stille, er ikke fjernet. En status med mindre i seg enn den forrige tar ingenting bort. Så en omstart gjør ikke at en enhet mister deler. Alt etter det følger veien alle andre publisherer tar. Det er Discovered-skjermen, godkjenning, armering av hvert punkt, Safe writes og lesingen.

| Shelly sier | HotLoop lager |
|---|---|
| `switch:n` med en `output` | en bryter: leser `output` fra `<prefix>/status/switch:n`; kommanderer `<prefix>/command/switch:n` med `on` eller `off` |
| `light:n` | et lys på samme måte, med `set,true` og `set,false`; med `brightness` i statusen, et nivå fra 0 til 100, sendt som `set,true,<level>` |
| `cover:n` | et dekke: leser `state` (open, closed, opening, closing, stopped) og sender `open`, `close` og `stop`. Et dekke som sier `pos_control` er kalibrert, så det leser også `current_pos` og får `pos,<n>`; et som ikke er det åpner og lukker bare |
| `apower`, `voltage`, `current`, `freq`, `pf`, `aenergy.total`, `temperature.tC` på en switch, light eller cover | en sensor hver, i W, V, A, Hz, Wh og grader C, med klassen Shellys dokumentasjon gir dem |
| `input:n` | en binærsensor for `state` |
| `devicepower:n`, `voltmeter:n`, `illuminance:n`, `presencezone:n` | sensorer og binærsensorer for batteri, ekstern strøm, spenning, lysnivå, tilstedeværelse og antall objekter |
| `boolean:n`, `number:n`, `enum:n` (virtuelle komponenter) | skrivebeskyttede sensorer. Å sette en virtuell komponent er et RPC-kall, som dette ikke gjør, og hver enkelt nevnes i kildens problemer |
| `online`-last will | tilgjengelighet, med Shellys egne `true` og `false` |

MQTT-siden til produsenten lister disse kommandoene under MQTT Control, og testene holder HotLoop til den listen. En bryter tar `on`, `off` og `toggle`. Et lys tar `set,<bool>,<brightness>`, og en cover tar `open`, `close`, `stop` og `pos,<n>`. Hver er en skriving gjennom gaten, armert av et menneske.

**Å spørre.** En Shelly publiserer en komponent når den endrer seg, så en uendret enhet ville lest ukjent til da. Når en enhet begynner å leses, sender HotLoop `status_update` til `<prefix>/command`. Den samme siden sier at det får enheten til å publisere statusen til komponentene sine og flytter ingenting. Det er det ene ordet, sendt til et topic som slutter på `/command`, mens en kilde som bare lytter, ikke sender noe. Det skjer hver gang lesingen av enheten starter, så å armere flere punkter på rad spør flere ganger.

**Hva enheten må ha slått på.** Slå på MQTT, med adressen til megleren, og statusvarsler (`status_ntf`), og for kommandoer slå på kontroll (`enable_control`). HotLoops egen megler har en `shelly`-innloggingsprofil, oppkalt etter prefikset til enheten. Den lar enheten publisere statusene sine og høre `<prefix>/command`, og ingenting annet.

**Hva den ikke leser.** Problemene til kilden sier det, og HotLoop tier aldri. Det gjelder en komponent av en type den ikke har fått se. Eksempler er `lora:100` på en Gen4 med LoRa-tillegget, en `pm1` og en `em`. Det gjelder en bryter eller en cover der feltet den leses fra, mangler. Det gjelder også innstillingen til en virtuell komponent. Inngangshendelser (et dobbeltklikk, et langt trykk) kommer på RPC-varseltopicet, `<prefix>/events/rpc`. HotLoop leser dem ikke, og leser bare `state` på en inngang. Et prefiks med mer enn to nivåer (`home/garage/boiler`) høres ikke, ett eller to gjør. Ingenting sendes over RPC.

**På hver megler** er det en bryter (`shelly` på megleren, i Settings, MQTT). En megler som legges til nå, har den på, og den innebygde megleren har den alltid. En megler som fantes fra før, lytter akkurat som før, så den står av til noen slår den på. Det er en bryter fordi topicene den lytter på, `+/status/+`, er brede. En megler som fører noe annet under `*/status/*`, vil ha den av. Av betyr at HotLoop ikke abonnerer på dem der.

Det er ikke til å stole på, som alle andre topics. HotLoop ignorerer hver av disse:

- et prefiks som ikke består av bokstaver, sifre og `_.-`;
- en komponent som ikke er `kind:number`;
- en nyttelast som ikke er et objekt, eller er over 64 KiB;
- en enhet som oppgir mer enn 64 komponenter;
- mer enn 512 enheter som læres samtidig.

Den avviser en struktur som ligger under ett prefiks og sier at den tilhører et annet.

**Hva dette ble testet mot.** Femten sett med ekte meldinger og produsentens egen dokumentasjon.

| Opptak | Enhet | Kilde |
|---|---|---|
| plus-1-fw1.4.2-switch-rpc | Plus 1, firmware 1.4.2 | github.com/iobroker-community-adapters/ioBroker.shelly/issues/1055 |
| plus-2pm-cover-mode | Plus 2PM som rullegardin, kalibrert | samme repo, issues/1088 |
| 1pm-mini-gen3-fw2.0.0-switch | 1PM Mini Gen3, 2.0.0 | samme, issues/1592 |
| 2pm-gen3-fw2.0.1-beta3-switch | 2PM Gen3, 2.0.1-beta3, to kanaler | samme, issues/1627 |
| 2pm-gen4-lora-addon | 2PM Gen4 med LoRa-tillegget | samme, issues/1349 |
| plug-s-gen3-fw2.0.1-beta1-switch | Plug S Gen3 | samme, issues/1594 |
| pro4pm-gen2-fw2.0.1-switch-set | Pro 4PM, 2.0.1, med avsenderens MAC sladdet | samme, issues/1640 |
| pro-dimmer-2pm-fw1.3.0-light | Pro Dimmer 2PM | samme, issues/974 |
| dimmer-gen3-light-sys | Dimmer Gen3 | github.com/enesbcs/shellyteacher4domo/issues/65 |
| pill-gen3-fw1.8.99 | Pill, 1.8.99, med et voltmeter | ioBroker-repoet, issues/1232 |
| presence-gen4-fw2.1.99-dev | Presence Gen4, tre soner | samme, issues/1228 |
| frankever-sprinkler-virtual-components | en vanningsstyring på et eget prefiks, virtuelle komponenter | samme, issues/1207 |
| official-docs-component-status | produsentens komponenteksempler: Plus 1PM, Plus 2PM, H&T, Pro 1, WDUS | shelly-api-docs.shelly.cloud |
| official-docs-mqtt-control | produsentens MQTT Control-kommandoer | samme |
| official-docs-mqtt-page, official-docs-notifications | produsentens MQTT-side og varslingseksempler | samme |

To av dem kan ikke bygges til en enhet, og testene sier det. Prefikset til Pro 4PM har plakatens sladding i seg (`xxxx`) og ingen `sys`. Hagelyset har et eget prefiks, også uten `sys`. Begge venter på MAC-adressen sin, slik en ekte enhet ville gjort.

**Dette er verifisert mot opptak og dokumentasjonen, ikke mot en Shelly på benken.** Ingen står her ennå, så statusene er det ekte enheter har publisert. Topicene HotLoop leser, er topics disse enhetene brukte. Kommandoene har den formen produsenten dokumenterer. Opptakene viser ikke at en kommando flytter et relé eller at en cover kjører til en posisjon. De viser heller ikke svaret på `status_update`. Når en Shelly står på benken, er det de tre tingene å prøve først.

## Hva som skjer når noe kunngjør seg

1. **Den dukker opp.** På den innebygde megleren er en enhet som kunngjør seg selv, en HotLoop-enhet med en gang. Den har protokollen `mqtt` og er ikke plassert i treet. Den får navn etter det den kalte seg selv (`kitchen-plug`, så `-2` ved kollisjon). Den leser. Taggene får navn etter det den kunngjorde (`power`, `relay`). Entitetene får navn, enhetsklasse, tilstandsklasse, enhet, kategori og ikon som konfigurasjonen ga dem. En entitet som konfigurasjonen sier er av som standard, starter deaktivert.
2. **Ingenting er armert.** Hver tag lages skrivebeskyttet. En bryter, et tall eller en tekst får kontrollentiteten sin med en gang, ikke armert (`armed: false`). Et skjermbilde eller en automasjon kan nevne `switch.kitchen_plug_relay` fra dag én. Den begynner å virke i det øyeblikket et menneske armerer punktet, og ikke før.
3. **En admin bestemmer.** Devices, Discovered. Siden viser hvem som kunngjorde den (på den innebygde megleren innloggingen og klient-id-en som publiserte konfigurasjonen). Den lister hver komponent enheten ville lage og hvert topic den leser. Den oppgir hvert kommandotopic i sin helhet og hva du skal se etter:

   - et kommando-topic utenfor topicene komponenten leser (en "lampe" hvis kommandoer går til `cmnd/boiler/POWER`);
   - et kommando-topic innenfor oppdagelsesprefikset, eller et som en annen enhet også gjør krav på;
   - en konfigurasjon som ber om retained kommandoer, fordi en retained kommando spilles av på nytt hver gang enheten kobler til igjen;
   - maler HotLoop ikke kan evaluere, og konfigurasjonsnøkler formatet ikke definerer.

   **Accept** holder den i gang med å lese og gjør punktene armerbare, ett om gangen, i tag-editoren. Den armerer ingenting. Hvis enheten foreslo et område og en trenode har akkurat det navnet, forhåndsutfyller accept-dialogen det. En publisher får ikke plassere seg selv under Boiler Room, det klikker et menneske. **Ignore** fjerner enheten, taggene og entitetene (historikken blir, som for alle enheter) og holder den fjernet når den kunngjør seg igjen. Å slette en oppdaget enhet er det samme som å ignorere den, fordi en som fortsetter å kunngjøre seg, bare ville kommet tilbake.

## Hva skjer når en enhet endrer kunngjøringen sin

**En annen innlogging holdes tilbake for gjennomgang, uansett hva den sier.** På den innebygde megleren husker en enhet innloggingen den ble godkjent med. Kunngjør en annen innlogging den samme enheten, holdes den tilbake for gjennomgang, med begge innloggingene side om side. Det gjelder selv om konfigurasjonen er ord for ord lik, og loggen får en advarsel. Enten har noen flyttet enheten til en ny innlogging, eller en innlogging kunngjør en enhet som ikke er dens egen. Med Apply blir den nye innloggingen den den godkjennes fra. Med Reject forblir den innloggingen avvist når den kunngjør det samme.

**En konfigurasjon som endrer seg under en godkjent enhet, holdes tilbake for gjennomgang.** Den godkjente konfigurasjonen fortsetter å kjøre. Discovered-skjermen viser endringen felt for felt, kjørende mot kunngjort, og en admin bruker den eller avviser den. En enhet som går fra °C til °F er måten et feil tall får et troverdig ansikt på. Det samme gjelder et tilstandstopic som peker et annet sted. Å bruke en endring endrer aldri om et punkt er armert: Det var et menneskes beslutning og blir det.

En firmwareoppdatering, et nytt enhetsnavn, en ny modell eller et annet ikon brukes av seg selv. Ingen skal måtte klikke for et versjonshopp.

Før noen godtar en enhet, gjelder alltid den nyeste kunngjøringen: ingen har bygget på den ennå.

**En tom konfigurasjon trekker tilbake en komponent.** Punktene leser dårlig og sier "withdrawn by the publisher at 14:02", og ingenting slettes. En alarm på det punktet beholder målet sitt og sier hvorfor det er dårlig. Kommer samme komponent tilbake, gjeninnsettes den. Til den sender en ny verdi, leser den "announced again after a withdrawal; waiting for its next value". Den gir aldri verdien fra før den forsvant ut som gjeldende. En enhet ingen har godkjent som trekker tilbake alle komponentene sine, er borte, for ingen har bygget på den.

**Når Zigbee2MQTT gir en enhet nytt navn**, tømmer den de gamle konfigurasjonstopicene og kunngjør nye med de samme unike id-ene. HotLoop nøkler komponenter på den unike id-en. Så det er en tilbaketrekking og en gjeninnsetting med ett sekunds mellomrom, og ingenting går tapt.

## Slik leser en oppdaget enhet

En tilstand går gjennom verdimalen til komponenten, hvis den har en, og deretter gjennom komponentens egen matching: En binær sensor bruker `payload_on`/`payload_off` (`ON`/`OFF` som standard). En bryter bruker `state_on`/`state_off`. Et tall leses som et tall, og en select leses som ett av alternativene sine. **Alt som ikke passer, er en dårlig lesing med årsak**, vist på flisen:

- `"CLOSE" is neither payload_on "CLOSED" nor payload_off "OPEN"`
- `value_json has no key 'temperature'`
- `"unavailable" is not a number`
- `the publisher sent no value` (den sendte `None`, `null`, ingenting eller `unknown`)
- `no update for 300 s (expire_after)`

Det første er ekte: Zigbee2MQTT 1.41.0 kunngjør vindussensoren til en Avatto TRV07 slik. Personen som tok det opp, åpnet en sak fordi vinduet aldri ble vist. HotLoop viser det som dårlig og sier hvorfor i stedet for å gjette.

**Tilgjengelighet** er linken til enheten, ikke en lesing. Så lenge enheten sier at den er offline på tilgjengelighetstopicet sitt, vises den som frakoblet. Den sier det med sine egne ord: "the device says it is offline (plug/status = offline)". Entitetene er utilgjengelige. Til den første tilgjengelighetsmeldingen kommer, er en enhet med tilgjengelighet konfigurert ikke tilgjengelig. Det er formatets regel, og den er riktig. Meglersesjonen rives ikke ned for det: Den deles med alle andre enheter på den megleren.

`expire_after` gjør en verdi dårlig etter så mange sekunder uten oppdatering. `off_delay` slår en binær sensor av etter så mange sekunder. Konfigurasjonen sier at enheten aldri sender av. JSON-attributter havner på entiteten, opptil 64 nøkler og 8 KiB. HotLoops egne attributter (`friendly_name`, `source`, `armed` og resten) vinner alltid.

En komponent uten tilstands-topic leser dårlig for alltid. HotLoop antar aldri en tilstand ut fra en kommando.

## Armer en kommando, punkt for punkt

Ingenting kommanderes før tre ting er sanne, i denne rekkefølgen:

1. **Et menneske godkjente enheten.** Før det vil ikke tag-editoren armere et punkt på den, og sier "accept the device first". Safe writes avviser også kommandoene, så en rad redigert for hånd eller en gammel sikkerhetskopi med armerte punkter kommer ingen vei.
2. **Et menneske armerte punktet**, i tag-editoren, ett om gangen. Før avkryssingsboksen sier editoren hvor kommandoene går og hva de sender: "Commands go to `plug/relay/set`, sending ON or OFF."
3. **Safe writes slipper kommandoen gjennom**, som alle andre skrivinger. Det krever at skriving er slått på og MCP-bryteren for en agent. Det krever også rekkevidden til taggen, entitetens egne kontroller og en levende sesjon. Kallet revideres med call-id-en, enten det avvises eller ikke, og prøvekjøringen stiller nøyaktig de samme spørsmålene.

Det som sendes, er det konfigurasjonen sier. En bryter sender `payload_on` og `payload_off`, en knapp sender `payload_press`, og en select sender alternativet. Et tall eller en tekst sender verdien. Et heltall sendes som heltall (`5`, ikke `5.0`), og kommandomalen i konfigurasjonen gjelder når den har en. En knapp trykkes én gang. "Slipp" ville vært en ekstra kommando enheten aldri ba om, så en oppdaget knapp er enkeltskudd.

Et lys får `payload_on`/`payload_off`, og et lys med JSON-skjema får `{"state":"ON"}`. Lysstyrken går på kommandotopicet for lysstyrke, i prosent, skalert til lysets egen `brightness_scale` og avrundet. Et lys med JSON-skjema får `{"state":"ON", "brightness":128}`. En cover får `payload_open`, `payload_close` eller `payload_stop`. Den får også en posisjon, skalert fra prosent til sin egen `position_closed`..`position_open` gjennom `set_position_template`. En ventil får åpne- og lukke-payloadene sine. En som melder en posisjon, får også `position_open` og `position_closed`, en posisjon på kommandotopicet og `payload_stop` én gang. Stopp på en oppdaget ventil er enkeltskudd, som en knapp. En payload konfigurasjonen slår av med `null`, er en kommando gaten avviser med årsak. En cover uten stopp er en slik.

Porten avviser en kommando, med begrunnelse, når:

- ingen har godtatt enheten;
- megleren den ligger på bare lytter;
- publisheren trakk komponenten tilbake;
- kommandomalen ligger utenfor delmengden ("command template not supported: filter `regex_replace` is not supported at column 12"). Det er aldri "send råverdien i stedet";
- konfigurasjonen ikke har noe kommando-topic;
- konfigurasjonen har ingen payload for det som ble bedt om. Eksempler er et stopp på en cover der konfigurasjonen sier `payload_stop: null`. Andre er et alternativ en select ikke har, og en lysstyrke over 100 %. Payloaden gjengis i kontrollen, så prøvekjøringen sier også nei.

**Retained kommandoer følger konfigurasjonen.** Ber en konfigurasjon om `retain: true`, publiserer HotLoop kommandoene til den komponenten retained. Den sier det overalt der et menneske bestemmer seg. Discovered-skjermen flagger det, og tag-editoren sier det med klare ord. Forstå hva det betyr før du armerer en. Megleren beholder den siste kommandoen og gir den til enheten hver gang den kobler til igjen. Det kan være klokka tre om natten, uten at noen rører noe. Kommandoen gikk likevel gjennom gaten og står fortsatt i revisjonssporet med et navn på. Den skjer bare på nytt.

Det finnes ikke noe "publish this to that topic" noe sted: ikke i automasjoner, ikke i skript, ikke i MCP. Det ville vært en sidedør utenom gaten med et hyggeligere navn. I koden er det to ting i discovery som publiserer: skrivingen til driveren, som bare gaten når, og fødselsmeldingen. En vakttest typesjekker driverpakken. Den lar bygget feile hvis noe annet kaller noen av dem, og en plantet omgåelse beviser at testen biter.

## Maler

Ingen Python, ingen Jinja-motor. Den dekker oppslag, en betingelse, en dict brukt som oppslagstabell og noen få filtre. Ingen løkker, så en mal koster det lengden koster.

`{% set name = value %}` er med, og bare den formen. Zigbee2MQTT skriver modusen til hver termostat som `{% set values = {'manual':'heat', ...} %}` og slår den så opp. Du kan ikke stole på en termostat der modusen ikke kan leses. Det finnes ingen navnerom, ingen utpakking og ingen blokkform. `.keys()` er med, men bare som høyre side av `in`, fordi det er der malene bruker det.

| <span class="sr-only">Detaljer</span> | <span class="sr-only">Detaljer</span> |
|---|---|
| Struktur | tekst, `{{ expr }}`, `{% if %}` / `{% elif %}` / `{% else %}`, `{% set name = value %}`, `{# comments #}`, mellomromskontroll med `-` |
| Variabler | verdimaler: `value`, `value_json` (bare når nyttelasten er JSON), `entity_id`, `name`; kommandomaler: `value`, `entity_id`, `name` |
| Uttrykk | literaler, `.attr`, `['key']`, `[0]`, utsnitt, `+ - * / // % **`, `~`, sammenligninger, `and or not`, `in`, `x if c else y`, `.get(key, default)` på et kart, `in mapping.keys()` |
| Tester | `defined`, `undefined`, `none`, `number`, `integer`, `float`, `boolean`, `string`, `mapping`, `sequence`, `true`, `false`, `eq`, `ne`, `lt`, `le`, `gt`, `ge`, `in`, `odd`, `even`, `divisibleby` |
| Filtre | `float`, `int`, `round`, `bool`, `default`/`d`, `string`, `lower`, `upper`, `capitalize`, `title`, `trim`, `replace`, `truncate`, `abs`, `length`/`count`, `min`, `max`, `tojson`, `to_json`, `from_json`, `is_defined`, `iif` |
| Funksjoner | `float()`, `int()`, `bool()`, `iif()`, `min()`, `max()` |

Der formatet dokumenterer et filter annerledes enn vanlig Jinja, følger HotLoop formatet. Det som betyr noe: **`float` og `int` uten standardverdi feiler** på noe som ikke er et tall. Vanlig Jinja gir stille tilbake `0`. Det er nullen som sier at tanken er tom når sensoren har sluttet å svare.

Verdier gjengis slik Pythons `str()` gjengir dem, fordi det er det alle publishernes konfigurasjoner ble skrevet mot: `True`, `None`, `21.0` forblir `21.0`. Det er ikke kosmetisk. Zigbee2MQTTs kontaktsensor kunngjør `payload_on: false` og matcher det gjengitte `False`.

**En manglende nøkkel er en feil med mindre du har håndtert den.** Mangler `temperature` i payloaden, er `{{ value_json.temperature }}` en dårlig lesing som sier det. Den er aldri en tom streng. Bruk `default`, `is defined` eller en enkel `{% if value_json.x %}` for å håndtere det.

**Utenfor delmengden avvises den når konfigurasjonen kommer**, med sted: "value template not supported: filter `regex_findall_index` is not supported at column 12". Komponenten lages likevel, så du ser at den finnes, og den leser dårlig med den årsaken. Det finnes ingen delvis gjengivelse etter beste evne og ingen "bruk rå payload i stedet". To ekte maler avvises. Den ene er `now()`, fordi verdien avhenger av når HotLoop evaluerte den, ikke av enheten. Dessuten en Zigbee2MQTT-hendelsesmal som bygger regex-mønstre med navnerom og `regex_findall`.

Grensene er 4 KiB mal, nesting 32 nivåer, 64 KiB utdata og 64-bits heltall. Et overløp er en feil, aldri en omvikling.

Formatets egne filtre, som ikke er standard Jinja, har håndskrevne tilfeller som siterer den dokumenterte oppførselen hvert av dem holder oss til. Hver mal i opptakene må kunne parses.

## Hva HotLoop bygger av hva

| Komponent | Tag | Entiteter |
|---|---|---|
| `sensor` | `float` når den har en enhet, en tilstandsklasse eller en numerisk enhetsklasse, ellers `string` | sensor |
| `binary_sensor` | `bool` | binary_sensor |
| `switch` | `bool` | binary_sensor, og en switch-kontrollentitet, uarmert |
| `number` | `float`, med konfigurasjonens `min`/`max` som taggens område | sensor, og en number-kontrollentitet, uarmert, med minimum, maksimum og steg |
| `text` | `string` | sensor, og en text-kontrollentitet, uarmert |
| `select` | `string`, leser bare ett av alternativene | sensor, og et select med konfigurasjonens alternativer, uarmert |
| `button` | `string`, tar imot et trykk og leser ingenting | en engangs knapp, uarmert (taggens egen leseentitet lages skjult) |
| `light` | `bool` på/av; `float` lysstyrke 0 til 100 % når den har en | et lys, uarmert |
| `cover` | `string`-tilstand, som også tar `open`, `close` og `stop`; `float` posisjon 0 til 100 % når den har en | et dekke, uarmert |
| `valve` | `string`-tilstand; `float` posisjon 0 til 100 % hvis den rapporterer en; `bool`-kommando (åpne eller lukke) og `bool`-stopp, kommandert og aldri lest | en ventil, uarmert, stoppen er engangs |
| `event` | `string`, hendelsestypen | en hendelse |
| `device_automation` (en utløser) | `string`, `<type>_<subtype>` når nyttelasten kommer | en hendelse, én per utløser |
| `lock` | `string`, lest med egne ord og tar `lock`, `unlock`, `open` | en lås, uarmert |
| `fan` | `bool` på/av; `float` hastighet 0 til 100 %; `string` forhåndsvalg og retning; `bool` oscillering, hver når den har en | en vifte, uarmert |
| `siren` | `bool` | en sirene, uarmert |
| `scene` | `bool`, et trykk | en engangs knapp, uarmert |
| `notify` | `string`, en melding, kommandert og aldri lest | en varsler, uarmert |
| `update` | `string` for installert og nyeste versjon | en oppdatering: på når de er ulike. Installeringskommandoen sendes aldri |
| `device_tracker` | `string`, `home`, `not_home` eller en sone | en sporer |
| `tag` | `string`, taggens id når en skannes | en hendelse |
| `climate` | `string` modus; `float` settpunkt, lavt og høyt settpunkt og fuktighetssettpunkt, hver med konfigurasjonens `min_temp`/`max_temp` (eller `min_humidity`/`max_humidity`) som område; `float` romtemperatur og fuktighet; `string` vifte-, sving- og forhåndsvalgsmoduser og handling; `bool` strøm, kommandert og aldri lest; hver når den har en | en termostat, uarmert |
| `humidifier` | `bool` på/av; `float` fuktighetssettpunkt i sitt område; `string` modus og handling; `float` romfuktighet | en luftfukter, uarmert |
| `water_heater` | `string` modus; `float` settpunkt i sitt område og gjeldende temperatur; `bool` strøm, kommandert og aldri lest | en varmtvannsbereder, uarmert |
| `alarm_control_panel` | `string`-tilstand, lest med formatets ord og tar handlingene `supported_features` lister, hver med egen nyttelast | et alarmpanel, uarmert |
| `vacuum` | `string`-tilstand, tar handlingene `supported_features` lister; `float` batteri; `string` viftehastighet, hver fra JSON-tilstanden | en støvsuger, uarmert |
| `lawn_mower` | `string` aktivitet; `bool` start klipping, pause og dokking, hver et trykk på eget topic, kommandert og aldri lest | en gressklipper, uarmert |
| `camera` | `string`, en kort hash av siste bilde; selve bildet holdes i minnet | et kamera |
| `image` | det samme, for et bilde på `image_topic`; eller `string`, URL-en fra `url_topic` | et bilde |

Et lys, en cover, en ventil, en hendelse, en trigger og radene etter skjuler de egne entitetene til taggene. Tingen er én entitet på skjermbildene. Hver tag armeres fortsatt for seg. Så en cover der du stoler på posisjonen, men ikke på åpne og lukke, kan være akkurat det. En ting som får en verdi etter at den ble godkjent, er en endring til gjennomgang. Et eksempel er en firmware som begynner å melde en lysstyrke. Når et menneske bruker endringen, får entiteten rollen sammen med taggen.

Tilstandsmeldingene til et lys med JSON-skjema slås sammen, fordi skjemaet sender det som endret seg. En melding med bare en lysstyrke, eller Zigbee2MQTTs `last_seen` alene, lar lyset stå på. Farge, fargetemperatur og effekt vises som attributter og styres ikke. På, av og lysstyrke styres. Discovered-skjermen sier det for et lys med farge. Fargetopicene til et lys med standardskjema er like: ikke lest, ikke styrt, men listet. Malskjemaet støttes ikke og sier det. Tilt på cover leses ikke og styres ikke, og sier det.

En enhetsutløser utløses bare på sin egen `payload`: Zigbee2MQTT legger hver handling fra en knapp på ett topic, og hver utløser er en av dem. En utløser uten `payload` utløses på alt på topicet sitt.

Hastigheten til en vifte leses på konfigurasjonens egen `speed_range_min`..`speed_range_max`, slik formatet gjør. Det første trinnet over av er første prosent. Et nivå konfigurasjonen sier ikke kan forekomme, er en dårlig lesing som sier det. En ESPHome-vifte som kunngjør fire trinn og melder 25, er en slik, og den leses aldri som 625 prosent.

Discovered-skjermen lister hvert topic kommandoene til en komponent kan gå til. Det omfatter lysstyrketopicet til et lys og hastighetstopicet til en vifte, i tillegg til hovedtopicet. Den flagger hvert topic som ligger utenfor det komponenten leser, innenfor prefikset eller er tatt av en annen enhet.

Settpunktområdet til en termostat eller en varmtvannsbereder er konfigurasjonens eget. Når konfigurasjonen ikke gir noe, gjelder standarden i formatet. Det er 7 til 35 °C for en termostat og 43,3 til 60 °C for en varmtvannsbereder. Det er i °F når konfigurasjonen sier `temperature_unit: F`. Det er områdets grenser for taggen. Så gaten avviser 31 °C til en radiatorventil som stopper på 30, før noe sendes. Modiene er listen i konfigurasjonen, og en modus den ikke lister, avvises på samme måte. Skjermbildene tilbyr akkurat de, og når en anvendt endring gir en ny modus, får skjermbildene den også.

`code` på et alarmpanel er det skjermbildet til en forbruker ber om før det sender noe. I HotLoop avgjør gaten hvem som har lov til å armere eller avarmere. Et menneske armerer taggen og hver kommando revideres, så handlingen går ut slik konfigurasjonen sier. Et panel der kommandomalen vil ha koden selv (`{{ code }}`), kan ikke styres: HotLoop har ingen kode å sette inn der, og Discovered-skjermen sier det. `send_command_topic` på en støvsuger brukes ikke: En vilkårlig kommando er akkurat det HotLoop ikke kan sjekke mot konfigurasjonen.

Bildet fra et kamera eller en image holdes i minnet, det nyeste per komponent, opptil 4 MiB. Det leveres av `GET /api/entities/{entity_id}/image`. HotLoop beholder det bare når bytene er en JPEG, PNG, GIF eller WebP, uansett hva `content_type` i konfigurasjonen påstår. En SVG kjører skript, og et "bilde" som kjører skript hos den som åpner Glass-skjermen, er et hull. Taggen holder en kort hash, så historikken sier når bildet endret seg uten en database full av JPEG-er. En image som er kunngjort med URL, er en lenke, som HotLoop bare viser når den er http eller https og aldri henter. En server som henter hvilken adresse en enhet enn oppgir, kan pekes mot hva som helst på nettverket. Ingen av dem logges i loggboken; et kamera endrer seg hvert sekund, og tag_history har allerede hver endring.

Hver komponent formatet definerer blir til noe. En komponent det ikke definerer (en `kettle`) lagres med det den kunngjorde og listes som at den ikke lager noe. Formatet har ingen dato-, tid- eller datetime-komponent, så denne listen har heller ingen.

Entitets-id-er tilhører HotLoop og lages av enheten og taggen. HotLoop ignorerer `object_id` og `default_entity_id` i en konfigurasjon, fordi en konfigurasjon ikke velger sitt eget navn. En fiendtlig en ville valgt `switch.boiler_main` i navnerommet til HotLoop.

## Hver kunngjøring er mistenkt til et menneske godkjenner den

Alt en konfigurasjon sier kom fra den som kan publisere på prefikset. Derfor:

- navn og tekst har en øvre grense og renses for kontrolltegn, og skjermbildet viser dem som tekst, aldri HTML;
- HotLoop avviser et topic med jokertegn, et `$`-topic og en `~` uten base å sette inn. Den oppgir årsaken;
- HotLoop avviser en konfigurasjon over 64 KiB. En enhet har høyst 512 komponenter, og høyst 256 enheter venter på en beslutning på én megler. Konfigurasjonsmeldinger over 200 i sekundet forkastes og telles. Hver avvisning telles og vises på Discovered-skjermen, aldri forkastet uten et ord;
- HotLoop abonnerer på `<prefix>/+/+/config` og `<prefix>/+/+/+/config`, aldri `#` under prefikset. Et vilt dypt topic kan ikke få den til å parse noe;
- en tilstandsnyttelast over 256 KiB, eller en som ikke er UTF-8, er en dårlig lesing.

Med anonyme tilkoblinger på den innebygde megleren kan hvem som helst på nettverket kunngjøre enheter og publisere til et hvilket som helst kommandotopic. Discovered-skjermen sier det i rødt. Gi hver enhet sin egen innlogging laget i HotLoop, fra profilen, oppkalt etter topicet ([Den innebygde MQTT-megleren](/nb/iot/broker/)). Da kan den kunngjøre seg selv og ingenting annet, og den kan ikke røre kommandotopicet til en annen enhet.

## Sett opp megler-siden

Discovery kjører på den innebygde megleren (se [den innebygde MQTT-megleren](/nb/iot/broker/)), på som standard så lenge megleren er på. HotLoops egen klient logger inn med en innlogging som lages ved hver start og bare holdes i minnet. Det er ingenting å konfigurere og ingenting i en sikkerhetskopi som kan lekke. Den publiserer én ting selv, fødselsmeldingen (`<prefix>/status` = `online`). Publisherer som lytter etter den, kunngjør seg på nytt.

| Variabel | Standard | <span class="sr-only">Detaljer</span> |
|---|---|---|
| `HOTLOOP_BROKER_DISCOVERY` | `true` | Lytt etter kunngjøringer på den innebygde megleren |
| `HOTLOOP_BROKER_DISCOVERY_PREFIX` | `homeassistant` | Topic-prefikset de kommer under |

Én klient per megler, `hotloop-disc-embedded`, delt av lytteren og driveren til hver oppdaget enhet. En `--mcp-stdio`-hjelper åpner ingen. En ny klient med samme id ville sparket Gateway ut av megleren hvert par sekunder. Med flere replikaer på én database er det bare den som holder discovery-låsen, som lytter.

## Bruk en annen megler enn HotLoops egen

Mange fabrikker kjører allerede en megler: en Mosquitto som er UNS-en, den en Zigbee2MQTT-boks tok med seg, og HotLoop lytter til disse også. Gå til Settings, MQTT, og legg til en megler. Den tar en id, som navngir megleren i hver enhet som kom fra den. Den tar også adressen til megleren, en innlogging og prefikset publisherne kunngjør under. Megleren trenger ikke være på, og HotLoop trenger ikke den innebygde for å gjøre dette.

Tre ting er annerledes enn HotLoops egen megler:

- **Enheter venter i innboksen.** En travel fabrikkmegler kan vise tre hundre nye enheter før lunsj. Derfor står en kunngjort enhet i listen på Discovered-skjermen, uten at noe er laget og uten at noe leser, til noen godkjenner den. Da lages den, den leser, og punktene kan armeres som alle andre. En megler du stoler på nok til å la den dumpe alt på deg, kan settes til "devices appear on their own".
- **Ingen siste vilje.** HotLoop kobler til uten. En `offline`-vilje på en delt megler ville fortalt alle andre publishere der at noe var borte. Det ville bare vært HotLoop. Testene sjekker selve CONNECT-pakken og drar ut støpselet på forbindelsen for å bevise at ingenting blir sagt.
- **ACL-ene er dens egne.** HotLoop kan ikke se hvem som har publisert hva på andres megler. Så det finnes ikke noe "announced by login" der. Hva hver innlogging har lov til å røre, er den meglerens sak. Gi HotLoop en innlogging som leser prefikset og topicene til enhetene du godkjenner. Den skriver fødselsmeldingen og kommandotopicene, og ingenting annet. For Mosquitto:

  ```
  user hotloop
  topic read homeassistant/+/+/config
  topic read homeassistant/+/+/+/config
  topic write homeassistant/status
  # the devices you accept, for example a Zigbee2MQTT bridge:
  topic read zigbee2mqtt/#
  topic write zigbee2mqtt/+/set
  ```

**Listen-only** er for en megler HotLoop ikke skal snakke på: den produktive UNS-en, en annens fabrikk. HotLoop publiserer aldri noe der, verken en fødselsmelding eller en kommando. Det er regelen til sesjonen, ikke skjermbildet, fordi publiseringen avviser. Safe writes avviser hver kommando til enhetene med "the broker plant-uns is listen-only". Det gjelder også en prøvekjøring, og det gjelder selv for en enhet noen har godkjent og et punkt noen har armert. Innloggingen trenger bare `topic read`-linjer.

Passordet forsegles med enhetsnøkkelen (`HOTLOOP_SECRET_KEY_FILE`), som for en UniFi-konsoll. Det kommer aldri ut av API-et igjen. Uten nøkkel avvises en megler med passord, og lagres ikke i klartekst. En sikkerhetskopi bærer det forseglet og gjenopprettes etter samme regel som legitimasjonen til en enhet ([Sikkerhetskopi og gjenoppretting](/nb/iot/backup/)). En megler der passordet ikke lar seg åpne, står i listen, ikke tilkoblet, og sier hvorfor.

Endre en megler, og lytteren og hver enhet fra den kobler til på nytt med de nye innstillingene. Slå en av, og enhetene blir, leser dårlig og sier at megleren deres ikke kjører her. Å fjerne en tar innboksen med seg, og avvises, med navn på dem, så lenge enheter noen godtok fra den fortsatt finnes.

## Kjør discovery på en Relay

En Relay oppdager også, med samme kode. Den har ingen database å lagre en beslutning i og ingen skjerm å ta den på. Så den tar det den hører, leser det og videresender det over Sparkplug. Ingenting den finner, kan armeres, fordi taggene er skrivebeskyttet og enhetene aldri godkjennes. Relayen har ingen skrivevei i det hele tatt. Oppgi meglerne i enhetsfilen; se [Relay-referansen](/nb/relay/reference/#discovery-41810). En enhet du vil styre, tar den andre veien. Du godkjenner og armerer den på en Gateway, i en fil Gateway sender ut. Den glemmer det den hørte når den stopper, og hører det på nytt fra megleren.

## Omstarter og avspillinger

Godtatte enheter kjører fra enhetsradene sine. HotLoop trenger ikke en eneste retained melding for å komme opp igjen med anlegget.

Den innebygde megleren beholder ingenting over en omstart, så hver konfigurasjon "mangler" etterpå. **En manglende konfigurasjon er ikke en tilbaketrekking**: Bare en uttrykkelig tom er det. Alt annet ville trukket tilbake hele fabrikken hver gang boksen starter på nytt. Til en enhet sender neste tilstand, leser entitetene ukjent. De viser aldri verdien fra før omstarten som gjeldende.

En megler som spiller av hundrevis av retained konfigurasjoner på én gang, er én batch. HotLoop venter to sekunder med ro, og gjør så én runde og én omlasting. En avspilling av det som allerede er registrert, endrer ingenting og laster ingenting på nytt.

## Sikkerhetskopier

Hver sikkerhetskopi inneholder tre tabeller:

- `mqtt_devices` registrerer hvem som godkjente og ignorerte hva.
- `mqtt_configs` holder hver konfigurasjon slik den kom, byte for byte.
- `mqtt_discovered` holder hver komponent, normalisert.

Beslutningene er delen ingen enhet kan kunngjøre tilbake.

## API-et

Under `/api/discovery`. Se [HTTP-API-et](/nb/iot/api/#mqtt-oppdagelse).

## Funnet på nettverket

Den samme skjermen lister enheter HotLoop har hørt på fabrikknettverket over mDNS, SSDP og DHCP. Du bestemmer om dem på samme måte. Se [Nettverksoppdagelse](/nb/iot/network-discovery/).
