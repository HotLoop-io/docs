---
title: "Lagre og videresende: behold hver måling"
description: "Merk en kobling som varig, så går meldinger til disk i rekkefølge når noden bak ikke svarer. De overlever kill -9 og kommer fram når den er tilbake."
---

En treg eller stoppet historian trenger aldri å koste deg en måling. Merk en kobling som varig. Så lenge noden i den andre enden henger med, er den en vanlig kobling og skriver ingenting til disk. I det øyeblikket noden slutter å ta imot meldinger, renner koblingen over i den samme SQLite-filen før avsenderen går videre. En pumpe leverer dem deretter eldst først til målet tar imot hver enkelt. Et mål som skriver til en database i ett jafs (InfluxDB gjør det), får partier på opptil 256. Resten får én om gangen. Så når historianen går ned, hoper målingene seg opp på disk i stedet for å blokkere flyten eller bli forkastet. De går inn, i rekkefølge, når den er tilbake. En frisk varig kobling skriver ingenting, så en `kill -9` mister det som lå i minnet, omtrent én avlesning. Det er prisen for en kobling som lar disken din være i fred mens målet er oppe.

```json
{ "id": "count", "type": "function", "ew_durable": ["influx"], "wires": [["influx", "reply"]] }
```

Du trenger ikke skrive nøkkelen for hånd: dobbeltklikk på koblingen i redigeringsvinduet og kryss av for *Durable*.

En varig kobling overlever omstart, beholder rekkefølgen, holder en diskkvote og viser dybden sin som `hotloop_flow_durable_wire_depth`. Kvoten er 256 MiB som standard. Overflytpolicyen til noden i den andre enden avgjør hva som gir etter når disken er full. Leveransen er minst én gang. Den nøyaktige garantien, og hvordan `influxdb out` likevel holder seg korrekt, står i [docs/durable](/nb/flow/durable-state/).

Beviset er `docs/durable/store-and-forward.sh`. Det kjører en ekte InfluxDB 2.9.1 i Podman med tjue målinger i sekundet. Det stopper InfluxDB i ti minutter og henter den tilbake. Flow selv ble drept med `kill -9` én gang midt i avbruddet og én gang midt i tømmingen. Resultatet er 15,982 godtatte målinger og 15,982 lagrede rader, ingen manglet, ingen doblet. En frisk varig kobling skriver ingenting av seg selv. Med konteksten skrevet ut hvert tredje sekund skrev hele prosessen 1.7 MiB i timen med tjue meldinger i sekundet. Det er 0.04 GB i døgnet. Tabellene og kommandoene står i [docs/durable](/nb/flow/durable-state/).

## Gå videre når målet avviser en melding for godt

Som standard prøver en kobling en mislykket melding på nytt, og pausen vokser til fem sekunder. Ingenting bak meldingen flytter seg, og det er helt riktig for en historian som er nede. En feilformet måling som historianen aldri vil ta imot, trenger en utvei, og Flow har en. Den starter når du gir koblingen et fast antall forsøk.

```json
{ "id": "count", "type": "function", "ew_durable": ["influx"], "ew_durable_attempts": { "influx": 20 }, "wires": [["influx", "reply"]] }
```

Gi koblingen et fast antall forsøk, i koblingsdialogen i redigeringsvinduet eller som over. Når målet har avvist én melding så mange ganger, løfter koblingen en feil fra den noden inn i flyten. Meldingen er knyttet til den slik enhver nodefeil bærer den, og koblingen går videre til neste. En Catch-node på den flyten mottar feilen. Den kan parkere meldingen, varsle om den eller skrive den et annet sted, så koble til en. Uten Catch vises feilen i feilsøkingssidepanelet, og meldingen er borte. En Catch ser den samme meldingen to ganger: ved første avvisning, i minnet, og igjen når koblingen gir opp. Tellingen er per melding og ligger i minnet, så en omstart begynner på nytt. `hotloop_flow_durable_wire_given_up_total` teller de oppgitte meldingene, ved siden av dybden. En grense som ikke er et heltall på 1 eller mer, blir rapportert, og koblingen fortsetter å prøve.
