---
title: "Utgivelsesnotater: HotLoop core 4.25.5"
description: "Hva HotLoop core 4.25.5 gir deg, hva som endrer seg ved oppgradering og hva du bør lese før du rører et anlegg i drift."
sidebar:
  label: "4.25.5"
---

En panel-PC åpner Glass-skjermbildet sitt på sekunder i et anlegg med nitti skjermbilder, et skjermbilde passer i displayet med hele den nederste linjen, og en omstart venter ikke lenger på en bortkommen MQTT-klient.

## Hva som er endret

- **En panel-PC åpner skjermbildet sitt raskt.** Et anlegg med nitti skjermbilder laget en liste på 17 MB som hver side leste for å tegne skjermvelgeren og så beholdt for en tapt forbindelse. Velgerens liste har nå ingen skjermbildes kort, så et panel leser skjermbildet det navngir og noen få kilobyte, og en panel-PC beholder ingenting for en tapt forbindelse, fordi den ikke har noen å miste.
- **Et skjermbilde passer i displayet.** På en panel-PC skaleres siden til å passe inne i displayet, midtstilt, så en linje med knapper nederst aldri kuttes, enten det er 1920 ganger 1080 eller en annen størrelse.
- **Den innebygde brokeren stopper rent.** En klient som koblet til mens brokeren stoppet, blir nå også koblet fra, så en omstart eller en oppgradering venter ikke på den.

## Oppgradere fra 4.25.3

En vanlig `helm upgrade`. Ingen migrering, ingen ny hemmelighet, ingen endret standardverdi.
