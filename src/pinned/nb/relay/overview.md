---
title: "HotLoop Relay: fyll hull etter nettbrudd"
description: "Spør maskinene dine fra en liten boks, videresend hver måling over Sparkplug B og køsett til disk når opplenken faller ut, uten database å drifte."
sidebar:
  label: "Oversikt"
---

En opplenke som faller ut klokken 03 om natten skal aldri etterlate et hull i historikken din. HotLoop Relay er noden uten grensesnitt som fyller det. Den står på en rimelig boks eller en liten industri-PC ved siden av maskinene. Den spør dem med de samme driverne som Gateway bruker, og videresender hver måling over Sparkplug B til en Gateway som har en ekte database. Når opplenken dør, køsetter Relay til disk og spiller av igjen når lenken er tilbake. Historianen oppstrøms får avbruddet etterfylt, så lenge avbruddet får plass i køen. Køen er begrenset til 64 MiB som standard. En Relay linker ingen database, ingen webserver, ingen automasjonsmotor og ingen entitetsregister, og en test sjekker avhengighetene til binærfilen.

Gjeldende utgivelse er {{hotloop}}. Imaget er `ghcr.io/hotloop-io/hotloop-relay:{{hotloop}}`, bygget for amd64, arm64 og arm/v7, rundt 20 MB og hentes uten innlogging. En rimelig 32-bits ARM-boks eller en 32-bits Debian-installasjon er akkurat den boksen en Relay ender opp på. Chartet er `hotloop-relay` fra `https://hotloop.io/hotloop`. 4.16.0 var den første utgivelsen som publiserte det, og arm/v7 kom med 4.18.10.

Relay deler versjonsnummer med Gateway. En utgivelse nekter å gå ut med mindre begge chartene bærer tagens versjon. Quadlet-enheten må også følge `:stable`. Så Relay får en ny versjon hver utgivelse, enten koden endret seg eller ikke. Du spør om ett versjonsnummer, og et Relay-chart kan aldri peke på et image ingen har pushet. [Installer HotLoop Relay](/nb/relay/install/).

Oppgraderer du en Relay? [Oppgradering fra 4.18.10](/nb/gateway/upgrading/#quadlet-og-relay) har Relays del.

## En Relay linker bare det den trenger for å spørre og videresende

Relay er sin egen binærfil, og den er ikke en mindre Gateway med valgene slått av. Den linker aldri databasen, webgrensesnittet og autentiseringen, automasjonsmotoren, entitetsregisteret eller MCP. Testen `TestEdgeRelayDoesNotImportGatewayOnlyPackages` spør `go list -deps` hva binærfilen linker, og feiler hvis noe av det kommer inn gjennom en delt pakke. Ingen Relay-modus gjemmer seg i Gateway. En modus er en bryter, og én feil miljøvariabel på en boks uten tilsyn kan flippe en bryter. En pakke som aldri ble linket kan ikke slås på.

Skrivinger, skjermer og agentsvar trenger en innlogget person å feste handlingen på. En Relay har ingen brukere, så den leser og videresender, og det er hele jobben.

Konfigurasjonen kommer fra én JSON-fil på boksen, som inneholder enhetene og taggene. Gateway kan også pushe en enhetsfil over megler-forbindelsen Relay allerede kobler ut på. Den pushen gjelder live. Relay lytter aldri etter ny konfigurasjon fra nettverket.

## Spør, videresend og overlev fra én liten boks

- **Spør** med Gateways egen motor. Det betyr de samme workerne, den samme gjenoppkoblingen med tilbaketrekking og alle tjue driverne til Gateway, fra OPC UA og Modbus til BACnet/IP, CODESYS, SNMP og UniFi-familien. Siden 4.18.10 lytter den også til MQTT-meglere du navngir i enhetsfilen og leser det som melder seg der (ESPHome, Zigbee2MQTT, Tasmota, Shelly). Ingenting den oppdager kan armeres, fordi en Relay ikke har noen skrivebane i det hele tatt. Siden 4.17.0 spør den også en UniFi-konsoll, bare lesing. Den leser taggene enhetsfilen deklarerer og bare klienttellingene per nettverk, uten OT-overvåking. En driverfeil rettet i Gateway er rettet her.
- **Videresender** som en Sparkplug B edge-node, med births, sekvensnumre og deaths slik spesifikasjonen sier, så en gjenoppkobling melder noden nøyaktig én gang.
- **Overlever at lenken dør.** Målinger køsettes i én enkelt fil på disk. Når megleren er tilbake, tømmes køen før noen live-måling går ut, eldste først. Hver avspilte måling bærer `is_historical`, så verten oppstrøms aldri forveksler en avspilling med taggens gjeldende verdi. Leveringen er minst én gang, så det som konsumerer den tåler en duplikat etter en krasj midt i avspillingen.
- **Dimensjonerer køen etter avbruddet ditt.** Standardgrensen er 64 MiB, rundt 248 000 målinger, som er rundt to minutter ved 2 000 målinger i sekundet. Dimensjoner den ut fra din egen rate. En måling tar rundt 240 byte med korte tag-navn, målt på samme kø i Edge 4.21.1. Forbi grensen droppes og telles de eldste målingene. Sett den til `0` for ingen grense, og et langt nok avbrudd fyller volumet. [Installasjon](/nb/relay/install/) sier hvordan du setter den.
- **Svarer på to skrivebeskyttede endepunkter** på port 8081, så overvåkingen ser boksen uten innlogging: `/healthz` (prosessen er oppe) og `/status` (antall enheter per tilkoblingstilstand, antall tags, kødybde, innkompilerte protokoller, megler-tilkobling, versjon, image-digest, oppdateringsmodus og hvilken enhetsfil som kjører og hvilken som ble avvist). De returnerer ingen tag-verdier, ingen adresser og ingen konfigurasjon. Begge er uten autentisering. Det finnes ingen brukerdatabase å henge en innlogging på, og ett delt token gir ingen reell beskyttelse. Hold dem bak samme perimeter som boksen.
- **Tar ordre fra en Gateway.** Registrer en Relay i Gateways Flåtestyring, over API-et eller MCP. Gateway følger den gjennom births og deaths. Den kan sende en rebirth, en omstart, en ny enhetsfil eller godkjenningen av en oppdatering den holder tilbake. En pushet enhetsfil gjelder live uten omstart. En omstart er sin egen kommando. Den dropper Relays megler-økt og hver enhetsøkt den holder, og en boks som går i måneder bør ikke gjøre det for å ta en konfigurasjonsendring.

## Hvem som kan kommandere det

Gateway sjekker tillatelser i API-et sitt. `fleet.rebirth` dekker en rebirth, og `fleet.restart`, `fleet.update` og `fleet.config` dekker en omstart, en oppdateringsgodkjenning og en push, alle bare for administratorer. Kommandoene går så over megleren. Alle som kan publisere til Relays Sparkplug NCMD-topic eller til `hotloop/edge-relay-config/#` kan gjøre nøyaktig det Gateway gjør.

Lås derfor ned megleren. ACL-en lar bare Gateways egen legitimasjon publisere NCMD og konfigurasjons-topicet. Sett TLS på megleren før du pusher en enhetsfil med passord i. En push publiseres som retained, så alle som kan abonnere på det topicet kan lese hver legitimasjon i filen.

## Utprøvd mot ekte meglere og ekte enheter

Relay er kjørt ende til ende mot en ekte Mosquitto-megler. En måling gikk gjennom hele binærfilen og nådde en vanlig MQTT-abonnent som en riktig verdsatt Sparkplug B NDATA. Flåtekommandoer og konfigurasjonspush er kjørt mot en ekte megler, også en push som var retained før Relay i det hele tatt startet.

Live-påføringen er kjørt mot ekte Modbus TCP- og OPC UA-enheter. Én push legger til en enhet, fjerner en, endrer en annen og lar en fjerde være. Enheten som ikke endret seg ser ingen NDEATH og ingen droppet økt. En endring påført mens megleren er avskåret tømmer hele køen etterpå, selv med målinger som hoper seg opp.

Oppdateringer er også kjørt. Det dekker Quadlet-enhetens tilbakerulling og den valgfrie tilbakeholdelsen, med en ekte oppdatering holdt tilbake mens Relay gikk urørt og så tatt imot ved godkjenning. På Podman 4.9 setter enheten `--sdnotify=healthy` selv, så en død oppdatering aldri meldes som en suksess.

Denne binærfilen er kjørt på bare metal (2026-11-17). OPC UA-, Modbus-, EtherNet/IP- og S7comm-driverne er den samme koden Gateway kjører.

Installer HotLoop Relay, så etterlater neste opplenkeavbrudd en etterfylt historikk, ikke et hull: [installer den på en boks ved siden av maskinene dine](/nb/relay/install/). Kjører du den på et anlegg? [Bruke HotLoop i en virksomhet](/nb/business/) dekker lisensiering og hvordan du når oss.

## Bruk Relay gratis under HotLoop Source License

Relay er under HotLoop Source License Agreement 1.0, som alle HotLoop-produkter. Under HotLoop Source License Agreement 1.0 er det gratis å bruke og har tilgjengelig kildekode. Hver versjon går over til AGPL-3.0 eller nyere fire år etter utgivelsen. Bruk hjemme er gratis, og det samme gjelder skoler, ideelle organisasjoner og offentlige organer for deres egen drift. [Lisenssiden](/nb/license/) har teksten.
