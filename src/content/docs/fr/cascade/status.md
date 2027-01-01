---
title: "Où en est Cascade"
description: "Cascade est publié : ce qu'il contient et où se trouvent l'image et le chart."
---

Cascade 1.9.7 est la version du jour, pour amd64 et arm64, et 1.9.6, 1.9.5, 1.9.4, 1.9.2, 1.8.2, 1.8.1, 1.8.0, 1.7.3, 1.7.1, 1.6.3, 1.6.2, 1.6.1, 1.6.0, 1.5.1, 1.5.0, 1.4.2, 1.4.1, 1.4.0, 1.3.1, 1.3.0, 1.2.1, 1.2.0, 1.1.1, 1.1.0, 1.0.2, 1.0.1 et 1.0.0 sont les vingt-sept précédentes. Voici ce que chaque étape a ajouté.

- **1.0.0** est la première avec le travail d'identité et de gouvernance, chaque pièce éprouvée face au vrai serveur avec lequel elle dialogue : SAML, LDAP et Active Directory, SCIM, rôles personnalisés, secrets externes, diffusion des journaux, variables, dossiers, analyses, annotations d'exécution, politiques de masquage, et magasins de blobs S3 et Azure. Elle apporte aussi un nouvel éditeur, si bien que chacune de ces pièces a son écran.
- **1.0.1** vous garde connecté pendant une brève panne de la base de données. Cascade dit de réessayer et conserve la session.
- **1.0.2** permet à un workflow de signer et de vérifier avec une clé HMAC conservée comme identifiant. Elle permet aussi à un formulaire public d'un autre site web d'appeler un webhook depuis le navigateur.
- **1.1.0** ajoute le serveur MCP et les écrans qui manquaient à l'éditeur : identifiants, projets, utilisateurs, journal d'audit, paramètres et votre compte. La connexion est désormais la page propre de l'éditeur.
- **1.2.0** donne au serveur MCP ses quatre derniers outils.
- **1.3.0** met l'éditeur en anglais et en treize autres langues.
- **1.4.0** attend la base de données au démarrage, conserve les exécutions terminées aussi longtemps que vous le dites et nettoie leurs fichiers. Elle peut plafonner la fréquence des appels d'une clé d'API, et elle sauvegarde et restaure.
- **1.4.2** donne à la page de connexion un aspect plus net.
- **1.5.0** permet à un propriétaire de supprimer une personne, depuis Users, l'API et le serveur MCP.
- **1.6.0** ajoute des approbations auxquelles on répond depuis un téléphone, des étapes d'IA avec votre propre modèle, le contrôle de source Git avec des instances protégées, et des connecteurs qui sont des fichiers.
- **1.6.2** nomme Credential vault et Safe writes sur chaque écran et dans chaque langue.
- **1.7.1** fait de Cascade un client MCP. Une étape d'agent peut appeler les outils des serveurs MCP que vous ajoutez, et une étape appelle un seul outil.
- **1.8.0** donne à l'éditeur un vrai clavier. Ctrl+K va n'importe où, ? liste chaque touche dans votre langue et Échap ferme ce qui est au-dessus. Les étapes se copient, se collent, se dupliquent, s'annulent, se rétablissent et se déplacent au clavier.
- **1.8.1** fait proposer par le client MCP ML-KEM-1024 comme unique échange post-quantique.
- **1.9.2** achève l'IA privée. Un agent répond pendant que le modèle écrit encore, et des évaluations notent un workflow avant qu'un changement n'entre en production. Vous cherchez dans vos propres documents avec un filtre de permissions et gardez la mémoire de la conversation. Un modèle de vision accepte images et fichiers. L'usage et les budgets du modèle, un modèle de repli et un GPU qui démarre et s'arrête avec le travail sont tous là. Une connexion pendant une panne de la base de données répond d'essayer de nouveau dans un instant.
- **1.9.5** fait garder ses données à l'image dans `/data`, si bien qu'un volume monté là fonctionne tout simplement. Une installation dont la base est dans l'ancien dossier continue de la lire.
- **1.9.6** ouvre Cascade dans le tableau de bord EmberNET avec votre session déjà ouverte.

Chacune des versions 1.1.1, 1.2.1, 1.3.1, 1.5.1, 1.6.1, 1.6.3, 1.7.3, 1.8.2, 1.9.4 et 1.9.7 ajoute l'image arm64 à la version qui la précède immédiatement dans cette liste. Rien ne migre entre 1.0.0 et 1.5.1. 1.6.0 ajoute trois tables, 1.7.1 aucune, 1.8.0 n'ajoute aucune table, et 1.9.2 en ajoute neuf.

Ce que Cascade fera ensuite figure dans <a href="/fr/cascade/roadmap/">la feuille de route</a>.

Le dépôt est privé. L'image et le chart sont publics et se récupèrent sans connexion. L'image est `ghcr.io/hotloop-io/hotloop-cascade`, avec les étiquettes `1.9.7`, `1.8`, `1`, `latest` et `stable`, pour amd64 et arm64.
