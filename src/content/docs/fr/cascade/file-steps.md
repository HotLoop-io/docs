---
title: "Lisez, écrivez et déplacez des fichiers"
description: "Lisez, écrivez, listez et déplacez des fichiers, créez du CSV ou de l'Excel et lisez un PDF, dans un seul dossier que vous choisissez, activé par défaut."
---

Laissez un workflow traiter des fichiers dans un seul répertoire que vous choisissez. Les étapes de fichier travaillent à l'intérieur de `HOTLOOP_CASCADE_FILES_DIR`, donc rien en dehors de ce répertoire n'est touché. Elles lisent, écrivent, listent, déplacent et suppriment des fichiers, et elles créent des fichiers CSV ou Excel. Elles lisent aussi Excel et le texte d'un PDF, et un déclencheur part quand un fichier arrive. Les étapes sont activées : sans nom indiqué, elles travaillent dans `files/` à l'intérieur du répertoire de données. Le chart leur donne un volume à part monté sur `/files`. Mettez la variable sur `off` pour les désactiver.
