---
title: "Utgivelsesnotater: HotLoop core 4.34.8"
description: "Hva HotLoop core 4.34.8 gir deg, hva som endrer seg ved oppgradering og hva du bør lese før du rører et anlegg i drift."
sidebar:
  label: "4.34.8"
---

Flux-tunnelen som kjører ved siden av HotLoop, beholder sitt postkvantesertifikat gjennom hver omstart. Den kjører nå fra et lite eget volum, så ML-DSA-sertifikatet den utstedes, blir hos den når poden lages på nytt, og hver lenke logger inn med postkvantenøkler.

Et historian-mål hvis database tar imot tilkoblinger og aldri svarer, holder høyst tre ventende forsøk, forblir Down og sier hvorfor, der en anleggsboks pleide å legge til ett omtrent hvert minutt så lenge bruddet varte.

Alarmlisten leses i klart språk: «active, not acknowledged» og «cleared, not acknowledged» der den pleide å skrive ut tilstandsordet serveren sender.

HotLoop får en driver for Bambu Lab-skrivere over skriverens egen lokale MQTT, sjekket mot Bambus CA, med hver tilstand, temperatur, jobb og AMS-spor som en tag og fem kontroll-tagger som armeres ved behov. En skrivers jobb, filament og varsel vises som tekst på hvert Glass-kort, og et AMS-spor sier med ord hva som ligger i det.

Kjør en vanlig `helm upgrade`, og hver innstilling og hver måling blir med. Det kommer ingen nye migreringer.
