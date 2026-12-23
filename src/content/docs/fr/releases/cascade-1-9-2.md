---
title: "Notes de version : HotLoop Cascade 1.9.2"
description: "Le contenu de HotLoop Cascade 1.9.2, ce qui change à la mise à jour et ce qu'il faut lire avant de toucher à une usine en production."
sidebar:
  label: "1.9.2"
---

## Ce dont il s'agit

La 1.9.2 achève l'IA privée pour l'usine. L'instance Cascade d'un client cherche dans ses propres documents, se souvient d'une conversation et lit un plan. Elle répond pendant que le modèle écrit encore, et elle prouve qu'un changement fonctionne avant sa mise en service. Tout tourne sur un modèle que le client possède, et chaque appel est compté, budgété et consigné.

## Répondez pendant que le modèle écrit encore

Une bulle de chat ou une réponse vocale qui attend le dernier mot perd la personne qui attend. Activez **Stream** sur un agent et il envoie chaque morceau de texte au fil de l'écriture. Chaque outil qui démarre ou se termine, et chaque approbation nécessaire, part aussi. Un webhook qui répond avec `stream` garde la requête ouverte et les relaie en événements envoyés par le serveur, donc les premiers mots arrivent dès la première seconde.

Dans une installation séparée, les pods webhook tiennent les appelants pendant que les workers exécutent les tours, donc un chat en direct n'attend jamais derrière une exécution en masse en file. L'exécution continue de s'enregistrer après chaque tour terminé. Un redémarrage reprend au dernier, et un appelant qui raccroche laisse une exécution terminée avec un historique complet.

## Sachez qu'un changement fonctionne avant sa mise en service

Un nouveau prompt, modèle ou outil change ce qu'un workflow répond, et un eval vous dit de combien. Gardez un jeu de données à côté du workflow, avec une ligne par cas : l'entrée, et ce que contient une bonne réponse. **Evals: test a workflow** exécute le workflow une fois par cas et note chaque réponse. Les contrôles couvrent la correspondance exacte, contient, une expression régulière et un JSON Schema. Ils couvrent aussi les appels d'outils faits par un agent, dans l'ordre, et la note d'un modèle selon votre grille.

Chaque version affiche sa note. Vous pouvez noter un changement avant de l'enregistrer, et les jeux de données voyagent dans Git à côté de leurs workflows. Sur une instance protégée, un Git pull retient un workflow modifié jusqu'à ce que son eval atteigne la note de votre projet.

## Cherchez dans vos propres documents avec le filtre de droits activé

Transformez manuels, procédures et tickets en passages avec **Cut text into passages**. Ajoutez des vecteurs avec **AI: turn text into vectors** et gardez-les dans votre propre PostgreSQL avec **AI: store passages and vectors**. Puis interrogez avec **AI: find passages for a question**. Chaque recherche porte les groupes d'accès de la personne qui demande, donc elle ne voit que les passages qu'elle peut ouvrir. Un reranker place le meilleur passage en premier. Les scans et les fichiers Office se convertissent en Markdown via un serveur docling que vous exploitez.

## Souvenez-vous, voyez et tenez le budget

Un chat ou un agent muni d'une clé de conversation reprend là où le dernier message s'est arrêté. Au-delà des tours que vous choisissez, les plus anciens se résument. Joignez un plan, la photo d'une étiquette ou un PDF, et un modèle de vision le lit.

Chaque appel est une ligne avec ses tokens et son prix. Le budget quotidien ou mensuel d'un projet lève une alerte au seuil souple. Au seuil dur, il arrête l'exécution, ou la met en attente jusqu'à la réinitialisation de la période. Quand le serveur du modèle est arrêté ou en cours de démarrage, un identifiant de secours répond à sa place. **GPU: start, stop or wait for a deployment** monte un GPU loué pour une exécution et l'éteint quand personne n'en a besoin.

Un chat ou un agent qui doit attendre attend dans la base de données et ne mobilise aucun worker. Cela couvre une conversation qu'une autre exécution tient et un budget qui doit se réinitialiser. Un agent peut aussi demander à une personne d'approuver un appel avant qu'un de vos workflows envoie, paie ou écrive.

## Les personnes restent connectées pendant un à-coup de la base de données

Quand la base de données flanche, une connexion répond « réessayez dans un instant » avec un 503 et un Retry-After, la même réponse que reçoit déjà chaque requête connectée. Un navigateur ou un répartiteur attend et réessaie, une personne connectée le reste, et un mauvais mot de passe reste un 401. L'éditeur le dit dans votre langue.

## Un profil pour chaque client

Chaque instance client reçoit son propre namespace, sa propre base de données, sa propre clé et sa connexion par Vord. Une politique réseau ne lui laisse joindre que le modèle et les systèmes de ce client. `docs/CUSTOMER-INSTANCE.md` contient le fichier de valeurs.

## Mise à jour et retour arrière

La 1.9.2 ajoute des tables pour les conversations, l'usage du modèle et les budgets, les baux de GPU, les jeux de données d'eval, les exécutions et les portes, et les événements d'une exécution en streaming. Lancez `helm upgrade` vers la 1.9.2, ou laissez `:stable` faire rouler les unités Quadlet, et les migrations s'exécutent une fois au démarrage. Les migrations ne vont que vers l'avant, donc revenir à la 1.8.2 demande la sauvegarde de la base de données faite avant la mise à jour.
