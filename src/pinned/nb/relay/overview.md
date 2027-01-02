---
title: "HotLoop Relay: fyll hull etter nettbrudd"
description: "Spør maskinene dine fra en liten boks, videresend hver måling over Sparkplug B og køsett til disk når opplenken faller ut, uten database å drifte."
sidebar:
  label: "Oversikt"
---

En opplenke som faller ut klokka 3 om natten, bør aldri etterlate et hull i historikken din. HotLoop Relay er den hodeløse noden som fyller det igjen. Den sitter på en rimelig boks eller en liten industri-PC ved siden av maskinene. Den poller dem med Gateways egne drivere. Så videresender den hver måling over Sparkplug B til en Gateway som har en ekte database. Når opplenken dør, køer Relay til disk og spiller av igjen når lenken kommer tilbake. Historianen oppstrøms får bruddet etterfylt, så lenge bruddet får plass i køen. Køen er begrenset til 64 MiB som standard. En Relay linker ingen database, ingen webserver, ingen automatiseringsmotor og intet entity-register. En test sjekker binærfilens avhengigheter.

Gjeldende utgivelse er {{hotloop}}. Imaget er `ghcr.io/hotloop-io/hotloop-relay:{{hotloop}}`, bygget for amd64, arm64 og arm/v7, omtrent 20 MB og hentet uten innlogging. En rimelig 32-bits ARM-boks eller en 32-bits Debian-installasjon er der en Relay ender opp. Chartet er `hotloop-relay` fra `https://hotloop.io/hotloop`. 4.16.0 var den første utgivelsen som publiserte det, og arm/v7 kom med 4.18.10.

Relay deler versjonsnummer med Gateway. En utgivelse nekter å gå ut med mindre begge chartene bærer tagens versjon. Quadlet-enheten må også følge `:stable`. Så Relay får en ny versjon hver utgivelse, enten koden endret seg eller ikke. Du spør om ett versjonsnummer, og et Relay-chart kan aldri peke på et image ingen har pushet. [Installer HotLoop Relay](/nb/relay/install/).

Oppgraderer du en Relay? [Oppgradering fra 4.18.10](/nb/gateway/upgrading/#quadlet-og-relay) har Relays del.

## En Relay linker bare det den trenger for å spørre og videresende

Relay er sin egen binærfil, og den er ikke en mindre Gateway med valgene slått av. Den linker aldri databasen, nettgrensesnittet og autentiseringen, automatiseringsmotoren, entity-registeret eller MCP. Hvert bygg sjekkes, så ingen av de pakkene glipper inn gjennom en delt en. Ingen Relay-modus gjemmer seg i Gateway. En modus er en bryter, og én dårlig miljøvariabel på en uovervåket boks kan snu en bryter. En pakke som aldri ble linket, kan ikke slås på.

Skrivinger, skjermer og agentsvar trenger en innlogget person å feste handlingen på. En Relay har ingen brukere, så den leser og videresender, og det er hele jobben.

Konfigurasjonen kommer fra én JSON-fil på boksen, som inneholder enhetene og taggene. Gateway kan også pushe en enhetsfil over megler-forbindelsen Relay allerede kobler ut på. Den pushen gjelder live. Relay lytter aldri etter ny konfigurasjon fra nettverket.

## Spør, videresend og overlev fra én liten boks

- **Poller** med Gateways egen motor. Det betyr de samme workerne og den samme gjenoppkoblingen med tilbaketrekking. Det betyr også alle tjueen Gateway-driverne, fra OPC UA og Modbus til BACnet/IP, CODESYS, SNMP og UniFi-familien. Siden 4.18.10 lytter den også til MQTT-meglere du navngir i enhetsfilen. Den leser det som melder seg der (ESPHome, Zigbee2MQTT, Tasmota, Shelly). Ingenting den oppdager kan armeres, fordi en Relay ikke har noen skrivebane i det hele tatt. Siden 4.17.0 poller den også en UniFi-konsoll, bare lesing. Den leser taggene enhetsfilen deklarerer og bare klienttellingene per nettverk, uten OT-overvåking. En driverfeil rettet i Gateway er rettet her.
- **Videresender** som en Sparkplug B edge-node. Births, sekvensnumre og deaths følger spesifikasjonen, så en gjenoppkobling melder noden nøyaktig én gang.
- **Overlever at lenken dør.** Målinger køsettes i én enkelt fil på disk. Når megleren er tilbake, tømmes køen før noen live-måling går ut, eldste først. Hver avspilte måling bærer `is_historical`, så verten oppstrøms aldri forveksler en avspilling med taggens gjeldende verdi. Leveringen er minst én gang, så det som konsumerer den tåler en duplikat etter en krasj midt i avspillingen.
- **Dimensjonerer køen etter avbruddet ditt.** Standardgrensen er 64 MiB, rundt 248 000 målinger, som er rundt to minutter ved 2 000 målinger i sekundet. Dimensjoner den ut fra din egen rate. En måling tar rundt 240 byte med korte tag-navn, målt på samme kø i Edge 4.21.1. Forbi grensen droppes og telles de eldste målingene. Sett den til `0` for ingen grense, og et langt nok avbrudd fyller volumet. [Installasjon](/nb/relay/install/) sier hvordan du setter den.
- **Svarer på to skrivebeskyttede endepunkter** på port 8081, så overvåkingen ser boksen uten innlogging. `/healthz` sier at prosessen er oppe. `/status` gir enhetstall etter tilkoblingstilstand, tagantall, kødybde og innkompilerte protokoller. Den gir også meglertilkoblingen, versjonen, image-digesten og oppdateringsmodusen. Den sier hvilken enhetsfil som kjører og hvilken som ble avvist. De returnerer ingen tagverdier, ingen adresser og ingen config. Begge er uautentiserte. Det finnes ingen brukerdatabase å henge en innlogging på, og ett delt token gir ingen reell beskyttelse. Hold dem bak samme perimeter som boksen.
- **Tar imot ordrer fra en Gateway.** Registrer en Relay i Gateways Fleet management, over API-et eller MCP. Gateway følger den ut fra births og deaths. Den kan sende en rebirth, en omstart, en ny enhetsfil, eller godkjenningen av en oppdatering den holder. En pushet enhetsfil gjelder live uten omstart. En omstart er sin egen kommando. Den dropper Relays meglerøkt og hver enhetsøkt den holder. En boks som går i månedsvis, bør ikke gjøre det for å ta imot en konfigurasjonsendring.

## Hvem som kan kommandere det

Gateway sjekker tillatelser ved API-et sitt, der `fleet.rebirth` dekker en rebirth. `fleet.restart`, `fleet.update` og `fleet.config` dekker en omstart, en oppdateringsgodkjenning og en push, og alle er bare for admin. Kommandoene går så over megleren. Alle som kan publisere til Relays Sparkplug NCMD-emne, kan gjøre nøyaktig det Gateway gjør. Det samme gjelder alle som kan publisere til `hotloop/edge-relay-config/#`.

Lås derfor ned megleren. ACL-en lar bare Gateways egen legitimasjon publisere NCMD og konfigurasjons-topicet. Sett TLS på megleren før du pusher en enhetsfil med passord i. En push publiseres som retained, så alle som kan abonnere på det topicet kan lese hver legitimasjon i filen.

## Utprøvd mot ekte meglere og ekte enheter

Relay er kjørt ende til ende mot en ekte Mosquitto-megler. En måling gikk gjennom hele binærfilen og nådde en vanlig MQTT-abonnent som en riktig verdsatt Sparkplug B NDATA. Flåtekommandoer og konfigurasjonspush er kjørt mot en ekte megler, også en push som var retained før Relay i det hele tatt startet.

Live-påføringen er kjørt mot ekte Modbus TCP- og OPC UA-enheter. Én push legger til en enhet, fjerner en, endrer en annen og lar en fjerde være. Enheten som ikke endret seg ser ingen NDEATH og ingen droppet økt. En endring påført mens megleren er avskåret tømmer hele køen etterpå, selv med målinger som hoper seg opp.

Oppdateringer er også kjørt. Det dekker Quadlet-enhetens tilbakerulling og det valgfrie holdet. En ekte oppdatering ble holdt mens Relay kjørte urørt, og så tatt på godkjenning. På Podman 4.9 setter enheten selv `--sdnotify=healthy`, så en død oppdatering aldri rapporterer suksess.

Denne binærfilen er kjørt på bare metal (2026-11-17). OPC UA-, Modbus-, EtherNet/IP- og S7comm-driverne er den samme koden Gateway kjører.

[Installer HotLoop Relay](/nb/relay/install/) ved siden av maskinene dine, så etterlater neste opplenkebrudd en etterfylt logg og ikke et hull. Kjører du den på et anlegg? [Using HotLoop in a business](/nb/business/) dekker lisensiering og hvordan du når oss.

## Bruk Relay gratis under HotLoop Source License

Relay er under HotLoop Source License Agreement 1.0, som alle HotLoop-produkter. Under HotLoop Source License Agreement 1.0 er det gratis å bruke og har tilgjengelig kildekode. Hver versjon går over til AGPL-3.0 eller nyere fire år etter utgivelsen. Bruk hjemme er gratis, og det samme gjelder skoler, ideelle organisasjoner og offentlige organer for deres egen drift. [Lisenssiden](/nb/license/) har teksten.
