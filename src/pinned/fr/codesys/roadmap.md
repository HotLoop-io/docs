---
title: "Feuille de route de HotLoop for CODESYS"
description: "Voyez ce que HotLoop for CODESYS livre aujourd'hui, du chart et du provisionneur aux exécutions en bare metal, et ce qui vient ensuite."
sidebar:
  label: "Feuille de route"
---

Voici ce que HotLoop for CODESYS livre aujourd'hui et ce qui vient ensuite, pour que vous planifiiez votre installation. [Où en est-on](/fr/codesys/where-it-stands/) a les preuves.

## Livré aujourd'hui : ce que vous pouvez installer maintenant

- Un chart autour de HotLoop Edge avec des valeurs par défaut pour un runtime sur un nœud : SQLite, un réplica, des tolérances qui gardent les deux pods en cas de perte du plan de contrôle.
- Un provisioner qui applique un profil et le maintient correct, avec une révision qui protège ce qu'une personne a modifié.
- Un profil qui porte une liste d'appareils de tout protocole que HotLoop parle, de sorte qu'un listener revienne configuré sans automate.
- L'appareil, les tags, l'alarme et l'écran créés sans étape manuelle, face à un runtime CODESYS Control for Linux SL 4.22.0.0 dans un conteneur.
- Reprise après redémarrage du runtime sans intervention, en environ 88 secondes.
- Une connexion signée depuis le tableau de bord EmberCORE, avec les refus.
- HotLoop {{codesysNeeds}}, la version qu'enveloppe le chart.
- Le chart publié sur `{{codesysChartRepo}}`, {{codesys}} étant le plus récent.
- L'image du provisioner publique, donc récupérable sans connexion, 0.3.3.
- Une image multi-architecture du provisioner, amd64 et arm64, depuis 0.3.3 et le chart 0.3.8.
- Deux listeners OPC UA PubSub sur un même port UDP, avec HotLoop 4.22.0 et le chart 0.3.7.
- [Notes de version](/fr/releases/codesys-0-3-10/) pour chaque chart, de 0.3.0 à 0.3.10.
- Exécuté sur machine physique sans système d'exploitation (2026-11-17), y compris une installation depuis la vraie page de l'App Store comme le fait le personnel, k3s v1.35.7, un nœud qui perd réellement sa liaison avec le plan de contrôle en gardant les pods, un téléchargement depuis l'IDE CODESYS pendant que le runtime reste actif, un runtime sur le réseau propre de l'hôte à côté du pod HotLoop sur un nœud, et un runtime avec gestion des utilisateurs activée et un endpoint OPC UA sécurisé par certificat.

## Ensuite : plus d'un écran par profil

- **Plusieurs écrans dans un profil.** Un profil portera plusieurs écrans, chacun fabriqué sans aucune étape manuelle.
