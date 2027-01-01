---
title: "HotLoop for CODESYS: skjermer ved PLS-en"
description: "Gi CODESYS-PLS-en din skjermer, alarmer og historikk ved siden av runtime, lest over dens egen OPC UA-server, uten å installere noe i CODESYS."
sidebar:
  label: "Oversikt"
---

Operatørene dine trenger en skjerm, og PLS-en trenger ingen nedlasting for å gi dem en. HotLoop for CODESYS er HotLoop som kjører på samme node som en CODESYS-runtime. Den leser PLS-ens variabler gjennom runtimens egen OPC UA-server. Den legger dem på skjermer for en panel-PC, en telefon eller en vegg. Den løfter alarmer på dem og lagrer historikken. Ingenting installeres i CODESYS, og ingenting skriver til PLS-en. Det er skjermen du ellers ville bygget i CODESYS WebVisu, tegnet utenfor runtime. Operatørene får en skjerm uten nedlasting til PLS-en, og PLS-en får et ekstra par øyne som ikke avhenger av noe annet på noden.

Det er ett av åtte HotLoop-produkter, med sin egen utgivelseslinje. Det nyeste chartet er {{codesys}}, publisert 2026-12-20. Under ligger HotLoop Edge, så alt på [Edge-sidene](/nb/edge/overview/) gjelder også her.

![Glass-skjermbildet Line 2: fire verdikort, en måler, en femten minutters trend og en alarmliste](/codesys/screen.png)
![Det samme, i mørkt](/codesys/screen-dark.png)

Disse skjermene kommer fra en ekte kjøring: HotLoops standardgrensesnitt som leser en CODESYS Control for Linux SL 4.22.0.0-runtime. PLS-programmet er HotLoops demo, så tallene er demoens. [Profilen](/nb/codesys/profile/) leverer merkelappene (Line 2, Mixer temperature, Riverside Bottling).

## Tre deler gir deg en fungerende skjerm

| Del | Hva det er | Hvor det ligger |
|---|---|---|
| Chartet `hotloop-codesys` | En innpakning rundt `hotloop-edge` med standardverdier for en kjøretid på en node: SQLite, én replika, og hver funksjon i HotLoop Edge slått på. Hver chart-rettelse i HotLoop når det. | `{{codesysChartRepo}}` |
| Provisioneren | Én statisk Go-binær som bruker en profil på HotLoop og holder den riktig. Den har ingen profil selv. | `ghcr.io/hotloop-io/hotloop-provision` |
| En profil | Én JSON-fil: enheten, variablene som skal beholdes, alarmene og ett skjermbilde. Den ene inndataen du gir. | En Secret i installasjonens navnerom, [beskrevet her](/nb/codesys/profile/) |

## Les hver variabel med navnet programmereren ga den

CODESYS dokumenterer én måte for en tredjepart å lese en kontrollers variabler på, og det er runtimens egen OPC UA-server. PLS-en publiserer det du vil se med en Symbol Configuration i IDE-et. HotLoop leser variablene med navnene programmereren ga dem, som `Application.GVL_Line.rTemp`, og ikke med en node-id. Symbol Configuration er den eneste endringen i PLS-prosjektet. CODESYS Gateways kanalprotokoll er ikke dokumentert for tredjeparter, så HotLoop bruker OPC UA.

HotLoop-kjernens CODESYS-kobling gjør lesingen. Den er OPC UA-driveren pluss det en CODESYS-PLS trenger oppå. Den oppdager hva applikasjonen eksporterer og hvilke typer den har, og går gjennom arrayer og strukturer til ett punkt per felt. Den kobler til igjen av seg selv etter en omstart eller en nedlasting, og skjærer hver forespørsel ned til grensene runtime publiserer. [Protokollsiden](/nb/iot/protocols/) har koblingens referanse fra HotLoop 4.19.4, og sier hva koblingen ble verifisert mot og hva den ikke ble.

## Provisioneren holder skjermene dine riktige av seg selv

Så snart HotLoop og nodens egen runtime begge svarer, setter provisioneren opp profilens enhet, variabler, alarmer og skjerm, og ser så etter igjen hvert femte minutt. En variabel PLS-en har fått siden legges til, og en PLS-en ikke lenger har leses som dårlig med serverens årsak. Skjermen og alarmene lages hvis de mangler. De erstattes bare når profilens `revision` er høyere enn den som lagde dem, så en endring en person har gjort overlever til en nyere profil kommer.

## Skrivebeskyttet fra grunnen av, uten å legge noe til runtime

- **PLS-en din forblir skrivebeskyttet.** Hver tag provisioneren setter opp er skrivebeskyttet, og profilen markerer ingen som skrivbar. Når en person armerer en tag senere, har både [skriveporten](/nb/gateway/write-gate/) og PLS-ens egne symbolrettigheter noe å si.
- **Runtime forblir urørt.** HotLoop legger ikke til noe bibliotek, noen task eller noen agent.
- **Noden din forblir lett.** HotLoop bruker SQLite på nodens egen lagring med én replika, så det er ingen databasepod.
- **Skjermene dine overlever en tapt lenke.** Begge podene tåler en utilgjengelig eller ikke-klar node uten tidsgrense, og toleransene ligger i chartet. [Slik står det til](/nb/codesys/where-it-stands/) sier hva som er kjørt på en ekte node.

## Sett skjermer ved PLS-en din i dag

HotLoop står ved siden av runtime og leser den gjennom dens egen OPC UA-server. PLS-prosjektet ditt endres bare av Symbol Configuration. [Installer HotLoop for CODESYS](/nb/codesys/install/), les hva en [profil](/nb/codesys/profile/) inneholder, eller se [slik står det til](/nb/codesys/where-it-stands/) og [veikartet](/nb/codesys/roadmap/). Kjører du det på et anlegg? [Bruke HotLoop i en virksomhet](/nb/business/) dekker lisensiering og hvordan du når oss.
