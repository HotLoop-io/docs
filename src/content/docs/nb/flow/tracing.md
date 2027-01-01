---
title: "Meldingssporing"
description: "Klikk på en feilsøkingsmelding og se hvor den gikk, spill den av i et utkast, gjør et spor om til en test og send spans til OpenTelemetry."
---

Klokka 02 om natta går en verdi galt, og feilsøkingspanelet viser deg verdien. Det sier ikke hvilken av de ni nodene den gikk gjennom som endret den, hvor lenge den tregeste satt på den, eller hvordan den så ut på vei inn. Den gamle måten er å strø Debug-noder utover flyten, deploye, vente til det skjer igjen og ta dem bort.

Derfor får hver melding som kommer inn i flyten et spor. Hver feilsøkingsmelding i panelet har en **Trace**-knapp. Ett klikk lyser opp veien meldingen tok på lerretet, med nodene den gikk gjennom og ledningene den fulgte tent, og alt den aldri rørte nedtonet. Hver node viser hvor lenge den hadde meldingen (`8.3 µs`, eller `8.3 µs ×3` når den behandlet tre deler av den). Trace-panelet ved siden av lister hvert hopp i rekkefølge, med meldingen slik noden fikk den. Klikk på en rad, så er du ved noden. Et hopp som feilet er rødt, med feilen under.

Det følger meldingen dit den faktisk går:

- **Gjennom en deling.** Én måling blir til tre. Alle tre er med i sporet, hver som sitt eget hopp i hver node etter delingen.
- **Gjennom en sammenslåing.** Hoppet etter en join har alle meldingene joinen tok inn som foreldre, ikke bare den som kom sist. De tre grenene som matet den, lyser alle.
- **Gjennom en subflyt.** Nodene inni kjører som kopier med egne id-er, så hoppene skrives ned under disse id-ene. Lerretet lyser opp subflyt-instansen, fordi det er noden på fanen du ser på.
- **Inn i en Catch.** Noden som feilet har feilen på hoppet sitt. Catch-noden som fikk den, er neste hopp, merket som nådd via en feil.

Sporet følger med meldingen, men er ikke i den. Ingen flyt kan lese det eller ødelegge det med `msg = {...}`. Det dukker aldri opp i en Debug-node, en test eller en payload på ledningen.

## Det kan ikke vokse

Dette kjører på linjen det overvåker, så alle retninger er begrenset, og grensene står under `trace:` i [konfigurasjonen](/nb/flow/configuration/):

| Grense | Standard |
|---|---|
| Spor som beholdes, de nyeste | 256 |
| Hopp ett spor beholder, slik at en løkke ikke kan skrive seg ned i evighet | 512 |
| Største melding et hopp beholder en kopi av | 16 KiB |
| Alt til sammen, grovt regnet, eldste glemmes først | 16 MiB |
| Nye spor startet per sekund | 1,000 |

En melding over 16 KiB beholder tidene sine og merkes som for stor til å vises; den kan ikke spilles av på nytt eller gjøres om til en test. Over 1,000 nye spor i sekundet blir resten av meldingene i det sekundet uten spor. Ellers ville en sensor som snakker hundre tusen ganger i sekundet betalt for et spor på hver eneste en. En melding som ble hoppet over, eller hvis spor ble skjøvet ut mens den fortsatt var på vei, forblir uten spor resten av reisen. Å starte et nytt spor halvveis ville bare fylt bufferen med haler av reiser der hodene er borte. Alt telles på `/metrics`, så du ser når det skjer.

Utholdenhetstesten: **en million meldinger gjennom fem noder, 2026-10-18**, på samme maskin som [tallene over](/nb/flow/overview/#tallene). Heap etter en tvungen GC, målt for hver hundre tusen meldinger:

| Sporing | Heap, ved hvert kontrollpunkt | Meldinger per sekund |
|---|---|---|
| Sporing av | **1.3 MiB** | 192,596 |
| Sporing av hver melding (`perSecond: 0`) | **2.7 MiB** | 115,770 |
| Standardgrenser | **4.0 MiB** | 195,199 |

Det er samme tall ved alle ti kontrollpunktene. Sporeren holdt 808,448 byte i 256 spor fra første kontrollpunkt til siste, glemte 999,744 av millionen underveis og kom aldri i nærheten av sine 16 MiB. Å spore hver melding koster noe: denne kjeden gikk fra 192k i sekundet til 116k. Derfor finnes standardgrensen. Ved 1,000 spor i sekundet forsvinner kostnaden i bakgrunnsstøyen, og under det tar et spor omtrent 3 KB. Vil du ha hver melding likevel, sett `perSecond: 0` og les første rad i den tabellen før du bestemmer deg. Gjenskap det med:

Hvis heapen slutter å være flat, feiler testen.

## Spill den av i et utkast

Du har funnet den dårlige verdien, tror du vet løsningen og har endret en node på lerretet. Ikke deploy for å finne ut av det. **Replay into draft** tar meldingen som startet sporet og sender den inn i flyten slik den står på lerretet ditt akkurat nå, deployet eller ikke. Den viser hvor meldingen havner, sammenlignet med hvor den havnet første gang.

«Havner» betyr stedene der meldingen stoppet: en Debug-node, en MQTT Out, en Switch som ikke traff noe eller en Join som fortsatt venter. For hvert sted sier sammenligningen at det er likt, eller hvilke egenskaper som endret seg (`payload: "HIGH" -> "CRITICAL"`). Den sier også når originalen endte der og avspillingen ikke gjorde det, eller omvendt. Avspillingens egen vei lyser på lerretet, så du ser hvor utkastet sendte den. **Back to the original trace** setter det første tilbake.

Den kjører på samme måte som en [flyttest](/nb/flow/tests/), i en barneprosess med den ekte kjøretiden og de ekte nodene. Grunnen er den samme: utkastet ditt starter hver node i det, og ingenting i det kan røre anlegget. En node som ville kalt en nettjeneste, svarer derfor med ingenting, og en flyt hvis utdata avhenger av et svar dukker opp som en forskjell. Det er det ærlige resultatet: den later aldri som den har snakket med en PLS den aldri snakket med.

## Et spor blir en test

**Make test** i Trace-panelet lager et utkast til en [flyttest](/nb/flow/tests/#tester-fra-editoren) fra hele sporet. Den sender meldingen som startet det inn ved kilden den kom inn ved, og forventer, på hvert sted den endte som en test kan overvåke, det noden fikk. Det er de samme to klikkene som en test fra en feilsøkingsmelding, og bedre for de vrange flytene, fordi et spor husker hver ende en melding nådde. En deling til tre Debug-noder er tre forventninger, der én feilsøkingsmelding var én.

Den sier hvorfor når den ikke kan. Et spor som startet inni en subflyt, fra andre utgang på en kilde eller fra en melding som er for stor til å beholdes, kan ikke settes tilbake slik en test trenger. En melding som en Switch droppet, ender ingen steder en test kan se, så den avvises. En tom test ville bestått uten å sjekke noe.

## OpenTelemetry

Pek den mot en kollektor, og hvert hopp går ut som en span:

```yaml
trace:
  otlp:
    endpoint: http://collector:4318   # OTLP over HTTP; /v1/traces is added
    headers: {x-api-key: ...}         # if the collector wants one
    serviceName: hotloop-flow
```

Et spor er et OpenTelemetry-spor og et hopp er en span. Hoppet som sendte meldingen er forelderen. Spanet til en join har det første som forelder og resten som lenker. Hver span bærer node-id, nodetype, meldings-id, hvor mange meldinger noden sendte videre og utgangsporten den ble nådd via. En feil er en span med feilstatus. **Meldingene blir hjemme.** En payload er et anleggs data og en collector er noen andres server, så det som går ut er formen på reisen og tidsbruken.

Den snakker OTLP/HTTP med JSON-kodingen spesifikasjonen definerer, skrevet for hånd i én fil. Det sparer oss for å dra inn OpenTelemetry-SDK-en med protobuf og gRPC for å gjøre den samme ene POST-en. Binærfilen har et størrelsesbudsjett, og det bruker vi ikke på dette. En håndskrevet klient må bevises på den eneste måten som teller: den leser tilbake det collectoren sier den har mottatt. Hver span-id, forelder, lenke, navn, attributt og feilstatus må stemme. Det finnes ingen mock i den testen noe sted. Er collectoren nede, forkaster eksporten spans og teller dem, og flyten merker ingenting. At `hotloop_flow_otlp_spans_failed_total` går over null, er slik du finner ut av det.
