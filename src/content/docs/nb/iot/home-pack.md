---
title: "Hjempakken"
description: "Ett kall bygger et Home-skjermbilde og ett for hvert rom fra enhetene og områdene dine. Kjør det igjen, så beholdes endringene dine."
---

Et hjem starter med ferdig bygde skjermbilder. Ett kall leser entitetene du har og rommene de står i. Det bygger et Home-skjermbilde og ett for hvert rom.

```
POST /api/home/dashboards?dry_run=true     what it would build, nothing changes
POST /api/home/dashboards                  build it
```

Det krever `dashboards.write`, så det er en administrators jobb ([HTTP-API-et](/nb/iot/api/)).

## Det du får

**Home** (`home`) inneholder statuslinjen og alarmene som fortsatt er åpne. Det har en knapp for hvert skript med id som starter på `scene_`, opptil tolv, etter navn. Scener kommer fra en Home Assistant-import ([Importer en Home Assistant-sikkerhetskopi](/nb/iot/home-assistant-import/)). De kommer også fra et skript du gir det navnet. Knappen er skriptets egen. Den spør om det skriptet spør om og går gjennom skrivegrinda som enhver kjøring.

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

**Home energy** (`home_energy`), når hjemmet har energimålere ([Energi](/nb/iot/energy/#et-hjem-sol-et-batteri-og-hver-enhet)). Ett kort for hver ting hjemmet har, og ingen for det det ikke har:

| Kort | Inneholder |
|---|---|
| Fra nettet i dag | det nettmålerne brukte og hva det kostet |
| Sol i dag | det panelene produserte |
| Batteri i dag | det som gikk inn i batteriet og det som kom ut |
| Gass, vann og varme i dag | de andre målerne, med hva de koster |
| Hva hver enhet brukte i dag | én linje for hver enhetsmåler |

Energisensorer som ikke er i noe rom, ligger på denne skjermen, ikke under Other.

**Cameras** (`home_cameras`), når et kamera er satt til å ta opp ([ONVIF-kameraer](/nb/iot/onvif/#ta-opp-på-noden)). Den har et bilde av hvert tilkoblede kamera. Bildet hentes fra nodens egen snapshot-rute og oppdateres hvert femte sekund. Den har også et Motion-kort og et People-kort med sensoren til hvert kamera. Skjermen viser hvem som sees nå, og en regel kan starte på det. Et kamera som er i et rom, har sensorene sine på det rommets skjerm også.

**Andre** (`home_other`): entiteter uten område. Sett en enhet i et rom og kjør pakken på nytt.

## Scener

En scene er hvordan hjemmet ser ut i ett øyeblikk, lagret så den kan settes tilbake. Eksempler: God natt, Film, Jeg er hjemme.

```
POST /api/scenes/capture
{"name":"Good night","entities":["light.hall","light.porch","lock.front","cover.bedroom_blinds"]}
```

Det lager skriptet `scene_good_night`, som setter hver av disse tilbake til det de er nå. Lys kommer tilbake på med lysstyrke, eller av. Brytere, vifter med hastighet og låser kommer også tilbake. Dekker og ventiler går tilbake åpne, lukkede eller i en posisjon ([HTTP-API-et](/nb/iot/api/)). Neste kjøring av pakken legger knappen på Home-skjermen. Å si navnet kjører den. Det er et skript som alle andre. Hver skriving det gjør går gjennom skriveporten som `script:scene_good_night`.

En scene lagres hel eller ikke i det hele tatt. En ukjent tilstand, en dårlig lesing, en sensor: opptaket avvises og sier hvilken. Det lager aldri en scene som kjører med noe utelatt. Å ta opp samme navn igjen erstatter scenen med slik hjemmet er nå. Et skript med den id-en som noen har skrevet for hånd, erstattes aldri.

## Kjøre den igjen

Hvert skjermbilde pakken bygger har en beskrivelse som starter med "Home pack". En ny kjøring bygger dem på nytt, så et nytt lys dukker opp. Den beholder rollene, hjemrollene, skjermbildenavnene og posisjonen noen har gitt skjermbildet. Et Glass-skjermbilde med samme id som noen har laget for hånd blir som det er. Svaret sier `skip` og hvorfor.

Et rom uten noe igjen fjernes ikke. Slett skjermbildet på siden for Glass-skjermbilder hvis du vil bli kvitt det.
