---
title: "Notes de version : HotLoop Cascade 1.7.1"
description: "Le contenu de HotLoop Cascade 1.7.1, ce qui change à la mise à jour et ce qu'il faut lire avant de toucher à une usine en production."
sidebar:
  label: "1.7.1"
---

## Ce dont il s'agit

La 1.7.1 fait de Cascade un client MCP. Jusqu'ici, un agent pouvait piloter Cascade de l'extérieur, par le serveur MCP. Désormais, un workflow peut aller dans l'autre sens : une étape d'agent d'IA peut utiliser les outils de serveurs MCP qu'exploite quelqu'un d'autre, comme un historien, un système de maintenance ou le service d'un fournisseur, comme elle utilise vos autres workflows.

## Ajouter un serveur, choisir ses outils

Un serveur MCP est un nouveau type d'identifiants, Serveur MCP. Son adresse et son jeton vivent dans le coffre d'identifiants comme tout autre secret, scellés, jamais réaffichés et jamais dans un journal. Il parle les transports MCP actuels sur TLS, sort par la politique de sortie comme chaque appel d'un workflow, et accepte un certificat d'AC si le serveur utilise votre propre autorité.

Sur l'étape d'agent, ajoutez le serveur et appuyez sur Charger les outils. Cascade se connecte, liste ce que le serveur propose, et vous cochez les outils que l'agent peut utiliser, ou vous les laissez tous. Actualiser interroge de nouveau le serveur. Un outil que vous n'avez pas choisi n'est jamais proposé, et si le modèle le demande quand même, on lui dit qu'il n'existe pas d'outil de ce nom et le serveur n'est jamais appelé.

## Une personne peut d'abord dire oui

Pour chaque serveur, vous choisissez quand un appel attend : jamais, pour chaque outil, pour chaque outil qui change quelque chose, ou pour les outils que vous cochez. Un appel qui attend arrête l'exécution comme le fait Demander une approbation, sur la même page, avec l'outil, le serveur et les arguments exacts devant l'approbateur. S'il approuve, l'appel part. S'il refuse, ou laisse expirer, l'agent apprend que c'est refusé et continue. Rien n'est appelé sur un non.

Chaque appel est une ligne du journal d'audit : quel serveur, quel outil, comment il s'est terminé et qui l'a approuvé. Il nomme les arguments et jamais leurs valeurs.

## Un outil depuis un workflow

La nouvelle étape MCP: call a tool appelle un seul outil avec les arguments que vous donnez, sans aucun modèle, et place la réponse sur l'élément. Placez une étape Demander une approbation devant quand une personne doit décider.

## Aussi dans cette version

Tout cela est dans l'éditeur dans les quatorze langues. Le serveur MCP marque désormais en lecture seule les outils qui ne font que lire, pour qu'une plateforme d'agents qui demande avant un changement puisse les distinguer. L'API a une nouvelle route, `POST /api/v1/credentials/{credential}/mcp-tools`, et le serveur MCP un nouvel outil, `list_mcp_tools`, ce qui fait 92. La page MCP contient toute la moitié client.

## Mise à jour et retour arrière

Aucune migration. Faites un `helm upgrade` vers 1.7.1, ou laissez `:stable` mettre à jour les unités Quadlet. Remettre la 1.6.3 est sans risque, car rien n'a changé dans la base de données, même si un workflow qui utilise un serveur MCP ne s'y exécutera pas.
