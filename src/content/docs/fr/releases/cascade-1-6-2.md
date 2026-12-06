---
title: "Notes de version : HotLoop Cascade 1.6.2"
description: "Le contenu de HotLoop Cascade 1.6.2, ce qui change à la mise à jour et ce qu'il faut lire avant de toucher à une usine en production."
sidebar:
  label: "1.6.2"
---

## Ce dont il s'agit

1.6.2 donne à deux éléments de Cascade les noms que HotLoop emploie partout. L'endroit où vivent vos identifiants, clés et jetons stockés est le Credential vault, dans le menu et sur sa page. Le contrôle que franchit chaque écriture vers l'usine est Safe writes, dans l'aide de l'étape d'écriture HotLoop et dans ce que le serveur MCP dit à un agent. Les quatorze langues le disent, et le moteur, l'API, le format de fichier et chaque réglage sont ceux de la 1.6.1.

## Mise à jour et retour arrière

Aucune migration. Lancez `helm upgrade` vers la 1.6.2, ou laissez `:stable` mettre à jour les unités Quadlet. Remettre la 1.6.1 est sans danger, car rien n'a changé dans la base de données.
