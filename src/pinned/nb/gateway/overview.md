---
title: "PLS-gateway, PLS-historian og MQTT-historian"
description: "Behold hver måling med en PLS- og MQTT-historian i én boks, pluss ISA-18.2-alarmhåndtering og en PLS-gateway med tjueen innebygde drivere."
sidebar:
  label: "Oversikt"
---

:::note[{{hotloop}} er ute]
Fire produkter kommer fra én tag: [IoT](/nb/iot/overview/), [Edge](/nb/edge/overview/), Gateway og [Relay](/nb/relay/overview/), hver med sitt eget image og sitt eget chart. Alle fire bygges for amd64 og arm64 i {{hotloop}}. De tre små bygges også for arm/v7. Gateway beholder `ghcr.io/hotloop-io/hotloop:{{hotloop}}` og chartet `hotloop` fra `https://hotloop.io/hotloop`, og begge hentes uten innlogging. [Installer Gateway](/nb/gateway/install/).

Oppgradering beholder dataene dine, og veien avhenger av hvor du starter. Fra 4.18.11 er det en `helm upgrade`, og agenter kan skrive etterpå, så les de to endringene. Fra 4.17.0 er det en vanlig `helm upgrade`. Hopp over `--reuse-values`, fordi et par standardverdier har flyttet seg. Fra 4.16.0 eller 4.3.1 går du via 4.17.0 først. [Les oppgraderingssiden først](/nb/gateway/upgrading/), så får du vite her det en fastlåst utrulling ellers ville fortalt deg.
:::

En historian, en alarmserver, en regelmotor og en haug med limkode er fire systemer med fire rytmer, og du bruker nettene på å finne ut hvilket som stoppet. HotLoop Gateway erstatter dem med ett chart. Det spør PLS-er og servere i deres egne protokoller og lagrer hver måling med kvaliteten i en historian. Det løfter ISA-18.2-alarmer som varsler en telefon, kjører automasjoner over alt og gir hele anlegget til agenter over MCP. Et anlegg kjører Gateway og databasen, og ingenting annet.

Gateway kan også styre utstyr, så hver verdi på vei til en enhet går gjennom [én skriveport](/nb/gateway/write-gate/). Hver tag er skrivebeskyttet til noen armerer den. En verdi utenfor området avvises i stedet for å bli avkortet. Hvert forsøk revideres før det berører ledningen, avvisninger inkludert.

Det er skrevet i Go fra grunnen, som én statisk binærfil på en distroless base, uten sidecar og uten tolk. Det kjører som en bruker uten root med alle capabilities fjernet, på et skrivebeskyttet rotfilsystem.

## Ha PLS-historikken ved maskinen med industriell historian-programvare

Historikk hører hjemme ved PLS-en, så den industrielle historian-programvaren i Gateway lagrer hver måling med kvaliteten. Du trenger ingen lisensnøkkel og ingen egen server, og kvalitetsflagget forteller deg hvilke verdier du kan stole på. [Installer HotLoop gratis og begynn å registrere](/nb/iot/install/).

## Registrer hvert MQTT-topic og hver alarmhendelse i samme boks

MQTT-historianen lagrer hvert topic. ISA-18.2-alarmhåndtering holder hver hendelse i loggen, så alarmhåndtering slutter å leve i et regneark. Den industrielle alarmhåndteringsprogramvaren som fører loggen er en del av samme boks. [Last ned HotLoop](/nb/iot/install/) og begynn å registrere.

## Start med siden som passer jobben din

Disse sidene gjelder for {{hotloop}} og for hver utgave tilbake til 4.16.0:

- [Installasjon](/nb/gateway/install/) dekker Helm fra det publiserte chartet eller Podman Quadlet på en boks. Den dekker også nøkkelen du må sikkerhetskopiere og de få verdiene du setter før et ekte anlegg ser det.
- [Oppgradering](/nb/gateway/upgrading/) er prosedyren som beholder dataene dine fra 4.17.0, 4.16.0 eller 4.3.1. Den lister hver API-endring et skript vil snuble i.
- [Skriveporten](/nb/gateway/write-gate/) lister hver sjekk mellom en forespørsel og en maskin, i den rekkefølgen koden kjører dem, og hva hver avvisning svarer.
- [Innebygde drivere](/nb/iot/protocols/) lister alle tjueen, og de åtte andre protokollene som kommer inn gjennom gateway-modus.
- [Automasjoner](/nb/iot/automations/) dekker utløsere, betingelser og handlinger. Den forklarer også hvorfor en regel kompileres når du lagrer den og ikke når den utløses klokken 03 om natten.
- [Agenttilgang](/nb/iot/mcp/) er Gateway som MCP-server og -klient, og hvordan én Gateway leser alle lokasjoner.

Nytt i 4.19.4, og ikke i 4.18.11:

- Agenter skriver gjennom samme port som skjermen (MCP er på i alle produkter, og endepunktet har alltid et token).
- En verdi skrevet til en skalert tag havner i registeret slik du mente.
- En CODESYS-runtime leses med navnene i Symbol Configuration.
- En Kafka-hendelsesstrøm kommer med blant historianmålene.
- OPC UA PubSub over UADP abonnerer og publiserer, og `hostNetwork` er en chart-innstilling.

4.19.5 er multi-arch-bygget. 4.19.8 legger til en Logbook-rettelse og tag-velgere som søker i hele anlegget. [Utgivelsesnotatene](/nb/releases/hotloop-4-19-4/) sier hva hver gir deg, og hva den koster.

Nytt i 4.18.11, og ikke i 4.18.10: databasen er PostgreSQL 17 med en oppgradering som kjører seg selv. SNMP og BACnet/IP kommer gjennom én integrasjonsflyt. Du får også kioskinnlogging med utestengning, alarmeskalering og et grensesnitt som installeres på en telefon. [Utgivelsesnotatene](/nb/releases/hotloop-4-18-11/) sier hva hver gir deg, og hva den koster.

Nytt i 4.18.10, og ikke i 4.17.0: produktfamilien med fire produkter og et valg av database. Du får også MQTT, nettverksoppdaging, historianmål og bokser som oppdaterer seg selv. [Utgivelsesnotatene](/nb/releases/hotloop-4-18-10/) sier hva hver gir deg.

Nytt i 4.17.0, og ikke i 4.16.0:

- [Oppskrifter](/nb/iot/recipes/), [Skript](/nb/iot/scripts/), [Blueprints](/nb/iot/blueprints/), [Hjelpere](/nb/iot/helpers/), [Loggbok](/nb/iot/logbook/) og [UniFi Network](/nb/iot/unifi/). [Utgivelsesnotatene](/nb/releases/hotloop-4-17-0/) sier hva hver av dem gir deg.

## Hver måling, alarm og entitet beholder betydningen sin

**Historian.** Gateway bruker TimescaleDB som standard (på PostgreSQL 17 siden 4.18.11), og vanlig PostgreSQL eller en SQLite-fil fungerer også, fordi [databasen er en innstilling](/nb/releases/hotloop-4-18-10/). Historikktabellen er en hypertabell når utvidelsen finnes og naturlig områdepartisjonert når den ikke gjør det, så vanlig PostgreSQL virker i stedet for å feile. Sett et dødbånd per tag. En sensor som flimrer i siste bit skriver ellers en rad hver skanning, og tusen tags lest hvert sekund er rundt 86 millioner rader i døgnet.

**Alarmer.** Gateway følger ISA-18.2, også tilstanden de fleste hjemmelagde systemer glemmer: `rtn-unack`, en alarm som gikk tilbake av seg selv før noen så den. Kvittert og tilbake til normal er to separate akser. Den korte utløsningen klokken 03:00 står fortsatt på lista når morgenskiftet kommer inn, i stedet for å forsvinne usett. Asymmetriske dødbånd og på- og avforsinkelser hindrer en grenseverdi i å flimre lista om til støy ingen leser. Utsettelse stopper på 24 timer, fordi en utsettelse uten slutt er en undertrykkelse ingen har skrevet ned.

**Kvalitet.** Hver måling bærer god, usikker eller dårlig, og dårlig betyr at verdien er ukjent, aldri null. Alarmer beholder tilstanden sin på en dårlig måling i stedet for å vurdere den, så et dødt instrument vises som et dødt instrument og ikke som en prosessforstyrrelse. Trender og rapporter aggregerer bare gode målinger og teller det de lot være. En periode uten noen god måling får ingen verdi i det hele tatt. Null er en måling (en stengt ventil, en strøm av ingenting), og ingen tok denne.

**Entiteter.** Du jobber med innløpspumpen, ikke register 40001. Hver tag får en entitet uten ekstra innsats. En motor, en ventil eller en PID-sløyfe er én entitet bygget av taggene den egentlig består av, og alt henger på ett ISA-95-anleggstre. Regler, skjermer og agenter leses som anlegget og ikke som et registerkart. En motor går når gå-kontakten sier det, aldri fordi vi sa at den skulle starte.

**Varsling.** Gateway varsler gjennom ntfy, Gotify, Discord, webhook og e-post. Trykk Kvitter på telefonen, så er alarmen kvittert i Gateway, gjennom en lenke som er signert, utløper og bare virker én gang. Discord-boten er testet mot en stand-in som håndhever Discords dokumenterte protokoll.

## Kjør anlegget fra skjermer som forteller sannheten

**Board** er skjermen som blir stående på en vegg. Festede tags er målere med alarmgrensene tegnet der de faktisk ligger på buen, og det siste minuttet av historikken under. Oppsettet lagres sammen med anlegget og ikke i en nettleser, så panel-PC-en på gulvet og laptopen på kontoret viser samme tavle.

**Entiteter** er anlegget slik folk snakker om det, hver ting under sin plass i treet. Kvalitet tegnes før verdien. En dårlig måling viser siste gode verdi grånet og skravert, så ingenting du ikke kan tro på ser ut som noe du kan. En operatør som stoler på et utdatert tall er slik en tank renner over. **Anlegg** er tredigeringsverktøyet.

**Oversikt, Enheter, Tags, Trender, Alarmer, Automasjoner og Protokoller** er arbeidsskjermbildene. 4.17.0 legger til fire: **Loggbok** er tidslinjen, **Skript** kjører navngitte sekvenser med et skjema for feltene deres, **Settpunktoppskrifter** bruker et sett med settpunkter og viser nøyaktig hva som gikk ut (en verdi som ikke ble lest tilbake vises gul, aldri grønn), og **Regel-blueprints** gjør en regel med blanke felt om til en ekte regel, med **Sjekk først** som viser hva den ville gjort før den finnes. Siden 4.18.10 lister **Enheter** også det oppdagingen fant, skrivebeskyttet til en administrator godtar det. **Lokasjoner** leser på tvers av anlegg, og en lokasjon som ikke svarer vises som utilgjengelig, med årsak, og holdes utenfor sammendraget. Å telle et anlegg du ikke når som null alarmer er slik et hovedkontor bestemmer at alt er bra den verste natta i året.

**Innstillinger** viser hva Gateway faktisk kjører med: hver innstilling, effektiv verdi og om den kom fra databasen, en miljøvariabel eller standarden. Når det gjør noe du ikke forventet, finner du her ut hvorfor. Sikkerhetsbryterne er skrivebeskyttet der, fordi hovedkontrollen over om denne prosessen kan styre utstyr ligger utenfor nettleserøkten som sender skrivingene.

## Start smått og voks til Gateway uten å gjøre noe om

HotLoop er én kodebase levert som fire produkter, alle utgitt sammen fra én tag: IoT, Edge, Gateway og Relay. Gateway er toppen av rekka. Det har alt i IoT og Edge, pluss flåtestyring, oppsummering på tvers av anlegg og planlagte rapporter. Funksjoner skiller produktene, men protokoller gjør aldri det. Hvert produkt snakker alle protokollene vi har, så ingen kjøper seg opp et nivå for å lese PLS-en på benken sin. Installer Gateway, og ett chart erstatter historianen, alarmserveren, regelmotoren og limkoden. [Produktoversikten](/nb/products/) sier hva hvert av dem har.

Alle fire kan installeres i dag, alle i {{hotloop}}. Relay har sitt eget image og chart, rundt 20 MB mot Gateways 70, uten database og uten grensesnitt. Gateways Flåtestyring følger og styrer hver registrerte Relay over API-et og MCP (`/api/fleet`).

Bruker du det på et anlegg? [Bruke HotLoop i en bedrift](/nb/business/) forklarer lisensiering og hvordan du når oss.

## Se hva hver utgivelse ga deg

Hver utgivelse har sine egne notater, og notatene samler detaljene på ett sted.

- [4.25.0](/nb/releases/hotloop-4-25-0/): et Ignition Perspective-prosjekt kommer over som Glass som kjører linja, sikkerhetsnivåer avgjør hvem som kan få hvilket utstyr til å skrive, OPC UA-serveren tar imot skrivinger gjennom Safe writes, en sikkerhetskopi gjenopprettes på en Gateway i drift, og OPC UA PubSub-nøkler roterer av seg selv. Dette bygget er bare amd64, og 4.25.1 er det lille steget som bygger arm-imagene.
- [4.24.6](/nb/releases/hotloop-4-24-6/): hver funksjon har ett navn i menyen, skjermene og hjelpeteksten, på alle fjorten språk. Denne utgaven er bare for amd64, og 4.24.7 er det ene lille steget som bygger arm-avbildningene.
- [4.24.0](/nb/releases/hotloop-4-24-0/): skjermer er P&ID-er, med tanker, pumper og ventiler forbundet med rør som legger ruten sin selv i rette vinkler, fører et medium og legger seg om når et symbol flyttes; en CODESYS-PLS-s egne alarmer vises i alarmlisten og en kvittering går tilbake til PLS-en; en skriptkjøring tar alltid slutt, og datavolumet til en maskin kan alltid leses. Denne builden er bare amd64, og neste versjon er det ene lille hoppet som bygger arm-avbildningene.
- [4.23.6](/nb/releases/hotloop-4-23-6/): UniFi Protect, Access og PDU-uttak, en Shelly-enhet, sikkerhet og metadata for OPC UA PubSub, en taus Modbus-enhet som leser dårlig på hvert punkt, og de ferdige funksjonene på fra første oppstart, med alarmkanalene og edge-publisereren som venter på et mål under Innstillinger. Den har også endringene fra 4.23.4 og 4.23.5, fordi ingen av dem ble publisert. Denne builden er bare amd64, og neste versjon er det ene lille hoppet som bygger arm-avbildningene.
- [4.23.3](/nb/releases/hotloop-4-23-3/): hvilket som helst symbol på hvilken som helst skjerm kan vises og males av en regel på en tag, og en WebVisu-skjerm beholder skjulingen og alarmfargene sine når den kommer over. Denne builden er bare amd64.
- [4.23.2](/nb/releases/hotloop-4-23-2/): en CODESYS-visualisering importeres som en skjerm, maskinen rapporterer sin egen helse til EmberNET-dashbordet bak en pålogging som kan lese og ingenting annet, og en energimåler kan ha en effektavgift. Denne builden er bare amd64, og neste versjon er det ene lille hoppet som bygger arm-avbildningene.
- [4.23.1](/nb/releases/hotloop-4-23-1/): værstasjoner og energimålere, nettgrensesnittet på tretten språk til, dashbord som eksporteres til en fil og importeres i en annen installasjon, og de første kommandoene til en UniFi-konsoll. 4.23.0 ble tagget og aldri publisert, så denne utgivelsen har med det notatene lister opp. Dette bygget er bare amd64.
- [4.22.1](/nb/releases/hotloop-4-22-1/): multiarkitektur-bygget av 4.22.0, uten endring i produktet.
- [4.22.0](/nb/releases/hotloop-4-22-0/): en panelside fyller skjermen kant til kant i alle størrelser, Alarmer-skjermbildet importerer en CODESYS Export Alarms-fil, og OPC UA PubSub-enheter på samme adresse og port deler én socket. Dette bygget er bare amd64, og 4.22.1 er det lille trinnet som bygger arm-imagene.
- [4.21.1](/nb/releases/hotloop-4-21-1/): multiarkitektur-bygget av 4.21.0, uten endring i produktet.
- [4.21.0](/nb/releases/hotloop-4-21-0/): en klient kan logge inn på OPC UA-serveren med et X.509-sertifikat en administrator har knyttet til en bruker (av til `HOTLOOP_OPCUA_SERVER_ALLOW_X509=true`), OPC UA-passord på 65 til 72 byte logger inn, og de utgåtte sikkerhetspolicyene `Basic128Rsa15` og `Basic256` er av som standard, også ved oppgraderinger (`HOTLOOP_OPCUA_SERVER_ALLOW_DEPRECATED_POLICIES=true` henter dem tilbake for en gammel klient). CODESYS-alarmimporten leser en Outside range-alarm som en lo og en hi. Én migrering, 0027, som bare legger til en tabell.
- [4.20.2](/nb/releases/hotloop-4-20-2/): en EtherNet/IP-enhet med to eller flere tags i en batch krasjer ikke lenger pollingen sin, og `version` skriver ut versjonen uten konfigurasjon. Den første kjerneutgivelsen under EmberNET Source License 1.0.
- [4.20.1](/nb/releases/hotloop-4-20-1/): multiarkitektur-bygget av 4.20.0, uten endring i produktet.
- [4.20.0](/nb/releases/hotloop-4-20-0/): det nye nettgrensesnittet er siden på `/` og det gamle er borte, med de samme skjermbildene og kontrollene, HotLoops farger, skjermbildene gruppert i Drift, Anlegg, Bygg og System, og en linje med fem på telefon. MCP kan endre alt det kan lese: 128 verktøy, sekstifire som endrer konfigurasjon og trettisju for administratorens egne funksjoner, hvert en rute i API-et kjørt gjennom sin egen handler med den rutas tillatelse, en obligatorisk begrunnelse og agenten i revisjonslinja, bak `allowMcpWrites`. Dette bygget er bare amd64, og neste utgivelse bygger arm-imagene.
- [4.19.11](/nb/releases/hotloop-4-19-11/): dashbordkortene for settpunkt og symbolside, en skriving til et CODESYS- eller OPC UA-tag som leses tilbake fra PLS-en, en CODESYS-enhet som leses én gang i sekundet, alarmer importert fra et CODESYS-prosjekt, UniFi-skjermbildene som tegner et spor før tallet ved siden av, og et Kafka- eller Redpanda-mål som sier hvorfor en broker avviser skriving. Dette bygget er bare amd64, og neste utgivelse er det lille trinnet som bygger arm-imagene.
- [4.19.10](/nb/releases/hotloop-4-19-10/): multiarkitektur-bygget av 4.19.8, uten endring i produktet. Det finnes ingen 4.19.9.
- [4.19.8](/nb/releases/hotloop-4-19-8/): Eldre oppføringer-knappen i Loggboken beholder siden sin, og hver tag-velger søker i hele anlegget. Den har også med endringene fra 4.19.6 og 4.19.7, fordi ingen av dem ble publisert.
- [4.19.5](/nb/releases/hotloop-4-19-5/): multiarkitektur-bygget av 4.19.4, uten noe annet.
- [4.19.4](/nb/releases/hotloop-4-19-4/): agentskriving og et token på hvert MCP-endepunkt, skalert skriving som lander riktig, CODESYS etter symbolnavn, en Kafka-hendelsestrøm, OPC UA PubSub over UADP og `hostNetwork`. Det finnes ingen 4.19.0 til 4.19.3, og notatene sier hvorfor.
- [4.18.11](/nb/releases/hotloop-4-18-11/): PostgreSQL 17 med en oppgradering som kjører seg selv (les denne før du oppgraderer et anlegg i drift), SNMP og BACnet/IP gjennom én integrasjonsflyt, kioskinnlogging med utestengning, alarmeskalering og et grensesnitt som kan installeres på en telefon.
- [4.18.10](/nb/releases/hotloop-4-18-10/): produktlinjen med fire produkter, valg av database, MQTT og nettverksoppdaging, historian-mål og bokser som oppdaterer seg selv. Det finnes ingen 4.18.0 til 4.18.9, og notatene sier hvorfor.
- [4.17.0](/nb/releases/hotloop-4-17-0/): oppskrifter, skript, blueprints, hjelpere, loggboken og UniFi Network, skrivebeskyttet.

## Bruk Gateway gratis under HotLoop Source License

HotLoop Gateway er under HotLoop Source License Agreement 1.0, som alle HotLoop-produkter. Under HotLoop Source License Agreement 1.0 er det gratis å bruke og har tilgjengelig kildekode. Hver versjon går over til AGPL-3.0 eller nyere fire år etter utgivelsen. Bruk hjemme er gratis, og det samme gjelder skoler, ideelle organisasjoner og offentlige organer for deres egen drift. Det finnes ingen lisensnøkler, og ingenting låses opp mens det kjører. [Lisenssiden](/nb/license/) har teksten, og [Bruke HotLoop i en bedrift](/nb/business/) dekker begge måtene å kjøre det på jobb.
