---
title: "Alternatives à Node-RED pour vos flux"
description: "Alternatives à Node-RED qui font tourner votre flows.json : HotLoop Flow ajoute un plafond par file, le suivi des déploiements, le traçage et des écrans Glass."
sidebar:
  label: "De Node-RED à Flow"
---

Vous l'avez construit dans Node-RED et ça marche. Faites tourner le même flows.json dans HotLoop Flow. Vous voyez à votre bureau ce qui demande votre intervention, avant qu'une ligne ne vous le révèle.

## Une alternative à Node-RED que vous pouvez mettre en production

L'éparpillement de Node-RED vous coûte cher. HotLoop reprend les mêmes connexions dans un système qui vous appartient, avec 20 pilotes natifs et des écrans HotLoop Glass. [Configurez une démo gratuite](https://hotloop.io/free-demo/).

## Une IHM Node-RED que vous pouvez mettre en production

Vous avez construit les flux, et il vous faut maintenant une IHM Node-RED qui tienne en production. HotLoop Glass est cette IHM. [Configurez une démo gratuite](https://hotloop.io/free-demo/).

## Des alternatives à Node-RED qui gardent vos flux

Flow lit le flows.json v1 de Node-RED, le tableau JSON plat derrière chaque export Node-RED et chaque entrée de la bibliothèque de flux. Pointez-le vers votre fichier et il s'exécute. Un type de nœud inconnu de cette version survit à un chargement puis un enregistrement avec toutes ses propriétés intactes. Vous pouvez exécuter un flux ici et le rendre ensuite à Node-RED.

Nous avons fait passer les 62 flux d'exemple enregistrés de Node-RED dans les deux runtimes. Flow donne ce que donne Node-RED sur les 62. Flow liste chaque nœud qu'il ignorera avant le déploiement, si bien que toute surprise arrive à votre bureau.

[Lisez le guide de migration.](/fr/flow/migrating-from-node-red/)

## Une IHM Node-RED qui arrive prête

Une IHM Node-RED, c'est construire l'écran soi-même. Les cartes Glass arrivent prêtes : jauges, tendances, boutons d'écriture et listes d'alarmes. Une seule mise en page se replie d'un PC de panneau à un téléphone. Chaque écriture d'un bouton passe par Safe writes, si bien que l'écran ne commande jamais une machine de lui-même.

[Voyez comment fonctionne Glass.](https://hotloop.io/features/#glass)

## 1. Prenez le fichier de flux

Flow lit le `flows.json` v1 de Node-RED, le tableau JSON plat derrière chaque export Node-RED et chaque entrée de la bibliothèque de flux. Il le charge et l'enregistre octet par octet, si bien que le fichier dans git reste identique quand un pod redémarre. Un changement d'une seule propriété donne un diff d'une ligne.

## 2. Lancez le rapport d'import

```bash
hotloop-flow import flows.json
```

Le rapport liste chaque type de nœud du fichier, y compris ceux à l'intérieur des sous-flux. Il les répartit en pris en charge, partiellement pris en charge avec l'écart détaillé, et non pris en charge. Un nœud qui pointe vers un nœud de configuration absent ou du mauvais type est nommé avec l'identifiant qu'il cherchait.

## 3. Lisez les écarts avec la matrice de compatibilité

Chaque nœud indique comment il se compare à Node-RED : complet, partiel, divergent ou propre à Flow. Un test fait échouer le build si un nœud revendique une compatibilité partielle sans lister ce qui manque. La matrice complète est [Compatibilité Node-RED](/fr/flow/compatibility/).

Les divergences sont voulues. Chaque destinataire d'une diffusion reçoit sa propre copie. Le nœud `exec` s'exécute depuis une liste d'autorisation, sans shell, et les nœuds de fichier sont bornés. Chaque file a un plafond, comme l'explique [Contre-pression, à la vue de tous](/fr/flow/back-pressure/).

## 4. Gardez les nœuds communautaires sur lesquels une usine s'appuie

Flow exécute nativement en Go les types Node-RED pour Modbus, dashboard (dessiné comme HotLoop Glass), PostgreSQL et e-mail. Chacun garde son propre nom de type, et un flux qui les utilise se charge et s'exécute sans modification.

D'autres nœuds communautaires ont besoin de Node.js parce que ce sont des paquets npm. Chacun échoue seul, avec son type nommé, et le reste du flux démarre. Pour ce que vous écrivez vous-même, les [plugins WebAssembly signés](/fr/flow/plugins/) remplacent un paquet npm.

## 5. Apportez vos identifiants et définissez le compte administrateur

Le `flows_cred.json` de Node-RED s'importe en lecture seule. Tout ce qui est lu ainsi est rechiffré avec un chiffrement authentifié à votre prochain enregistrement. Définissez le compte administrateur et le secret d'identifiants dont Flow a besoin avant le premier démarrage, comme le montre le [démarrage rapide](/fr/flow/quick-start/).

## 6. Vérifiez les planifications, JSONata et Link Call, puis déployez

- **Planifications.** Un Inject sur crontab se déclenche à la même minute que celui de Node-RED. Il a été vérifié sur 22 620 déclenchements dans six fuseaux horaires, de part et d'autre de vrais changements d'heure.
- **JSONata.** Le moteur propre à Flow réussit 1 673 des 1 686 cas de test publiés. Les 13 échecs sont épinglés dans un test avec la raison de chacun. `$moment` vous dit quoi utiliser à la place au lieu d'échouer en silence.
- **Link Call.** Il fonctionne, avec le mode retour de Link Out.

Puis déployez. Le déploiement montre le changement sur le canevas et en mots. Il demande une note et garde un enregistrement que vous pouvez comparer et annuler. [Apportez vos flux Node-RED](/fr/flow/migrating-from-node-red/) détaille chaque étape. [Installez HotLoop Flow](/fr/flow/install/) pour obtenir un runtime en marche.

## Les réponses aux questions que les acheteurs posent en premier

### Quelle est la meilleure alternative à Node-RED pour l'automatisation industrielle ?

HotLoop Flow garde vos flux. Il fait tourner le même flows.json. Il ajoute un plafond sur chaque file, un enregistrement de chaque déploiement, le traçage, le rejeu et un nœud Function scellé.

### Puis-je importer mes flux Node-RED dans HotLoop Flow ?

Oui. Flow lit le flows.json plat dans lequel s'écrit chaque export Node-RED et l'exécute. Un fichier se charge et s'enregistre octet par octet, si bien qu'un changement d'une propriété reste un diff d'une ligne dans git.

### Existe-t-il une IHM Node-RED qui fonctionne dès la sortie de la boîte ?

Oui. HotLoop Glass vous donne jauges, tendances, boutons d'écriture et listes d'alarmes sous forme de cartes prêtes, si bien que vous n'avez pas à construire l'écran. Chaque écriture passe par Safe writes.
