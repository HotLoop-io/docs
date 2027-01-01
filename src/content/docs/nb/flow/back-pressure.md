---
title: "Køtak som stopper OOM-kill"
description: "Sett et tak på hver kø, velg hva som skjer ved taket, og se hver melding som ikke fikk plass i en graf før den blir en OOM-kill."
---

Den typiske feilen for en flytmotor på en edge-boks er en pod som blåser seg opp til Kubernetes dreper den. Loggen den etterlater forklarer ingenting for den som har vaktetelefonen i hånden. Derfor setter Flow et tak overalt der en melding eller en byte kan hope seg opp. Hver nodes kølengde, toppverdi, blokkerte sendinger og forkastede er målinger du kan tegne i en graf og varsle på. Flow setter også Go-minnegrensen til 85 prosent av containerens grense, så søppeltømmeren jobber hardere etter hvert som heapen nærmer seg. Hvert tak er en skrevet og dokumentert beslutning i [Node-RED-kompatibilitet](/nb/flow/compatibility/), så ingen grense er noen gang en overraskelse.

| Hva som kan hope seg opp | Hva som stopper det |
|---|---|
| Innboksen til en node | Et tak (1024 som standard) og en av fire overflytpolicyer |
| Forsinkelses- og hastighetsbegrensningskøer | Et tak; forbi det avvises meldingen til en Catch-node |
| Trigger-tidtakere | Et tak |
| Utdata fra `exec` | Begrenset per strøm; avkorting gir en feil |
| `exec`-prosesser | En samtidighetsgrense; forbi den avvises de |
| Fillesing | Begrenset, med moduser per linje og i biter |
| HTTP-forespørselskropper | Begrenset |
| Venting på et HTTP-svar | En 504 etter tidsavbrudd |
| TCP-tilkoblinger og rammer | Avgrenset |
| WebSocket-sendekøer | Avgrenset; en treg klient kobles fra |

Du setter overflytpolicyen globalt og overstyrer den per node:

| Policy | Hva som skjer |
|---|---|
| `block` | Avsenderen venter på plass, opptil `blockTimeout`. Mottrykket går oppstrøms, som er det riktige svaret nesten hver gang. |
| `drop-newest` | Meldingen som ankommer forkastes. Telt og varslet. |
| `drop-oldest` | Starten av køen går for å gi plass. Telt og varslet. For «bare den siste målingen betyr noe». |
| `error` | Sendingen avvises og heves til en Catch-node, slik at flyten bestemmer. |

Hver forkasting telles, sendes til redigeringsvinduet som en hendelse og eksporteres som en måling du kan varsle på. Når en grense biter, får du vite det fra en graf og ikke fra en operatør.

## En travel node bremser aldri resten av flyten

Hver nodeinstans har sin egen goroutine og sin egen innboks. Meldinger holder rekkefølgen innenfor en node og kjører parallelt mellom noder. En Function-node som gjør ekte arbeid, opptar én kjerne, så redigeringsvinduet, API-et, websocketen og alle andre flyter går videre.

## To grener kan aldri ødelegge hverandres melding

Når en kobling deler seg, får hver node i den andre enden sin egen kopi av meldingen. To grener som tror de eier den, kan ikke ødelegge den for hverandre. Rekkefølgen du koblet grenene i, endrer aldri hvordan en søskengren oppfører seg, så rekkefølgeavhengige feil kan ikke oppstå her.

Å kopiere en liten melding (en måling og et topic) tar 411 til 453 ns og 680 byte. En kjede på fem noder flytter en melding hvert 1.14 til 1.40 µs, kopier inkludert. Kopiering betyr noe for en stor binær nyttelast. En buffer på 1 MiB koster 128 til 156 µs og en ekstra megabyte på heapen for hver mottaker. Derfor reiser store binære nyttelaster som `ImmutableBytes`, som deler bufferen i stedet for å kopiere den. Den samme meldingen på 1 MiB koster **250 til 279 ns og 360 byte.** Fil- og HTTP-nodene leverer allerede binære nyttelaster slik, så du får det uten å be om det.

## Tellere forblir riktige under last og overlever en omstart

Flyt- og global kontekst har `get` og `set`, og de har også `CompareAndSwap`, `Increment` og `Update`. To grener som gjør les-endre-skriv på én teller, konkurrerer og mister oppdateringer. Med `Increment` er det ingenting å konkurrere om.

Konteksten overlever også en omstart. Flyt-, global og nodekontekst ligger i en SQLite-fil på volumet. Hvert omfang lastes første gang det brukes og skriver i etterkant. En teller eller en lås i en flyt er der du la den da poden kommer tilbake. De atomiske operasjonene er den samme koden som før. Endringer samles i én skriving hvert tredje sekund. En verdi som settes til det den allerede var, skriver ingenting, så et SD-kort ser bare reelle endringer. Et rent stopp skriver alt. En `kill -9` beholder alt fram til siste parti, og `store.context.flushInterval` setter det intervallet. Detaljer, og hva det koster et kort, står i [docs/durable](/nb/flow/durable-state/).
