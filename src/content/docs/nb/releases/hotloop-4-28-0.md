---
title: "Utgivelsesnotater: HotLoop core 4.28.0"
description: "Hva HotLoop core 4.28.0 gir deg, hva som endrer seg ved oppgradering og hva du bør lese før du rører et anlegg i drift."
sidebar:
  label: "4.28.0"
---

Det forente navnerommet. Navneromsdesigneren i EmberCORE lagrer en modell av anlegget (foretak, sted, område, linje og celle) og sender den til hver HotLoop hos tenanten. En edge-node som har modellen navngir hver tagg den plasserer etter adressen i treet og bærer taggens enhet og kvalitet, så meglerne, historikken og Glass kaller et punkt det samme. InfluxDB-historikeren skriver den adressen som taggen `uns` ved siden av `device_id` og `tag_name`.

- **Ingenting å slå på.** En node som ikke får noen modell, publiserer akkurat som før. En modell som ikke lar seg tolke, ignoreres og logges, og en tom retained-melding tar modellen bort.
- **Hvor modellen kommer fra.** EmberCORE publiserer den som retained på `<tenant>/_uns/model`; noden abonnerer når den kobler til, så en som starter på nytt får siste modell med en gang. Taggene plasseres etter bindingene designeren lagrer, skrevet som `device/tag`-filtre.
- **OPC UA-serveren starter rent på nytt.** Den frigjør porten sin før Stop returnerer, så en omstart på samme port feiler ikke lenger med address already in use.
- **Oppgradere fra 4.27.1.** En vanlig `helm upgrade`. Ingen migrering, ingen ny hemmelighet, ingen API-endring. Se [Edge publish](/nb/edge/edge-publish/).
