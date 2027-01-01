---
title: "Perspective-import"
description: "Gi HotLoop et Ignition Perspective-prosjekt. Hver visning blir et Glass-skjermbilde med oppsett, bindinger, knapper, faceplates og rollekontroller."
---

:::note[Dekker også det som kommer]
Denne siden tar også med noen ting som er nyere enn HotLoop core 4.33.1, den siste utgivelsen. Deler av dette finnes kanskje ikke i det du har installert. [Utgivelsesnotatene](/nb/releases/) viser hva som har flyttet seg.
:::

Operatørene dine kjører allerede linja fra et Ignition Perspective-prosjekt, og ingen vil bygge hver visning på nytt for hånd. Gi HotLoop prosjektet, så kommer hver visning over som et Glass-skjermbilde. Hver beholder oppsettet og komponentene sine, og fargene og teksten følger fortsatt fabrikken. Knappene skriver, og faceplates, popups, sidenavigasjon og rollesjekker blir alle med. Linja kjører fra HotLoop Edge, Gateway eller IoT. De gamle skjermbildene er kundens data, importert og aldri en del av produktet.

## Gi HotLoop prosjektet: først en prøvekjøring, så importen

Ta en gateway-sikkerhetskopi (`.gwbk`-filen Ignition skriver) eller eksporter prosjektet fra Designer (en `.zip`). Importen er et API-kall og et MCP-verktøy, ikke et skjermbilde. Den lager dusinvis av skjermbilder på én gang.

```sh
curl -X POST -H "Authorization: Bearer $TOKEN" --data-binary @gateway.gwbk \
  'https://gateway/api/dashboards/import/perspective?provider=edge:plc-1&dryRun=true'
```

`provider` sier hvilken HotLoop-enhet hver Ignition-tagleverandør er. For eksempel er `[edge]Motor1/Sts_Run` taggen `Motor1/Sts_Run` på enheten `plc-1`. Kjør den med `dryRun=true` først, for rapporten sier alt og lagrer ingenting. Kjør den så uten. Den sjekker hvert skjermbilde og hver tag før den lagrer det første, så en import med et problem lagrer ingenting. Ruten er [`POST /api/dashboards/import/perspective`](/nb/iot/api/), og en agent har `perspective_import` ([Agenttilgang](/nb/iot/mcp/)), som er en prøvekjøring med mindre noe annet sies.

Importen trenger to ting fra installasjonen. Det første er taggene skjermbildene leser og skriver, importert på enheten først. Taggene i prosjektet kommer med tagimporten til enheten. Det andre er en enhet for hver leverandør. Hver tag som ikke finnes, står i rapporten.

## Visninger, bindinger, handlere og popups kommer over slik de var

| Perspective | I HotLoop |
|---|---|
| En visning | Et Glass-skjermbilde med ett **panel**-kort ([HotLoop Glass](/nb/iot/dashboards/)) |
| En side og adressen dens | Panelets `route`; navigasjonen finner siden med den |
| Delte øvre og nedre docks (topptekst, navigasjonslinje) | `docks`, tegnet på hver side |
| Koordinatbeholdere, prosent og faste | Bokser som plasserer barna sine etter brøkdel eller piksel |
| Etiketter, knapper, vippebrytere, tekstfelt, numerisk inntasting, bilder, fremdriftslinjer | De samme elementene, stilt slik de var |
| Alarmstatus og journaltabeller | Den levende alarmlisten og alarmhistorikken |
| En innebygd visning | Et panel tegnet inne i panelet, med parameterne sine |
| Uttrykks- og egenskapsbindinger | Uttrykksspråket panelet evaluerer live: `tag()`, `if()`, `isGood()`, `getBit()`, `numberFormat()`, `isAuthorized()` og resten |
| Skripttransformasjoner på en binding | Samme skript, kjørt på den bundne verdien |
| Hendelsesbehandlere (trykk, slipp, endring, oppstart) | Samme Python, kjørt i nettleseren |
| `system.tag.readBlocking`, `writeBlocking`, `writeAsync` | Lesing og skriving av taggen gjennom `POST /api/write`, med personens navn på |
| `system.perspective.openPopup`, `closePopup`, `navigate` | En faceplate åpnes med parameterne sine, lukkes, og siden skifter |
| `system.perspective.isAuthorized` | En kontroll av sikkerhetsnivåene personen har |
| `system.alarm.queryStatus`, `system.date.*`, `time.sleep`, `invokeAsynchronous` | Det samme |
| Et bilde i gatewayens bildemappe | Inne i panelet (et bilde som er for stort for et skjermbilde skaleres ned, og rapporten sier det) |

Et faceplate som betjener hver motor på en linje er ett panel. Det åpnes med hver motors parametere, slik det var.

## Rapporten nevner hver visning og hvert element som ikke kom over

Ingenting forkastes i det stille. Rapporten lister, med visningen og elementet:

* hver komponent uten tilsvarende (for eksempel en `ia.display.gauge`),
* hver egenskap og stil et panel ikke setter,
* hver handler som kaller noe Glass ikke kjører (`system.net.httpGet`, `system.db.runQuery`, `system.perspective.login`), med navn,
* hver binding eller transformasjon som ikke lar seg lese,
* hvert bilde som ble skalert for å passe,
* hver tagg-leverandør uten enhet, og hver tagg som ikke er her.

Den sier også hva som kom over, så du ser elementer etter type, bindinger, handlere og hvilke tagger skjermbildene skriver. Den lister sikkerhetsnivåene prosjektet sjekker og hvor mange steder hvert sjekkes.

## Importen armerer akkurat taggene knappene dine skriver

Ignition-tagger er lese- og skrivbare med mindre noe annet sies. HotLoop importerer taggene til en enhet som skrivebeskyttet, og armerer aldri noen tusen punkter på én gang. Importen finner taggene skjermbildene skriver ved å kjøre hver handler med parameterne åpneren gir den. Så en motor-faceplate som bygger `devicePath/OCmd_Start` av stien den ble åpnet med, blir funnet, selv om ingen handler navngir taggen rett ut. Den markerer akkurat de taggene som skrivbare, og svaret lister dem som `armed`. Et punkt på en oppdaget enhet ingen har godkjent, blir ikke armert, så godkjenn enheten først. En tag Ignition markerer som Read_Only, forblir skrivebeskyttet.

Hver skriving møter fortsatt skriveporten, området til taggen, rollen og revisjonssporet. En knapp er aldri en vei utenom dem.

## Sikkerhetsnivåer

`isAuthorized` i Ignition sjekker sikkerhetsnivåene til en person. HotLoop har det samme ([Innlogging, roller og brukere](/nb/iot/authentication/)). Nivåer har navn, en person har dem, og et nivå er en sti som `Authenticated/Roles/Maintenance`. En person som har et nivå, oppfyller også nivåene over det på stien.

Importen leser hva vakten til hver handler ber om. En tag som en handler bare skriver for en autorisert person, får de nivåene som `writeLevels`. Serveren avviser så en skriving fra alle som ikke har noen av dem, uansett hvilket skjermbilde eller hvilken klient som sendte den. En vedlikeholdstekniker får akkurat vedlikeholdsskrivingene, en operatør får skrivingene ingen vakt stod foran, og en admin har hvert nivå. Rapporten lister dem som `levelled`. Gi en person nivåene sine i Innstillinger, Brukere, eller med `securityLevels` gjennom API-et. Navnene er de prosjektet allerede bruker.

## Det importen lar ligge

* Brukere og roller i gatewayen: rapporten teller nivåene i bruk. Personer opprettes i HotLoop og Vord.
* Gateway-skript (prosjektbiblioteket): en behandler som kaller ett, listes.
* Vision-vinduer og klienttagger.
* Alarmpipelines og varselprofiler: HotLoop har sin egen alarmhåndtering og sine egne varsler, satt opp på sine skjermbilder.
* Taghistorikk: ta den med over med [historikkimporten](/nb/iot/api/), fra Ignitions SQL-historian eller en eksport av den.

## Grenser: hvor stor en sikkerhetskopi, et skjermbilde og et panel kan være

En gateway-sikkerhetskopi er opptil 64 MB. Et skjermbilde som holder et panel, er høyst 4 MiB med bildene inni. Et bilde er høyst 2 MiB, og skaleres ned når det er mer. Et panel har opptil 6 000 elementer, nestet opptil 12 nivåer dypt. En handler kjører høyst 200 000 trinn.
