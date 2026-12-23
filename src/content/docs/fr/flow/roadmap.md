---
title: "Feuille de route de Flow"
description: "Ce que Flow offre aujourd'hui, de l'historique et du retour arrière à la veille active et FlowLab, et ce qu'il fera ensuite."
---

Flow câble l'usine et vous laisse la relire comme du code. Chaque déploiement est comparé, testé et à un clic du retour arrière. Quand quelque chose tourne mal à 3 h du matin, vous voyez exactement par quel chemin est passé un message et à quoi il ressemblait à chaque saut. Il tourne dans un seul binaire statique assez petit pour une carte, et il lit votre `flows.json` existant sans le modifier.

Tout ce qui figure sous Disponible aujourd'hui est dans Flow aujourd'hui. Ensuite, c'est ce que chaque élément fera à son arrivée.

## Disponible aujourd'hui

- **Historique, comparaison et retour arrière.** Chaque déploiement est un enregistrement que vous pouvez comparer et remettre, avec MFA et journal d'audit dès la première version.
- **Des tests de flux à côté des flux.** Un flux voyage avec les tests qui le prouvent, et chaque déploiement les exécute.
- **Trace des messages et rejeu.** Cliquez sur un message de débogage, voyez où il est allé et à quoi il ressemblait à chaque saut, puis rejouez-le dans un brouillon.
- **État durable.** Des fils durables qui survivent à un kill, un magasin de contexte en SQLite sans cgo et des chiffres mesurés sur une vraie carte ARM économique : mémoire, temps de démarrage et débit soutenu.
- **L'atelier.** Des sessions d'instruments sur sockets bruts et série, des nœuds d'analyse, des sous-diagrammes, le rejeu d'une exécution terminée, un `postgres out` durable et la diffusion vers les stations, qui envoie un fichier de flux à chaque installation de Flow qu'un locataire exploite dans EmberNet.
- **Des plugins sans npm.** Les plugins signés ne se chargent que s'ils sont signés.
- **Fils typés et accès pour les agents.** Des flux comme outils d'agent, avec MCP dans les deux sens.
- **L'éditeur, réécrit.** Un nouvel éditeur en Astro et FlowLab pour les diagrammes, les bancs d'essai et les enregistreurs de données.
- **Veille active.** Actif et en attente sur un bail avec un numéro de clôture, si bien que l'instance en attente retient ses écritures jusqu'à sa prise de relais et que l'équipement n'entend jamais deux écrivains.
- **Flux existants, inchangés.** Un `flows.json` se charge et s'enregistre octet pour octet.

## Ensuite

- **Chiffres de cartes ARM économiques plus petites.** Mémoire, temps de démarrage, débit et écritures par heure sur la carte SD, publiés à côté des résultats de la première carte.
- **Acquisition de données NI.** Le client d'acquisition de données exécuté contre le serveur de NI et un appareil.
- **Une journée sur une carte ARM économique.** Une exécution d'une journée sur une carte ARM économique, publiée avec ses chiffres.
