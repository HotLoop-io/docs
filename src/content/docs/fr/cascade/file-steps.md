---
title: "Lisez, écrivez et déplacez des fichiers"
description: "Lisez, écrivez, listez et déplacez des fichiers, créez du CSV ou de l'Excel et lisez un PDF, dans un seul dossier que vous choisissez, activé par défaut."
---

Laissez un workflow traiter des fichiers dans un seul répertoire que vous choisissez. Les étapes de fichier travaillent dans `HOTLOOP_CASCADE_FILES_DIR` et n'en sortent pas, donc rien en dehors de ce répertoire n'est touché. Elles lisent, écrivent, listent, déplacent et suppriment des fichiers, créent des fichiers CSV ou Excel et lisent Excel ou le texte d'un PDF. Un déclencheur part quand un fichier arrive. Les étapes sont activées : sans nom indiqué, elles travaillent dans `files/` à l'intérieur du répertoire de données. Le chart leur donne un volume à part monté sur `/files`. Mettez la variable sur `off` pour les désactiver.
