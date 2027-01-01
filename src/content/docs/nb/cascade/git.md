---
title: "Git, miljøer og beskyttede instanser"
description: "Hold en prosjekts workflows i et Git-repo, kall en instans utvikling eller produksjon, og la produksjon endres bare ved å hente."
---

:::note[Dekker også det som kommer]
Noe av denne siden er nyere enn HotLoop Cascade 1.9.5, så [utgivelsesnotatene](/nb/releases/) sier hva installasjonen din inneholder.
:::

Et prosjekts workflows kan ligge i et Git-repo. Du bygger på en utviklingsinstans og pusher, og en produksjonsinstans henter de samme workflowene. Dermed har hver endring i det som kjører på linjen en forfatter, en melding og en commit du kan gå gjennom. En produksjonsinstans kan beskyttes, og da endres workflowene ikke på noen annen måte.

## Koble til et prosjekt

På skjermen Projects åpner du et prosjekt og bruker kortet **Git**. Det spør etter repo-adressen, grenen, en mappe i repoet og en pålogging. Gjennom API-et er det `PUT /api/v1/projects/{project}/git`, og gjennom MCP `connect_git`.

* Adressen er `https://`, uten pålogging i seg. HTTP fungerer for en server på ditt eget nettverk. SSH-adresser avvises.
* Påloggingen er en legitimasjon av typen **Git repository login**. Den holder et brukernavn og et token eller passord, forseglet i hvelvet. Et repo som ikke trenger pålogging, tar ingen. Legitimasjonen må ligge i prosjektet eller være delt inn i det.
* Grenen er `main` som standard, og en gren som ikke finnes ennå lages av den første pushen. Mappen er der prosjektets filer havner: tom betyr øverst i repoet.
* Hvert kall går gjennom utgangspolicyen. En Git-server på anleggsnettverket ditt må tillates med vertsnavn eller adresse i `HOTLOOP_CASCADE_EGRESS_ALLOW`.

Å koble et prosjekt til et annet repo eller en annen mappe glemmer det som var i takt med det gamle.

## Hva som ligger i repoet

Én fil per workflow, i mappen: `oven-setpoint--0197b2a4-....yaml`, workflowens navn og id. Filen er workflowen slik Cascade lagrer den. Id-en gjør den til den samme workflowen på hver instans. Så en workflow hentet inn i produksjon beholder id-en sin, og å gi den nytt navn i editoren flytter filen. Legitimasjon havner aldri i repoet, og det gjør heller ikke variabler, kjøringer eller hvem som er medlem av prosjektet. De er forskjellige mellom miljøer, så en workflow viser til en legitimasjon ved sporet den fyller.

En workflows evalueringstilfeller (`docs/AI.md`) følger med ved siden av som `oven-setpoint--0197b2a4-....eval.jsonl`. En beskyttet instans kan holde igjen en henting til tilfellene til en endret workflow oppfyller prosjektets evalueringsport.

En håndskrevet fil fungerer også. Kall den `anything--<a new uuid>.yaml`, eller bare `<uuid>.yaml`, og neste henting gjør den til en workflow.

## Status, push og pull

`GET .../git/status` (`git_status`) stiller hver workflow ved siden av repoet:

| Tilstand | Betydning |
|---|---|
| i takt | Lik på begge sider. |
| bare her | Aldri pushet. |
| bare i repoet | Aldri hentet. |
| endret her | Endret her siden siste synk; push den. |
| endret i repoet | Endret der siden siste synk; hent den. |
| endret på begge sider | En konflikt. |
| ulik, aldri synkronisert | På begge sider, ulik, og aldri i takt. |
| slettet i repoet, slettet her | Borte på én side siden siste synk. |

**Push** (`POST .../git/push`, `git_push`) skriver hver workflow som ikke allerede er i repoet. Den committer dem som personen som pushet, med meldingen de ga, og pusher. En workflow slettet her får filen fjernet. Å pushe igjen uten endringer lager ingen commit. En workflow endret i repoet siden siste synk blir latt i fred og rapportert. Å pushe den ville slettet den endringen. Hent først, eller push med `force` for at denne instansen skal vinne.

**Pull** (`POST .../git/pull`, `git_pull`) får prosjektet til å samsvare med repoet. Nye filer blir workflows, slått av til noen slår dem på. Filer som endret seg blir nye versjoner, i workflowens historikk, med versjonen de erstattet. Ingenting går tapt på veien. En workflow endret her og ikke pushet beholdes. En konflikt rapporteres og lates i fred, med mindre `force` sier at repoet vinner. En workflow slettet i repoet slettes her bare når du sender `prune`. En ny versjon av en aktiv workflow som ikke ville kjørt, avvises og rapporteres, og settes ikke på plass.

Hvert svar lister hver workflow med det som ble gjort med den. Svaret er created, updated, deleted, pushed, removed, kept, eller refused med grunnen.

Push og pull krever at du kan redigere workflows i prosjektet (pull må opprette dem, og `prune` slette dem). Status må lese dem, og å koble til og fra krever `project.update`. Revisjonsloggen registrerer `git.connected`, `git.pushed`, `git.pulled` og `git.disconnected`.

## Miljøer

En instans har et navn på hva den er, som `development` eller `production`. Et merke øverst på hver skjerm viser det. Sett det på siden Settings, eller med `HOTLOOP_CASCADE_ENVIRONMENT` (chartets `environment`-verdi). Variabelen vinner og kan ikke endres fra editoren.

Måten å drive miljøer på er ett repo og én gren per forfremmelsesløp. Utviklingsinstansen pusher til en gren. Din eksisterende prosess går gjennom og slår sammen endringen i Git, og produksjonsinstansen henter grenen den følger. Ulike miljøer har egen legitimasjon, egne variabler og egne prosjekter, fordi disse ikke ligger i repoet.

## Beskyttede instanser

En beskyttet instans nekter å få workflowene sine endret for hånd. Editoren, API-et og MCP nekter å opprette, lagre, gjenopprette eller slette en workflow, og meldingen sier hvorfor. Editoren slutter å tilby disse handlingene. Instansen henter fortsatt fra Git, for det er slik workflowene endres, og den pusher ikke dit. Alt som er ulikt mellom miljøer forblir åpent. Det gjelder legitimasjon, variabler, å kjøre workflows, å lese kjøringer og å slå en workflow av eller på.

En eier eller administrator slår den på fra siden Settings. Eller sett `HOTLOOP_CASCADE_PROTECTED=true`, som er chartets `protected`-verdi. Utrullingens verdi er instansens egen: ingen innstilling, rute eller verktøy kan slå den av.
