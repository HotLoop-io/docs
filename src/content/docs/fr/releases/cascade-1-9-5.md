---
title: "Notes de version : HotLoop Cascade 1.9.5"
description: "Le contenu de HotLoop Cascade 1.9.5, ce qui change à la mise à jour et ce qu'il faut lire avant de toucher à une usine en production."
sidebar:
  label: "1.9.5"
---

## Ce dont il s'agit

La 1.9.5 fait fonctionner sans effort un volume monté sur /data. L'image garde ses données dans /data, si bien que la base de données, la clé et les fichiers arrivent sur le volume que vous lui avez donné, sans réglage à retenir.

## Ce qui a changé

- **Les données dans /data par défaut.** L'image possède /data pour l'utilisateur sans privilèges, si bien qu'un volume nommé ou un dossier monté à cet endroit contient tout sans HOTLOOP_CASCADE_DATA_DIR.
- **Les installations existantes gardent leurs données.** Une installation dont la base de données ou la clé se trouve dans l'ancien dossier du répertoire personnel continue de les lire, et HOTLOOP_CASCADE_DATA_DIR l'emporte toujours quand vous le définissez.
- **La page d'identité.** Le document de découverte SCIM désigne la page d'identité à hotloop.io/docs, qui répond 200.

## Mise à jour et retour arrière

Pas de migration. `helm upgrade` vers la 1.9.5, ou laissez `:stable` faire rouler les unités Quadlet. Revenir à la 1.9.4 est sans risque, parce que rien n'a changé dans la base de données.
