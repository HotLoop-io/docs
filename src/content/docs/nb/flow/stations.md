---
title: "Sending til en tenants stasjoner"
description: "Én flytfil og FlowLab-diagrammene den inneholder til hver Flow-installasjon en tenant kjører, én om gangen, sjekket etter hver, og tilbakestilt ved feil."
---

En tenant i EmberNET kan kjøre flere HotLoop Flow-installasjoner, én ved hvert anlegg eller hver linje. Vi kaller hver av dem en stasjon. Denne siden legger én flytfil, og dermed ett sett FlowLab-diagrammer, ut på alle, sjekker hver enkelt og setter en stasjon tilbake hvis den feiler.

Kort sagt pusher `hotloop-flow stations push -tenant acme -file flows.json` til stasjonene EmberNET viser som kjørende for `acme`, én om gangen. Er en stasjon ikke i orden etterpå, går akkurat den tilbake til det den hadde, og pushen stopper. Hvis filen ville startet en kjørende logger på nytt, skjer ingenting før du har godkjent omstarten.

## Hvor stasjonene kommer fra

Ingen skriver inn en stasjon. Listen er den EmberNET-dashbordet viser som kjørende for tenanten, den samme som på siden Running Apps. Den inneholder hver app med etiketten `hotloop-flow` som kjører og tilhører tenanten. En stasjon nås på Flux-adressen sin når dashbordet oppgir en, ellers på klusteradressen. Kjør pushen fra et sted der den adressen kan slås opp.

Tenanten oppgis alltid, og en push gjelder bare den ene tenanten. Dashbordet spørres med dashbordtokenet ditt og holder deg til tenantene du kan se. Svaret sjekkes en gang til: En rad som kommer for en annen tenant, forkastes og telles, aldri brukes. En tenant uten kjørende Flow svarer med en feil.

## Kommandoen

```bash
hotloop-flow stations list -tenant acme
hotloop-flow stations push -tenant acme -file flows.json -note "new line 3 logger"
```

Dashbordadressen kommer fra `-dashboard` eller `HOTLOOP_FLOW_DASHBOARD_URL`, og tokenet fra `-dashboard-token-file` eller `HOTLOOP_FLOW_DASHBOARD_TOKEN`. Tokenet stasjonene godtar, kommer fra `-token-file` eller `HOTLOOP_FLOW_TOKEN`, som for `hotloop-flow deploy`. Lag det med `hotloop-flow token`, og gi hver stasjon det tokenet som et API-token med `flows.read`, `flows.write` og `status.read`. Et vanlig deploy-token har bare de to første, og sjekken trenger det tredje for å lese diagrammene til hver stasjon. Stasjonene til én tenant bruker samme token.

| Flagg | Hva det gjør |
|---|---|
| `-dry-run` | Planlegger hver stasjon og endrer ingen. Viser hva som er i drift, hva hver ville startet på nytt, og hvilke som ikke kunne planlegges. |
| `-confirm-restart` | Du godtar at kjørende loggere kan startes på nytt av denne sendingen. |
| `-window 02:00-04:00` | Timene da en omstart er godtatt på forhånd, i `-window-zone` (et IANA-navn, UTC hvis utelatt). En sending innenfor vinduet fortsetter. Det kan gå over midnatt, `22:00-02:00`. |
| `-settle 5s` | Hvor lenge en stasjons diagrammer får på seg til å starte før sjekken regner dem som ikke kjørende. |
| `-json` | Rapporten som JSON. |

Utgangsstatus 0 betyr at hver stasjon er ferdig. Status 3 betyr at en stasjon feilet og pushen stoppet, og 4 at pushen venter på at du godkjenner omstarter. Status 5 betyr at stasjoner ble hoppet over fordi de ikke svarte eller ikke kan planlegges.

## Hva en sending gjør

Først planlegger den alle stasjonene uten å endre noen. For hver stasjon leser den den kjørende flytfilen og revisjonen, finner deploy-posten den kan gå tilbake til og lister diagrammene. Så regner den ut hvilke kjørende loggere filen ville startet på nytt. Trenger ingenting et ja, går den stasjon for stasjon i navnerekkefølge.

1. **Deploy** filen med revisjonen planen så, slik at en deploy noen gjorde i mellomtiden avvises og aldri overskrives. Bare det som er endret, starter på nytt. Legitimasjon reiser aldri med. Hver stasjon beholder sine egne passord, og skriving til et instrument forblir av til noen på den stasjonen slår det på.
2. **Sjekk.** Stasjonen må svare med revisjonen alle stasjoner skal ha. Revisjonen kommer fra innholdet i filen, så samme fil er samme revisjon overalt. Pushen sier hva den er før den starter. Hvert diagram i filen som starter av seg selv, må være på stasjonen, uten problemer, og kjøre eller være ferdig innen roingstiden. En node som ikke startet, får også sjekken til å feile.
3. **En stasjon som feiler sjekken, går tilbake.** Den rulles tilbake til deployen den var på, som en egen deploy, og det kontrolleres at den er på den gamle revisjonen. Pushen stopper der.

Rapporten sier hva som skjedde med hver stasjon:

| Status | Betydning |
|---|---|
| `done` | Utrullet og bestått sjekken. |
| `unchanged` | Allerede på denne revisjonen, og diagrammene er som de skal. |
| `failed` | Ikke utrullet (stasjonen avviste det, eller noen rullet ut i mellomtiden), eller allerede på denne revisjonen og ikke i orden. Ingenting ble endret. |
| `reverted` | Feilet sjekken og er tilbake på revisjonen den hadde. |
| `revert-failed` | Feilet sjekken og kunne ikke settes tilbake. Denne trenger et menneske. |
| `skipped` | Ikke rørt. Den svarte ikke, eller den har ingen utrullingspost for sin gjeldende revisjon, så en mislykket sending kunne ikke vært angret der. Rull ut til den én gang for hånd, eller fiks forbindelsen, og send på nytt. |
| `not-started` | Sendingen stoppet før denne stasjonen. Den er som den var. |
| `planned` | Svaret fra en prøvekjøring. |

Stasjoner som ble hoppet over, stopper ikke pushen. En push kan gjentas: En stasjon som allerede er på revisjonen, står som `unchanged`, så en ny push fullfører bare det den første ikke rakk.

## Omstarter

Et diagram som starter av seg selv, er en logger. Å deploye et endret diagram starter det på nytt, og et fjernet stopper. En push som ville gjort det med en kjørende logger, stopper før den rører noe. Rapporten navngir hver stasjon og hver logger. Så slipper én av tre ting den videre:

- du svarer ja på spørsmålet, når kommandoen kjøres i en terminal;
- du oppgir `-confirm-restart`;
- klokkeslettet er innenfor vinduet du ga med `-window`.

Ingenting starter på nytt uten en av dem. Et diagram som ikke er endret, beholder kjøringen sin, og et nytt starter bare.

## Fra en instans, og for en agent

En instans kan pushe til stasjonene i sin egen tenant gjennom admin-API-et, og MCP-verktøyene `list_stations` og `push_to_stations` bruker den veien. Sett alle fire av disse, i konfigurasjonsfilen under `stations:` eller som miljøvariabler. Rutene `GET /stations` og `POST /stations/push` dukker da opp. Uten dem finnes de ikke.

| Innstilling | Miljø | Hva det er |
|---|---|---|
| `stations.dashboardUrl` | `HOTLOOP_FLOW_STATIONS_DASHBOARD_URL` | EmberNET-dashbordet som kjenner tenantens installasjoner. |
| `stations.tenant` | `HOTLOOP_FLOW_STATIONS_TENANT` | Den ene tenanten denne instansen sender for. En forespørsel kan ikke oppgi en annen. |
| `stations.dashboardTokenFile` | `HOTLOOP_FLOW_STATIONS_DASHBOARD_TOKEN_FILE` | En fil med dashbordtokenet. |
| `stations.deployTokenFile` | `HOTLOOP_FLOW_STATIONS_DEPLOY_TOKEN_FILE` | En fil med utrullingstokenet stasjonene godtar. |

I charten er de `stations.dashboardUrl`, `stations.tenant`, `stations.dashboardTokenSecret` og `stations.deployTokenSecret`, hver Secret med ett token og montert som fil. Med Podman og Quadlet er de de fire miljøvariablene og de to monterte hemmelighetene i [Deploy Flow](/nb/flow/deploying/). Sett alle fire eller ingen: En chart-rendering med bare noen avvises, og det samme gjelder en oppstart med bare noen.

`POST /stations/push` trenger `flows.write` og tar `{flows, note, confirmRestart, window, windowZone, dryRun}`. Utelater du `flows`, pusher den det denne instansen kjører. Den svarer med samme rapport pluss `ok`, og en push står i revisjonsloggen som `stations.push`. `GET /stations` trenger `flows.read`. En push som venter på et ja, svarer med `needsConfirm` true og har ikke endret noe. Send den på nytt med `confirmRestart` eller et vindu.

## Det det har kjørt mot

En stand-in serverte dashbordets svar, fordi dashbordet trenger en innlogget person og en klynge. Formen på dashbordets liste ble lest fra det ekte dashbordet for en ekte tenant. Sjekk med `stations list` og `-dry-run` at adressen dashbordet oppgir, kan nås fra stedet du kjører pushen.
