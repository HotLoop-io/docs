---
title: "Versionshinweise: HotLoop for CODESYS 0.3.15"
description: "Die Zykluszeiten Ihrer CODESYS-Runtime erreichen EmberCORE ohne Änderung am Profil."
sidebar:
  label: "0.3.15"
---

## Was sich geändert hat

- Der Provisioner 0.5.0 behält jede HLTX_Task-Variable, die die SPS hat, neben denen des Profils.

- EmberCORE führt die Tasks als Zykluszeiten dieser Runtime auf: aktueller, mittlerer und längster Zyklus sowie Jitter.

- Das Chart umhüllt weiterhin HotLoop 4.28.0.

Sehen Sie, wie lange jede Task Ihrer CODESYS-Runtime läuft. Ein Programm, das den Baustein FB_HLTX_TaskInfo von HotLoop Transmitter aufruft, zeigt seine Zykluszeiten jetzt ohne Änderung am Profil.

Nichts von Hand hinzuzufügen. Der Provisioner findet die HLTX_Task-Variablen, die die SPS exportiert, und behält sie am Gerät, und EmberCORE zeigt sie. Er lief gegen eine echte CODESYS-Runtime neben HotLoop 4.28.0.

Installieren Sie es von hotloop.io/hotloop-codesys/ oder aus dem EmberCORE App Store.
