---
title: "Varig tilstand, målt"
description: "Kontekst som overlever en omstart og varige koblinger som bare rører disken når målet slutter å svare, med tallene bak begge."
---

Når Historian står en time, skal du ikke miste en time med målinger, så lenge avbruddet får plass i diskkvoten (256 MiB som standard: omtrent en time ved 100 målinger i sekundet med 120 byte per måling, målt på 2.13.1). En teller i en flyt skal ikke starte på null fordi poden flyttet seg. Begge deler er en SQLite-fil på volumet. Denne siden forklarer hva som ligger i den, hva den garanterer, hva den ikke garanterer og hva den koster et flashkort.

Én fil, `state.db`, i datamappen. Vedvarende kontekst og køene bak varige ledninger deler den, for to lagre ville vært to ting å dimensjonere, ta sikkerhetskopi av og holde i takt.

## Kontekst som overlever en omstart

Flyt-, global og node-kontekst lastes fra filen første gang et omfang brukes, og lever deretter i minnet. Lesing rører aldri disken, og `CompareAndSwap`, `Increment` og `Update` er samme kode som før, atomisk under samme lås. Etter en omstart får du telleren tilbake, og den fortsetter derfra. En `CompareAndSwap` mot en verdi som kom tilbake fra disk fungerer fortsatt, også for heltallet en function-node lagret.

Det du gir fra deg: skrivingene ligger etter. En endret verdi venter `store.context.flushInterval` (30 sekunder), og alt som endret seg i det vinduet går til filen i én transaksjon. Ti tusen økninger av én teller i et vindu blir én skrevet rad. En verdi som settes til det den allerede var, gir ingen skriving i det hele tatt. Det skåner SD-kortet under en flyt som lagrer samme temperatur hvert sekund. En ren stans skriver alt først. En `kill -9` eller et strømbrudd mister opptil intervallet. Sett det til `0s`, så skrives hver endring før kallet returnerer, og kortet tar regningen.

Bare det som overlever JSON, overlever en omstart: tall, strenger, boolske verdier, tidspunkter, byte-buffere, lister og objekter. Legger du en funksjon eller en socket i konteksten, feiler `set` og navngir nøkkelen, og den lagrer aldri halvparten. Konteksten til en node forsvinner når noden slettes, og konteksten til en flyt når fanen slettes. Begge går ved utrullingen, i samme opprydding som Node-RED gjør.

## Varige koblinger

Marker en ledning som varig på noden den går ut fra. Nøkkelen er `ew_durable`, en liste over id-ene til nodene ledningen går til. Flytfilen lastes og lagres fortsatt byte for byte, fordi andre verktøy ignorerer nøkkelen:

```json
{
  "id": "count", "type": "function", "z": "line3", "x": 290, "y": 100,
  "ew_durable": ["influx"],
  "wires": [["influx", "reply"]]
}
```

Hver kobling fra `count` til `influx` er nå varig. Koblingen til `reply` er fortsatt en vanlig en.

Hva en varig kobling gjør:

- **Skriver ingenting så lenge målet henger med.** Meldingene går fra minnet rett inn i innboksen til målet, akkurat som på en vanlig ledning. Tilstandsdatabasen blir ikke rørt. Et design som skrev alt først, ble målt til hundrevis av gigabyte i døgnet på et flashkort, for en feil som skjer noen få timer i året. Derfor er dette regelen.
- **Renner over til disk når det ikke gjør det.** Ledningen begynner å renne over i det øyeblikket målets håndterer returnerer en feil, innboksen er full eller målet ikke kjører. Fra da av blir hver melding skrevet til filen før `Send` på den sendende noden returnerer. Når avsenderen har gått videre, kan ikke en `kill -9` ta meldingen. Meldingene som allerede er på vei til målet, blir ledet til disk i rekkefølge bak den som feilet. I eksemplet over kommer `reply` som nummer to i koblingen. Mens ledningen renner over, betyr et HTTP 200 at målingen ligger på disk.
- **Tømmes i rekkefølge, i grupper der målet tar dem.** En pumpe gir målet de eldste meldingene på disk og venter til målet har tatt dem. Ingen melding blir forbikjørt. Et mål som skriver til en database kan ta inntil 256 meldinger som én skriving, og `influxdb out` gjør det. Når Historian svarte på en skriving på 8 ms, ble en opphopning tømt med omtrent 110 målinger i sekundet én og én, og et anlegg som sender 100 i sekundet vant knapt noe på det. Med noen hundre målinger per skriving tømmes den i den farten skrivingene tillater. Alle andre mål får fortsatt én melding om gangen. Tas ikke en gruppe, blir meldingene før den første som feilet, markert som ferdige. Den ene forsøkes på nytt alene med nytt forsøk som beskrives under, og resten sendes på nytt som en gruppe. Når køen er tom, går ledningen tilbake til minnet og slutter å skrive.
- **Prøver på nytt det målet ikke får til.** Den samme meldingen sendes igjen etter 250 ms, så 500 ms, og dobles til 5 sekunder, så lenge det trengs. Catch-nodene i flyten får beskjed om den første feilen og ikke om hvert nye forsøk. Et mål som er stoppet, erstattet av en utrulling eller ikke fikk startet, blir ventet på og ikke hoppet over.
- **Overlever en omstart.** Alt som fortsatt ligger på disk når prosessen kommer tilbake, leveres først.
- **Holder en diskkvote.** `store.durable.maxBytes` (256 MiB) dekker alle varige ledninger til sammen og teller hver melding som innholdet pluss 64 byte. Når den er full, avgjør noden ledningen går til etter overløpspolicyen den allerede har. `block` venter opptil `blockTimeout` på plass og gir deretter feil, og `drop-newest` avviser meldingen som kommer. `drop-oldest` fjerner den eldste meldingen som ikke leveres akkurat nå, og `error` sender feilen til en Catch-node. Hvert tilfelle telles og meldes som en forkastet-hendelse. Ett unntak gjelder. En melding som allerede er tatt imot i minnet og som ledningen så må flytte til disk, kommer inn over kvoten, fordi å avvise den ville forkaste en eldre melding og beholde nyere. Overskridelsen er høyst det målet rommer, altså innboksen pluss den ene meldingen goroutinen har tatt og ennå ikke startet på. Kvoten kan derfor vise noen få meldinger over et øyeblikk. Filen blir litt større enn kvoten, på grunn av SQLites sideoverhead og skriveloggen. En test fyller den, tømmer den og fyller den igjen seks ganger for å bevise at den ikke fortsetter å vokse.
- **Viser dybden sin.** `hotloop_flow_durable_wire_depth{wire="..."}` er meldingene som venter, med `_bytes`, `_delivered_total`, `_retries_total` og `_dropped_total` ved siden av, og `hotloop_flow_durable_bytes` mot `hotloop_flow_durable_max_bytes` er kvoten.
- **Starter ikke noden på nytt.** Å merke en kobling som varig i en flyt som kjører, er en endring av koblingene, som å flytte en kobling.

En kobling som slutter å være varig, eller slettes, får køen sin tømt, telt som forkastet og kunngjort. Disse meldingene har ingen steder å gå, og å holde på dem ville fylle kvoten med en kø ingen kan se.

### Hva den lover, og hva den ikke lover

**Så lenge ledningen er frisk, finnes det et tapsvindu.** Det som ligger i minnet, er innboksen til målet og kallet det holder på med, og en `kill -9` eller et strømbrudd tar det. Det er prisen for å skrive ingenting. Med en innboks på 1024 og et raskt mål er det meldingene fra omtrent én avlesning. Når ledningen renner over, altså når målet er nede og dataene står i fare, finnes det ikke noe tapsvindu. Testen med kill -9 lenger ned gjøres midt i avbruddet av den grunn, med køen på disk. Testene dreper ikke kjøretiden mens ledningen er frisk og teller, for svaret er «noen få er borte», og det er designet.

**Leveringen er minst én gang.** Målet har tatt en melding når håndtereren returnerer uten feil. Ledningen markerer den som ferdig på disk etter det. En `kill -9` mellom de to betyr at meldingen går igjen etter omstarten. Hvor mange, avhenger av `store.durable.ackFlush`. Markeringene skrives samlet, så med standarden `100ms` er det meldingene som ble ferdige de siste 100 ms. Med `0s` skrives hver markering før neste melding sendes, så det er høyst den som er underveis, eller gruppen som er underveis, opptil 256 meldinger, for et mål som tar grupper.

Det høres ut som et hull, så her er det som tetter det for målet dette ble bygget for. En melding som krysser en varig ledning, får stemplet `msg._queuedAt` med tidspunktet den kom inn i ledningen. `influxdb out` uten konfigurert tidsstempel skriver punktet på det tidspunktet. En gjentakelse er samme serie på samme tidspunkt. InfluxDB behandler det som en overskriving, så radantallet endrer seg ikke. Det løser også det andre som går galt med lagre og videresende. Uten det får hver måling som ble holdt tilbake under et avbrudd stempel når InfluxDB kommer tilbake, og en times historikk havner i ett minutt. Et mål som stempler ved ankomst, som en `now()` i et Postgres-insert, ville lagret en gjentakelse to ganger. Det ville også satt den gjenspilte timen på feil sted. Bruk `msg._queuedAt`.

**«Tatt» er bare så sterkt som noden.** `influxdb out` gjør skrivingen sin inne i håndtereren, så tatt betyr skrevet. En node som gir jobben videre til en annen goroutine og returnerer, har lovet mindre. Ledningen kan ikke være mer varig enn det den er koblet til.

**Noen egenskaper blir ikke med på turen.** Et levende håndtak kan ikke krysse en omstart og kan ikke besvares i etterkant. Derfor utelates `msg.req` og `msg.res` (de fra HTTP In-noden) og alt annet som ikke lar seg serialisere, fra meldinger på en varig ledning. Første gang det skjer på en ledning, logges det med navnet på egenskapen. Payloaden beholdes alltid. Kan den ikke lagres, avvises meldingen med en feil som navngir stien.

**Én dårlig melding kan holde en ledning.** Et mål som feiler den samme meldingen for alltid, får den for alltid, med pausen på 5 sekunder mellom forsøkene, og meldingene bak venter. Teller for nye forsøk og dybden viser deg det. Det er riktig for en Historian som er nede, men feil standard for en ugyldig melding, så en ledning kan få en grense. Sett `"ew_durable_attempts": {"influx": 20}` på noden den går ut fra, eller bruk ledningsdialogen i editoren. Når målet har avvist en melding så mange ganger fra køen, går den til flyten som en feil fra noden som avviste den, med meldingen vedlagt. En Catch-node kan parkere den, og ledningen går videre. Uten nøkkelen endrer ingenting seg. Det finnes fortsatt ingen dead-letter-kø: en Catch-node er stedet der du bygger den, og `hotloop_flow_durable_wire_given_up_total` teller det som havnet der.

## Innstillinger

```yaml
store:
  path: ""              # empty is state.db in data.dir
  synchronous: normal   # normal | full
  context:
    persist: true
    flushInterval: 30s  # 0s writes every change at once
  durable:
    maxBytes: 268435456
    ackFlush: 100ms     # 0s marks each message before the next is sent
```

Miljø: `HOTLOOP_FLOW_STORE_PATH`, `HOTLOOP_FLOW_STORE_SYNCHRONOUS`, `HOTLOOP_FLOW_CONTEXT_PERSIST`, `HOTLOOP_FLOW_CONTEXT_FLUSH_INTERVAL`, `HOTLOOP_FLOW_DURABLE_MAX_BYTES`, `HOTLOOP_FLOW_DURABLE_ACK_FLUSH`. Chartet har de samme navnene under `store:` i `values.yaml`.

`synchronous: normal` kjører filen i write-ahead-modus uten fsync ved hver commit. En commit overlever at prosessen drepes, som er `kill -9`-testen nedenfor. Den overlever ikke et strømbrudd på alle filsystemer. `full` gjør det, og `full` er den som sliter ut kortet.

## Beviset

Målt med en ekte InfluxDB 2.9.1 i Podman. Ingenting er simulert.

En produsent sender en nummerert måling til flyten i flow.json tjue ganger i sekundet. Flyten teller den i flytkonteksten og sender den nedover en varig ledning til `influxdb out`. Målingen har ikke tidsstempel, så en melding som leveres to ganger ville blitt to rader. Et lite gjennomgangsledd mellom flyten og InfluxDB logger hver skriving InfluxDB tok imot. InfluxDB behandler et punkt skrevet to ganger på samme tidspunkt som ett punkt, så radene alene kan ikke vise en gjentakelse.

| Tid | Hva som skjedde |
|---|---|
| 00:13:53 | Flyten startet, 20 målinger i sekundet. |
| 00:14:53 | `podman kill` på InfluxDB. Den forblir død i ti minutter. Koblingen renner over til disk. |
| 00:19:54 | Fem minutter inn, kødybde 5,989 på disk. `kill -9` på kjøretiden. |
| 00:19:59 | Kjøretiden startet igjen, InfluxDB fortsatt nede. Den finner 5,992 meldinger på disk og tar imot nye. |
| 00:24:59 | InfluxDB startet. Kødybde 11,989. |
| 00:25:25 | Tømmer, kødybde 5,987. `kill -9` på kjøretiden igjen, midt i køen. |
| 00:25:30 | Kjøretiden startet igjen med 5,948 på disk. |
| 00:25:53 | Etterslepet tømt. Nitti sekunder til med jevn inngang, så en telling. |

```
deliveries      15987 writes InfluxDB answered 204 to
delivered twice 5 [7829, 7830, 7831, 7832, 7833]
sent            16185
accepted (200)  15982
failed          203
rows stored     15982
distinct seqs   15982
missing         0 []
doubled         0 []
unacked stored  0 []
```

Hver måling flyten svarte 200 på, ligger i InfluxDB, én gang. **Ingen mangler, ingen er doblet.** De 203 som feilet, var forespørsler som kom mens kjøretiden var død, altså produsenten som fikk nei. Ingen av dem ble lagret.

Fem meldinger ble levert til InfluxDB to ganger. Det er de som den andre stansen fanget mellom at InfluxDB tok dem og at «ferdig»-markeringen nådde disken, innenfor `ackFlush`-vinduet. Hver hadde samme `_queuedAt`, så den andre skrivingen overskrev den første og radantallet rørte seg ikke. Slik ser [minst én gang](#hva-den-lover-og-hva-den-ikke-lover) ut når det fungerer. Det er også det et mål som stempler ved ankomst, ville lagret to ganger.

Det dette ikke dekker: et `kill -9` mens koblingen er frisk. Målingene i minnet i det øyeblikket er borte, etter design, og vi telte dem ikke.

## Hva den skriver til disk

`write_bytes` fra `/proc/<pid>/io` er det kjernen ble bedt om å sende til lagring for prosessen, med avbrutte skrivinger trukket fra. Det er tallet et flashkort bryr seg om. Hver rad er 300 sekunder av ett scenario, etter 30 sekunder til å stabilisere seg, fra disk-writes.sh. Flyten er bevisflyten med InfluxDB bak, så belastningen er ekte.

```bash
BIN=./hotloop-flow SECS=300 bash docs/durable/disk-writes.sh
```

| Scenario | Rate | Kontekst-flush | Skrevet per time | Per døgn |
|---|---|---|---|---|
| Ledig, en varig kobling i flyten | ingen | 5 s | 0 byte | 0 |
| Frisk varig kobling, jevn last | 20 msg/s | 30 s | 1.7 MiB | 0.04 GB |
| Frisk varig kobling, jevn last | 50 msg/s | 30 s | 1.2 MiB | 0.03 GB |
| Samme, kontekst flushet hvert 5. s | 20 msg/s | 5 s | 5.1 MiB | 0.12 GB |
| Samme, kontekst flushet hvert 5. s | 50 msg/s | 5 s | 4.2 MiB | 0.10 GB |
| Bare kontekst, vanlig kobling | 20 msg/s | 30 s | 1.2 MiB | 0.03 GB |
| Kobling som renner over, InfluxDB nede | 20 msg/s | 5 s | 728 MiB | 17 GB |
| Kobling som renner over, `synchronous: full` | 20 msg/s | 5 s | 1,011 MiB | 24 GB |

Les det i tre deler.

**Ledig skriver ingenting.** Null byte på fem minutter.

**En frisk ledning skriver ingenting på egen hånd.** De friske radene er vedvarende kontekst, en teller som økes for hver melding, og ingenting annet. Raden med bare kontekst og en vanlig ledning ligger innenfor støyen i forhold til dem. Tømmeintervallet for konteksten var fem sekunder fram til denne tabellen. Ved tjue meldinger i sekundet var det 5,1 MiB i timen, 0,12 GB i døgnet, og tretti sekunder tar det ned til 1,7 MiB, og derfor er standarden tretti. En kill -9 mister da opptil tretti sekunder med kontekst.

**En ledning som renner over, er dyr, men bare så lenge den renner over.** Hver melding er sin egen commit, omtrent 10 KB skriving hver, fordi avsenderen venter på disken. Ti minutters avbrudd ved tjue i sekundet er omtrent 120 MiB, et døgns avbrudd omtrent 17 GB. Det er prisen for «på disk før avsenderen går videre», og den betales bare mens Historian er nede. Gruppecommit deler en transaksjon mellom samtidige avsendere, men én avsender gjør én commit.

Ett tall til, fordi det overrasket meg. Ved 100 meldinger i sekundet holdt ikke denne testriggen ledningen frisk. Målet klarte ikke å henge med, og ledningen rant over og fortsatte å renne over hele kjøringen, 3548 MiB i timen. Vi fant ikke ut om gjennomgangsleddet eller InfluxDB var det trege leddet. Det er designet som virker slik det er skrevet. «Opphopet» teller som å ikke henge med, så et mål som er tregere enn inngangen, legger en varig ledning på disken. Ved 50 meldinger i sekundet holdt den seg frisk.

Designet før dette skrev hver melding til disk først. På det første skjemaet (4 KiB-sider, en tabell og en indeks) målte det 632 MiB i timen ved 20 meldinger i sekundet, selv med frisk InfluxDB. Det målte 1163 MiB med hver «ferdig»-markering skrevet med en gang. Derfra kommer «disk bare under et avbrudd».

### På bare metal

Disse tallene ble målt på en x86-maskin under WSL2, og det varige lageret har siden kjørt på bare metall (2026-11-17). Skrevne byte er en egenskap ved koden og sidestørrelsen, så tallene over gjelder fortsatt. Hvordan et kort oppfører seg med dem (skriveforsterkning, slitasje), er en egen sak. Det samme gjelder minne, starttid og vedvarende meldinger i sekundet, og de tallene er fortsatt merket med hvor de ble målt.
