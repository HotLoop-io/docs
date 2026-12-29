---
title: "Perspective-import"
description: "Gi HotLoop et Ignition Perspective-prosjekt. Hver visning blir et Glass-skjermbilde med oppsett, bindinger, knapper, faceplates og rollekontroller."
---

Operatørene dine kjører allerede linjen fra et Ignition Perspective-prosjekt. Gi HotLoop prosjektet, så kommer hver visning over som et Glass-skjermbilde. Det beholder oppsettet, komponentene, og fargene og tekstene som følger anlegget. Det beholder knappene som skriver, faceplates og popup-vinduer, sidenavigasjonen og rollekontrollene. Linjen kjører fra HotLoop Edge, Gateway eller IoT. De gamle skjermbildene er kundens data, importert og aldri en del av produktet.

## Slik bruker du det

Ta en gateway-sikkerhetskopi (`.gwbk`-filen Ignition skriver) eller eksporter prosjektet fra Designer (en `.zip`). Importen er et API-kall og et MCP-verktøy, ikke et skjermbilde. Den lager dusinvis av skjermbilder på én gang.

```sh
curl -X POST -H "Authorization: Bearer $TOKEN" --data-binary @gateway.gwbk \
  'https://gateway/api/dashboards/import/perspective?provider=edge:plc-1&dryRun=true'
```

`provider` sier hvilken HotLoop-enhet hver Ignition-tagg-leverandør er. For eksempel er `[edge]Motor1/Sts_Run` taggen `Motor1/Sts_Run` på enheten `plc-1`. Kjør den først med `dryRun=true`. Rapporten sier alt og lagrer ingenting. Kjør den deretter uten. Den sjekker hvert skjermbilde og hver tagg før den lagrer det første. En import med et hvilket som helst problem lagrer ingenting. Ruten er [`POST /api/dashboards/import/perspective`](/nb/iot/api/). En agent har `perspective_import` ([Agenttilgang](/nb/iot/mcp/)), som er en prøvekjøring med mindre noe annet sies.

Importen trenger to ting fra installasjonen. For det første taggene skjermbildene leser og skriver, importert på enheten først. Prosjektets tagger kommer med enhetens tagg-import. For det andre en enhet for hver leverandør. En tagg som ikke er der listes, hver eneste, i rapporten.

## Hva som kommer med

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

## Rapporten

Ingenting forkastes i det stille. Rapporten lister, med visningen og elementet:

* hver komponent uten tilsvarende (for eksempel en `ia.display.gauge`),
* hver egenskap og stil et panel ikke setter,
* hver behandler som kaller noe Glass ikke kjører (`system.net.httpGet`, `system.db.runQuery`, `system.perspective.login`), ved navn,
* hver binding eller transformasjon som ikke lar seg lese,
* hvert bilde som ble skalert for å passe,
* hver tagg-leverandør uten enhet, og hver tagg som ikke er her.

Den sier også hva som kom over. Det er elementer etter type, bindinger og behandlere. Den lister sikkerhetsnivåene prosjektet sjekker og på hvor mange steder hvert sjekkes. Den lister hvilke tagger skjermbildene skriver.

## Taggene knappene skriver

Ignition-tagger er lese- og skrivbare med mindre noe annet står. HotLoop importerer en enhets tagger skrivebeskyttet, fordi noen tusen punkter ikke bør gis skrivetilgang på én gang. Importen finner taggene skjermbildene skriver ved å kjøre hver behandler med parameterne åpneren gir den. En motor-faceplate bygger `devicePath/OCmd_Start` fra stien den ble åpnet med, så ingen behandler nevner den direkte. Importen markerer nøyaktig de taggene som skrivbare. Svaret lister dem som `armed`. Et punkt på en oppdaget enhet ingen har godtatt, gis ikke skrivetilgang; godta enheten først. En tagg Ignition markerer Read_Only forblir skrivebeskyttet.

Hver skriving møter fortsatt skrivegrinda, taggens område, rollen og revisjonssporet. En knapp er ikke en måte å komme utenom dem.

## Sikkerhetsnivåer

Ignitions `isAuthorized` sjekker en persons sikkerhetsnivåer. HotLoop har det samme ([Autentisering og brukere](/nb/iot/authentication/)). En person har navngitte nivåer, som stien `Authenticated/Roles/Maintenance`. En person som har ett nivå oppfyller også nivåene over det på stien.

Importen leser hva vakten i hver behandler ber om. En tagg en behandler bare skriver for en autorisert person, får de nivåene som `writeLevels`. Serveren avviser da en skriving til den fra alle som ikke har noen av dem. Det gjelder uansett hvilket skjermbilde eller hvilken klient skrivingen kom fra. En vedlikeholdstekniker får akkurat vedlikeholdsskrivingene. En operatør får skrivingene ingen vakt sto foran. En administrator har alle nivåer. Rapporten lister dem som `levelled`. Gi en person nivåene sine i Innstillinger, Brukere, eller `securityLevels` gjennom API-et. Navnene er de prosjektet allerede bruker.

## Det importen lar ligge

* Brukere og roller i gatewayen: rapporten teller nivåene i bruk. Personer opprettes i HotLoop og Vord.
* Gateway-skript (prosjektbiblioteket): en behandler som kaller ett, listes.
* Vision-vinduer og klienttagger.
* Alarmpipelines og varslingsprofiler: HotLoop har sin egen alarmhåndtering og varsling, satt opp i deres skjermbilder.
* Tagghistorikk: ta den med over med historikkimporten (HISTORIAN-IMPORT.md), fra Ignitions SQL-historiker eller en eksport av den.

## Grenser

En gateway-sikkerhetskopi på opptil 64 MB. Et skjermbilde som inneholder et panel er høyst 4 MiB med bildene inni. Et bilde er høyst 2 MiB, skalert ned for å passe når det er større. Et panel har opptil 6 000 elementer, nestet opptil 12 nivåer dypt. En behandler kjører høyst 200 000 trinn.
