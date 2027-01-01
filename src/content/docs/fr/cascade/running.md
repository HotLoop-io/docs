---
title: "Lancez Cascade sur Podman ou k3s"
description: "Exécutez Cascade avec Podman Quadlet ou avec Helm sur k3s, sur SQLite ou Postgres, avec le contrôle de santé des unités et des sondes du chart."
---

Choisissez l'installation qui convient à votre usine : Podman Quadlet sur une seule machine, ou le chart Helm sur k3s. Sur un hôte Podman, `deploy/quadlet` fournit des unités systemd. Un fichier et un volume suffisent pour Cascade sur SQLite. `deploy/quadlet/postgres` réunit le serveur, un worker et PostgreSQL sur un réseau dédié. Les deux démarrent au boot, redémarrent en cas d'échec et tournent en lecture seule, sans root, avec toutes les capabilities retirées. Son README le décrit pas à pas.

Pour récupérer une version à la main :

```sh
podman pull ghcr.io/hotloop-io/hotloop-cascade:1.9.5
```

Les unités suivent `:stable` et le minuteur de mise à jour automatique de Podman les met à jour.

Sur k3s, `charts/hotloop-cascade` est le chart Helm :

```sh
helm install cascade oci://ghcr.io/hotloop-io/charts/hotloop-cascade --version 1.9.5
```

Le chart pose sur le Service et sur les pods de l'éditeur les étiquettes que lit le tableau de bord EmberNET. Un Cascade déployé depuis le store apparaît donc dans Running Apps avec un bouton LAUNCH. Définissez `gui.appName`, `gui.port` et `gui.displayName` pour changer ce qu'il affiche.

C'est un pod sur SQLite avec un volume. Ajoutez `--set split=true` avec PostgreSQL pour le scinder en pods API, webhook et worker que vous faites évoluer séparément. Utilisez `--set postgresql.enabled=true` pour une base que le chart exécute, ou `externalDatabase.existingSecret` pour la vôtre. La clé qui chiffre les identifiants stockés est créée à la première installation. Elle survit à la release, car une clé perdue laisserait tous les identifiants d'une base conservée inutilisables. Sauvegardez-la.

`hotloop-cascade healthcheck` interroge le point de santé du serveur en cours d'exécution et se termine par 0 ou 1. Les unités Quadlet comme les sondes du chart utilisent les points de terminaison qui se trouvent derrière.
