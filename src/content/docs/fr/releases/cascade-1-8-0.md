---
title: "Notes de version : HotLoop Cascade 1.8.0"
description: "Le contenu de HotLoop Cascade 1.8.0, ce qui change à la mise à jour et ce qu'il faut lire avant de toucher à une usine en production."
sidebar:
  label: "1.8.0"
---

## Ce dont il s'agit

La 1.8.0 donne à l'éditeur un vrai clavier. Appuyez sur Ctrl+K (Cmd+K sur Mac) depuis n'importe quel écran et une palette vous mène à Workflows, Executions, Insights, Variables, Credentials, Projects ou à n'importe quelle page de réglages en tapant quelques lettres. Appuyez sur / pour sauter au champ de recherche de l'écran où vous êtes. Appuyez sur ? et chaque touche que comprend l'écran est listée dans votre langue.

## Travailler un workflow au clavier

Cliquez sur une étape et copiez-la, coupez-la ou collez-la avec Ctrl+C, Ctrl+X et Ctrl+V. La copie va dans votre vrai presse-papiers, donc elle se colle dans un autre workflow. Ctrl+D duplique l'étape à côté de l'original. Ctrl+Z annule, Ctrl+Shift+Z et Ctrl+Y rétablissent, et une rafale de saisie compte pour un pas en arrière, pas une lettre. Les flèches déplacent légèrement l'étape sélectionnée, avec Shift pour un déplacement plus grand. Suppr la supprime, Ctrl+S enregistre et Échap lâche la sélection.

## Échap ferme ce qui est au-dessus

Le menu Settings et la palette se ferment avec Échap et rendent le focus au bouton d'où vous les avez ouverts. Rien de tout cela ne se déclenche pendant que vous saisissez dans un champ, et aucun raccourci du navigateur n'est pris.

## Mise à jour et retour arrière

Pas de migration. `helm upgrade` vers la 1.8.0, ou laissez `:stable` faire rouler les unités Quadlet. Revenir à la 1.7.3 est sans risque, parce que rien n'a changé dans la base de données. Le texte de la licence dans l'image porte désormais la section des matériaux protégés, avec la même formulation que le reste de HotLoop.
