---
title: "Perspective-import"
description: "Gi HotLoop et Ignition Perspective-prosjekt. Hver visning blir et Glass-skjermbilde med oppsett, bindinger, knapper, faceplates og rollekontroller."
---

:::note[Dekker også det som kommer]
Noe av denne siden er nyere enn HotLoop core 4.33.1, så [utgivelsesnotatene](/nb/releases/) sier hva installasjonen din inneholder.
:::

Operatørene dine kjører allerede linja fra et Ignition Perspective-prosjekt. Gi HotLoop prosjektet, så kommer hver visning over som en Glass-skjerm. Den beholder oppsettet, komponentene og fargene og teksten som følger anlegget. Den beholder knappene som skriver, faceplatene og popup-vinduene, sidenavigasjonen og rollesjekkene. Linja kjører fra HotLoop Edge, Gateway eller IoT. De gamle skjermene er kundens data, importert og aldri en del av produktet.

## Gi HotLoop prosjektet: først en prøvekjøring, så importen

Ta en gateway-sikkerhetskopi (`.gwbk`-filen Ignition skriver) eller eksporter prosjektet fra Designer (en `.zip`). Importen er et API-kall og et MCP-verktøy, ikke et skjermbilde. Den lager dusinvis av skjermbilder på én gang.

```sh
curl -X POST -H "Authorization: Bearer $TOKEN" --data-binary @gateway.gwbk \
  'https://gateway/api/dashboards/import/perspective?provider=edge:plc-1&dryRun=true'
```

`provider` sier hvilken HotLoop-enhet hver Ignition-tagprovider er. For eksempel er `[edge]Motor1/Sts_Run` taggen `Motor1/Sts_Run` på enheten `plc-1`. Kjør den med `dryRun=true` først. Rapporten sier alt og lagrer ingenting. Kjør den så uten. Den sjekker hver skjerm og hver tag før den lagrer den første. En import med noe problem lagrer ingenting. Ruten er [`POST /api/dashboards/import/perspective`](/nb/iot/api/). En agent har `perspective_import` ([Agent access](/nb/iot/mcp/)), som er en tørrkjøring med mindre den sier noe annet.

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

Den sier også hva som kom over. Det er elementer etter type, bindinger og handlere. Den lister sikkerhetsnivåene prosjektet sjekker og hvor mange steder som sjekker hvert. Den lister hvilke tagger skjermene skriver.

## Importen armerer akkurat taggene knappene dine skriver

Ignition-tagger kan leses og skrives med mindre de sier noe annet. HotLoop importerer en enhets tagger skrivebeskyttet, fordi noen tusen punkter ikke bør armeres samtidig. Importen finner taggene skjermene skriver ved å kjøre hver handler med parameterne åpneren gir den. En motor-faceplate bygger `devicePath/OCmd_Start` fra stien den ble åpnet med, så ingen handler navngir den rett ut. Importen markerer akkurat de taggene som skrivbare. Svaret lister dem som `armed`. Et punkt på en oppdaget enhet ingen har godtatt, armeres ikke; godta enheten først. En tag Ignition markerer Read_Only, forblir skrivebeskyttet.

Hver skriving møter fortsatt skriveporten, området til taggen, rollen og revisjonssporet. En knapp er aldri en vei utenom dem.

## Sikkerhetsnivåer

Ignitions `isAuthorized` sjekker en persons sikkerhetsnivåer. HotLoop har det samme ([Authentication and users](/nb/iot/authentication/)). En person har navngitte nivåer, som stien `Authenticated/Roles/Maintenance`. En person som har et nivå, møter også nivåene over det på stien.

Importen leser hva hver handlers vakt ber om. En tag en handler bare skriver for en person som er autorisert, får de nivåene som `writeLevels`. Serveren avviser da en skriving til den fra alle som ikke har noen av dem. Det gjelder uansett hvilken skjerm eller klient skrivingen kom fra. En Maintenance-tekniker får nøyaktig Maintenance-skrivingene. En operatør får skrivingene ingen vakt sto foran. En admin har hvert nivå. Rapporten lister dem som `levelled`. Gi en person nivåene deres i Settings, Users, eller `securityLevels` gjennom API-et. Navnene er de prosjektet allerede bruker.

## Det importen lar ligge

* Brukere og roller i gatewayen: rapporten teller nivåene i bruk. Personer opprettes i HotLoop og Vord.
* Gateway-skript (prosjektbiblioteket): en behandler som kaller ett, listes.
* Vision-vinduer og klienttagger.
* Alarmpipelines og varselprofiler: HotLoop har sin egen alarmhåndtering og sine egne varsler, satt opp på sine skjermbilder.
* Taghistorikk: ta den med over med [historikkimporten](/nb/iot/api/), fra Ignitions SQL-historian eller en eksport av den.

## Grenser: hvor stor en sikkerhetskopi, et skjermbilde og et panel kan være

En gateway-sikkerhetskopi er opptil 64 MB. Et skjermbilde som holder et panel, er høyst 4 MiB med bildene inni. Et bilde er høyst 2 MiB, og skaleres ned når det er mer. Et panel har opptil 6 000 elementer, nestet opptil 12 nivåer dypt. En handler kjører høyst 200 000 trinn.
