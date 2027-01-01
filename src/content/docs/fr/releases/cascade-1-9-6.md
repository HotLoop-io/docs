---
title: "Notes de version : HotLoop Cascade 1.9.6"
description: "Le contenu de HotLoop Cascade 1.9.6, ce qui change à la mise à jour et ce qu'il faut lire avant de toucher à une usine en production."
sidebar:
  label: "1.9.6"
---

## Ce dont il s'agit

1.9.6 ouvre Cascade dans le tableau de bord EmberNET avec votre session déjà ouverte. Le tableau de bord se porte garant de vous à chaque requête, donc personne ne saisit un mot de passe deux fois.

## Ce qui a changé

- **Connexion depuis le tableau de bord.** Donnez à Cascade la clé publique du tableau de bord et il vérifie l'en-tête signé que le tableau de bord envoie. Votre rôle du tableau de bord devient votre rôle Cascade, et un changement dans le tableau de bord s'applique dès votre requête suivante.
- **Une seule vérification pour tout HotLoop.** Gateway, Flow et Cascade vérifient le jeton du tableau de bord avec le même code, donc un correctif les atteint tous les trois.
- **S'ouvre dans le cadre du tableau de bord.** Avec la connexion depuis le tableau de bord activée, les pages de l'éditeur se chargent dans le tableau de bord. Tout le reste de la politique de contenu reste inchangé.
- **Valeurs du chart.** Le chart reçoit la clé publique dans `embernetSignin`, la monte et indique au tableau de bord qu'il connecte les personnes.
- **À côté de vos autres connexions.** Les comptes locaux, OIDC, LDAP, SAML et SCIM fonctionnent exactement comme avant.

## Mise à jour et retour arrière

Pas de migration. `helm upgrade` vers la 1.9.6, ou laissez `:stable` faire rouler les unités Quadlet. Revenir à la 1.9.5 est sans risque, parce que rien n'a changé dans la base de données.
