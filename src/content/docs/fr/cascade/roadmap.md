---
title: "Feuille de route de Cascade"
description: "Ce que Cascade offre aujourd'hui, de l'identité et des approbations à Git et aux étapes d'IA, et ce qu'il fera ensuite."
---

Cascade est l'automatisation de flux de travail pour l'usine, dans un seul binaire. Tout ici est gratuit, sans niveau payant et sans aucune vérification de licence dans le code. Tout ce qui figure sous Disponible aujourd'hui est dans Cascade aujourd'hui. Ensuite, c'est ce que chaque élément fera à son arrivée.

## Disponible aujourd'hui

- **Le moteur.** Des exécutions durables, une file Postgres et des workers, des expressions, une étape Code dans sa propre cage, un coffre d'identifiants avec OAuth2, des webhooks, des planifications et des déclencheurs MQTT.
- **Identité et gouvernance.** Des utilisateurs avec MFA obligatoire, OIDC, SAML, LDAP et Active Directory, SCIM, des rôles personnalisés, des projets et RBAC, l'audit, l'historique des versions, des secrets externes, l'envoi des journaux, des variables, des dossiers, des statistiques et des politiques de masquage des exécutions.
- **L'éditeur en 14 langues.** Anglais, espagnol, français, italien, allemand, norvégien bokmål, bulgare, grec, coréen, japonais, vietnamien, hindi, chinois simplifié et arabe, l'arabe s'écrivant de droite à gauche. Les dates, les nombres et les durées suivent la langue.
- **Un serveur MCP.** Un agent pilote Cascade de l'extérieur, avec des outils pour les écrans de l'éditeur et pour supprimer une personne.
- **Des formulaires avec approbation humaine.** Une étape Ask for approval arrête une exécution et interroge une personne sur son téléphone, puis reprend depuis Approuvé ou Rejeté avec qui a répondu, quand et ce qu'elle a dit.
- **Git, environnements et instances protégées.** Les flux de travail d'un projet vivent dans un dépôt Git, un fichier chacun. Push et pull depuis un écran, l'API ou MCP, et une instance protégée ne reçoit ses flux de travail que de Git.
- **Des connecteurs en fichiers.** Décrivez n'importe quelle API web dans un fichier et chaque appel devient une étape, avec les outils pour en écrire, essayer, publier et installer un.
- **Des étapes d'IA.** Ask a model et Run an agent, avec votre propre modèle, local ou hébergé avec votre clé.
- **Passage à l'échelle.** Un rôle webhook, une limite de concurrence par flux de travail et plusieurs instances principales sur une même base de données qui déclenchent chaque créneau planifié exactement une fois.
- **Un nouvel éditeur.** Réécrit en Astro avec des îlots Svelte, intégré au binaire unique, aux couleurs de HotLoop et au mode clair ou sombre de votre système.

## Ensuite

- **Un constructeur de flux de travail avec votre propre modèle.** Décrivez un flux de travail en mots simples et laissez votre propre modèle le construire, sans rien d'hébergé.
