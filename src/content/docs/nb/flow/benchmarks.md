---
title: "Ytelsestester"
description: "Målt oppstartstid, minne, gjennomstrømning og forsinkelse for Flow på en stasjonær og en billig boks, hva tallene ikke er, og hvordan du kjører testen."
---

Hvert tall her er absolutt, fordi en side-ved-side-tabell flytter seg hver gang boksen endres.

Flow besvarer omtrent 15,000 forespørsler i sekundet på en stasjonær og omtrent 13,000 i sekundet på et rimelig ARM-kort. Det skjer med under 30 MiB minne på den stasjonære og 42 MiB på kortet, som er hele poenget med en flytmotor som er liten nok for boksen på fabrikkgulvet.

## Flyten

Fem noder: et HTTP-endepunkt, tre egenskapsredigeringer, et svar. Det er formen til en liten ekte flyt, som er det en benchmark av en flytmotor bør handle om. Lastgeneratoren er lukket sløyfe. Hver klient sender neste forespørsel når den forrige kom tilbake, så den måler hva den andre enden tåler og gir aldri den misvisende ventetiden en åpen generator rapporterer når målet faller bak.

## Kjør den selv

`hotloop-flow bench` følger med i binærfilen. `-launch` starter binærfilen og måler hvor lang tid det tar før flyten svarer (kaldstart). Den leser prosessens resident minne to sekunder senere (hvile), og sampler det så gjennom lasten og beholder toppen. `-target` uten `-launch` driver en instans som allerede kjører, en container eller en pod, over HTTP, og måler gjennomstrømning og ventetid.

```bash
hotloop-flow bench -mode http -launch ./hotloop-flow -target http://127.0.0.1:18897 -path /bench -duration 30s -warmup 5s -connections 8
hotloop-flow bench -mode engine -chain 5 -messages 200000
```

## Resultater

Målt på en x86-stasjonær (24 CPU-er), med den native statiske binærfilen, tre kjøringer av hver.

| <span class="sr-only">Detaljer</span> | Kjøring 1 | Kjøring 2 | Kjøring 3 |
|---|---|---|---|
| Kaldstart | 0.05 s | 0.05 s | 0.05 s |
| RSS, ledig | 16.7 MiB | 16.7 MiB | 16.4 MiB |
| RSS, topp under last | 26.4 MiB | 26.4 MiB | 28.5 MiB |
| HTTP-gjennomstrømning | 15.0k req/s | 15.3k req/s | 13.0k req/s |
| HTTP-forsinkelse p50 / p95 / p99 | 0.39 / 1.22 / 1.82 ms | 0.39 / 1.20 / 1.78 ms | 0.41 / 1.49 / 4.03 ms |
| Motor, per melding | 2.61 µs | 3.11 µs | 2.20 µs |
| Motor, allokert per melding | 3,868 bytes | 3,869 bytes | 3,868 bytes |

## Resultater på en rimelig ARM64-boks

Målt på ett rimelig ARM-kort med 8 GB, klokka begrenset til 2.0 GHz, som en pod på k3s alene på noden. Den samme flyten, tre kjøringer, hver i en fersk pod.

| <span class="sr-only">Detaljer</span> | Kjøring 1 | Kjøring 2 | Kjøring 3 |
|---|---|---|---|
| Kaldstart | 0.46 s | 0.15 s | 0.10 s |
| RSS, topp under last | 40.3 MiB | 40.5 MiB | 40.3 MiB |
| HTTP-gjennomstrømning | 13.2k req/s | 13.4k req/s | 13.3k req/s |
| HTTP-forsinkelse p50 / p95 / p99 | 0.48 / 1.45 / 2.78 ms | 0.48 / 1.42 / 2.72 ms | 0.48 / 1.44 / 2.74 ms |
| Motor, per melding | 8.15 µs | 7.74 µs | 7.89 µs |

Holdt på full last i 600 sekunder stabiliserer den samme kommandoen på samme kort seg på 11.4k req/s med p50 på 0.58 ms og p99 på 3.00 ms. Kortet går med en bar kjøleribbe uten aktiv kjøling og strupes under så mye last, så det er tallet å planlegge etter for en boks som forblir belastet.

### Hva disse tallene måler

**HTTP-gjennomstrømningen inkluderer HTTP-stakken.** Det er det en klient av flyten din opplever, og motorradene måler planleggeren uten noen I/O i veien.

**Én flytform, én nyttelaststørrelse, én samtidighet.** En flyt med ekte I/O, en MQTT-publisering eller en databaseskriving, domineres av I/O-en. Disse tallene er kjøretidens egen overhead på én arbeidsbelastning.

**Halen beveger seg mer enn medianen.** Under metning står alt i kø og køen eier p99, mens medianen er der kostnaden ved å håndtere en forespørsel viser seg.

**Dette er benchmark-flyten.** Lageret bak en varig ledning og skriving til SD-kort måles på siden om varig tilstand.

## Minne

RSS er prosessens eget resident minne, lest fra `/proc`. `podman stats` rapporterer det kjernen belaster containeren med, som kan være mye lavere enn det prosessen faktisk holder.