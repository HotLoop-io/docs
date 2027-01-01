---
title: "HotLoop Cascade: jobber som overlever omstart"
description: "Få anlegget til å snakke med alt annet med arbeidsflyter med sjekkpunkter, der et nytt forsøk er en rad i databasen, i én statisk Go-binærfil."
---

Cascade får anlegget til å snakke med alt annet, og holder det i gang når en forbindelse brytes. Et alarm, en webhook, en tidsplan, en ny rad eller et MQTT-byks blir en samling elementer. Elementene går gjennom steg som kaller ekte systemer med ekte legitimasjon. Starter boksen på nytt eller dør en worker halvveis, overtar en annen worker ved neste uferdige steg. Hvert ferdige steg får et sjekkpunkt, så jobben fortsetter innen et minutt. Et steg som ble avbrutt, kjøres på nytt med samme idempotensnøkkel. Er et API nede, venter et steg med retry-policy og prøver igjen. Hvert nye forsøk er en rad i databasen, så det overlever en omstart.

Det er én statisk Go-binærfil. Kjør den på SQLite på en rimelig boks, eller på Postgres med så mange k3s-workere du vil. Postgres er også køen, så en anleggsklynge har ingen Redis å drifte.

## Det Cascade holder trygt og åpent

Cascade holder anlegget i samtale med alt annet, og fire valg gjør det trygt for utstyret og teamet ditt.

**Utstyret ditt beveger seg bare gjennom Safe writes.** Cascade leser og abonnerer, mens alt som flytter en ventil eller endrer et settpunkt går gjennom HotLoops Safe writes. Revisjonen i skriveporten ser derfor hver skriving, uansett hvilken arbeidsflyt som startet den. Revisjonssporet ditt forblir ærlig fordi ingen arbeidsflyt har en bakdør til PLS-en.

**Uttrykk forblir små, trygge og endelige.** Feltuttrykk bruker expr, det samme lille språket som HotLoops automatiseringer bruker. Det avsluttes alltid og rører ikke OS, nettverk eller filsystem, så expr er trygt i hvert felt. JavaScript lever på nøyaktig ett sted. Code-steget kjører det i en egen, innelåst prosess uten hemmeligheter, uten nettverk og uten filsystem. Holder du JavaScript ute av alle andre felt, holder du fjernkjøring av kode ute av dem.

**Hver funksjon kommer til alle.** SSO, påtvunget MFA, RBAC, revisjon, versjonshistorikk, API-nøkler med avgrenset omfang og HA-workere kommer til alle. Det finnes ingen lisenssjekk noe sted i koden, så ingenting tas tilbake senere.

**Cascade kjører uten skyen.** Det finnes ingen lisensserver og ingen skyavhengighet. De eneste forbindelsene som forlater boksen, er kallene stegene dine gjør og OTLP-endepunktet du oppgir. Hvert kall et steg gjør, går gjennom én egress-policy. Ingenting sendes noe sted før du oppgir det.

## Sett Cascade i arbeid på anlegget ditt

Hvert ferdige steg får et sjekkpunkt, så en jobb tar opp igjen der den stoppet etter et avbrudd. [Kjør Cascade](/nb/cascade/running/), kjør det [med Podman Quadlet](/nb/cascade/quadlet/) eller les [veikartet for Cascade](/nb/cascade/roadmap/). Bruker du det på et anlegg? [Bruke HotLoop i en bedrift](/nb/business/) dekker lisensiering og hvordan du når oss.
