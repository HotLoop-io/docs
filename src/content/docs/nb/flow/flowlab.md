---
title: "FlowLab: testbenker"
description: "Kjør en fane som diagram for testbenker og dataloggere: noder med løkker, feilledning, serieport, panel og feilsøker."
---

Bygg en testbenk eller en datalogger ved å tegne den, og se hver verdi bevege seg på ledningen. FlowLab er delen av Flow for den jobben. Enheten er diagrammet, den andre måten Flow kjører en fane på. I en flyt går en melding gjennom en node, og en hvilken som helst inngang vekker den. I et diagram kjører hver node én gang per kjøring, når hver inngang som har en ledning, holder en verdi. To noder uten ledning mellom seg kjører samtidig. Slik bygger du en testbenk eller en datalogger: du leser en enhet, tolker den, avgjør om den er stabil, viser den og skriver den ned.

Flyter påvirkes ikke av noe av dette. En fane med `ew_diagram` holdes utenfor meldingskjøretiden, og alle andre faner kjører nøyaktig som før.

Hva det betyr for deg: du tegner logikken én gang, trykker Kjør og ser verdiene bevege seg på ledningene. Alle som har paneladressen kan se den samme kjøringen på en telefon.

## Filen

Et diagram er en fane med et `ew_diagram`-objekt. Nodene er vanlige oppføringer i flytfilen. `wires` navngir noden en ledning går til, som alltid. `ew_in` på kildenoden sier hvilken inngang på målet hver ledning lander på, i samme form:

```json
{ "id": "a", "type": "dia-const", "z": "d", "value": "1", "x": 100, "y": 80,
  "ew_in": [["a"], []], "wires": [["sum"], []] }
```

Filen lastes og lagres byte for byte med disse nøklene i seg. Innstillinger for fanen:

| Nøkkel | Hva den gjør |
|---|---|
| `autostart` | `true` starter kjøringen når Flow starter og etter hver distribusjon, uten at noen nettleser er åpen. |
| `role` | `"body"` for et diagram som en løkke kjører. En kropp kjøres ikke av seg selv. |

Hver node har også en valgfri inngang `after` og en utgang `done`. Koble `done` på én node til `after` på en annen, så venter den andre på den første, uten noe imellom. Rekkefølgen er en ledning du kan se og sammenligne med diff.

## Kjøring

Et diagram kjører ut fra det som er rullet ut, så åpne en diagramfane i redigeringsvinduet og trykk Run. Linjen over lerretet har:

- **Highlight execution**: hver node venter et øyeblikk før den kjører, slik at du kan følge den. Ledningen en verdi krysset, lyser opp og slår seg av etter ti minutter.
- **Pause, Resume, Step into, Step over, Step out**: steg går node for node, mens Over kjører hele kroppen til en løkke og Into stopper ved den første noden i den.
- **Break on selected**: et brytepunkt på den valgte noden. Dobbeltklikk en ledning for å sondere den (den beholder de siste 100 verdiene) eller for å stoppe når en verdi kommer. En sonde endrer aldri en kjøring.
- **Åpne panel**: operatørens side.

Hold pekeren over en ledning etter en kjøring for å se den siste verdien den bar. Problemknappen viser alle grunner til at et diagram ikke kan kjøres, hver med node og inngang.

| Kall | Hva det gjør |
|---|---|
| `GET /diagrams`, `GET /diagrams/{id}` | Det som er distribuert, panelet og den siste verdien på hver ledning. |
| `GET /diagrams/{id}/trace` | Hva den siste kjøringen gjorde, i rekkefølge: hver node som startet eller ble ferdig og hver verdi som gikk over en ledning, med millisekundene inn i kjøringen. Et diagram som ikke er kjørt siden det ble distribuert, svarer 404. |
| `POST /diagrams/{id}/run`, `/stop`, `/debug` | Trenger `diagram.run`. Hver av dem står i revisjonsloggen med hvem som gjorde det. |
| `POST /diagrams/{id}/sub` | Send `{flows, nodes, name}` og få flytfilen tilbake med disse nodene gjort om til et underdiagram. Leser og regner bare; ingenting lagres eller distribueres. |
| `PUT /diagrams/{id}/controls/{node}` | Setter en kontroll. Sjekkes mot sin type, sitt område og sine valg. |
| `PUT /diagrams/{id}/breakpoints`, `/probes` | Nøklene er en node-id, `wire:<wire key>` eller `diagram:<tab>`. |

Hendelser for en kjøring bruker redigeringsvinduets socket, som `diagram/<id>/node`, `token`, `run`, `paused` og `values`.

## Noder

| Node | Hva den gjør |
|---|---|
| `dia-const`, `dia-math`, `dia-compare`, `dia-logic` | Verdier og aritmetikk. Matte virker element for element på arrayer. |
| `dia-wait` | Venter, og sender så inngangen videre. |
| `dia-bundle`, `dia-field`, `dia-array` | Poster og arrayer. |
| `dia-while`, `dia-for` | Løkker. Kroppen er et eget diagram, navngitt av fanen sin. Verdier som føres videre starter fra en ledning eller fra Start values og kommer ut slik de var i siste runde. En for-løkke tar et antall eller et array. En while-løkke kjører minst én gang. |
| `dia-case` | Case-struktur. Verdien på `selector` velger én kropp som kjøres, og bare den kroppen kjøres. En boolsk verdi velger `true` eller `false`, et tall velger caset med den verdien uansett hvordan det er skrevet, og en streng eller en enum velger caset med det navnet. Casene er et JSON-objekt fra casenavn til diagram, og en verdi ingen case navngir, kjører standardcaset. Uten standard legger noden en feil på feilledningen sin, og distribusjonen advarer om at det ikke finnes noen standard (en boolsk verdi med begge case er unntatt). Hver kropp må sende ut hvert resultat under samme navn, og en kropp som ikke gjør det, er et problem ved distribusjon. Utgangen `case` sier hvilket case som ble kjørt. |
| `dia-body-in`, `dia-body-out` | De to endene av en kropp. `iter` er rundenummeret. `stop` avslutter en while-løkke. Navnet på en verdi som føres videre sender den rundt. |
| `dia-serial-open`, `dia-serial-read`, `dia-serial-write` | En serieport. Lesinger slutter ved en terminator eller et antall byte. |
| `dia-instr-open`, `dia-instr-query`, `dia-scpi-parse` | Et testinstrument med adresse. Se Instrumenter lenger ned. |
| `dia-parse-reading`, `dia-stable` | Henter et tall og en enhet ut av en linje, og sier om de siste avlesingene stemmer overens. |
| `dia-log-text` | Legger til en post som en rad i en tekstfil, med en tidskolonne. |
| `dia-daq-read` | Leser samples fra en datainnsamlingsoppgave på NI-maskinvare, gjennom NIs gRPC Device Server. Se Datainnsamling lenger ned. |
| `dia-mqtt-out` | Publiserer verdien sin gjennom en MQTT-server som flytfilen konfigurerer, samme tilkobling som MQTT-nodene bruker. Merk den som varig, så skrives en melding megleren går glipp av til disk og sendes i rekkefølge når megleren er tilbake, selv etter en omstart. |
| `dia-postgres-out` | Skriver en post som én rad i en tabell i PostgreSQL eller TimescaleDB, gjennom serveren flytfilen konfigurerer, samme tilkobling som postgres-noden bruker. Merk den som varig, så beholdes en rad databasen går glipp av på disk og skrives i rekkefølge når den er tilbake. Se En database som går ned lenger ned. |
| `dia-log-tdms` | Legger til en post i en TDMS-fil, én kanal per felt. Se lenger ned. |
| `dia-control`, `dia-indicator`, `dia-chart` | Panelet. |
| `dia-stats` | Gjennomsnitt, RMS, minste, største og standardavvik for et array. Standardavviket deler på n minus én, så det trenger to avlesinger. |
| `dia-integral` | Arealet under et array etter trapesregelen, som ett tall eller som løpende areal ved hvert sample. |
| `dia-derivative` | Stigningen ved hvert sample i et array. |
| `dia-filter` | Et Butterworth-filter av typen lavpass, høypass, båndpass eller båndstopp av orden 1 til 10 med en knekkfrekvens i hertz. |

### Filtre

Filter-noden er et Butterworth-filter: flatt der det slipper gjennom, uten rippel, og 3 dB ned ved knekkfrekvensen. Designet starter fra det analoge filteret og den bilineære transformasjonen. Knekkfrekvensen forhåndsforvrenges, så 3 dB-punktet havner på frekvensen du skrev. Den kjører som en kjede av andreordens seksjoner, så en høy orden forblir nøyaktig. Et båndpass eller båndstopp av orden n har 2n poler. Knekkfrekvensen ligger over null og under halve samplingsfrekvensen. Et design som ikke kan bygges, står i problemlisten før kjøringen. Samplingsfrekvensen er en egenskap, eller en inngang som går foran den. Filteret beholder minnet sitt fra kall til kall inne i en kjøring. En tabell som en løkke deler i biter, kommer derfor ut som om den var filtrert i ett. Hver ny kjøring starter fra ro.

Det er ikke et lineærfasefilter, så det forsinker ulike frekvenser ulikt. Det har ingen nullfasemodus som filtrerer fremover og bakover. Velg et annet filter der timingen mellom to signaler må stemme. Integral og derivert tar tiden mellom samples fra en `dt`-inngang i sekunder eller en `rate`-inngang i hertz. Egenskapen Samples per second er den tredje kilden.

### Logg til TDMS

`dia-log-tdms` skriver målingene en testbenk tar, til en TDMS-fil, et format som verktøy for datainnsamling og analyse åpner. Koble en post til `row`. Hvert felt i posten er en kanal i én gruppe. En post med `pressure`, `ok` og `operator` gir tre kanaler. Et tall lagres som 64-bits flyttall, sant eller usant som en bool, og alt annet som tekst. Et felt som holder en liste med tall, legger til hele listen, så en blokk med samples går inn. Innstillinger:

| Innstilling | Betydning |
|---|---|
| `path` | Filen. En fil som allerede finnes, fylles på, så én kjøring etter en annen bygger én fil. |
| `group` | Gruppen kanalene havner i. |
| `columns` | Feltene som skal logges, i rekkefølge. Tom logger alle felt, med navn. |
| `properties` | Et JSON-objekt med egenskaper for filen, for eksempel `{"title": "bench 4", "station": 4}`, skrevet når kjøringen starter. |
| `sync` | På som standard: hver rad når disken før noden er ferdig. |

Hver rad er ett segment, skrevet i ett stykke. Går strømmen midt i en, viser filen hvor den ble kuttet. En leser returnerer hver rad før den, og neste kjøring reparerer slutten av filen og fortsetter. Typen til et felt settes av den første raden i en kjøring. En senere rad som ikke passer, som tekst i en tallkolonne, går til feilledningen som en dårlig inngang. Filen blir som den var. Et manglende tall skrives som not-a-number.

For å åpne filen bruker du en hvilken som helst TDMS-leser. Biblioteket støtter kanalegenskaper som `unit_string` og bølgeformegenskapene `wf_start_time`, `wf_increment` og `wf_samples`. Noden lar dem stå usatt.

Leseren godtar:

- little endian- og big endian-segmenter
- sammenflettede og sammenhengende data
- metadata som er utelatt fra et segment når de ikke er endret, og en ny objektliste
- 8-, 16-, 32- og 64-bits heltall, 32- og 64-bits flyttall, bools, tekst og tidsstempler

Den avviser disse ved navn, uten å lese filen halvveis:

- rådata skrevet av en datainnsamlingsdriver
- skalerte eller komprimerte data
- flyttall med utvidet presisjon
- fastpunkt- og komplekse tall

Skriveren skriver little endian, sammenhengende data og de samme typene.

### Feilledningen

Noder som snakker med omverdenen har `err` inn og `err` ut. En feil er en post: et flagg, en numerisk kode, kildeteksten og noden den kom fra. En node med en feil inn gjør ikke noe arbeid og sender feilen videre. Én feil i starten av en kjede hopper derfor over alt etter den og dukker opp én gang på slutten. Koble en feil til en løkkes `err`-kroppsutgang, så stopper løkken på den. Feilen vises på løkkens feilutgang. En feilindikator på panelet blir rød ved en feil og nullstilles når neste verdi kommer uten feil.

### Et mål som går ned

En varig `dia-mqtt-out` sender rett til megleren så lenge den svarer. Når megleren blir stille, skriver Flow meldingen til det varige lageret før noden er ferdig. En pumpe leverer deretter køen, eldst først, når forbindelsen er tilbake. Alt som legges inn mens andre venter, havner bak dem, så ingenting forbikjører noe. Levering fra køen er minst én gang. En melding som fikk tidsavbrudd før klienten merket den tapte forbindelsen, kan likevel komme fram når klienten kobler til igjen. Den kan altså komme to ganger. Køen ligger i samme lager og under samme diskkvote som en varig ledning. Den tømmes etter en omstart uten noen kjøring og uten nettleser. Uten varig er en melding megleren går glipp av, en feil på feilledningen.

### En database som går ned

`dia-postgres-out` skriver hver post den får, som én rad, i tabellen du navngir gjennom en `hotloop-flow-postgres`-server. Postens felt går inn i kolonnene med samme navn. En post med `n` og `sensor` fyller kolonnene `n` og `sensor`. List kolonnene, kommaseparert, for å skrive bare noen av dem eller for å fastsette rekkefølgen. La listen stå tom, så bruker noden postens felt. Noden kjører én gang for hvert gjennomløp av en løkke, så en løkke skriver én rad per gjennomløp. En tabell eller kolonne som ikke er et vanlig navn, er et problem ved utrulling. Ingen villedende setning når en kjøring. Et heltall går like godt inn i en heltalls-, flyttalls- eller numeric-kolonne. En post eller en tabell går inn som den er, som er det en json- eller jsonb-kolonne tar imot.

Navngi en **tidskolonne**, så får hver rad tidspunktet den kom til noden. Det er tidspunktet målingen ble gjort, ikke tidspunktet den ble skrevet. En rad som ventet fem minutter på disk, bærer fortsatt minuttet den ble gjort.

Uten **Keep what the database misses** er en rad databasen ikke tar imot, en feil på nodens feilledning. Med det går raden rett inn så lenge databasen svarer. Når databasen blir stille, skriver Flow raden til det varige lageret før noden er ferdig. Nodens `sent`-utgang sier `false`. Radene venter på disk og overlever en omstart. De skrives i rekkefølge når databasen er tilbake, og ingenting som legges inn senere forbikjører dem. En opphopning skrives med mange rader per setning, opptil 256. En opphopning som bygde seg opp mens databasen var borte, tas igjen på sekunder, ikke med én rundtur per rad. Testen lar 30 000 rader vente på disk, størrelsen på fem minutter med 100 i sekundet. Alle skrives i rekkefølge innen sekunder etter at databasen er tilbake.

Levering fra disk er minst én gang. En rad der innsettingen ble sendt da forbindelsen døde, kan ha blitt bekreftet med svaret tapt. Den sendes på nytt, så den kan bli skrevet to ganger, høyst ett parti. For å beholde én kopi gir du tabellen en unik nøkkel og velger **Skip** for On conflict. Databasen forkaster da den andre.

Databasen avviser noen rader på grunn av det de inneholder. Eksempler er en verdi som er for stor for kolonnen, eller en nøkkel som allerede finnes med On conflict satt til Error. De radene ville blitt avvist hver gang. Flow lar den gå med en revisjonshendelse, `diagram.row_rejected`, som bærer raden, og skriver radene bak den. En dårlig rad stopper derfor aldri loggen. En database som er nede, en tabell som ikke finnes ennå og feil passord er annerledes, for de radene venter.

### Instrumenter

`dia-instr-open` tar en adresse. Bruk `10.0.0.5:5025` for et LAN-instrument på en rå socket, `serial:///dev/ttyUSB0?baud=19200&data=8&parity=E&stop=1` for et serielt, eller en bar `/dev/ttyUSB0` eller `COM3` for 9600 8N1. Kjøringen lukker økten når den er ferdig. Faller forbindelsen, åpner neste spørring den igjen, og fallet telles på økten.

`dia-instr-query` skriver en kommando og avslutteren, og leser så svaret. Velg tekst (en linje, ut av `reply`), ingen (en vanlig skriving) eller blokk. Blokk leser en binær `#41024...`-blokk og legger samplene ut av `samples` som en tabell, som int8, uint8, int16, uint16, int32, float32 eller float64, big eller little endian. En ubestemt `#0`-blokk ender ved første linjeslutt. Et svar som ikke kommer i tide, er en tidsavbrudd på feilledningen som navngir adressen.

`dia-scpi-parse` leser et tekstsvar som en liste med tall, ett tall, en identitet eller en statusbyte. En identitet (`*IDN?`) blir produsent, modell, serienummer og firmware, mens en statusbyte (`*STB?` eller `*ESR?`) blir navnene på bitene som er satt.

### Serie

En port som forsvinner, er en feil på lesingens feilledning, som med en utrukket kabel eller en frakoblet adapter. Neste lesing prøver å åpne den igjen, én gang i sekundet, og teller tapet og returen. På Linux er en ports flytkontroll ingen, maskinvare (RTS og CTS) eller programvare (XON og XOFF). Den settes på selve terminalen. En pseudoterminal viser at innstillingen kommer fram.

### Datainnsamling

`dia-daq-read` leser en oppgave fra NI-maskinvare, som et CompactDAQ-chassis, gjennom NIs egen åpne gRPC Device Server. Flow snakker med den serveren over nettverket, så maskinvaren kan sitte på en annen maskin. Flow trenger ingen NI-driver og intet eget leverandørbibliotek, og forblir én statisk binærfil.

**På maskinen maskinvaren er koblet til**, installerer du NIs DAQmx-driver og NIs gRPC Device Server (https://github.com/ni/grpc-device, MIT-lisensiert). Serveren lytter bare på den maskinen (`localhost`, port 31763) til konfigurasjonsfilen sier noe annet. For å nå den fra Flow på en annen maskin setter du `address` i `server_config.json` til `[::]` eller grensesnittet du vil ha. Slå på TLS ved å sette `server_cert` og `server_key`, pluss `root_cert` for gjensidig TLS. Legg filene i mappen `certs` ved siden av konfigurasjonen. NIs README har detaljene for versjonen du kjører. Lukk serverens usikrede standardport på et anleggsnettverk, for hvem som helst som når den, kan kjøre maskinvaren.

**I noden** setter du:

* `address` til `host:port` for serveren.
* `tls` til en av tre verdier:
  * `off`, bare for en server på samme maskin.
  * `on`, der Flow sjekker serverens sertifikat mot `caFile`, eller systemets autoriteter hvis den er tom.
  * `mutual`, der Flow også presenterer `certFile` og `keyFile`, som serveren sjekker mot sin `root_cert`.
* `serverName` er navnet det skal letes etter i serverens sertifikat når det ikke er verten i `address`.
* `device` og `channels` for å navngi maskinvaren, for eksempel `cDAQ1Mod1` og `ai0:3`, eller en liste som `ai0, ai2`. `kind` er `voltage`, `current` eller `thermocouple`, med `min` og `max` for området du venter og `terminal` for koblingen. Termoelementer tar en `tcType` og en `unit` og bruker modulens egen kaldsammenkoblingskompensasjon.
* `mode`, `rate` og `samples`. Endelig modus tar én innhenting av `samples` per kanal ved `rate` ved hvert kall, og starter den på nytt hver gang. Kontinuerlig modus starter oppgaven ved det første kallet. Hvert kall leser så de neste `samples`, så en node i en løkkekropp leser en strøm blokk for blokk. `trigger` starter oppgaven på en digital flanke ved en terminal som `/cDAQ1/PFI0`.

`y` er en tabell med samples for én kanal, eller en tabell av tabeller, én per kanal i den nevnte rekkefølgen. `dt` er sekundene mellom samples, én delt på frekvensen. En blokks lengde i sekunder er antall samples ganger `dt`. Så 1 000 samples ved 1 000 samples i sekundet dekker 1,000 s. Enhetens egen klokke tidfester samplene, som alltid. Flow flytter bare dataene. En avvisning fra serveren eller driveren kommer ut på `err` med driverens egen kode og tekst. En server som ikke svarer innen `callTimeoutSec`, er et tidsavbrudd. Oppgaven lever så lenge kjøringen. Serveren rydder den når kjøringen er over, så maskinvaren er fri igjen.

Analog spenning inn, analog strøm inn og termoelementtemperatur inn fungerer, endelig eller kontinuerlig, med en samplingsklokke og en valgfri digital starttrigger.

Noden er kjørt mot en stand-in-server som snakker de samme kallene og svarer med en sinusbølge, og på ekte maskinvare (2026-11-17).

## Panelet

`/panel/<diagram id>` på en runtime åpner en side med diagrammets kontroller, indikatorer og grafer. Den logger inn på samme måte som redigeringsvinduet. Den er bygget for å brukes med tommelen: ingenting på den er mindre enn en finger. En graf beholder de siste 1 024 punktene med mindre du endrer det, og sier hvor mange den har sluppet. En graf erstatter dataene sine med hver tabell. En XY-graf tegner x mot y og beholder også historikk. En intensitetsgraf tar et rutenett, en tabell med rader av tall av lik lengde, opptil 512 ganger 512. Den tegner hver verdi som en farge fra den minste til den største. Hvert nytt rutenett erstatter bildet. En flat tabell eller et ujevnt rutenett er en feil på nodens feilledning.

Flere personer kan se på én kjøring. Å sette en kontroll fra nettleseren trenger `diagram.run`, sjekkes på serveren og skrives i revisjonsloggen.

## Kontroller

En `dia-control` har en **kind** (det den holder) og en **look** (hvordan panelet tegner den). Serveren sjekker hver verdi mot kind, uansett look. Et skript som kaller `PUT /diagrams/{id}/controls/{node}`, er derfor underlagt de samme reglene som en finger. Det en operatør setter, står på panelet så snart diagrammet er rullet ut, før første kjøring. Kontrollnoden gir diagrammet den verdien hver gang den kjører.

| Type | Utseender | Hva diagrammet leser |
|---|---|---|
| `number` | `entry` (skrevet), `spin` (skrevet, med en minus- og en plussknapp som går i steg av `step` og stopper ved området), `slider`, `knob` | et tall, holdt til `min` og `max` når de er satt |
| `bool` | `switch`, `button` (et trykk setter den til true, og `latch` setter den tilbake når diagrammet leser den), `led` (en LED du trykker på) | sant eller usant |
| `string` | en tekstboks | tekst |
| `enum` | en nedtrekksliste med `options` | ett av alternativene |
| `array` | en liste operatøren legger elementer til i og fjerner elementer fra | en liste med tall, brytere eller tekst, etter `elem`; `min` og `max` holder hvert tall, og `maxlen` holder lengden |
| `record` | én inngang per felt | et objekt med nøyaktig `fields` (`rate:number, on:bool, note:string`), hvert felt alltid til stede |

En glidebryter og en dreieknapp trenger en minste og en største verdi. En dreieknapp uten begge er en advarsel ved utrulling og tegnes som en skrevet inndata til den har dem (en glidebryter gjorde allerede det samme). Dreieknappen er en skive som sveiper 270 grader: dra rundt den med mus eller finger, trykk på den for å sette den der, eller bruk piltastene (ett `step`), Page Up og Page Down (ti steg), Home og End. Den skriver når du slipper. Startverdien til en tabell er JSON (`[1, 2, 3]`) eller en enkel kommaliste (`1, 2, 3`), og startverdien til en post er et JSON-objekt (`{"rate": 3}`); et felt som er utelatt, starter tomt. En post uten felt, et ukjent feltnavn eller en startverdi som ikke passer, er et problem ved utrulling.

Hver knapp, inndata, bryter og skive på panelet er minst 44 piksler i begge retninger. Siden ruller ikke sideveis på en telefon på 390 piksler.

En kontroll skrives når den endres. Diagrammet leser den når kontrollnoden kjører; ingen kontroll starter en kjøring eller utløser en node av seg selv når den endres.

## Hva dette ikke er

Et diagram kjører i en Go-prosess på et generelt operativsystem. Søppeltømming og planleggeren kan forsinke en node med millisekunder, så en node kan ikke love en frist. Arbeid som må holde en, hører hjemme i en PLS eller en kjøretid bygget for det. Enhetens egen klokke tidfester samplene fra en datainnsamlingsenhet, og Flow flytter bare dataene.

## Tester av et diagram

En flyttestfil kan inneholde en test av et diagram ved siden av meldingstestene. Den setter diagrammets kontroller, kjører det én gang med den ekte diagrammotoren og sier hva indikatorene holder:

```yaml
tests:
  - name: weighs and flags a heavy load
    diagram:
      name: Scale logger          # the diagram's name or id
      controls: {Limit: 10}       # by label or id, checked like an operator's entry
      expect:
        Weight: 12.5              # a number matches to within a millionth
        Heavy: true
        Reading: {min: 12, max: 13}
```

En kontroll diagrammet ikke har, en verdi det avviser, en indikator som ikke er en, et navn to ting deler og et diagram som ikke kan kjøre, er feil med begrunnelse. En diagramtest avviser en node som ville nå utenfor testen, fordi den ikke har noen stand-in for den. Det gjelder en serieport, et instrument, en datainnsamlingsenhet, MQTT ut, en HotLoop-skriving og en loggfil.

## Feillisten i CI/CD

`hotloop-flow test` og utrullingsporten kjører redigeringsvinduets sjekk på hvert diagram i flytfilen. Et diagram som ikke kan kjøre, står på listen som `--- DIAGRAM: <diagram>: <node> input <port>: <reason>` og får filen til å feile selv om hver test består. JUnit-rapporten fører hver som en feil av typen `diagram`. En advarsel, som en case-struktur uten standard, står på listen og filen består likevel.

## Bølgeformer

En bølgeform er en blokk jevnt fordelte samples som vet når den startet og hvor langt fra hverandre de er, som en post på ledningen: `{"type": "waveform", "t0": "2026-11-14T12:00:00Z", "dt": 0.001, "y": [...], "attrs": {"unit_string": "V"}}`. `dia-wave` bygger en fra en tabell, og tar steget fra `dt`, ellers `rate`, ellers innstillingen sin, og starten fra `t0`, ellers øyeblikket den kjører. `dia-wave-parts` tar en fra hverandre, også hvor lang tid den spenner over. En bølgeform holder høyst `maxSamples` samples (1 048 576 som standard), og resten kuttes og telles på `dropped`. Analysenodene godtar en bølgeform der de tar en tabell, og bruker steget dens. `dia-log-tdms` skriver en bølgeformkolonne som en kanal med `wf_start_time`, `wf_increment`, `wf_samples` og attributtene som kanalegenskaper.

## Underdiagrammer

`dia-sub` er et diagram brukt som en node. Inngangene og utgangene er kontakten. Hver inngang er en `dia-body-in` med det navnet i kroppen, og hver utgang er en `dia-body-out`. En inngang er påkrevd med mindre navnet ender på `?` (valgfri) eller `~` (anbefalt: den kjører uten og utrullingen advarer når den ikke er koblet). Velg noder og lag et underdiagram av dem (`POST /diagrams/{id}/sub`). Nodene flytter inn i en ny kroppsfane og en `dia-sub` tar plassen deres. Kontakten utledes av ledningene som krysser kanten av utvalget: en inngang for hver kildeutgang som mater utvalget, og en utgang for hver valgte utgang som mater nodene utenfor. Ledningene utenfor kobles til igjen, så en kjøring gir de samme svarene som før.

## Delte posttyper

En posttype navngis én gang, på et diagrams innstillinger under `types`. Hver `dia-bundle` eller `dia-field` som setter `shape` til navnet, sjekkes mot den ene definisjonen:

```json
{"types": {"Reading": {"fields": {"pressure": "number", "ok": "boolean", "state": {"enum": ["idle", "run"]}}}}}
```

Et felt er `number`, `integer`, `boolean`, `string`, `timestamp`, `array`, `waveform`, `record:Name` (en annen delt type) eller en enum. Gi et felt nytt navn i definisjonen, og hver bundle som fortsatt bruker det gamle navnet, er et problem ved neste utrulling. Den står i samme feilliste som en ukoblet inngang og navngir noden og feltet. En bundle holder hver verdi til feltets art når den kjører. Feilledningen bærer en verdi som ikke passer. `Set.Schema` gir den samme typen som JSON Schema, som er det typede ledninger sjekker.

## Rotasjon og oppbevaring

`dia-log-text` og `dia-log-tdms` starter en ny fil når den aktive når `rotateMB` megabyte eller `rotateHours` timer. De beholder de nyeste `keep` ferdige filene. Den ferdige filen får loggens navn med tidspunktet den ble lukket foran filendelsen (`bench.csv` blir `bench-20261114T120000Z.csv`). Loggen fortsetter i `bench.csv`, med ny overskrift, eller med filegenskapene skrevet på nytt for TDMS. Oppbevaringen sletter bare filer som passer mønsteret. Den aktive loggen og enhver fil som bare ligger ved siden av, blir. Alderen regnes fra en kjøring skriver til filen første gang. Tekstloggen åpnes i et regneark, og TDMS-loggen er det binære formatet for store data.

## Redigere en case-struktur og velge et diagram

Tilfellene i en case-struktur er rader med et tilfellenavn og en diagramvelger. En andre velger setter standardtilfellet. Egenskapen som navngir diagrammet en løkke eller et underdiagram kjører, er også en velger. Velgerne lister FlowLab-diagrammene i flytfilen og lagrer fanens ID. Et navn skrevet for hånd i en eldre flytfil vises som den fanen og lagres som ID-en dens. Kjøretiden leser begge likt. De lagrede verdiene er den samme JSON-en som før (`cases` er et objekt fra tilfellenavn til diagram). En flytfil redigert i dialogen og en redigert for hånd er derfor den samme filen.

## Åpne et underdiagram på stedet

En underdiagramnode har en liten boks i øvre høyre hjørne. Trykk på den, eller velg noden og trykk **Open in place** i diagramlinjen, så tegnes noden åpen der den var: en ramme med underdiagrammets navn, kontakten navngitt på de to kantene (inngangene til venstre, utgangene til høyre, med portene `after` og `done` og feilledningen som hos enhver node), og inni den nodene og ledningene i kroppen. Ingenting åpnes i et nytt vindu, og fanen du er på, endres ikke. Ledninger som gikk til noden, går til rammens kontakt. En svak stiplet linje går fra hvert kontaktnavn til body in- eller body out-noden med det navnet. Boksen i rammens tittellinje (eller **Close in place**) lukker den igjen.

Det som tegnes inni rammen, er kroppens egne noder, ikke en kopi. Velg en, dra den, dobbeltklikk for egenskapene, endre verdien eller slett den. Det redigerer kroppen som ett steg som kan angres. En utrulling lagrer det. Å flytte rammen i tittellinjen flytter underdiagramnoden, og kroppen følger med. En ledning forbinder to noder i ett diagram. En ledning fra en node utenfor til en node inni avvises med ord. Koble til kontakten på rammen. Zoom, panorering, tilpass og markeringsramme virker som ellers.

Hvilke underdiagrammer som er åpne, er måten du ser på diagrammet på. Det står ikke i flytfilen og er ikke et angresteg. En omlasting lukker alle, så å åpne ett endrer aldri det en utrulling sender. Et underdiagram inni et åpent et har sin egen boks og kan åpnes også, tre nivåer dypt. En kropp som allerede er åpen et sted, åpnes ikke en gang til, og et underdiagram hvis kropp fører tilbake til et diagram som allerede er åpent, tegnes lukket, så et diagram som inneholder seg selv, ikke kan få redigeringsvinduet til å gå i løkke. En kropp som er navngitt av ingenting, eller av et navn to diagrammer deler, har ingen boks, fordi kjøretiden ikke finner den. Løkker og case-strukturer eier også kropper og åpnes ikke på stedet ennå.

## Lage et underdiagram i editoren

Med noder valgt i et diagram ber **Utvalg til underdiagram** i linjen om et navn, kaller `POST /diagrams/{id}/sub` med flytfilen editoren holder, og laster svaret som én redigering som kan angres: nodene flytter til en egen fane og en underdiagramnode tar plassen deres, med inn- og utganger utledet av ledningene som krysser utvalget. Ingenting lagres før det distribueres.

## Spille av en kjøring

Highlight execution bremser en kjøring mens den går. **Replay last run** nederst på lerretet spiller av en ferdig kjøring fra det den registrerte, så du kan følge den etterpå. Den lyser opp ledningene og markerer nodene slik den levende kjøringen gjorde, én hendelse om gangen, i den hastigheten du velger (Slow, Normal, Fast eller Very fast), og når den er slutt, viser lerretet det kjøringen etterlot. **Stop replay** avslutter den tidlig. Den endrer ingenting i kjøretiden og starter ingenting. Knappen er av mens en kjøring pågår, og en avspilling avsluttes når du går til en annen fane.

Hver kjøring registrerer start og slutt for nodene sine og hver verdi som krysset en ledning, opptil 20 000 hendelser. En lengre kjøring beholder de første 20 000, sier fra om det ved avspilling, og avspillingen viser den starten, for en avspilling som begynte midt i, ville ikke hatt noe å starte fra. Verdiene oppbevares som de korte forhåndsvisningene ledningene viser. En tabell med tusenvis av samples er lengden sin og de første verdiene. Opptaket er den siste kjøringens, og en ny kjøring erstatter det; det lagres ikke over en omstart. `GET /diagrams/{id}/trace` er det samme opptaket for et skript.

## Ryddig oppsett

**Tidy layout** i fanelinjen ordner nodene i visningen slik at data leses fra venstre til høyre. Ingen ledning går gjennom en node. En nodes kolonne er den lengste kjeden av ledninger som fører til den. En ledning som hopper over kolonner, får en bane gjennom dem, nodene i en kolonne ordnes for å løse opp kryssene, og så sjekkes hver lang ledning langs kurven den faktisk tegnes med mot nodene i kolonnene den krysser, og en node i veien flyttes unna. Blokken beholder øverste venstre hjørne, og det hele er én endring som kan angres. En løkke i koblingen lar den lukkende ledningen stå utenfor rangeringen. Den går baklengs i stedet for å få oppsettet til å gå i løkke.

## Ledningsnavn

En ledning i et diagram navngis i midten, etter utgangen den kommer fra (`sum`, `result`, `iterations`). Typen står ved siden av navnet når en av endene deklarerer en. Å holde musen over ledningen viser fortsatt den siste verdien den bar.

## Zoom

Lerretet zoomer fra 5 prosent til 400 prosent rundt pekeren. Det oppgir zoomen sin som `data-zoom` på lerretet.

## Sette et panelobjekt med navn

`dia-panel-set` endrer én egenskap på en kontroll eller en indikator mens diagrammet kjører, etter objektets etikett (eller ID-en dens). `visible` og `enabled` tar true eller false, `color` tar red, amber, green, blue, gray eller default, `label` tar tekst, og `min` og `max` tar et tall for en tallkontroll. En deaktivert kontroll avviser det en operatør setter, og et skjult objekt tegnes ikke. Panelet en operatør har åpent, følger med. Et navn som ikke passer til noe objekt, eller til mer enn ett, er et problem ved utrulling når det skrives på noden. Det er en feil på ledningen når det kobles inn. En kjøring starter fra panelet slik det ble designet.

## Symboler

Hver FlowLab-nodetype tegnes med et eget symbol midt i kroppen, ved siden av tekstetiketten. Et pluss står for matte, en sigma for statistikk, en sinus for en bølgeform og en plugg for en serieport. Det er enkle streker tegnet i `web/src/lib/symbols.ts`. En test feiler når en diagramnodetype navngir et ikon som ikke er tegnet.

## Skrive til utstyr: Safe writes

Et diagram styrer utstyr på én måte: `dia-hotloop-write`. Den sender verdien sin til en tag i HotLoop (`device/tag`, satt på noden eller koblet inn) gjennom HotLoops Safe writes. Safe writes sjekker, i sin egen rekkefølge, at skriving er slått på, at taggen er armert og at verdien er innenfor området. Flow skriver aldri til en maskin selv. HotLoop registrerer hvert forsøk, avvist eller ikke, med årsaken `flow:<diagram>/<node id>`, så revisjonssporet navngir diagrammet og noden. Et avslag er en feil på nodens feilledning med portens egen årsak (kode 5006). Det samme gjelder en HotLoop som ikke kan nås. I begge tilfeller skjer ikke skrivingen, og noden nekter å rulles ut uten en valgt HotLoop. De rå seriell- og instrumentnodene snakker med benkinstrumenter (målere, strømforsyninger, laster). Disse har ingen tag i HotLoop, så de har en egen bryter (nedenfor).

## Instrumentenes skrivebryter

Å lese et instrument endrer ingenting og er alltid åpent. Å skrive til ett kan endre noe: en strømforsynings utgang, en hipots høyspenning, en lasts strøm. Så hvert instrument starter med skrivingen **av**. En skriving fra et diagram avvises til noen med tillatelsen `instrument.write` slår på skriving til det instrumentet. De gjør det ett instrument om gangen.

- **Hva som regnes som en skriving.** `dia-serial-write` er alltid en skriving. `dia-instr-query` er en lesing når kommandoen er en spørring, det vil si at hver SCPI-setning i den ender på `?`, som `*IDN?` eller `MEAS:VOLT?;MEAS:CURR?`. Ellers er den en skriving, som med `OUTP ON`, `VOLT 5`, `*RST` eller `VOLT 5;MEAS:VOLT?`. En kommando som kobles inn, regnes som en skriving.
- **Hvilket instrument.** Instrumentet er adressen dets, `tcp://host:port` eller `serial:///dev/ttyUSB0`, uten serieinnstillingene. Ett instrument åpnet på to måter er derfor én bryter.
- **Et avslag** er en feil på nodens feilledning (kode 5007) som sier at skriving til det instrumentet er slått av. Instrumentet hører aldri kommandoen.
- **Slå det på.** `PUT /instruments/writes` med `{"instrument": "tcp://10.0.0.5:5025", "allowed": true, "note": "bench 2"}`, som krever `instrument.write` (en admin har den). Det lagres i `instrument-writes.json` i datakatalogen, så en omstart endrer ingenting. `GET /instruments` lister hvert instrument med en bryter eller et utrullet diagram som ville skrevet til det. Den viser hvem som satte bryteren og hvilke diagrammer og noder som er involvert.
- **Revisjon.** Hver bryterendring er `instrument.switch`. Hver skriving et diagram gjør, er `instrument.write`, eller `instrument.refused` når den avvises. Hver bærer diagrammet, noden, instrumentet og kommandoen.
- **Utrullingen sier fra.** En node som ville skrevet til et instrument, er et notat på diagrammet. Det vises i linjens **notes** og i listen `hotloop-flow test` skriver ut. Notatet navngir instrumentet og sier at skrivingen er av til noen slår den på. Flytfiler som bare leser, er uendret.

## Ta med en LabVIEW-VI

Importer en `.vi` i redigeringsvinduets Import-dialog (eller `import_vi` over MCP, eller `POST /flows/import-vi`). FlowLab leser det den kan og lister, før noe legges til, det den ikke tar med. Les docs/labview-import.md: den sier nøyaktig hva som kommer med og hva som ikke gjør det. Kortversjonen: VI-ens navn, beskrivelse, versjon, frontpanelets navn og de kalte VI-ene kommer med som et notat på en egen flyt. Blokkdiagrammets ledninger og primitiver gjør det ikke, så diagrammet må du tegne selv med de navnene ved siden av.
