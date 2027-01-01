---
title: "Solen"
description: "Soloppgang, solnedgang, demring og solens posisjon regnet ut på boksen fra breddegrad og lengdegrad, uten værtjeneste og uten internett."
---

Fortell HotLoop hvor anlegget ligger, så vet den hvor solen står. Den regner ut soloppgang, solnedgang, daggry, skumring og solhøyde på boksen. Den regner også ut solens høyde og retning. Alt kommer fra en breddegrad og en lengdegrad. Det finnes ingen værtjeneste, ingen API-nøkkel og ingen internettforbindelse. Et anlegg der opplinken døde for tre uker siden, skrur fortsatt på gårdslysene i skumringen. Det er hele grunnen til at dette ikke er et kall til noens sky.

## Sett to variabler, så dukker sol-entitiene opp

To variabler, i desimalgrader, nord og øst positive:

| Variabel | Eksempel | <span class="sr-only">Detaljer</span> |
|---|---|---|
| `HOTLOOP_SITE_LATITUDE` | `41.4993` | nord positiv |
| `HOTLOOP_SITE_LONGITUDE` | `-81.6944` | øst positiv, så hele Amerika er negativ |

I chartet er de `plant.latitude` og `plant.longitude`. Sett begge eller ingen. En halv posisjon, et tall utenfor planeten eller `41°29'58"N` stopper HotLoop ved oppstart, med variabelen navngitt. En soloppgang regnet ut fra en skrivefeil er flere timer feil og ser helt rimelig ut på en skjerm. Hent tallene fra et hvilket som helst kart: høyreklikk, kopier koordinatene.

La dem utgå, så finnes ingen sol-entities. En regel med en soltrigger armeres ikke, og systemloggen sier hvilke to variabler som skal settes. Settings-skjermen viser begge, skrivebeskyttet. En soloppgang er noe regler utløses på, så den flytter seg med en gjennomgått utrulling.

## Tre entities gir regler solens tilstand

| Entitet | Tilstand | <span class="sr-only">Detaljer</span> |
|---|---|---|
| `binary_sensor.sun_up` | `on` fra soloppgang til solnedgang | attributter `next_dawn`, `next_sunrise`, `next_noon`, `next_sunset`, `next_dusk`, i anleggets tidssone |
| `sensor.sun_elevation` | grader over horisonten, negativ under | hele grader |
| `sensor.sun_azimuth` | grader med klokken fra sann nord, 90 er øst | hele grader |

De er plattformen `sun`, de leses, og de tar ingen tjenester. `sun_up` regnes ut nøyaktig. Den snur i samme sekund som soloppgang- og solnedgangstriggerne utløses, ikke ut fra den avrundede høyden.

Elevation og azimuth er hele grader. Solen beveger seg omtrent en kvart grad i minuttet. En tiendedels grad ville gitt en ny tilstand, en loggbokrad og et historikkpunkt hvert 24. sekund. Ingen automatiserer på den presisjonen. En regel som vil ha «solen er mer enn 10 grader oppe», får det på graden.

Under midnattssolen eller i polarnatten kan neste solnedgang eller soloppgang ligge uker unna. Attributtet sier når. Hvis det ikke er noen innen et år, står det `none within a year`, og det utelates aldri i det stille.

## Utløs en regel ved solnedgang, minus en halv time

```json
{"type": "sun", "event": "sunset", "offsetSec": -1800}
```

Hendelsen er `dawn`, `sunrise`, `noon`, `sunset` eller `dusk`. `offsetSec` flytter den, negativ for før og høyst seks timer i hver retning (se [Automations](/nb/iot/automations/#solutløsere)). `binary_sensor.sun_up` virker også med en vanlig `state`-trigger. I en betingelse betyr `states['binary_sensor.sun_up'] == 'off'` «bare etter mørkets frembrudd».

## Hva hver soltid betyr

* **Soloppgang og solnedgang** er når solens øvre kant er på horisonten. Standardtillegget for at luften bøyer lyset, legger sentrum 0.833 grader under horisonten. Det er det hver almanakk og hver telefon mener med soloppgang.
* **Daggry og skumring** er sivil tussmørke, med sentrum 6 grader under. Utelys skrives rundt den linja, for etter sivil skumring trenger du lys for å jobbe utendørs.
* **Solmiddag** er når solen står rett i sør (rett i nord, sør for ekvator) og høyest. Den er sjelden 12:00 på klokka. På vestkanten av en tidssone om sommeren er den godt over ett.
* **Elevation** er der solen ser ut til å stå, korrigert for refraksjon. Azimuth regnes fra sann nord, ikke magnetisk.

Soltidene gjelder for en horisont ved havnivå. Et anlegg i en dal mister solen bak åsen før solnedgang. HotLoop vet ikke om åsen, så sett en forskyvning på triggeren.

## Matematikken er NOAAs, og den stemmer med NOAAs publiserte tabeller

Matematikken er NOAAs, fra ligningene bak deres Global Monitoring Laboratory [solkalkulator](https://gml.noaa.gov/grad/solcalc/). Ligningene er Jean Meeus' *Astronomical Algorithms*. HotLoop porterer dem som de er, den merkelige biten inkludert. NOAAs solmiddag leser tidsligningen rundt midnatt UT i stedet for ved middag. Det er verdt sekunder, og det beholdes så HotLoop stemmer med NOAA på sekundet.

Testdataene har tabellene NOAAs kalkulator publiserte for 2026 for seks steder, med hver celle kopiert slik den er skrevet ut. Tabellene dekker soloppgang, solnedgang og solmiddag. De seks stedene er:

* Cleveland og Austin, på hver sin side av en sommertidsendring.
* London, på meridianen.
* Sydney, på den sørlige halvkule.
* Quito, på ekvator.
* Utqiagvik, nord for polarsirkelen, med to måneder polarnatt og nesten tre med midnattssol.

Testen leser alle 4,380 soloppgang- og solnedgangscellene. Hver krysning må lande innen to sekunder av minuttet NOAA skrev ut. Hver av de 2,190 solmiddagene må lande innen ett sekund, og omtrent 97 prosent runder til samme minutt. Resten ligger et sekund eller så fra et halvt minutt. Det er to kalkulatorer som er uenige i siste siffer, ikke om solen. Hver dag NOAA sier ikke har soloppgang eller solnedgang, sier HotLoop det samme.

NOAA publiserer ingen tussmørketabell, så daggry og skumring holdes til definisjonen sin i stedet. Ved HotLoops skumring setter den samme matematikken solens sentrum 6 grader ned, innen en femtiendedels grad.

NOAA sier metoden er god til omtrent ett minutt mellom polarsirklene. Den blir dårligere mot polene. Solen skraper horisonten der, og en liten feil i høyden er minutter på klokka. Utqiagvik består samme test som alle andre steder. På selve polene kan dag-for-dag-metoden gå glipp av årets ene soloppgang. Hvis du driver et anlegg på Sydpolen, sett en tidsplan på det.
