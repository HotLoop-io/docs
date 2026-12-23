---
title: "Utgivelsesnotater: HotLoop core 4.32.14"
description: "Hva HotLoop core 4.32.14 gir deg, hva som endrer seg ved oppgradering og hva du bør lese før du rører et anlegg i drift."
sidebar:
  label: "4.32.14"
---

Dette er den første versjonen med endringene fra 4.32.11 til 4.32.13: de versjonsnumrene ble aldri utgitt. En Edge holder maskinen i gang når opplenken svikter. Med megleren nede, utilgjengelig, nektende port eller en tilkobling som forsvinner, starter Edge på noen sekunder i stedet for et halvt minutt, leverer skjermbildene, alarmene og OPC UA-serveren sin, og beholder hver måling til opplenken tar imot dem. Når en megler svarer og avviser Edge, viser Settings «uplink refused» med årsaken, og Edge fortsetter å gå.

Oppgraderinger blir ferdige. En Gateway-oppgradering fra 4.18.10, 4.18.11 eller 4.22.1 venter ikke lenger på et snapshot-volum de versjonene aldri hadde. Hver OPC UA-skriving står i skrierevisjonen, også de som en seer eller en skrivebeskyttet tag avviser. Sites-skjermen svarer innen seks sekunder selv når et anleggs lenke er død, og et utilgjengelig relé står som reachable false i flåtelisten.

Et kioskpanel som logger én person ut sletter ikke lenger PIN-koden til den neste. Matter-paringen prøver på nytt når kontrolleren melder et mislykket forsøk.

Oppgrader med en vanlig `helm upgrade`. Ingen migrering og ingen ny hemmelighet.
