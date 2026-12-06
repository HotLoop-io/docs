---
title: "Notes de version: HotLoop core 4.25.6"
description: "Ce qu'apporte HotLoop core 4.25.6, ce qui change à la mise à jour et ce qu'il faut lire avant de toucher une usine en production."
sidebar:
  label: "4.25.6"
---

Un panel PC ouvre son écran Glass en quelques secondes dans une usine de quatre-vingt-dix écrans, un écran tient dans son affichage avec sa barre du bas entière, et un redémarrage n'attend plus un client MQTT égaré.

## Ce qui a changé

- **Un panel PC ouvre son écran vite.** Une usine de quatre-vingt-dix écrans produisait une liste de 17 Mo que chaque page lisait pour dessiner le sélecteur d'écrans, puis gardait en cas de connexion perdue. La liste du sélecteur ne porte plus les cartes d'aucun écran, donc un panneau lit l'écran qu'il nomme et quelques kilo-octets, et un panel PC ne garde rien pour une connexion perdue, puisqu'il n'en a aucune à perdre.
- **Un écran tient dans son affichage.** Sur un panel PC, la page est mise à l'échelle pour tenir dans l'affichage, centrée, si bien qu'une barre de boutons en bas n'est jamais coupée, en 1920 par 1080 comme dans toute autre taille.
- **Le broker intégré s'arrête proprement.** Un client qui s'est connecté pendant que le broker s'arrêtait est maintenant déconnecté aussi, donc un redémarrage ou une mise à jour ne l'attend pas.

## Mise à jour depuis la 4.25.3

Un simple `helm upgrade`. Aucune migration, aucun nouveau secret, aucune valeur par défaut modifiée.
