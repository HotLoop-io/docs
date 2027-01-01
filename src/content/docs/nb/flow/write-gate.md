---
title: "Hver Modbus-skriving legger igjen en logg"
description: "Hver Modbus-skriving fra en flyt går gjennom skrivegrinda: hovedbryter, skrivbarhetsflagg, områdesjekk og en revisjonsrad før verdien sendes."
---

:::note[Dekker det som kommer]
Denne siden dekker også noen ting som er nyere enn HotLoop Flow 2.23.2, den siste utgivelsen. Deler av den er kanskje ikke i det du har installert. [Utgivelsesnotatene](/nb/releases/) sier hva som har endret seg.
:::

Hver Modbus- og Siemens S7-skriving en flyt gjør går gjennom skriveporten HotLoop Gateway bruker. Ingen verdi når utstyret ditt uten en post. Porten sjekker hovedbryteren, så målets skrivbar-flagg og område. Den skriver en revisjonsrad før verdien sendes, fullfører den etterpå og registrerer en avvisning som en avvisning. En skriveforespørsel er én revisjonsrad, uansett hvor mange registre den bærer. Raden navngir enheten: unit for Modbus, rack og spor for S7. Den navngir målet, som `holding:100:float32` eller `DB2.DBW50`, og verdien eller listen. Den navngir også flyten og noden som ba om det.

Et mål bevæpnes første gang en flyt skriver til det, så hver flyt som skrev før, fortsetter å skrive. Tilstandsdatabasen har to tabeller: `write_tag`, som holder bryteren og grensene til hvert mål, og `write_audit`. I `write_tag` setter du `writable` til 0 for å slå av et mål. Sett `has_range`, `min_value` og `max_value` for å avvise et tall utenfor grensene. Hovedbryteren er `writes.enabled`, på som standard. Write through HotLoop på en skrivenode sender fortsatt verdien gjennom HotLoops egen grind.
