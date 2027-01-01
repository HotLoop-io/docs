---
title: "Benchmarks de performance"
description: "Démarrage, mémoire, débit et latence mesurés de Flow sur un poste et un boîtier économique, ce que ces chiffres ne sont pas, et comment refaire le test."
---

Chaque chiffre ici est absolu, car un tableau comparatif bouge chaque fois que le boîtier change.

Flow répond à environ 15,000 requêtes par seconde sur un poste de bureau et à environ 13,000 par seconde sur une carte ARM économique. Il le fait avec moins de 30 MiB de mémoire sur le poste et 42 MiB sur la carte, ce qui est tout l'intérêt d'un moteur de flux assez petit pour le boîtier de l'atelier.

## Le flux

Cinq nœuds : un endpoint HTTP, trois modifications de propriétés, une réponse. C'est la forme d'un petit flux réel, ce dont doit parler un benchmark de moteur de flux. Le générateur de charge est en boucle fermée. Chaque client envoie la requête suivante quand la précédente est revenue, si bien qu'il mesure ce que l'autre extrémité peut absorber et ne produit jamais la latence trompeuse qu'un générateur en boucle ouverte rapporte quand la cible prend du retard.

## Faites-le vous-même

`hotloop-flow bench` est fourni dans le binaire. `-launch` démarre le binaire et mesure le temps jusqu'à ce que le flux réponde (démarrage à froid). Il lit la mémoire résidente du processus deux secondes plus tard (au repos), puis l'échantillonne pendant la charge et garde le pic. `-target` sans `-launch` pilote une instance déjà en cours d'exécution, un conteneur ou un pod, en HTTP. Il mesure le débit et la latence.

```bash
hotloop-flow bench -mode http -launch ./hotloop-flow -target http://127.0.0.1:18897 -path /bench -duration 30s -warmup 5s -connections 8
hotloop-flow bench -mode engine -chain 5 -messages 200000
```

## Résultats

Mesuré sur un poste de bureau x86 (24 CPU), avec le binaire statique natif, trois exécutions de chaque.

| <span class="sr-only">Détails</span> | Exécution 1 | Exécution 2 | Exécution 3 |
|---|---|---|---|
| Démarrage à froid | 0.05 s | 0.05 s | 0.05 s |
| RSS, au repos | 16.7 MiB | 16.7 MiB | 16.4 MiB |
| RSS, pic sous charge | 26.4 MiB | 26.4 MiB | 28.5 MiB |
| Débit HTTP | 15.0k req/s | 15.3k req/s | 13.0k req/s |
| Latence HTTP p50 / p95 / p99 | 0.39 / 1.22 / 1.82 ms | 0.39 / 1.20 / 1.78 ms | 0.41 / 1.49 / 4.03 ms |
| Moteur, par message | 2.61 µs | 3.11 µs | 2.20 µs |
| Moteur, mémoire allouée par message | 3,868 bytes | 3,869 bytes | 3,868 bytes |

## Résultats sur une carte ARM64 à bas coût

Mesuré sur une carte ARM économique de 8 GB, dont l'horloge est plafonnée à 2.0 GHz, comme pod sur k3s, seul sur le nœud. Le même flux, trois exécutions, chacune dans un pod neuf.

| <span class="sr-only">Détails</span> | Exécution 1 | Exécution 2 | Exécution 3 |
|---|---|---|---|
| Démarrage à froid | 0.46 s | 0.15 s | 0.10 s |
| RSS, pic sous charge | 40.3 MiB | 40.5 MiB | 40.3 MiB |
| Débit HTTP | 13.2k req/s | 13.4k req/s | 13.3k req/s |
| Latence HTTP p50 / p95 / p99 | 0.48 / 1.45 / 2.78 ms | 0.48 / 1.42 / 2.72 ms | 0.48 / 1.44 / 2.74 ms |
| Moteur, par message | 8.15 µs | 7.74 µs | 7.89 µs |

Maintenue à pleine charge pendant 600 secondes, la même commande sur la même carte se stabilise à 11.4k req/s avec un p50 de 0.58 ms et un p99 de 3.00 ms. La carte fonctionne avec un simple dissipateur sans refroidissement actif et réduit sa fréquence sous une telle charge, c'est donc le chiffre sur lequel planifier pour un boîtier qui reste chargé.

### Ce que mesurent ces chiffres

**Le débit HTTP inclut la pile HTTP.** C'est ce que vit un client de votre flux, et les lignes du moteur mesurent l'ordonnanceur sans aucune E/S sur le chemin.

**Une forme de flux, une taille de charge, une concurrence.** Un flux qui fait de vraies E/S, une publication MQTT ou une écriture en base, est dominé par les E/S. Ces chiffres sont la surcharge propre de l'environnement d'exécution sur une charge de travail.

**La queue bouge plus que la médiane.** Sous saturation, tout fait la queue et la file d'attente gouverne le p99. La médiane est l'endroit où apparaît le coût du traitement d'une requête.

**C'est le flux du benchmark.** Le stockage derrière un fil durable et les écritures sur carte SD sont mesurés sur la page de l'état durable.

## Mémoire

RSS est la mémoire résidente du processus lui-même, lue dans `/proc`. `podman stats` rapporte ce que le noyau impute au conteneur, ce qui peut être bien inférieur à ce que le processus retient réellement.