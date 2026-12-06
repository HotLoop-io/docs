---
title: "Trinnene for filer"
description: "Trinnene som leser, skriver, lister og flytter filer, lager CSV eller Excel og leser en PDF, alle avgrenset til én mappe og slått av til du angir den."
---

:::note[Dekker det som kommer]
Denne siden dekker også noen ting som er nyere enn HotLoop Cascade 1.6.3, den siste utgaven. Deler av det er kanskje ikke i det du har installert. [Utgivelsesnotatene](/nb/releases/) sier hva som har endret seg.
:::

Filtrinnene (lese, skrive, liste, flytte, slette, bygge en CSV- eller Excel-fil, lese Excel eller teksten i en PDF, og utløseren for en fil som dukker opp) jobber i én mappe, `HOTLOOP_CASCADE_FILES_DIR`, og kommer ikke til noe utenfor den. De er på: uten noen angitt jobber de i `files/` inne i datamappen, og chartet gir dem et eget volum montert på `/files`. Sett variabelen til `off` for å slå dem av.
