---
title: "Utgivelsesnotater: HotLoop core 4.34.5"
description: "Hva HotLoop core 4.34.5 gir deg, hva som endrer seg ved oppgradering og hva du bør lese før du rører et anlegg i drift."
sidebar:
  label: "4.34.5"
---

Etter et strømbrudd viser anleggsskjermen din «HotLoop starter» og sier hva den venter på. Før ble det stående en nettleserfeil der i flere minutter. Siden blir til den ekte skjermen i det øyeblikket HotLoop svarer, og etter to minutter nevner den det trege trinnet. Den snakker alle 14 språkene i grensesnittet.

Loggboken din holder seg lett på en stor boks. Direktestrømmen leser bare linjene som er skrevet siden forrige gang. Hver måned i loggboken har en indeks på tidspunktet. Strømmen venter når en lesing tar lang tid. På en måned med 39 millioner linjer gikk lesingen fra 4 sekunder til 12 millisekunder. En enhet som faller ut hvert par sekunder skriver ikke lenger en linje for hvert hopp mellom ukjent og utilgjengelig, så loggboken din holder det som skjedde på anlegget.

Tre skjermfiler følger med, klare til import: en operatørlinje, en vedlikeholdsmaskin og bruk per container. Et anlegg starter med et fungerende oppsett og tilpasser det.

En historian-database som tar imot tilkoblingen og så slutter å svare, står nå som Down etter skrive-tidsavbruddet. Målet sier hvorfor og prøver igjen på en ny tilkobling, der det før ble stående på Starting uten et ord. Målingene venter i køen og går ut i det øyeblikket databasen svarer.

Kjør en vanlig `helm upgrade`, og hver innstilling og hver måling blir med. Det kommer ingen nye migreringer.
