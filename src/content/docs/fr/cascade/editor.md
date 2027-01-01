---
title: "L'éditeur de Cascade"
description: "L'éditeur est intégré au binaire de Cascade : dossiers, canevas avec exécution jusqu'ici, exécutions pas à pas, identifiants, projets, utilisateurs, audit."
---

L'éditeur est intégré au binaire : il n'y a rien d'autre à lancer, et il ne va rien chercher nulle part. Ouvrez l'adresse sur laquelle le serveur écoute et connectez-vous. C'est une application Astro avec des îlots Svelte, compilée en fichiers statiques à la construction de l'image. Elle utilise les mêmes couleurs et la même typographie que tous les autres écrans HotLoop, et suit votre système, clair ou sombre, jusqu'à ce que vous choisissiez.

![Flux de travail, rangés en dossiers](/synced/cascade/docs/screenshots/workflows.png)

Les workflows vivent dans des projets. Les workflows d'un projet vivent dans des dossiers qui s'imbriquent aussi profondément que votre usine, de la zone à la ligne puis à la cellule. Un workflow passe d'un dossier à l'autre depuis sa propre ligne.

![Le canevas, une étape sélectionnée et ses réglages à côté](/synced/cascade/docs/screenshots/editor.png)
![La même vue, en sombre](/synced/cascade/docs/screenshots/editor-dark.png)

Le canevas est là où il a toujours été. Faites glisser d'une sortie vers une entrée, déplacez une étape, appuyez sur `Ctrl+S` pour enregistrer et sur `Delete` pour retirer une étape. Run to here exécute ce qui est à l'écran, sans enregistrement, jusqu'à l'étape choisie. Il montre ce que l'étape a produit sous forme de tableau, de champs ou de JSON. Vous pouvez épingler cette sortie pour que l'étape cesse de s'exécuter pendant que vous construisez les suivantes. Chaque champ accepte une expression et montre ce qu'elle donne avec la dernière exécution de test. Un enregistrement par-dessus celui de quelqu'un d'autre est signalé, pas obéi.

![Une exécution en échec, dessinée telle qu'elle s'est déroulée](/synced/cascade/docs/screenshots/run.png)

Une exécution est dessinée avec le résultat de chaque étape. Relancez-la depuis l'étape en échec ou depuis n'importe quelle autre, ou déboguez-la dans l'éditeur face aux modifications. Les étapes avant celle que vous relancez gardent ce qu'elles ont fait, de sorte qu'une écriture déjà faite n'est pas faite deux fois. Une personne peut ensuite laisser sur une exécution un pouce levé ou baissé, une note et des étiquettes. La liste des exécutions les retrouve grâce à eux.

![Les exécutions, avec ce que les gens en ont dit](/synced/cascade/docs/screenshots/executions.png)
![Les analyses des sept derniers jours](/synced/cascade/docs/screenshots/insights.png)
![Rôles](/synced/cascade/docs/screenshots/roles.png)
![Politiques de masquage](/synced/cascade/docs/screenshots/redaction.png)

Le reste du travail de gouvernance se trouve sous Settings. Cela couvre les rôles et qui les détient, les politiques de masquage (un workflow en choisit une dans ses paramètres, depuis l'éditeur), les fournisseurs de secrets externes, la diffusion des journaux, ainsi que la connexion et SCIM. Un propriétaire ou un administrateur les modifie. Tous les autres lisent ce qui leur est permis et ne se voient jamais proposer un bouton que le serveur refuserait, et le serveur le refuserait quand même.

Quatre écrans accompagnent les workflows. Les identifiants sont créés, ouverts, modifiés, partagés avec d'autres projets et supprimés dans leur propre projet. Un champ secret se saisit une fois, et l'écran dit seulement qu'il est défini. Projects indique qui est dans chacun et avec quel rôle, ainsi que les clés de compte de service avec lesquelles se connecte une intégration permanente. Votre compte (l'adresse dans la barre du haut) crée et révoque vos clés d'API, avec lesquelles se connectent l'API REST et le serveur MCP. Il change aussi votre mot de passe. Pour les propriétaires et les administrateurs, Settings contient les paramètres généraux (second facteur, workflow d'erreur). Users crée des personnes, les désactive et permet à un propriétaire d'en supprimer une, dont les connexions et les clés disparaissent tandis que ses workflows restent. Le journal d'audit s'y lit, s'y filtre et s'y vérifie contre toute falsification. La connexion est le même éditeur, sur `/login`, et conserve l'authentification unique, la connexion par annuaire, les passkeys et les codes de récupération.

![Identifiants, le secret n'étant jamais affiché](/synced/cascade/docs/screenshots/credentials.png)
![Projets, et qui en fait partie](/synced/cascade/docs/screenshots/projects.png)
![Le journal d'audit, et le contrôle de son intégrité](/synced/cascade/docs/screenshots/audit.png)
![Votre compte et ses clés d'API](/synced/cascade/docs/screenshots/account.png)

Pour vous, cela signifie que tout ce que Cascade sait faire, vous pouvez le faire depuis cet écran, sur un poste d'usine sans internet, sans une ligne de curl.

L'éditeur parle la langue de la personne qui est devant. Le sélecteur de la barre du haut (et de la page de connexion) liste chaque langue sous son propre nom. Il retient le choix dans ce navigateur et, la première fois, démarre dans la langue de votre navigateur. Les titres des étapes et leur aide, les types d'identifiants, les boutons, les refus envoyés par le serveur, les dates, les nombres et les durées s'affichent dans la langue choisie. L'arabe s'écrit de droite à gauche, et le canevas des workflows reste dessiné de gauche à droite, comme pour tout le monde. Une langue n'est proposée que lorsque tous ses mots sont là. `web/src/i18n/check.mjs` fait échouer la construction quand il manque une ligne, un marqueur ou une forme plurielle, et `web/scripts/i18n-scan.mjs` la fait échouer pour un texte saisi directement dans un écran. Les mots vivent dans `web/src/i18n/locales/<language>/`. Un test Go vérifie contre eux chaque type d'étape ou de refus que le serveur gagne. La sortie propre d'une exécution, et ce qu'a dit un programme appelé par une étape, s'affichent tels qu'ils ont été enregistrés.

Pour vous, cela signifie que vos opérateurs lisent l'écran dans leur propre langue, et qu'un nouvel écran ne peut pas sortir avec une ligne d'anglais que personne n'a traduite.
