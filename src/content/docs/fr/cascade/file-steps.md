---
title: "Les étapes de fichiers"
description: "Lire, écrire, lister, déplacer des fichiers, créer du CSV ou Excel, lire un PDF : étapes confinées à un dossier, inactives tant qu'il n'est pas défini."
---

:::note[Couvre ce qui arrive]
Cette page couvre aussi quelques nouveautés plus récentes que HotLoop Cascade 1.6.3, la dernière version. Une partie peut ne pas figurer dans ce que vous avez installé. Les [notes de version](/fr/releases/) disent ce qui a changé.
:::

Les étapes de fichier (lire, écrire, lister, déplacer, supprimer, créer un fichier CSV ou Excel, lire un Excel ou le texte d'un PDF, et le déclencheur pour un fichier qui apparaît) travaillent dans un seul répertoire, `HOTLOOP_CASCADE_FILES_DIR`, et ne peuvent rien atteindre en dehors. Elles sont activées : si aucun n'est indiqué, elles travaillent dans `files/` à l'intérieur du répertoire de données, et le chart leur donne un volume à elles, monté sur `/files`. Mettez la variable à `off` pour les désactiver.
