---
title: "Veiledede integrasjoner"
description: "Pek HotLoop mot en enhet du kjenner adressen til, se hva som faktisk er der, og behold punktene du vil ha. SNMP, BACnet/IP og OPC UA, skrivebeskyttet."
---

Du kjenner en enhets adresse og vil ha avlesningene på en Glass-skjerm i ettermiddag. En integrasjon får dem dit. Du peker HotLoop mot enheten, svarer på noen spørsmål og ser hva som finnes på den. Så beholder du punktene du vil ha, og integrasjonen lager enheten og taggene. Entities følger av taggene slik de gjør for hver tag. De nye punktene ligger på entity-API-et, i automatiseringer og på Glass-skjermer et minutt senere.

Det er tre måter en enhet kommer inn i HotLoop på, og de er ment å fungere side om side:

| <span class="sr-only">Detaljer</span> | Hvem som starter den | Hva den trenger |
|---|---|---|
| [MQTT-oppdagelse](/nb/iot/mqtt-discovery/) | Enheten, ved å melde seg på en broker | En publisher som snakker ett av formatene |
| [Nettverksoppdagelse](/nb/iot/network-discovery/) | Nettverket, ved å bli lyttet til | Ingenting fra enheten; den forteller deg hva den hørte og hvordan HotLoop kunne snakke med den |
| **Integrasjoner** (denne siden) | Du, med en adresse | En enhet som svarer på sin egen protokoll |

En integrasjon skriver aldri til enheten mens den settes opp. Ingenting den lager, er armert. Et punkt som ble funnet, er et punkt ingen ennå har bestemt kan styres. Hver tag et oppsett lager, er derfor skrivebeskyttet til noen armerer den. Du armerer tagger én og én i tagredigereren, som for en tag fra en hvilken som helst annen kilde. Når et menneske har armert en, skrives den gjennom Safe writes som enhver tag.

## Fire integrasjoner følger med, hver bevist mot en ekte server

| Integrasjon | Protokoll | Verifisert mot |
|---|---|---|
| OPC UA-server (`opcua`) | [OPC UA](/nb/iot/protocols/#opc-ua) | En ekte OPC UA-server |
| SNMP-enhet (`snmp`) | [SNMP](/nb/iot/protocols/#snmp) | En ekte SNMP-agent, v1, v2c og v3 |
| BACnet/IP-enhet (`bacnet`) | [BACnet/IP](/nb/iot/protocols/#bacnetip) | En uavhengig BACnet-stack |
| CODESYS PLS (`codesys`) | [CODESYS](/nb/iot/protocols/#codesys) | CODESYS Control for Linux SL 4.22.0.0, med to ekte PLS-programmer, ett av dem mye større |

Flere legges til på dette rammeverket etter hvert som de kan bevises mot en ekte server.

## Send HotLoops avlesninger ut i stedet for å hente en enhet inn

En integrasjon henter en enhet inn. For å sende HotLoops avlesninger og hendelser ut til en Kafka-megler, se [Kafka API-hendelsesstrømmen](/nb/iot/historian-targets/#kafka-api-hendelsesstrøm) under historian-mål. Den dekker Apache Kafka og Redpanda med TLS, SASL, klientsertifikater, Kerberos og OAuth. Den legger til et skjemaregister hvis du kjører ett, med avlesninger på ett emne og systemloggen på et annet.

For å sende dem som OPC UA PubSub (UADP over UDP), eller for å lese en utgivers, se [OPC UA PubSub](/nb/iot/protocols/#opc-ua-pubsub-uadp). Å lese en er en enhet med protokollen `opcua-pubsub`. Den har ingen oppsettsflyt, fordi et datagram bærer feltposisjoner og ingen navn.

## SNMP

Bruk den til en svitsj, en UPS, en PDU, en strømmåler eller alt som kjører en SNMP-agent. Spørsmålene følger versjonen, og det finnes ingen standard community:

* Versjon 2c spør om en community.
* Versjon 3 spør om en bruker og bare passordfrasene sikkerhetsnivået trenger.

Proben går gjennom system-gruppen, grensesnitttabellene, vertsressursene, belastningstabellen og en SNMP-agents extend-utdata. Det er objektene HotLoop kan navngi. Proben viser hvert med det agenten sa at det holder akkurat nå. Den **foreslår** dem en person som peker mot en ny enhet, vil ha:

* Enhetens navn, plassering og oppetid, vist i sekunder og ikke agentens hundredeler.
* Hvert grensesnitts driftstilstand og feiltellinger.
* Hvert grensesnitts bytetellere, de 64-biters der agenten har dem.
* Belastningsgjennomsnittene.
* Eventuelle extend-rader.

Probens merknader sier hvor mange av de foreslåtte punktene som er tellere, fordi en teller i et diagram trenger en rate.

Alt annet agenten har, er fortsatt lesbart. Sett det opp for hånd som en tag med OID-en som adresse. [SNMP-driveren](/nb/iot/protocols/#snmp) dekker hva en tag blir og hva et manglende objekt gjør. Den sier også hvorfor en feil v2c-community ser ut som en død enhet.

Oppsettet leser bare. En tag du armerer, skrives med en SNMP SET, gjennom Safe writes: se [SNMP-driveren](/nb/iot/protocols/#snmp).

## BACnet/IP

Bruk den til en bygningsautomasjonsstyring, en måler, en termostat eller alt på IP-nettverket som snakker BACnet. Spørsmålene er:

* Enhetens adresse.
* Enhetsinstansen, hvis du kjenner den. HotLoop avviser da en annen enhet som svarer på den adressen.
* Hvilket nettverkskort det skal sendes fra, hvis maskinen har to.

Proben spør enheten hvem den er og leser objektlisten. Så leser den:

* Hvert analog-, binær- og flertilstandsobjekt den finner.
* Heltalls-, store analog-, akkumulator- og tegnstrengverdiene.

For hvert leser den navn, beskrivelse, enheter, nåverdi og statusflagg. Den viser hvert med det den leste akkurat nå, og foreslår de første hundre. Enheter kommer over som en etikett og, der de betyr en, en enhetsklasse. En `degrees-celsius`-inngang er derfor en `°C`-temperatur.

Probens merknader sier hvor mange objekter som melder feil og hvor mange som er ute av drift. Et objekt med feil leses som dårlig til enheten fjerner den. Et objekt ute av drift leses som usikkert, fordi verdien er det som ble skrevet til det. Et flertilstandsobjekts beskrivelse lister tilstandene, og eksempelet viser tilstanden i tillegg til tallet.

Oppsettet leser bare. En tag du armerer, skrives med WriteProperty, gjennom Safe writes, med prioriteten adressen nevner. HotLoop når ikke en enhet bak en BACnet-ruter. Se [BACnet/IP-driveren](/nb/iot/protocols/#bacnetip) for hva som er og ikke er dekket.

## CODESYS

Bruk den til en PLS som kjører en CODESYS Control-runtime. Spørsmålene er OPC UA-spørsmålene. De er adressen, sikkerheten, og et brukernavn og passord hvis PLS-ens brukeradministrasjon er på. Tre til er valgfrie:

* Delen av applikasjonen som skal listes.
* PLS- og applikasjonsnavnene.
* Hvor mange elementer av en matrise som skal listes.

Proben kobler til runtimens OPC UA-server og finner PLS-en og applikasjonen. Den lister variablene applikasjonen eksporterer (Symbol Configuration) med navnene programmereren skrev. Hver kommer med typen sin og om den kan skrives. Den foreslår applikasjonens egne variabler og ikke elementene i bufferne. Merknadene sier hvor mange matriser den listet delvis. En PLS uten noe eksportert får vite hvordan man eksporterer noe.

En CODESYS-enhet leses én gang i sekundet. Så ofte ber driveren runtimens OPC UA-server om å se på hver variabel. En skjerm ligger derfor omtrent et sekund bak PLS-en og ikke mer. Runtimens egen standard er fem sekunder, og det er tregt for en skjerm. En pumpe starter, og siden sier det fem sekunder senere. Endre enhetens pollingintervall, eller dens `samplingIntervalMs`, for å be om mer. Gulvet hver enhet holdes til og serverens OperationLimits gjelder fortsatt.

Legg til `"dashboard": true` i oppsettsforespørselen, så får punktene du beholder også en Glass-skjerm. Den er oppkalt etter enheten og har:

* En overskrift.
* En trend av tallene som beveger seg.
* Enhetens alarmer.
* Et verdikort for hvert punkt, under en overskrift for variabellisten. Det er en første skjerm laget av programmet slik det er, og den redigeres som enhver Glass-skjerm. Ingenting på den styrer noe, og hver tag er fortsatt skrivebeskyttet til den armeres.

En PLS med en runtime som starter på nytt eller et nytt program som lastes ned, fanges opp igjen av seg selv. Se [CODESYS-driveren](/nb/iot/protocols/#codesys).

## Tre kall tar deg fra en adresse til en enhet med tagger

De to første kallene lagrer ingenting.

1. **Ask.** `GET /api/integrations` lister hver integrasjon og spørsmålene. Hvert spørsmål har en type (`text`, `number`, `bool`, `choice` eller `secret`), en standardverdi, og om det er påkrevd. Når det bare betyr noe etter et annet svar, har det `showWhen`. En skjerm tegnes ut fra det og ingenting annet, og det er derfor en ny integrasjon ikke trenger noen ny skjerm.
2. **Look.** `POST /api/integrations/{id}/probe` tar svarene og sjekker dem. Den kobler til den ekte enheten med integrasjonens egen driver og rapporterer hva den er og hva den har. Rapporten har et foreslått navn, hva enheten sier om seg selv, og merknader verdt å lese. Den har også hvert funnet punkt som en tag-formet post med en `sample` av det den leste. Du kan sammenligne den med tallet på maskinens eget display.
3. **Keep.** `POST /api/integrations/{id}/setup` tar de samme svarene og navnene på punktene som skal beholdes.
   * Ingen navngitt beholder de som er merket `suggested`.
   * Den lager enheten og taggene og laster kjøretiden på nytt, så enheten er aktivert og poller.
   * En integrasjon som kan legge ut en første Glass-skjerm (CODESYS), gjør det når forespørselen har `"dashboard": true`. Den svarer da med Glass-skjermens id.

Oppsettet ser på enheten på nytt i stedet for å stole på proben. En klients idé om hva den fant for et minutt siden, er en påstand. Punktene sjekkes mot enheten slik den er når enheten lages. Et navn som ikke finnes på den, er en `400`, ikke et punkt som hoppes over, fordi noen ba om det ved navn.

Et oppsett som feiler halvveis, med enheten lagret og taggene ikke, fjerner enheten det nettopp lagde. En enhet som allerede finnes, avvises med en `400` og overskrives aldri. For å legge til punkter på en enhet du har, bruk Browse og Import.

## Svar sjekkes før noe prøves

Rammeverket sjekker hvert svar mot spørsmålet sitt før en integrasjon ser det, og det rapporterer alle problemer samtidig. Et skjema rettes én gang, ikke én gang per feil:

* Et påkrevd spørsmål som er tomt, er «X is required».
* Et tall må være et helt tall innenfor spørsmålets område.
* Et valg må være ett av valgene.
* En bool må være en bool.
* Et svar på et spørsmål integrasjonen ikke stiller, avvises, ikke ignoreres. Et feilstavet `pasword` som forsvinner uten et ord, er en enhet som ikke får logget inn uten antydning om hvorfor.
* En secret kan ikke være plassholderen `[redacted]` som API-et viser i stedet for en lagret en. Å sende den tilbake ville lagret plassholderen som passordet.
* Et spørsmål som ikke vises (`showWhen`), ignoreres og er ikke påkrevd.

Legitimasjon holdes slik en enhets legitimasjon holdes. Den forsegles i hvile når HotLoop har en forseglingsnøkkel, og skjules fra hvert API-svar og hver feil. En probe lagrer aldri det den fikk.

## En enhet som ikke svarer, får driverens egen melding

Svaret er en `502` med det som gikk galt, og det lyder «could not reach the device: ...» når ingenting koblet til, og «connected, but could not list its points: ...» når det gjorde det og så ikke svarte. Det er enhetens svar å lese, ikke en feil i HotLoop og ikke en dårlig forespørsel. En lukket port, en feil community eller en brannmur ender alle her, og meldingen er driverens egen.

## Hvem som kan probe og sette opp

Hvert produkt bærer to tillatelser:

* `devices.write` for probe og oppsett, som rekker over nettverket fra HotLoop-boksen. Å lagre en enhet trenger den også.
* `devices.read` for listing.

Rutene står i [HTTP API-et](/nb/iot/api/#integrasjoner).

## Legg til en integrasjon for en protokoll du kan bevise mot en ekte server

En integrasjon er en Go-type med tre metoder og et `Register`-kall i sin `init`:

* `Info()` sier hva den er: id, navn, driverens protokoll, hvordan man ber om adressen, og spørsmålene.
* `Configure()` gjør sjekkede svar om til en adresse og driverens egen konfigurasjonsblokk. Den avviser det et spørsmål ikke kan uttrykke.
* `Discover()` når den ekte enheten og melder hva som er på den.

Ved oppstart avviser rammeverket en integrasjon som ikke kan være en katalogoppføring. Dette er tilfellene:

* En duplikat-id.
* En protokoll modellen ikke deklarerer.
* Et spørsmål uten etikett.
* Et valg uten valg.
* En standardverdi som ikke er et gyldig svar.
* Et `showWhen` som nevner et spørsmål som ikke finnes.

En test holder også hver integrasjon til en protokoll med en driver kompilert inn.

Der det ikke finnes en ekte server å kjøre, finnes ingen integrasjon. [Veikartet](/nb/roadmap/) sier hvilke som venter på maskinvare.
