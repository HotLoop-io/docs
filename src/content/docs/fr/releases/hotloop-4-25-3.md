---
title: "Notes de version: HotLoop core 4.25.3"
description: "Ce qu'apporte HotLoop core 4.25.3, ce qui change à la mise à jour et ce qu'il faut lire avant de toucher une usine en production."
sidebar:
  label: "4.25.3"
---

L'écran Entities s'ouvre vite dans une usine de onze mille points, et cette version reprend tout ce que la 4.25.2 a changé : une usine avec quatre-vingt-dix écrans Glass trouve n'importe lequel en deux gestes, les boutons de chaque barre restent entiers dans toutes les langues, une alarme se lit sur un téléphone, l'en-tête salue la personne connectée, et un port de switch que HotLoop coupe reste coupé.

## Ce qui a changé

- **L'écran Entities s'ouvre vite dans une grande usine.** Chaque tuile parcourait auparavant toutes les entités de l'usine pour trouver les alarmes qui la surveillent. Les alarmes sont désormais trouvées une seule fois, donc l'écran s'ouvre en environ deux tiers du temps dans une usine de onze mille points.
- **La barre d'écrans Glass accepte n'importe quel nombre d'écrans.** Les écrans tiennent sur une seule ligne qui défile, l'écran ouvert reste visible, et **All screens** ouvre une recherche qui trouve un écran au fil de la frappe. Import et New Glass screen restent sur une seule ligne à toutes les largeurs et dans les quatorze langues, et sur un téléphone la ligne cède la place à la recherche. La barre de The Board fonctionne de la même façon.
- **La barre supérieure ne recouvre jamais ce qui est dessous.** Partout où la barre supérieure passe sur plusieurs lignes pour loger des mots longs, la page en dessous suit sa vraie hauteur, de sorte que chaque bouton reste accessible aussi bien sur une tablette que sur un poste de bureau.
- **Les alarmes se lisent sur un téléphone.** Sur un écran étroit, la bannière d'alarmes place l'alarme sur sa propre ligne, avec les compteurs et Acknowledge en dessous, de sorte que le texte de l'alarme est toujours visible.
- **Les écrans importés savent qui est connecté.** Un écran Perspective qui affiche la personne connectée, ou qui contrôle ses rôles, lit la personne connectée à HotLoop.
- **Le worker hors ligne reste léger.** Il garde une réponse interrogée une fois toutes les trente secondes au lieu de chaque interrogation, si bien qu'un écran Glass ouvert toute la journée coûte une fraction de cœur sur l'appareil qui l'affiche.
- **Une écriture sur un port UniFi est confirmée.** Quand HotLoop coupe ou rétablit un port de switch, il relit ce sur quoi la console s'est fixée et renvoie le changement jusqu'à ce qu'il tienne, ou signale qu'il n'a pas tenu.

## Mise à jour depuis la 4.25.1

Un simple `helm upgrade`. Aucune migration, aucun nouveau secret, aucune valeur par défaut modifiée.
