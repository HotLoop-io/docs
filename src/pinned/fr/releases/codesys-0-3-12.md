---
title: "Notes de HotLoop for CODESYS 0.3.12"
description: "Le chart enveloppe HotLoop 4.24.7. HotLoop tourne sur le réseau propre du nœud. OPC UA est sur 4840 sans rien à régler."
sidebar:
  label: "0.3.12"
---

## Ce qui a changé

- Le chart enveloppe HotLoop 4.24.7. Chaque fonction a un seul nom. Le Service OPC UA est sur 4840.

- HotLoop tourne par défaut sur le réseau propre du nœud. Il entend le multicast d'un éditeur OPC UA PubSub sur les cartes du nœud.

- Le serveur OPC UA écoute sur 4850 et le Service publie 4840. Le runtime garde son propre 4840 sur le nœud.

- Les canaux Gotify et Discord sont activés, et le pod n'attend plus un secret que personne n'a créé.

Votre runtime garde son propre 4840 sur le nœud. Vos clients lisent les variables de l'automate par le Service de HotLoop sur 4840. HotLoop entend le multicast de votre éditeur sur les cartes propres du nœud.

La 0.3.12 a été installée sur un vrai cluster à côté d'un vrai runtime CODESYS sur le réseau du nœud. Le provisioner a créé l'appareil, son alarme et son écran sans aucune étape manuelle. Un client a lu les variables de l'automate par le Service sur 4840. Le broker, la sauvegarde et le store and forward ont tourné sans redémarrage. Le serveur OPC UA propre du runtime a répondu sur le 4840 du nœud tout du long.

Installez-le depuis hotloop.io/hotloop-codesys/ ou depuis l'EmberCORE App Store. Un broker tourne déjà sur 1883 ? Réglez aussi `hotloop-edge.broker.port` sur un port libre.
