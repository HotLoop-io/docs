---
title: "Tilstedeværelse og husholdningen"
description: "Person- og sone-entiteter som følger hver telefon, soner med radius, husholdningsroller og regler som når Kim kommer hjem."
---

Hvor de i husholdningen er, er det en regel vil vite. En telefon sier hvor personen er, og HotLoop regner ut hvilken sone det er. Så følger `person.<id>`- og `zone.<id>`-entities, og en regel, et dashbord og stemmeassistenten leser dem som enhver annen tilstand. Prøv «når Kim kommer hjem», «er det noen inne?» og «hvem er på skolen?».

## En person-entity og en sone-entity sier hvem som er hvor

| Entitet | Tilstand | Attributter |
|---|---|---|
| `person.kim` | sonen Kim er i: `home`, ID-en til en annen sone, `not_home`, eller `unknown` til telefonen hennes har rapportert én gang | `friendly_name`, `zone_name`, `since`, `last_report`, `gps_accuracy`, `battery`, `source`, `user` |
| `zone.home` | hvor mange som er i den | `persons` (ID-ene deres), `radius` |

Ingen av dem tar en tjeneste. Ingen flyttes av et kall, og telefonens rapport er det eneste som flytter en person.

**Koordinater er ikke attributter.** Hver rolle som leser entities, ville lest hvor noen er på meteren. `GET /api/presence` returnerer dem og krever `presence.read`, som en voksen og en admin har. Et barn eller en gjest har den ikke.

## Soner er sirkler, og den minste sirkelen vinner

`home` finnes så snart anlegget har en posisjon. Sett den med `HOTLOOP_SITE_LATITUDE` og `HOTLOOP_SITE_LONGITUDE`. Det er en sirkel på 100 m rundt det stedet. Tegn den på nytt, og legg til skolen, kontoret og hytta, med `PUT /api/presence/zones` ([HTTP API-et](/nb/iot/api/#tilstedeværelse)). En sone er et senter og en radius fra 10 m til 100 km. Der soner overlapper, er en posisjon i den minste som rommer den. Så en bygning inni et campus er bygningen.

## En telefon rapporterer en posisjon eller en sone

`POST /api/presence/report` tar en av disse:

* **En posisjon**: `latitude`, `longitude` og `accuracyM`. HotLoop regner ut sonen.
* **En sone**: `zone` er en sone-id eller `not_home`. Dette er for en telefon der egen geofence allerede har bestemt. En iPhone-snarvei eller en Android-automatisering som kjører ved ankomst og avreise, gjør det.

Den tar også `battery` og `source`, begge valgfrie. En posisjon dårligere enn 200 m kan ikke si hvilken side av en sones kant personen er på. Den beholdes som siste posisjon og flytter ingen. Den svarer `202` med `zoneChanged: false`. En telefon rapporterer for personen kontoen er knyttet til, og bare en admin rapporterer for noen andre.

`since` er tidspunktet personen kom inn i sonen vedkommende er i. Slik overlever «hjemme siden 17:40» en telefon som rapporterer hvert få minutt.

## Sett opp en husholdning med ett kall

`PUT /api/presence/persons` lager personene, og hver kan knyttes til HotLoop-kontoen de logger inn med. To personer kan ikke dele én konto. Kontoens rolle avgjør hva de kan gjøre ([Authentication and users](/nb/iot/authentication/#husholdningsroller)), og koblingen avgjør hvem sin telefon som rapporterer for dem.

## En person er en entity, så hver tilstandstrigger leser en person

| Når | Trigger |
|---|---|
| Kim kommer hjem | tilstanden til `person.kim` til `home` |
| Kim drar | tilstanden til `person.kim` fra `home` |
| ingen er hjemme | tilstanden til `zone.home` til `0` |
| noen kommer | tilstanden til `zone.home` fra `0` |
| Ben kommer til skolen | tilstanden til `person.ben` til `school` |

## Hver soneendring står i loggboken og historian

Hver endring av en persons sone er en tilstandsendring. Den står i loggboken («person Kim changed to home (was not_home)») og i historian. Stemmeassistenten leser den opp igjen som en talt tidslinje. Selve rapportene lagres ikke utover den siste.

## Hvor HotLoop beholder tilstedeværelsesdata, og hvordan en telefon når den

Personer, soner og siste posisjoner holdes i databasens innstillinger. Gateway og en agentprosess ved siden av ser den samme husholdningen. Gateway tar imot rapportene, og hver prosess leser på nytt hvert tredje sekund.

Fjernbruk skjer bare over EmberNET-meshen. En telefon som er borte fra hjemmet, når HotLoop gjennom sin egen mesh-identitet, og ingen port er åpen på hjemmet.
