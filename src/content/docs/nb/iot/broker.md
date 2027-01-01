---
title: "Den innebygde MQTT-brokeren"
description: "En broker i samme prosess, slik at én liten boks kan være hele installasjonen, med lyttere, kontoer og innstillingene som slår den på."
---

:::note[Dekker også det som kommer]
Denne siden dekker også noen ting som er nyere enn HotLoop core 4.33.1, den nyeste utgivelsen. Deler av den er kanskje ikke med i det du har installert. [Utgivelsesnotatene](/nb/releases/) sier hva som har endret seg.
:::

En liten installasjon bør ikke trenge en ekstra boks bare for MQTT. Derfor kjører HotLoop sin egen MQTT-megler i samme prosess, siden 4.11.0. Den er på som standard (`HOTLOOP_BROKER_ENABLED`), i binærfilen og i Helm-chartet. Den lytter på :1883.

Servicen i Helm-chartene publiserer alltid 1883, og 8883 med TLS på. Portene er `broker.service.port` og `broker.tls.service.port`, og begge peker på containerens navngitte porter. Kjører noden din allerede en megler på 1883? Sett `broker.port` så poden lytter et annet sted. Den nås fortsatt på `<release>-broker:1883`.

Hvis en annen megler holder porten, står den innebygde megleren i ro og sier fra om det i loggen. HotLoop starter likevel. Sett `HOTLOOP_BROKER_LISTEN_ADDR` til en ledig adresse, eller slå den av. En port du har valgt selv og som ikke kan bindes, er fortsatt en feil. Et oppsett som allerede kjører Mosquitto eller EMQX, har ingenting å peke dette mot. En ekstra megler ved siden av en eksisterende er ikke en trygg standard å finne på.

## Hvorfor HotLoop kjører en megler selv

Edge-publisering og flåtestyring kobler seg begge utover til en MQTT-megler over `BrokerAddress`. Edge-publisering er Gateway som en Sparkplug edge-node, og flåtestyring følger registrerte relays. Ingen av dem har noen gang kjørt en megler selv, og det er greit når et oppsett allerede har en. Det kan være en eksisterende Mosquitto-instans, eller en som kjører ved siden av HotLoop av andre grunner. Det er ikke greit som eneste alternativ. HotLoop finnes for å kutte de bevegelige delene et anlegg er avhengig av. Et ekstra stykke infrastruktur bare for én Gateways Sparkplug-knutepunkt bringer en bevegelig del tilbake gjennom bakdøren.

Med `HOTLOOP_BROKER_ENABLED=true` lytter den samme prosessen etter MQTT-tilkoblinger på sin egen adresse. Pek edge-publisering, flåtestyring eller `HOTLOOP_EDGE_PUBLISH_BROKER` til en ekstern relay mot `localhost:1883` i stedet. I klyngen bruker du Gateways egen Service-adresse.

## Velg den innebygde megleren eller en dedikert

**Bruk den** til én Gateway, en håndfull relays og trafikk en innebygd megler kan ta unna. Den deler prosess med historian, alarmmotoren og HTTP-API-et. Det er det vanlige tilfellet hele dette prosjektet sikter mot: ett anlegg, én boks, minimal infrastruktur.

**Bruk en dedikert megler** når du trenger reell skala. Det betyr flere uavhengige Sparkplug-vertsapplikasjoner, svært høy fan-out, brobygging mellom anlegg, klynging eller horisontal skalering. Det betyr også en meglers egne driftsverktøy: detaljerte målinger, dynamiske ACL-er, plugin-økosystemer. Kjør Mosquitto, EMQX eller en annen dedikert megler. Pek Gateways egen `EdgePublishConfig` og `FleetConfig` mot den, som i ethvert annet oppsett. Den innebygde megleren er for oppsettene som ellers ikke ville hatt noen megler i det hele tatt.

## Innlogginger, og hva hver av dem får røre

Tre typer innlogginger slipper inn, og de er ikke like.

**Innlogginger laget i HotLoop** (Settings, MQTT, eller `/api/broker/logins` i [HTTP-API-et](/nb/iot/api/)) har regler: topicene innloggingen kan publisere til og topicene den kan abonnere på. `%u` i en regel er innloggingens eget navn og `%p` discovery-prefikset. De starter fra en profil og kan redigeres av deg etterpå:

| Profil | Publiser | Abonner | For |
|---|---|---|---|
| `shelly` | `%u/#`, `shellies/announce` | `%u/#`, `shellies/command`, `%p/status` | en Shelly Gen2 eller nyere, innlogging oppkalt etter MQTT-topicprefikset |
| `esphome` | `%u/#`, `%p/+/%u/+/config`, `esphome/discover/%u` | `%u/#`, `%p/status`, `esphome/discover` | en ESPHome-node, innlogging oppkalt etter noden |
| `tasmota` | `tele/%u/#`, `stat/%u/#`, `tasmota/discovery/+/config`, `tasmota/discovery/+/sensors` | `cmnd/%u/#`, `cmnd/tasmotas/#` | en Tasmota-enhet, innlogging oppkalt etter topicen |
| `zigbee2mqtt` | `%u/#`, `%p/#` | `%u/#`, `%p/status` | en Zigbee2MQTT-bro, innlogging oppkalt etter basetopicen |
| `integration` | ingenting | `#` | et dashbord, en historian, du med MQTT Explorer |
| `full` | `#` | `#` | hva som helst, hele anlegget |

Gi en Shellys innlogging navn etter topic-prefikset, så melder den seg og rapporterer som seg selv. Den kan ikke publisere til `cmnd/boiler/POWER`. Den kan ikke kunngjøre en enhet i en annens navn. Den kan ikke abonnere på `#` og lese hele anlegget. Megleren sjekker hver publisering, hvert abonnement og hver utgående melding, så et lurt jokertegn kan ikke strekke en regel. Den sjekker også en last will når klienten kobler til. Megler-biblioteket publiserer wills uten å spørre noen. Derfor kommer ikke en innlogging inn hvis willen peker et sted den ikke kan publisere. Ellers ville en billig plugg etterlate en retained `ON` på kjelen og trekke ut sin egen støpsel.

En endring av en innlogging trer i kraft med den klientens neste pakke. Snevrer du den inn, mister den tilkoblede enheten topicene med en gang. Sletter du den, kan klienten som fortsatt henger på, ikke gjøre noe og ikke koble til igjen. Passord er bcrypt-hasher i `broker_logins`, som er med i alle sikkerhetskopier, og API-et svarer aldri med noen av delene.

Zigbee2MQTT er det spesielle tilfellet. Én bro kunngjør hver enhet på sin radio, så profilen publiserer hvor som helst under prefikset. Det er brua sin jobb, og derfor viser Discovered-skjermen hvem som kunngjorde hva.

**`HOTLOOP_BROKER_USERS`** er den gamle listen med `user:password`-par. Bare det første kolonet deler, så et passord kan inneholde ett. Hver kan gjøre hva som helst, på alle topics, akkurat som i 4.16 og 4.17. Ingen oppgraderer inn i et anlegg der Sparkplug-trafikken plutselig preller av på en ACL de aldri skrev. Det gjør også hver av disse innloggingene til en nøkkel til hele anlegget. Flytt enheter til innlogginger laget i HotLoop. Behold miljøvariabel-innloggingene for det som trenger alt: flåten, en relay, edge-publisereren. HotLoop sjekker dem i konstant tid og avviser et brukernavn med feil passord.

**Anonym** lar alle som når porten gjøre hva som helst. Innstillingen er `HOTLOOP_BROKER_ALLOW_ANONYMOUS`, standard `false`. Du slår det på per oppsett, for et pålitelig LAN eller en testrigg. HotLoop bestemmer aldri selv at det er greit, og Discovered-skjermen sier det i rødt mens det er på. Det løsner ingenting for en klient som sender et brukernavn: feil passord er fortsatt feil passord.

En broker uten `HOTLOOP_BROKER_USERS` og med anonym av starter helt fint. Til noen lager en innlogging i HotLoop, er HotLoop det eneste som kan koble til.

Andre meglere håndhever sine egne ACL-er, den samme grensen som [flåtestyring](/nb/gateway/fleet/) trekker. På Mosquitto eller EMQX har [MQTT discovery](/nb/iot/mqtt-discovery/) en ACL for HotLoops egen innlogging.

## Oppdag enheter på megleren, med HotLoops egen innlogging

Med megleren på lytter HotLoop på den etter enheter som kunngjør seg (se [MQTT discovery](/nb/iot/mqtt-discovery/)). Megleren noterer hvilken innlogging og hvilken klient som publiserte hver discovery-konfigurasjon, og Discovered-skjermen viser det. En enhet som er akseptert fra én innlogging og kunngjort av en annen, holdes tilbake for et menneske. Loggen har en advarsel: "Kitchen re-announced by login garage-node; it was accepted from kitchen-node". Enten har noen flyttet enheten til en ny innlogging, eller en innlogging utgir seg for å være en enhet den ikke er. Et menneske avgjør hvilket.

HotLoops egen klient på denne megleren er discovery-lytteren og driverne til oppdagede enheter. Den logger inn med en innlogging megleren lager ved hver oppstart og bare holder i minnet. Den kan gjøre hva som helst. Det er ingenting å konfigurere for den, ingenting på disk og ingenting i en sikkerhetskopi. Det er en annen etter hver omstart.

## Krypter meglertilkoblinger med TLS

En ukryptert TCP-lytter (`HOTLOOP_BROKER_LISTEN_ADDR`, standard `:1883`) er alltid tilgjengelig når megleren er slått på. Sett `HOTLOOP_BROKER_TLS_ENABLED=true` for å legge til en andre, uavhengig lytter. Pek `HOTLOOP_BROKER_TLS_CERT_FILE` og `HOTLOOP_BROKER_TLS_KEY_FILE` mot sertifikatet og nøkkelen. Lytteren er `HOTLOOP_BROKER_TLS_LISTEN_ADDR`, standard `:8883`. Begge lyttere kjører samtidig når TLS er på, og ingenting lukker den ukrypterte. For å tillate bare TLS håndhever du det i nettverkslaget, med en NetworkPolicy eller en brannmurregel. Chartet overlater bredere nettverkseksponering til `networkPolicy.ingress` på samme måte.

En megler som bare godtar påloggingsdata i klartekst, har samme problem som en SMTP-kanal som gjør det. Problemet er mer direkte her, fordi denne prosessen er den som ber om passordet. TLS-lytteren er en andre, separat socket. Mosquitto, EMQX og de fleste MQTT-meglere bruker samme oppsett for en klartekstport ved siden av en TLS-port. Det passer MQTT, som ikke har noen utbredt innebygd oppgradering i båndet.

HotLoop lager ikke noe eget sertifikat, verken selvsignert eller på annen måte, fordi ingenting videre nedover ville stolt på et det fant på. Du leverer et ekte sertifikat, fra en intern CA, `cert-manager` eller en annen kilde.

## Slå megleren av og på uten omstart

En administrator slår megleren av eller på under Settings, Built-in services. MCPs `save_settings` gjør det samme med `ui.brokerEnabled`, true eller false. Av lukker MQTT-porten og kobler fra alle klienter. Enhetene som kom via megleren leses som bad, med beskjed om at megleren deres ikke kjører her. På åpner porten igjen med en ny intern innlogging. Discovery lytter igjen og enhetene kobler til på nytt, uten omstart. Innloggingene laget i HotLoop beholdes. Valget lagres i databasen og går foran `HOTLOOP_BROKER_ENABLED`. Det består gjennom en omstart og en oppgradering. Variabelen er bare standarden for en installasjon som aldri har valgt. Oppføringen viser om megleren kjører. Når den er på og ikke kjører, sier den hvorfor, for eksempel at en annen megler på boksen holder porten. Hver endring står i systemloggen med hvem som gjorde den.

## Innstillinger som styrer megleren

| Variabel | Standard | <span class="sr-only">Detaljer</span> |
|---|---|---|
| `HOTLOOP_BROKER_ENABLED` | `true` | På i binæren og chartet; `false` slår brokeren av. Et valg gjort i Innstillinger går foran |
| `HOTLOOP_BROKER_LISTEN_ADDR` | `:1883` | Den ukrypterte TCP-lytteren |
| `HOTLOOP_BROKER_TLS_ENABLED` | `false` | Legger til en andre, uavhengig TLS-lytter |
| `HOTLOOP_BROKER_TLS_LISTEN_ADDR` | `:8883` | Brukes bare når TLS er aktivert |
| `HOTLOOP_BROKER_TLS_CERT_FILE` / `_KEY_FILE` | n/a | Påkrevd når TLS er aktivert |
| `HOTLOOP_BROKER_ALLOW_ANONYMOUS` | `false` | Valg per installasjon; sett aldri dette som standard |
| `HOTLOOP_BROKER_USERS` | ingen | `user:password,user2:password2`. Hver kan gjøre hva som helst; se over. Innlogginger med regler lages i HotLoop |
| `HOTLOOP_BROKER_DISCOVERY` | `true` | Lytt etter enheter som melder seg selv; se [MQTT-oppdagelse](/nb/iot/mqtt-discovery/) |
| `HOTLOOP_BROKER_DISCOVERY_PREFIX` | `homeassistant` | Topicprefikset annonseringene kommer under |

## Det det har kjørt mot

HotLoop er kjørt mot ekte utstyr og ekte servere, og på ekte maskinvare 2026-11-17.
