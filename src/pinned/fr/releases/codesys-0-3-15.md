---
title: "Notes de HotLoop for CODESYS 0.3.15"
description: "Les temps de cycle de votre runtime CODESYS arrivent dans EmberCORE sans changer le profil."
sidebar:
  label: "0.3.15"
---

## Ce qui a changé

- Le provisionneur 0.5.0 garde chaque variable HLTX_Task que le PLC possède, à côté de celles du profil.

- EmberCORE liste les tâches comme les temps de cycle de ce runtime : cycle actuel, moyen et le plus long, et gigue.

- Le chart enveloppe toujours HotLoop 4.28.0.

Voyez combien de temps prend chaque tâche de votre runtime CODESYS. Un programme qui appelle le bloc FB_HLTX_TaskInfo de HotLoop Transmitter affiche maintenant ses temps de cycle sans modifier le profil.

Rien à ajouter à la main. Le provisionneur trouve les variables HLTX_Task que le PLC exporte et les garde sur l'appareil, et EmberCORE les affiche. Il a tourné contre un vrai runtime CODESYS à côté de HotLoop 4.28.0.

Installez-le depuis hotloop.io/hotloop-codesys/ ou depuis l'App Store EmberCORE.
