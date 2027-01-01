---
title: "Sous-flux : un nœud créé, réutilisé partout"
description: "Regroupez des nœuds en un seul nœud réutilisable avec ses propres propriétés, et voyez ce qu'un sous-flux partage avec le flux qui l'entoure."
---

Regroupez des nœuds une fois et réutilisez-les partout, chaque instance étant réglée séparément. Chaque instance reçoit sa propre copie des nœuds du modèle, son propre contexte de flux et ses propres propriétés résolues. Le même modèle affiche `4.2 bar` dans une instance et `4.2 kPa` dans la suivante. C'est vérifié de bout en bout par un vrai déploiement, pas affirmé dans un test unitaire.

L'expansion produit un **graphe séparé** au lieu de réécrire les flux analysés. Cette seule décision de conception laisse le fichier de flux intact, donc l'aller-retour identique octet pour octet tient toujours. Le graphe développé est un graphe ordinaire. L'ordonnanceur, le routage Catch, les métriques et les événements d'état fonctionnent dans un sous-flux sans cas particulier.

L'imbrication fonctionne. Une erreur que personne n'attrape dans un sous-flux remonte jusqu'au nœud Catch de l'onglet appelant. Aucune erreur ne disparaît. Un nœud de configuration déclaré dans un modèle est **partagé** par toutes les instances au lieu d'être copié. Un broker MQTT dans un sous-flux signifie que l'auteur veut une seule connexion. Le copier ouvrirait une connexion par instance auprès d'un service qui les compte presque certainement.
