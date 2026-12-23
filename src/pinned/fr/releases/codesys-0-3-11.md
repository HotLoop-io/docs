---
title: "Notes de HotLoop for CODESYS 0.3.11"
description: "Le serveur OPC UA, le store and forward, le broker MQTT et la sauvegarde sont activés."
sidebar:
  label: "0.3.11"
---

## Ce qui a changé

- Le serveur OPC UA est activé. Un SCADA, un IHM ou un historien lit les tags de HotLoop, et le dashboard EmberNet lit la santé du boîtier. La connexion est exigée, sans session anonyme.

- Le store and forward est activé. Donnez-lui un hôte Sparkplug et chaque lecture est gardée sur disque pendant l'absence de l'hôte. Elle est envoyée dans l'ordre au retour de l'hôte.

- Le broker MQTT est activé, prêt pour les accès que vous créez dans HotLoop.

- La sauvegarde est activée : un instantané toutes les 24 heures sur le volume propre du chart, avec les 7 derniers gardés.

- Installez-le depuis hotloop.io/hotloop-codesys/ ou depuis l'EmberCORE App Store. Une mise à jour depuis la 0.3.10 garde votre base de données.

Partagez ce que lit HotLoop avec votre SCADA, votre hôte Sparkplug et une sauvegarde quotidienne. Il n'y a rien à régler. La 0.3.11 active les quatre éléments qu'une usine utilise. Chacun fonctionne dès que vous installez le chart.

Elle a été installée sur un vrai cluster à côté d'un vrai runtime CODESYS. Chaque pod est monté prêt. Un client s'est connecté au serveur OPC UA et a lu les tags. Le broker a refusé un client sans accès et laissé un client avec accès publier et recevoir. Une sauvegarde a été écrite, et le store and forward a gardé sa file sur disque pendant l'absence de son hôte. Une mise à jour depuis la 0.3.10 a gardé la base de données et démarré les quatre.
