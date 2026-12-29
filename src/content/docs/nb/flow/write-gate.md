---
title: "Hver Modbus-skriving legger igjen en logg"
description: "Hver Modbus-skriving fra en flyt går gjennom skrivegrinda: hovedbryter, skrivbarhetsflagg, områdesjekk og en revisjonsrad før verdien sendes."
---

Hver Modbus-skriving en flyt gjør, går gjennom skrivegrinda som HotLoop Gateway bruker. Ingen verdi når utstyret ditt uten en logg. Grinda sjekker hovedbryteren, så skrivbarhetsflagget og området til målet. Den skriver en revisjonsrad før verdien sendes, fullfører den etterpå og logger en avvisning som en avvisning. En skriveforespørsel er én revisjonsrad, uansett hvor mange registre den bærer. Raden navngir enheten og unit-en, målet (for eksempel `holding:100:float32`) og verdien eller listen. Den navngir også flyten og noden som ba om den.

Et mål bevæpnes første gang en flyt skriver til det, så hver flyt som skrev før, fortsetter å skrive. Tilstandsdatabasen har to tabeller: `write_tag`, som holder bryteren og grensene til hvert mål, og `write_audit`. I `write_tag` setter du `writable` til 0 for å slå av et mål. Sett `has_range`, `min_value` og `max_value` for å avvise et tall utenfor grensene. Hovedbryteren er `writes.enabled`, på som standard. Write through HotLoop på en skrivenode sender fortsatt verdien gjennom HotLoops egen grind.
