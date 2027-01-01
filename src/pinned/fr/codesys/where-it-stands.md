---
title: "HotLoop for CODESYS : sur runtime réel"
description: "Voyez ce contre quoi HotLoop for CODESYS a tourné, d'un runtime CODESYS en direct sur un nœud k3s jusqu'au bare metal, et ce qui est publié."
sidebar:
  label: "Où il en est"
---

Avant de placer HotLoop à côté d'un automate, vous voulez savoir contre quoi il a vraiment tourné. Cette page liste ce qui est publié et ce qui a été prouvé.

## Récupérez le chart publié et l'image du provisionneur

- **Le chart.** `hotloop-codesys` {{codesys}} est dans l'index de `{{codesysChartRepo}}`, publié le 2026-12-20, avec chaque version précédente à côté. Il enveloppe HotLoop {{codesysNeeds}}. [Les notes de version](/fr/releases/codesys-0-3-5/) disent ce que chaque chart a changé, donc vous savez ce qui a bougé avant d'installer {{codesys}}.
- **L'image du provisionneur.** `ghcr.io/hotloop-io/hotloop-provision` en 0.3.3 se télécharge sans connexion pour amd64 et arm64, et le chart l'exécute.
- **La fiche de l'App Store.** L'App Store d'EmberCORE la liste, et EmberNET l'installe sur votre tenant.

## Ce contre quoi il a tourné : un vrai runtime sur un nœud k3s

Le chart a tourné sur un nœud k3s avec des valeurs de forme Store. Le même nœud exécutait un vrai runtime CODESYS Control for Linux SL 4.22.0.0 avec un programme de démo, et une image HotLoop Edge. Il a livré tout ceci :

- L'appareil, ses tags (aucun inscriptible), son alarme et son écran sont apparus sans aucune étape manuelle.
- Chaque valeur s'est lue correctement et a bougé.
- Les pods sont revenus après la suppression d'un pod.
- Pendant un redémarrage du runtime, l'installation s'est lue comme mauvaise avec la raison « le runtime de l'automate ne répond pas ». Elle est revenue seule environ 88 secondes plus tard.
- Une connexion signée depuis le tableau de bord a connecté une personne comme opérateur ou administrateur. Une mauvaise appli, un mauvais tenant, une connexion expirée, un mauvais émetteur et une connexion falsifiée ont chacun été refusés.
- Le chart publié se rend depuis l'index en ligne avec Helm.

Le pilote CODESYS du cœur de HotLoop est le connecteur qui se trouve dessous. Il est vérifié en direct contre un runtime CODESYS Control for Linux SL 4.22.0.0 pour les lectures et les écritures. Tout cela a aussi tourné en bare metal (2026-11-17).

## Un profil fabrique un écran et un ou plusieurs appareils

Un profil fabrique un écran, et il fabrique un appareil à partir de `device` ou plusieurs de n'importe quel protocole à partir de `devices`. [La feuille de route](/fr/codesys/roadmap/) dit ce qui vient ensuite.
