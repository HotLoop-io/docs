---
title: "Flow : câblez, relisez comme du code"
description: "Un moteur de flux visuel pour l'atelier en un binaire Go, avec un plafond par file, des déploiements relisibles et vos flux Node-RED chargés tels quels."
---

**Câblez l'usine. Relisez-la comme du code.**

Votre moteur de flux ne devrait jamais être la raison pour laquelle une ligne se tait. HotLoop Flow est un moteur de flux visuel écrit en Go. Vous reliez capteurs, brokers, automates et bases de données sur un canevas, et Flow exécute ces liaisons dans un seul binaire statique. Le binaire tient sur une machine à bas coût. Son ordonnanceur continue d'avancer quand un capteur parle plus vite que ce qui le lit.

## Alternatives à Node-RED et alternatives à LabVIEW

### Une alternative à Node-RED que vous pouvez mettre en production

La prolifération de Node-RED vous coûte cher. HotLoop reprend les mêmes connexions dans un système qui vous appartient, avec 19 pilotes natifs et HotLoop Glass pour les écrans. [Essayez HotLoop gratuitement](https://hotloop.io/docs/flow/install/).

### Un IHM Node-RED que vous pouvez mettre en production

Vous avez construit les flux. Il vous faut maintenant un IHM Node-RED qui tienne en production. HotLoop Glass est cet IHM. [Essayez HotLoop gratuitement](https://hotloop.io/docs/flow/install/).

### Le même travail, sur une usine qui est la vôtre

Vous voulez le travail de LabVIEW sur le terrain. HotLoop est compatible avec LabVIEW et fait le même travail : connecter la machine, garder l'historique et mettre un écran dans le navigateur. [Essayez HotLoop gratuitement](https://hotloop.io/docs/flow/install/).

Les [alternatives à Node-RED](https://hotloop.io/node-red-alternative/) gardent votre `flows.json`, et les [alternatives à LabVIEW](https://hotloop.io/labview-alternative/) partent de vos VI dans FlowLab. Les deux lisent l'usine que vous exploitez déjà.

Voici ce que cela vous apporte par une mauvaise nuit :

- **Chaque file a un plafond, et Flow compte chaque message qui ne tient pas.** Un capteur rapide devant un historien lent s'accumule, bloque ou abandonne selon la politique que vous avez choisie. La longueur de file, le pic et le nombre d'abandons de chaque nœud s'affichent sur un graphe, donc vous le voyez venir.
- **Quand l'historien tombe une heure, vos mesures attendent sur disque.** Marquez une liaison comme durable et, quand le nœud derrière elle cesse d'accepter des messages, ils passent sur disque dans l'ordre. Ils y sont toujours après un `kill -9`. Tant que le nœud est sain, rien n'est écrit. [Store and forward](/fr/flow/store-and-forward/) a été éprouvé contre un vrai InfluxDB arrêté dix minutes.
- **Chaque nœud tourne de son côté.** Une goroutine par nœud, donc un nœud Function qui mâche une grosse charge vous coûte un cœur. L'éditeur et tous les autres flux de la machine continuent d'avancer.
- **Le fichier de flux se lit comme du code que vous pouvez relire.** Il se charge et s'enregistre octet pour octet, donc modifier une propriété donne un diff d'une ligne. Chaque enregistrement est atomique, avec trois sauvegardes derrière. Chaque déploiement est [un enregistrement](/fr/flow/deploys/) : qui, quand, pourquoi et les octets exacts. Deux d'entre eux se [comparent nœud par nœud](/fr/flow/deploys/#le-diff-se-lit-comme-une-relecture), dans l'API, en ligne de commande et dans `git diff`. N'importe lequel peut être [restauré](/fr/flow/deploys/#remettre-comme-avant), identifiants compris.
- **Il démarre verrouillé.** Flow ne démarre qu'avec l'authentification configurée, donc un éditeur ouvert n'est jamais le réglage par défaut. Le nœud `exec` est livré désactivé, tandis que les nœuds de fichier sont confinés au répertoire de données. Les identifiants sont en AES-256-GCM sous une clé Argon2id.

Vos flux Node-RED existants se chargent sans changement, donc [l'import dans Flow](/fr/flow/migrating-from-node-red/) leur donne les mêmes plafonds, les mêmes déploiements relisibles et le même démarrage verrouillé. Câblez l'usine, relisez-la comme du code et gardez-la en marche malgré une panne d'historien ou un déluge de capteurs.

La version actuelle est `2.23.2`. L'image est `ghcr.io/hotloop-io/hotloop-flow:2.23.2` pour amd64 et arm64, le dépôt Helm est `https://hotloop.io/hotloop-flow/`, et [Déployer Flow](/fr/flow/deploying/) couvre Kubernetes, Podman et Quadlet. Il compte 117 types de nœuds pour les messages et 39 pour les diagrammes FlowLab. L'usage domestique est gratuit, tout comme celui des écoles, des associations et des administrations. L'usage via EmberNET, la plateforme de déploiement premier choix de HotLoop, est sans restriction, usage professionnel compris, sous le HotLoop Source License Agreement.

## Les chiffres

Chaque chiffre ci-dessous est une mesure absolue que vous pouvez reproduire sur votre propre matériel. Chaque mesure comporte trois exécutions, et la plage est ce qui est affiché.

| Mesure | Résultat |
|---|---|
| Binaire, linux/amd64, statique | **41.7 MB** |
| Image, amd64 | **45.64 MB** |
| Du démarrage à la première requête servie | **0.05 s** |
| RSS, au repos | **16.4 à 16.7 MiB** |
| RSS, pic sous la charge HTTP ci-dessous | **26.4 à 28.5 MiB** |
| HTTP, flux de cinq nœuds, 8 connexions | **13.0k à 15.3k req/s** |
| Latence HTTP p50 / p99 | **0.39 à 0.41 ms / 1.78 à 4.03 ms** |
| Moteur, chaîne de cinq nœuds, sans E/S | **2.20 à 3.11 µs par message**, 3.9 KB alloués |

La ligne HTTP traverse toute la pile HTTP, parce que c'est ce que voit un client de votre flux. Sous saturation, chaque environnement d'exécution met les requêtes en file et cette file fixe la queue de distribution, si bien que p99 varie davantage que p50 d'une exécution à l'autre.

### Résultats sur une carte ARM64 à bas coût

Le même flux et les mêmes commandes ont été exécutés le 2026-10-22 sur une carte ARM économique (8 Go, quatre cœurs Cortex-A76) dont l'horloge était plafonnée à 2.0 GHz. Elle a fait tourner l'image arm64 publiée `2.2.0` comme pod, seule sur le nœud en dehors des services du cluster. Chaque résultat correspond à trois exécutions, avec la plage affichée.

| Mesure | Résultat |
|---|---|
| Du démarrage à la première requête servie | **0.10 à 0.46 s** |
| RSS, au repos | **88.0 à 88.3 MiB** |
| RSS, pic sous la charge HTTP | **40.3 à 40.5 MiB** |
| HTTP, flux de cinq nœuds, 8 connexions, 30 s | **13.2k à 13.4k req/s** |
| Latence HTTP p50 / p99 | **0.48 ms / 2.72 à 2.78 ms** |
| Moteur, chaîne de cinq nœuds, sans E/S | **7.74 à 8.15 µs par message**, 4.0 KB alloués |
| HTTP, la même commande tenue 600 s | **11.4k req/s**, p50 0.58 ms, p99 3.00 ms |

Maintenue à pleine charge pendant 600 secondes, la carte servait encore 11.4k requêtes par seconde. Elle a atteint sa limite de température souple en moins d'une minute et a réduit sa fréquence à partir d'environ deux minutes. Le reste du temps, elle a tourné entre 83 et 86 C avec l'horloge entre 1.5 et 1.7 GHz. La [page des benchmarks](/fr/flow/benchmarks/#résultats-sur-une-carte-arm64-à-bas-coût) détaille l'essai sur la carte.

La [page des benchmarks](/fr/flow/benchmarks/) donne la méthode et les limites mesurées.

Vous l'utilisez dans une usine ? [Utiliser HotLoop en entreprise](/fr/business/) couvre la licence et la façon de nous joindre.
