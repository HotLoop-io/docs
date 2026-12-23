---
title: "Notes de HotLoop for CODESYS 0.3.13"
description: "Le chart enveloppe HotLoop 4.27.1. Le volume des enregistrements de caméra se lie au stockage propre du nœud. Les images portent amd64, arm64 et arm/v7."
sidebar:
  label: "0.3.13"
---

## Ce qui a changé

- Le chart enveloppe HotLoop 4.27.1, trois versions mineures après 0.3.12.

- Cinq volumes se lient à local-path sans rien à régler : la base de données, le certificat OPC UA, la file d'attente de transfert, les sauvegardes et les enregistrements de caméra.

- L'image de HotLoop porte amd64, arm64 et arm/v7.

HotLoop 4.27.1 arrive sur votre nœud CODESYS avec ses enregistrements de caméra. Ils se lient au stockage propre du nœud comme les quatre autres volumes, donc rien n'attend une classe de stockage que personne n'a créée.

0.3.13 a été installé sur un vrai cluster, à côté d'un vrai runtime CODESYS sur le réseau du nœud. Le provisioner a créé l'appareil, son alarme et son écran sans aucune action manuelle. Les variables de l'automate se lisaient bien, et les deux pods et le runtime sont revenus d'eux-mêmes après une suppression.

Installez-le depuis hotloop.io/hotloop-codesys/ ou depuis l'EmberCORE App Store.
