---
title: "Hjempakken"
description: "Ett kall bygger et Home-skjermbilde og ett for hvert rom fra enhetene og områdene dine. Kjør det igjen, så beholdes endringene dine."
sidebar:
  badge:
    text: Next release
    variant: caution
---

:::caution[Kommer i neste versjon]
HotLoop core 4.25.7 er siste versjon og har ikke det denne siden beskriver ennå. En installasjon av 4.25.7 stemmer ikke med denne siden.
:::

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

**Andre** (`home_other`): entiteter uten område. Sett en enhet i et rom og kjør pakken på nytt.

## Kjøre den igjen

Hvert skjermbilde pakken bygger har en beskrivelse som starter med "Home pack". En ny kjøring bygger dem på nytt, så et nytt lys dukker opp. Den beholder rollene, hjemrollene, skjermbildenavnene og posisjonen noen har gitt skjermbildet. Et Glass-skjermbilde med samme id som noen har laget for hånd blir som det er. Svaret sier `skip` og hvorfor.

Et rom uten noe igjen fjernes ikke. Slett skjermbildet på siden for Glass-skjermbilder hvis du vil bli kvitt det.
