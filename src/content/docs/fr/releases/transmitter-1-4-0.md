---
title: "Notes de version : HotLoop Transmitter 1.4.0"
description: "Voyez combien de temps prend chaque tâche de chaque runtime CODESYS, depuis un bloc dans le programme."
---

## Nouveautés

- FB_HLTX_TaskInfo lit les statistiques propres d'une tâche dans des variables simples, les chiffres que montre le moniteur de tâches CODESYS.

- Nommez l'instance `HLTX_Task<name>` et HotLoop for CODESYS la garde sans changer son profil.

- EmberCORE liste chaque tâche dans les temps de cycle de son runtime : cycle actuel, moyen et le plus long, et gigue.

- Un projet en 1.3.0 se comporte comme avant. Le bloc n'est là que si vous le déclarez.

Vous voyez maintenant combien de temps prend chaque tâche de chaque runtime CODESYS, sans session de trace. Un bloc met les statistiques de tâche du runtime dans des variables simples, et HotLoop et EmberCORE les lisent. Un projet en 1.3.0 envoie les mêmes octets qu'avant.

Installez la nouvelle `.library`, ou ouvrez le `.package` avec le CODESYS Installer. Changez la version de la bibliothèque dans le Library Manager de votre projet en 1.4.0.0 et compilez. HotLoop Alarms 1.0.0.0 arrive avec, sans changement.

Téléchargez la `.library`, la `.compiled-library` ou le `.package` de Transmitter. Ajoutez la `.library` ou la `.compiled-library` de HotLoop Alarms. Les deux sont sur [hotloop.io/hotloop-transmitter/1.4.0/](https://hotloop.io/hotloop-transmitter/1.4.0/HotLoopTransmitter-1.4.0.library). Vérifiez les fichiers avec `SHA256SUMS` dans le même dossier. La [page d'installation](https://hotloop.io/docs/transmitter/install/) donne le reste.
