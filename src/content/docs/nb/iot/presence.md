---
title: "Tilstedeværelse og husholdningen"
description: "Person- og sone-entiteter som følger hver telefon, soner med radius, husholdningsroller og regler som når Kim kommer hjem."
---

Hvor menneskene i husholdningen er. En telefon sier hvor personen er, HotLoop finner ut hvilken sone det er, og entitetene `person.<id>` og `zone.<id>` følger. En regel, et dashbord og stemmeassistenten leser dem som enhver annen tilstand. Prøv «når Kim kommer hjem», «er det noen hjemme?» og «hvem er på skolen?».

## Hva som finnes

| Entitet | Tilstand | Attributter |
|---|---|---|
| `person.kim` | sonen Kim er i: `home`, ID-en til en annen sone, `not_home`, eller `unknown` til telefonen hennes har rapportert én gang | `friendly_name`, `zone_name`, `since`, `last_report`, `gps_accuracy`, `battery`, `source`, `user` |
| `zone.home` | hvor mange som er i den | `persons` (ID-ene deres), `radius` |

Ingen tar tjenester. Ingen flyttes av et kall. Telefonens rapport er det eneste som flytter en person. **Koordinater er ikke attributter.** Hver rolle som leser entiteter, ville lese hvor noen er på meteren. De står i `GET /api/presence`. Den ruten krever `presence.read`. En adult og en admin har den. En kid eller en guest har den ikke.

## Soner

`home` finnes så snart stedet har en posisjon. Sett den med `HOTLOOP_SITE_LATITUDE` og `HOTLOOP_SITE_LONGITUDE`. Den er en sirkel på 100 m rundt det punktet. Tegn den om, og legg til skolen, kontoret og hytta, med `PUT /api/presence/zones` ([HTTP-API-et](/nb/iot/api/#tilstedeværelse)). En sone er et sentrum og en radius fra 10 m til 100 km. Der soner overlapper, er en posisjon i den minste som rommer den. Slik er en bygning på et campus bygningen.

## Hva en telefon sender

`POST /api/presence/report` med ett av disse:

- **en posisjon**: `latitude`, `longitude` og `accuracyM`. HotLoop finner sonen.
- **en sone**: `zone` er en sone-ID eller `not_home`. Dette er for en telefon der egen geofence allerede har bestemt. En iPhone-snarvei eller en Android-automatisering som kjører ved ankomst og avreise, gjør det.

og eventuelt `battery` og `source`. En måling som er dårligere enn 200 m, kan havne på begge sider av kanten til en sone. Den beholdes som siste måling og flytter ingen. Den svarer `202` med `zoneChanged: false`. En telefon rapporterer for personen kontoen er knyttet til; bare en admin rapporterer for noen andre.

`since` er tidspunktet personen kom inn i sonen vedkommende er i. Slik overlever «hjemme siden 17:40» en telefon som rapporterer hvert få minutt.

## Sette opp en husholdning

`PUT /api/presence/persons` oppretter personene. Hver kan knyttes til HotLoop-kontoen de logger inn med. To personer kan ikke dele én. Kontoens rolle avgjør hva de får lov til ([Autentisering og brukere](/nb/iot/authentication/#husholdningsroller)); koblingen avgjør hvilken telefon som rapporterer for dem.

## Regler

En person er en entitet, så hver trigger som leser en tilstand, leser en person.

| Når | Trigger |
|---|---|
| Kim kommer hjem | tilstanden til `person.kim` til `home` |
| Kim drar | tilstanden til `person.kim` fra `home` |
| ingen er hjemme | tilstanden til `zone.home` til `0` |
| noen kommer | tilstanden til `zone.home` fra `0` |
| Ben kommer til skolen | tilstanden til `person.ben` til `school` |

## Historikk

Hvert sonebytte for en person er en tilstandsendring. Det står i loggboken («person Kim endret til home (var not_home)») og i historikeren. Stemmeassistenten leser det opp igjen som en talt tidslinje. Selve rapportene lagres ikke utover den siste.

## Hvor det ligger

Personer, soner og de siste posisjonene lagres i databasens innstillinger. Slik ser Gateway og en agentprosess ved siden av den samme husholdningen. Gateway tar imot rapportene; hver prosess leser på nytt hvert tredje sekund.

Fjernbruk går bare over EmberNet-meshen. En telefon borte fra hjemmet når HotLoop med sin egen mesh-identitet. Ingen port er åpen på hjemmet.
