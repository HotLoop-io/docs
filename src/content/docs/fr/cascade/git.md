---
title: "Git, environnements et instances protégées"
description: "Gardez les workflows d'un projet dans un dépôt Git, nommez une instance développement ou production, et ne faites changer la production que par pull."
---

:::note[Couvre aussi ce qui arrive]
Une partie de cette page est plus récente que HotLoop Cascade 1.9.5 : les [notes de version](/fr/releases/) disent ce que contient votre installation.
:::

Les workflows d'un projet peuvent vivre dans un dépôt Git. Vous construisez sur une instance de développement et vous faites un push, puis une instance de production fait un pull des mêmes workflows. Ainsi, chaque modification de ce qui tourne sur la ligne a un auteur, un message et un commit que vous pouvez relire. Une instance de production peut être protégée, et ses workflows ne changent alors d'aucune autre façon.

## Connecter un projet

Sur l'écran Projects, ouvrez un projet et utilisez sa carte **Git**. Elle demande l'adresse du dépôt, la branche, un dossier du dépôt et une connexion. Par l'API, c'est `PUT /api/v1/projects/{project}/git`, et par MCP `connect_git`.

* L'adresse est en `https://`, sans identifiants dedans. HTTP fonctionne pour un serveur de votre propre réseau. Les adresses SSH sont refusées.
* La connexion est un identifiant de type **Git repository login**. Il contient un nom d'utilisateur et un jeton ou un mot de passe, scellés dans le coffre. Un dépôt qui n'exige pas de connexion n'en prend aucune. L'identifiant doit se trouver dans le projet ou lui être partagé.
* La branche vaut `main` par défaut, et une branche qui n'existe pas encore est créée par le premier push. Le dossier est l'endroit où vont les fichiers du projet : vide, c'est la racine du dépôt.
* Chaque appel passe par la politique de sortie. Un serveur Git de votre réseau d'usine doit être autorisé par nom d'hôte ou adresse dans `HOTLOOP_CASCADE_EGRESS_ALLOW`.

Connecter un projet à un autre dépôt ou dossier oublie ce qui était synchronisé avec l'ancien.

## Ce que contient le dépôt

Un fichier par workflow, dans le dossier : `oven-setpoint--0197b2a4-....yaml`, le nom du workflow et son id. Le fichier est le workflow tel que Cascade le stocke. L'id est ce qui en fait le même workflow sur chaque instance. Ainsi, un workflow tiré en production garde son id, et le renommer dans l'éditeur déplace son fichier. Les identifiants ne vont jamais dans le dépôt, pas plus que les variables, les exécutions ou les membres du projet. Ils diffèrent d'un environnement à l'autre, donc un workflow désigne un identifiant par l'emplacement qu'il occupe.

Les cas d'évaluation d'un workflow (`docs/AI.md`) voyagent à côté, sous la forme `oven-setpoint--0197b2a4-....eval.jsonl`. Une instance protégée peut retenir un pull tant que les cas d'un workflow modifié ne satisfont pas la barrière d'évaluation du projet.

Un fichier écrit à la main fonctionne aussi. Nommez-le `anything--<a new uuid>.yaml`, ou simplement `<uuid>.yaml`, et le prochain pull en fait un workflow.

## État, push et pull

`GET .../git/status` (`git_status`) place chaque workflow à côté du dépôt :

| État | Signification |
|---|---|
| synchronisé | Identique des deux côtés. |
| ici seulement | Jamais poussé. |
| dans le dépôt seulement | Jamais tiré. |
| modifié ici | Modifié ici depuis la dernière synchronisation ; poussez-le. |
| modifié dans le dépôt | Modifié là-bas depuis la dernière synchronisation ; tirez-le. |
| modifié des deux côtés | Un conflit. |
| différent, jamais synchronisé | Des deux côtés, différent, et jamais synchronisé. |
| supprimé dans le dépôt, supprimé ici | Disparu d'un côté depuis la dernière synchronisation. |

**Push** (`POST .../git/push`, `git_push`) écrit chaque workflow qui n'est pas déjà dans le dépôt. Il les commite au nom de la personne qui a poussé, avec le message qu'elle a donné, puis pousse. Un workflow supprimé ici voit son fichier retiré. Pousser de nouveau sans rien changer ne fait aucun commit. Un workflow modifié dans le dépôt depuis la dernière synchronisation est laissé tel quel et signalé. Le pousser effacerait cette modification. Faites d'abord un pull, ou un push avec `force` pour que cette instance l'emporte.

**Pull** (`POST .../git/pull`, `git_pull`) fait correspondre le projet au dépôt. Les nouveaux fichiers deviennent des workflows, désactivés jusqu'à ce que quelqu'un les active. Les fichiers modifiés deviennent de nouvelles versions, dans l'historique du workflow, avec la version qu'elles remplacent. Rien n'est perdu en chemin. Un workflow modifié ici et non poussé est conservé. Un conflit est signalé et laissé tel quel, sauf si `force` dit que le dépôt l'emporte. Un workflow supprimé dans le dépôt n'est supprimé ici que si vous passez `prune`. Une nouvelle version d'un workflow actif qui ne s'exécuterait pas est refusée et signalée, et n'est pas mise en place.

Chaque réponse liste chaque workflow avec ce qui lui a été fait. La réponse est created, updated, deleted, pushed, removed, kept, ou refused avec le motif.

Pousser et tirer exigent de pouvoir modifier les workflows du projet (tirer exige de pouvoir les créer, et `prune` de pouvoir les supprimer). L'état exige de pouvoir les lire, et connecter et déconnecter exigent `project.update`. Le journal d'audit enregistre `git.connected`, `git.pushed`, `git.pulled` et `git.disconnected`.

## Environnements

Une instance porte un nom pour ce qu'elle est, comme `development` ou `production`. Un badge en haut de chaque écran l'affiche. Définissez-le sur la page Settings, ou avec `HOTLOOP_CASCADE_ENVIRONMENT` (la valeur `environment` du chart). La variable l'emporte et ne peut pas être changée depuis l'éditeur.

La façon de gérer les environnements est un dépôt et une branche par chemin de promotion. L'instance de développement pousse vers une branche. Votre processus existant relit et fusionne la modification dans Git, et l'instance de production tire la branche qu'elle suit. Chaque environnement a ses propres identifiants, variables et projets, parce qu'ils ne sont pas dans le dépôt.

## Instances protégées

Une instance protégée refuse que ses workflows soient modifiés à la main. L'éditeur, l'API et MCP refusent de créer, enregistrer, restaurer ou supprimer un workflow, et le message dit pourquoi. L'éditeur cesse de proposer ces actions. L'instance tire toujours depuis Git, car c'est ainsi que ses workflows changent, et elle ne pousse pas vers lui. Tout ce qui diffère entre environnements reste ouvert. Cela couvre les identifiants, les variables, l'exécution des workflows, la lecture des exécutions, et l'activation ou la désactivation d'un workflow.

Un propriétaire ou un administrateur l'active depuis la page Settings. Ou définissez `HOTLOOP_CASCADE_PROTECTED=true`, qui est la valeur `protected` du chart. La valeur du déploiement est celle de l'instance elle-même : aucun paramètre, route ou outil ne peut la désactiver.
