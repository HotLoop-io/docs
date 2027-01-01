---
title: "Les migrations ne font qu'ajouter"
description: "Pourquoi une migration ne supprime, ne renomme ni ne retype jamais rien, pour qu'une mise à jour ratée revienne à la dernière version sans perte."
---

:::note[Couvre aussi ce qui arrive]
Cette page couvre aussi quelques éléments plus récents que HotLoop core 4.33.1, la dernière version. Certaines parties peuvent ne pas figurer dans ce que vous avez installé. Les [notes de version](/fr/releases/) disent ce qui a changé.
:::

Une mauvaise mise à jour doit vous coûter un retour en arrière et rien d'autre, et c'est le cas, parce qu'une migration ajoute. Elle ne supprime, ne renomme et ne change le type de rien. Elle ne durcit jamais une colonne ou une contrainte à travers laquelle écrit la version précédente, et elle ne supprime jamais de données. C'est toute la règle, et un test fait échouer la compilation quand une migration l'enfreint.

## Pourquoi la version précédente peut toujours tourner sur le nouveau schéma

Chaque boîtier suit `:stable` et la mise à jour automatique de Podman le déplace. Quand une version migre la base puis échoue son contrôle de santé, la mise à jour est annulée, et la version précédente redémarre sur le schéma que la nouvelle a laissé. Une migration ne peut pas être annulée avec la mise à jour : la version précédente doit donc fonctionner sur le nouveau schéma. La seule façon de le promettre est un nouveau schéma qui contient tout ce que contenait l'ancien, dans la même forme, et qui accepte les mêmes écritures.

Ajoutez une colonne et l'ancienne version ne la regarde jamais. Supprimez-en une et la première requête de l'ancienne version est une erreur. Cela se passe dans une usine, à trois heures du matin, sans plus rien vers quoi revenir.

Le chart Helm a le même problème : `helm rollback` remet l'ancienne image mais laisse la base là où la nouvelle l'a amenée.

## Un changement qui semble exiger une suppression se fait en ajoutant

Une migration ne peut pas supprimer. Un changement qui semble exiger une suppression ajoute la nouvelle chose et laisse l'ancienne tranquille.

- **Renommer une colonne.** Ajoutez la nouvelle colonne avec une valeur par défaut : la nouvelle version lit la nouvelle et écrit les deux. L'ancienne colonne reste, inutilisée, pour de bon.
- **Changer un type.** Pareil : une nouvelle colonne du nouveau type, la nouvelle version écrit dans les deux, l'ancienne colonne reste.
- **Une colonne qui doit maintenant être NOT NULL.** Imposez-le dans l'application, parce qu'une contrainte vraiment nécessaire va sur une table nouvelle.
- **Retirer une table.** Cessez de l'utiliser, et elle reste.
- **Nettoyer d'anciennes données.** L'application le fait à l'exécution (la rétention le fait déjà), pas une migration.

Les colonnes mortes coûtent quelques octets. Une migration qu'on ne peut pas annuler à côté d'une version qu'on peut annuler coûte une usine.

## La protection : une application refuse un schéma auquel on ne peut pas se fier

Ajouter est sûr pour une version, pas pour toujours : une version n'a été éprouvée que sur le schéma qui suit immédiatement. L'application compte donc de combien la base est en avance.

`schema_migrations` enregistre, à côté de chaque migration, la version qui l'a appliquée (`app_version`). Au démarrage, avant de toucher à quoi que ce soit, l'application compare les migrations de la base avec celles qu'elle contient :

| La base de données contient | Ce qui se passe |
|---|---|
| Rien que cette version ne connaisse pas | Démarre |
| Des migrations d'une version plus récente | Démarre, avec un avertissement nommant les deux versions. C'est une mise à jour annulée. Elle ne migre rien, et la version plus récente retrouve son schéma déjà en place à son retour |
| Des migrations de deux versions plus récentes ou plus | Refuse de démarrer, en nommant cette version, la migration la plus récente qu'elle connaît, la plus récente de la base de données et les versions qui les ont écrites |

Le refus s'affiche ainsi :

```
refusing to start: this database's schema is more than one release ahead of
HotLoop 4.18.10. 0022_x.sql is the newest migration this release knows, and the
database has 2 it does not (up to 0024_z.sql), written by 4.19.0 and 4.20.0.
Only the release right after this one is known to work on that schema. Start
HotLoop 4.20.0 or newer against this database (an update to :stable gets
there), or restore a backup taken by HotLoop 4.18.10 or earlier
```

Sur un boîtier qui suit `:stable`, la mise à jour suivante règle cela, parce que `:stable` passe à la version la plus récente, qui connaît toutes les migrations. L'unité reste « activating » d'ici là. Nous l'y laissons, parce qu'un boîtier arrêté qui dit pourquoi vaut mieux qu'un boîtier en marche qui se trompe.

La garde s'exécute que le démarrage migre ou non (`HOTLOOP_DB_MIGRATE`). Elle s'exécute aussi sur une restauration, qui ouvre la base de la même façon. Une base antérieure à la garde n'a pas de colonne `app_version` : elle ne peut pas contenir de migration plus récente que la version qui la lit, donc elle démarre. La colonne est ajoutée au premier démarrage d'une version qui a la garde.

## Avant qu'une version sorte, la précédente doit tourner sur la nouvelle base

Avant qu'une version sorte, nous démarrons la version précédente sur la base que la nouvelle a migrée. Elle doit se connecter, lire les appareils et les tags, écrire par la porte et lire l'historique. Si elle ne le peut pas, la version ne sort pas.
