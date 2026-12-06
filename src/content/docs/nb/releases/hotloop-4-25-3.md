---
title: "Utgivelsesnotater: HotLoop core 4.25.3"
description: "Hva HotLoop core 4.25.3 gir deg, hva som endrer seg ved oppgradering og hva du bør lese før du rører et anlegg i drift."
sidebar:
  label: "4.25.3"
---

Entities-skjermen åpnes raskt i et anlegg med elleve tusen punkter, og denne versjonen har med alt 4.25.2 endret: et anlegg med nitti Glass-skjermbilder finner hvert av dem i to trekk, knappene på hver linje forblir hele på alle språk, en alarm leses på en telefon, toppteksten hilser på personen som logget inn, og en switchport som HotLoop slår av, forblir av.

## Hva som er endret

- **Entities-skjermen åpnes raskt i et stort anlegg.** Hver flis gikk tidligere gjennom alle enhetene i anlegget for å finne alarmene som overvåker den. Alarmene blir nå funnet én gang, så skjermen åpnes på omtrent to tredeler av tiden i et anlegg med elleve tusen punkter.
- **Glass-skjermbildelinjen rommer et hvilket som helst antall skjermbilder.** Skjermbildene står på én linje som ruller, det åpne skjermbildet blir i synsfeltet, og **All screens** åpner et søk som finner et skjermbilde mens du skriver. Import og New Glass screen blir på én linje ved enhver bredde og på alle fjorten språk, og på en telefon viker linjen for søket. Linjen i The Board fungerer på samme måte.
- **Toppfeltet dekker aldri det som ligger under.** Overalt der toppfeltet brytes over flere linjer for å få plass til lange ord, følger siden under den virkelige høyden, så hver knapp under er innen rekkevidde på både nettbrett og skrivebord.
- **Alarmer leses på en telefon.** På en smal skjerm legger alarmbanneret alarmen på sin egen linje og tellerne og Acknowledge under, så ordene i alarmen alltid er der.
- **Importerte skjermbilder vet hvem som er logget inn.** Et Perspective-skjermbilde som viser personen som er logget inn, eller sjekker rollene deres, leser personen som er logget inn i HotLoop.
- **Frakoblet-arbeideren holder seg lett.** Den beholder et pollet svar én gang hvert trettiende sekund i stedet for ved hver polling, så et Glass-skjermbilde som er åpent hele dagen koster en brøkdel av en kjerne på enheten som viser det.
- **En UniFi-portskriving bekreftes.** Når HotLoop slår en switchport av eller på, leser den tilbake hva konsollen endte på og sender endringen på nytt til den holder, eller melder at den ikke holdt.

## Oppgradere fra 4.25.1

En vanlig `helm upgrade`. Ingen migrering, ingen ny hemmelighet, ingen endret standardverdi.
