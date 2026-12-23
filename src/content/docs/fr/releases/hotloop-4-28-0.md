---
title: "Notes de version: HotLoop core 4.28.0"
description: "Ce qu'apporte HotLoop core 4.28.0, ce qui change à la mise à jour et ce qu'il faut lire avant de toucher une usine en production."
sidebar:
  label: "4.28.0"
---

L'espace de noms unifié. Le concepteur d'espace de noms d'EmberCORE enregistre un modèle de l'usine (entreprise, site, zone, ligne et cellule) et l'envoie à chaque HotLoop du tenant. Un nœud edge qui a le modèle nomme chaque tag qu'il place par son adresse dans l'arbre et porte l'unité et la qualité du tag, si bien que le broker, l'historique et Glass appellent un point par le même nom. L'historien InfluxDB écrit cette adresse sous forme du tag `uns` à côté de `device_id` et de `tag_name`.

- **Rien à activer.** Un nœud à qui l'on n'envoie aucun modèle publie exactement comme avant. Un modèle qui ne s'analyse pas est ignoré et consigné, et un message retenu vide retire le modèle.
- **D'où vient le modèle.** EmberCORE le publie en message retenu sur `<tenant>/_uns/model` ; le nœud s'abonne à sa connexion, donc un nœud qui redémarre reçoit aussitôt le dernier modèle. Les tags sont placés selon les liaisons que le concepteur enregistre, écrites sous forme de filtres `device/tag`.
- **Le serveur OPC UA redémarre proprement.** Il libère son port avant que Stop ne rende la main, donc un redémarrage sur le même port n'échoue plus avec address already in use.
- **Mise à jour depuis la 4.27.1.** Un simple `helm upgrade`. Pas de migration, pas de nouveau secret, pas de changement d'API. Voir [Edge publish](/fr/edge/edge-publish/).
