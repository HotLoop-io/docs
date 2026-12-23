---
title: "Notes de version: HotLoop core 4.32.2"
description: "Ce qu'apporte HotLoop core 4.32.2, ce qui change à la mise à jour et ce qu'il faut lire avant de toucher une usine en production."
sidebar:
  label: "4.32.2"
---

Chaque écran Glass a un clavier. C'est la première version qui l'apporte ; les numéros de version 4.32.0 et 4.32.1 n'ont jamais été publiés.

- **Sautez où vous voulez.** Ctrl+K ouvre une palette d'écrans, / saute à la recherche de l'écran où vous êtes et ? liste chaque touche dans votre langue.
- **Échap lâche prise.** Il ferme la boîte de dialogue, le tiroir ou le sélecteur du dessus et remet le focus où vous étiez.
- **Construisez au clavier.** Placez le focus sur une carte, puis déplacez-la, dupliquez-la, supprimez-la, copiez-la, collez-la, annulez, rétablissez et enregistrez-la sans la souris.
- **Les liaisons d'espace de noms remplissent l'arborescence.** Une liaison écrite depuis un topic du broker avec le nœud edge devant place désormais le tag aussi dans le publicateur et dans l'historien.
- **Rebirth Ignition.** Un Gateway qui est hôte Sparkplug demande à ses nœuds un rebirth à sa connexion, et `docs/EDGE-VS-IGNITION-EDGE.md` met Edge à côté d'Ignition Edge fonction par fonction.
- **Une seule appli HotLoop pour Android.** Glass, alarmes qui s'envoient en push et s'acquittent, tendances, Flow et Cascade dans une appli native pour téléphone et tablette.
- **HotLoop TV sur Samsung et LG.** Empaquetée pour Tizen et webOS avec le logotype HotLoop sur chaque écran.
- **Les standbys démarrent sur la sauvegarde la plus récente.** Une bascule planifiée demande d'abord une sauvegarde et démarre le standby depuis elle, en gardant les anciennes données, et un pod qui redémarre ne restaure jamais par-dessus ce qu'il a.
- **Collez un fichier.** Ctrl+V met un fichier dans le champ de fichier affiché.
- **Mise à jour depuis la 4.31.3.** Un simple `helm upgrade` sur le chart que vous avez installé. Pas de migration et pas de nouveau secret.

Les notes complètes sont dans le README.
