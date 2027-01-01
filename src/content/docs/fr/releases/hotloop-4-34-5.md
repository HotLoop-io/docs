---
title: "Notes de version: HotLoop core 4.34.5"
description: "Ce qu'apporte HotLoop core 4.34.5, ce qui change à la mise à jour et ce qu'il faut lire avant de toucher une usine en production."
sidebar:
  label: "4.34.5"
---

Après une coupure de courant, votre écran d'usine affiche « HotLoop démarre » et dit ce qu'il attend. Une erreur de navigateur restait là pendant des minutes. La page devient l'écran réel dès que HotLoop répond, et au bout de deux minutes elle nomme l'étape lente. Elle parle les 14 langues de l'interface.

Votre journal d'activité reste léger sur une grosse machine. Le flux en direct ne lit que les lignes écrites depuis sa dernière lecture. Chaque mois du journal a un index sur son horodatage. Le flux patiente quand une lecture dure trop longtemps. Sur un mois de 39 millions de lignes, la lecture est passée de 4 secondes à 12 millisecondes. Un appareil qui décroche toutes les quelques secondes n'écrit plus une ligne à chaque bascule entre inconnu et indisponible, si bien que votre journal garde ce qui s'est passé dans l'usine.

Trois fichiers d'écran sont livrés prêts à importer : une ligne d'opérateur, une machine de maintenance et l'usage par conteneur. Une usine part d'une disposition qui fonctionne et l'adapte.

Une base de données d'historien qui accepte la connexion puis cesse de répondre passe maintenant à Down après le délai d'écriture. La cible dit pourquoi et réessaie sur une connexion neuve, là où elle restait sur Starting sans un mot. Les mesures attendent dans sa file et partent dès que la base répond.

Lancez un simple `helm upgrade`, et chaque réglage et chaque mesure sont conservés. Il n'y a aucune nouvelle migration.
