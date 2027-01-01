---
title: "Hva Transmitter legger til PLS-oppgaven"
description: "Den målte kostnaden for publisheren på en syklisk task på 20 ms, og hva den sier om dimensjoneringen på din egen kontroller."
---

Dette er den målte kostnaden for publisheren i 1.1.0, med tidsstempler på. Runtimen er CODESYS Control for Linux SL 4.22.0.0 i demomodus, med en syklisk task på 20 ms festet til fire kjerner. Kjøringen har to publishere, én Variant og én RawData. Hver sender omtrent 1,1 KB hvert 100. ms, så en melding går ut hver femte syklus. Statistikken ble nullstilt 45 s etter at runtimen startet og lest 240 s senere.

| Mål | grunnlinje (ingen publisher) | to publishere, tidsstempel på |
|---|---|---|
| Gjennomsnittlig tid i `PLC_PRG` per syklus | 103 ns | 9 584 ns |
| Lengste tid i `PLC_PRG` i vinduet | 1 us | 81 us |
| Sykluser under 10 us | 11 997 av 11 997 | 9 580 av 11 976 |
| Sykluser fra 10 til 50 us | 0 | 2 299 |
| Sykluser fra 50 til 100 us | 0 | 97 |
| Sykluser på 100 us eller mer | 0 | 0 |
| Meldinger sendt / avvist / spor hoppet over | 0 / 0 / 0 | 2 849 / 0 / 3 |

Det tallene sier:

* **En syklus som sender koster 10 til 100 us.** Omtrent 2 400 sykluser i vinduet sendte (én av fem), så de sendende syklusene utgjør hele kostnaden. Av dem brukte 96 prosent 10 til 50 us og 4 prosent 50 til 100 us, for to meldinger på rundt 1,16 KB. Syklusene imellom koster det grunnlinjen koster.
* **Den gjennomsnittlige tilleggskostnaden er omtrent 9,5 us per syklus på 20 ms**, 0,05 prosent av tasken. Tidsstempelet er én klokkelesing og 17 byte mer per melding, og denne kjøringen viser ingen kostnad for det.
* **Ingen sending ble avvist.** Tre publiseringsspor ble hoppet over, så tasken kom for sent tre ganger. Blokken venter aldri på nettverket, selv om en sending kan gå tregt når kjernen er travel. Les det lengste tallet som grensen for målingen, og legg publisheren i sin egen task med lav prioritet hvis hovedtasken er stram.

Din kontroller setter sin egen kostnad. Disse tallene kommer fra en container på en generell vert. En liten ARM-CPU kan være ti til hundre ganger tregere, og kostnaden vokser med størrelsen på feltlisten. Mål den på målet med `udiLastCallUs`, `udiMaxCallUs`, `udiMaxEncodeUs` og `udiMaxSendUs` på blokken, som finnes til akkurat det.
