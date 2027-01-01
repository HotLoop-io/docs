---
title: "Hjempakken"
description: "Ett kall bygger et Home-skjermbilde og ett for hvert rom fra enhetene og områdene dine. Kjør det igjen, så beholdes endringene dine."
---

Et hjem starter med ferdig bygde skjermbilder. Ett kall leser entitetene du har og rommene de står i. Det bygger et Home-skjermbilde og ett for hvert rom.

```
POST /api/home/dashboards?dry_run=true     what it would build, nothing changes
POST /api/home/dashboards                  build it
```

Den krever `dashboards.write`, så en admin kjører den ([HTTP API-et](/nb/iot/api/)).

## Pakken bygger en Home-skjerm, en skjerm for hvert rom, og mer

**Home** (`home`) har statuslinja og alarmene som fortsatt er åpne. Den har også sceneknapper:

* En knapp, med navn, for hvert skript hvis id begynner med `scene_`. Opptil tolv vises.
* Scener kommer fra en Home Assistant-import ([Importer en Home Assistant-sikkerhetskopi](/nb/iot/home-assistant-import/)) eller fra et skript du navngir slik.
* Knappen er skriptets egen. Den spør om det skriptet spør om og går gjennom skriveporten som enhver kjøring.

**Ett skjermbilde per rom** (`home_kitchen`): rommet er et område i utstyrstreet. En entitet hører til det nærmeste området på eller over sitt nivå. Kortene:

| Kort | Inneholder |
|---|---|
| Lys | lys |
| Brytere | brytere, vifter, boolske innganger, luftfuktere |
| Dører, låser og dekker | låser, dekker, ventiler, garasjeporter |
| Klima | klima og varmtvannsberedere |
| Sensorer | binære sensorer og sensorer |
| Kontroller | knapper, valg, tall |
| Mer | alt annet et romskjermbilde kan vise |

Et kort rommer tolv entiteter, og et rom med flere får et nytt kort, "Lys (13 til 24)". Skjulte, deaktiverte og foreldreløse entiteter utelates. Det samme gjelder skript, regler, scener, oppdateringer og hendelser, som ikke er ting i et rom.

**Home energy** (`home_energy`) dukker opp når hjemmet har energimålere ([Energy](/nb/iot/energy/#et-hjem-sol-et-batteri-og-hver-enhet)). Den har et kort for hver ting hjemmet har, og ingen for det det ikke har:

| Kort | Inneholder |
|---|---|
| Fra nettet i dag | det nettmålerne brukte og hva det kostet |
| Sol i dag | det panelene produserte |
| Batteri i dag | det som gikk inn i batteriet og det som kom ut |
| Gass, vann og varme i dag | de andre målerne, med hva de koster |
| Hva hver enhet brukte i dag | én linje for hver enhetsmåler |

Energisensorer som ikke er i noe rom, ligger på denne skjermen, ikke under Other.

**Cameras** (`home_cameras`) dukker opp når et kamera er satt til å tas opp ([ONVIF cameras](/nb/iot/onvif/#ta-opp-på-noden)). Den har et bilde av hvert tilkoblede kamera. Bildet kommer fra denne nodens egen snapshot-rute og oppdateres hvert femte sekund. Den har også et Motion-kort og et People-kort med sensoren til hvert kamera. Skjermen viser hvem som sees nå, og en regel kan starte på det. Et kamera som står i et rom, har sensorene sine på det rommets skjerm også.

**Other** (`home_other`) har entities uten område. Sett en enhet i et rom og kjør pakken på nytt.

## Fang en scene og sett hjemmet tilbake slik det var

En scene er hvordan hjemmet ser ut i ett øyeblikk, lagret så den kan settes tilbake. Eksempler: God natt, Film, Jeg er hjemme.

```
POST /api/scenes/capture
{"name":"Good night","entities":["light.hall","light.porch","lock.front","cover.bedroom_blinds"]}
```

Det lager skriptet `scene_good_night`, som setter hver av disse tilbake til det den er nå:

* Lys kommer tilbake på med lysstyrken sin, eller av.
* Brytere, vifter med sin hastighet og låser kommer også tilbake.
* Dekker og ventiler går tilbake åpne, lukkede eller til en posisjon ([HTTP API-et](/nb/iot/api/)).

Neste kjøring av pakken legger knappen sin på Home-skjermen, og å si navnet kjører den. Det er et skript som alle andre. Hver skriving det gjør, går gjennom skriveporten som `script:scene_good_night`.

En scene beholdes hel eller ikke i det hele tatt. En tilstand som er ukjent, en dårlig avlesning, en sensor: fangsten avvises og sier hvilken. Den lager aldri en scene som kjører med noe utelatt. Å fange det samme navnet igjen erstatter scenen med hvordan hjemmet er nå. Et skript med den id-en som noen skrev for hånd, erstattes aldri.

## Kjør pakken på nytt hver gang et nytt lys dukker opp

Hvert skjermbilde pakken bygger har en beskrivelse som starter med "Home pack". En ny kjøring bygger dem på nytt, så et nytt lys dukker opp. Den beholder rollene, hjemrollene, skjermbildenavnene og posisjonen noen har gitt skjermbildet. Et Glass-skjermbilde med samme id som noen har laget for hånd blir som det er. Svaret sier `skip` og hvorfor.

Et rom uten noe igjen i seg, fjernes ikke. Slett skjermen på Glass-skjermer-siden hvis du vil bli kvitt den.
