---
title: "Recettes de consignes"
description: "Les consignes d'une qualité de produit appliquées d'un coup : vérifiées en bloc, refusées en bloc, écrites dans l'ordre et relues depuis l'appareil."
---

Chaque usine a quelque part une feuille plastifiée avec les chiffres du grade A : températures de zone, vitesse de ligne et jeu de filière. Un opérateur les saisit un par un. Chaque usine a l'histoire de la nuit où l'un d'eux a été saisi de travers. Il en va de même pour le passage à la bouteille de 500 ml et pour l'abaissement de nuit.

Une recette garde ces chiffres dans HotLoop et les envoie ensemble. Ils sont d'abord vérifiés en bloc, puis envoyés dans l'ordre. Chacun est relu sur l'appareil ensuite, et tous figurent dans l'historique. Chaque recette est aussi une entité, `scene.<id>`. Elle est conçue pour des équipements qui peuvent blesser quelqu'un : c'est pourquoi l'essentiel de cette page porte sur ce qui se passe quand quelque chose tourne mal.

## Une recette est un ensemble de valeurs, dans l'ordre, avec un contrôle sur chacune

```json
{
  "id": "grade_a",
  "name": "Grade A",
  "description": "The 2pm run. Die at 210, line at whatever the order says.",
  "equipment_id": 7,
  "apply_permission": "recipes.apply",
  "params": [
    {"name": "speed", "label": "Line speed", "type": "number", "min": 0, "max": 400, "step": 10, "unit": "rpm", "required": true}
  ],
  "precondition": "states['input_boolean.line_ready'] == 'on'",
  "targets": [
    {"entity_id": "loop.line_02_die_tic", "service": "set_mode", "data": {"mode": "auto"}},
    {"entity_id": "loop.line_02_die_tic", "service": "set_setpoint", "data": {"value": 210}},
    {"entity_id": "number.line_02_speed", "service": "set_value", "data_expressions": {"value": "vars.speed"}},
    {"entity_id": "switch.line_02_heater", "service": "turn_on"},
    {"entity_id": "input_select.product", "service": "select_option", "data": {"option": "Grade A"}}
  ],
  "verify_sec": 10
}
```

* **`id`** se compose de lettres minuscules, de chiffres et de tirets bas, et commence par une lettre. C'est l'id d'objet de son entité, `scene.grade_a`, et il ne change jamais.
* **`equipment_id`** est le nœud de l'arbre de l'usine auquel appartient la recette, pour la retrouver. L'écran Recettes regroupe selon lui. Omettez-le pour une recette de toute l'usine.
* **`params`** sont ce que prend une application. Ce sont les mêmes champs typés qu'un script. Les types sont `number` avec `min`, `max`, `step` et `unit`, puis `text`, `boolean`, `select`, `entity`, `duration`, `alarm` et `tag`. Une cible en lit un sous la forme `vars.<name>` dans une entrée `data_expressions`.
* **`precondition`** est une expression du langage d'automatisation qui doit être vraie pour que la recette démarre. Omettez-la et il n'y en a pas.
* **`targets`** sont les valeurs, **dans l'ordre où elles partent**. Chacune est une entité, le service qui la règle, et les données de ce service. Les données sont une valeur (`data`) ou calculées à partir des paramètres (`data_expressions`). Vous pouvez en avoir jusqu'à 200.
* **`verify_sec`** est le temps donné à chaque valeur écrite pour apparaître dans une lecture de l'appareil. Il va de 1 à 600, et vaut 10 par défaut.

### Une cible règle une valeur, jamais une action

Une recette **règle des valeurs**. Elle prend les services qui laissent un équipement sur une valeur :

| Domaine | Services |
|---|---|
| `switch`, `input_boolean` | `turn_on`, `turn_off` |
| `number`, `input_number`, `input_counter` | `set_value` |
| `text`, `input_text` | `set_value` |
| `select`, `input_select` | `select_option` |
| `valve` | `set_position` |
| `motor` | `set_speed` |
| `loop` | `set_setpoint`, `set_mode` |

Un appui de bouton, un démarrage de moteur, une remise à zéro de compteur et un arrêt de vanne sont refusés à l'enregistrement. Ce sont des actions, pas des valeurs, et elles relèvent d'un [script](/fr/iot/scripts/). « Appliquer le grade A » appuierait sur un bouton de remise à zéro à chaque application. Personne ne veut cela d'une recette, et le jour où cela arrive en pleine série est le jour où on le découvre. Le basculement (toggle) est refusé aussi, parce qu'une recette qui inverse un interrupteur fait l'inverse une fois sur deux.

HotLoop vérifie trois autres choses à l'enregistrement :

* L'entité d'une cible doit exister.
* Ses expressions doivent compiler.
* La même entité ne peut pas être réglée deux fois par le même service. Deux valeurs pour un seul réglage laisseraient le gagnant à un ordre que personne ne lit.

Le mode d'une boucle et sa consigne sont deux réglages, et les deux peuvent être réglés. Réglez d'abord le mode, parce qu'une consigne pour auto ne veut rien dire pour une boucle laissée en manuel.

## Appliquer une recette depuis l'écran, une tuile, une règle, un script ou un agent

Vous en appliquez une depuis n'importe lequel de ces endroits, et chacun fait exactement ce qui suit :

* L'écran Recettes.
* La tuile de la recette sur l'écran Entités.
* Une étape `apply_recipe` d'une règle ou d'un script.
* Le `apply_recipe` de MCP.
* `POST /api/services/scene/turn_on`.

### 1. Vérifiée en bloc, refusée en bloc

Avant qu'une seule valeur parte où que ce soit, HotLoop vérifie tout ceci :

* Les paramètres sont vérifiés contre leurs champs. **Une valeur n'est jamais déplacée pour rentrer.** Le nombre qui part vers l'usine est exactement celui que quelqu'un a saisi, sinon rien ne part :
  * 450 sur un champ dont le maximum est 400 est refusé, pas ramené à 400.
  * `"250"` pour un nombre est refusé, pas interprété.
  * 255 sur un pas de 10 est refusé, pas arrondi.
* La permission propre à la recette, quand elle en nomme une (plus bas), et les interrupteurs d'écriture MCP, pour un agent.
* La précondition, évaluée contre l'usine telle qu'elle est maintenant.
* Chaque expression de données. Celle qui échoue fait refuser la recette, parce qu'une cible n'est jamais envoyée sans la valeur qu'elle devait avoir.
* Rien d'autre dans ce processus n'écrit sur l'une de ses entités (voir Chevauchement plus bas).
* **Chaque cible, contre les mêmes contrôles de Safe writes que rencontrera son écriture, sans rien écrire ni auditer.** Les contrôles sont :
  * Les écritures sont activées.
  * Le tag est inscriptible.
  * La valeur est dans la plage du tag.
      * L'entité est activée et accepte la valeur. Cela couvre son pas, ses options et une boucle en manuel pour sa sortie.
  * L'appareil est connecté.

**Si quoi que ce soit échoue, la recette entière est refusée et rien n'est écrit.** Vous n'obtenez jamais les dix premières cibles puis un refus. Vous obtenez chaque raison, pas seulement la première, si bien qu'un opérateur corrige une recette de quarante cibles d'un coup. Chaque cible dit ce qu'elle était : `would_write`, `refused` avec les mots de la porte, ou `not_sent`.

### 2. Écrite dans l'ordre, sous un seul identifiant d'appel, et jamais annulée

Les cibles partent ensuite dans l'ordre, chacune par Safe writes, sans porte dérobée. Chaque écriture porte l'**identifiant d'appel** de l'application. Vous retrouvez toute l'application avec `GET /api/writes?call=<id>`, dans la piste d'audit à côté de toute autre écriture.

Un contrôle peut réussir et l'écriture échouer un instant plus tard : un automate peut répondre à une écriture par une exception, un câble peut être arraché, ou quelqu'un peut désarmer un tag entre le contrôle et l'écriture. **La première cible qui ne passe pas arrête l'application.** Celles d'après ne sont pas envoyées, et disent `skipped`.

**Rien de ce qui est déjà écrit n'est défait.** C'est voulu et suit la règle que suit toute écriture HotLoop, parce que défaire est lui-même une écriture :

* Elle est faite sans que personne l'ait demandée.
* Elle arrive sur un équipement qui a déjà bougé.
* Elle arrive au moment où quelque chose vient de prouver que l'usine ne se comporte pas comme prévu.

C'est ainsi qu'une recette à moitié appliquée devient une ligne complètement déroutée. Décider quoi en faire est le travail de l'opérateur, et il reçoit exactement l'information nécessaire :

```text
PARTIAL v3: 2 of 5 written before one failed, nothing undone
  1. set_mode loop.line_02_die_tic: written, verified
  2. set_setpoint loop.line_02_die_tic: written, verified
  3. set_value number.line_02_speed: failed: the device answered the write with an exception
  4. turn_on switch.line_02_heater: skipped
  5. select_option input_select.product: skipped
```

Chaque cible se termine dans l'un de quatre états :

* `written`.
* `failed` : elle est partie et l'appareil a dit non, ou n'a rien dit : on ne sait donc pas si elle a pris.
* `not_sent` : la porte l'a refusée au dernier moment.
* `skipped`.

L'application est `applied` quand chaque cible a été écrite, `partial` quand certaines l'ont été, et `failed` quand la première ne l'a pas été.

L'écran Recettes propose alors **Appliquer les cibles restantes**. C'est une nouvelle application des cibles qui n'ont pas été écrites, avec la même version et les mêmes paramètres. Elle est d'abord vérifiée en bloc de nouveau et auditée sous son propre identifiant d'appel. Son parent est `application:<id>`, si bien que les deux se retrouvent ensemble. Elle n'est jamais automatique : quelqu'un regarde ce qui s'est passé, corrige ce qui l'a arrêtée, et appuie sur le bouton.

### 3. Relue, parce qu'écrit ne veut pas dire pris en compte

Un automate peut accepter une écriture et sa propre logique la réécrire au cycle suivant. Un registre mis à l'échelle peut prendre 12,34 et garder 12,3. Après la dernière écriture, HotLoop relit donc chaque valeur écrite :

* Pour une cible sur un appareil, il n'accepte qu'une lecture **prise après l'écriture**. Le cache qui se souvient de ce que l'appareil disait avant ne peut rien confirmer.
* Il lit depuis l'état de l'entité. Pour une vanne, un moteur et une boucle, il lit l'attribut que règle le service, c'est-à-dire l'un de ceux-ci :
  * `current_position`, `speed`, `setpoint` ou `mode`.
* Un nombre correspond à un millionième près. Un registre flottant rend 0,1 sous la forme 0,10000000149, ce qui est la même consigne. Tout le reste doit correspondre exactement.

Chaque cible écrite est **`verified`** dès qu'elle est relue. Elle est **`unconfirmed`** si elle ne l'a pas été dans `verify_sec`, et la ligne dit ce qui a été lu à la place :

```text
  3. set_value number.line_02_speed: written, unconfirmed (not confirmed within 10s: read back 240, not 250)
```

Unconfirmed s'affiche en **ambre**, jamais en vert, sur l'écran Recettes. C'est un avertissement dans le journal et dans le journal système. Ce n'est pas un échec, parce que la valeur est partie, que l'appareil l'a acceptée, et que l'application reste `applied`. C'est un drapeau qui dit d'aller voir, parce que l'appareil n'a pas encore montré la valeur. Un helper garde sa propre valeur : une cible helper est donc vérifiée directement depuis elle.

La réponse revient une fois la relecture faite : appliquer une recette prend donc jusqu'à `verify_sec`.

## Deux recettes n'écrivent jamais en même temps sur une même consigne

Deux recettes qui entrelacent leurs écritures sur la même consigne la laissent à ce qui est arrivé en dernier, ce qui n'est la recette de personne. Tant qu'une application écrit et relit, elle détient donc chaque entité qu'elle cible. Une autre application qui en cible une est refusée avec `409`. Le refus dit quelle recette gêne : attendez-la, puis appliquez.

Ce verrou vit dans le processus. Une application du Gateway et une autre d'un processus `--mcp-stdio` à côté ne se retiennent pas mutuellement. Gardez un seul écrivain, ou mettez les recettes de l'agent et celles des opérateurs sur des équipements différents.

## Tout changement de ce qu'écrit une recette est une nouvelle version, et une version ne change jamais

Le nom, la description, le nœud d'équipement et la permission d'une recette sont ceux de la recette, et ils changent sur place. **Ce qu'elle écrit est une version, et une version n'est jamais modifiée.** Enregistrer d'autres cibles, paramètres, une autre précondition ou un autre `verify_sec` stocke la version suivante et la rend courante. La version 3 est exactement ce qu'elle était le jour de son enregistrement, pour toujours. Chaque application enregistre la version et les paramètres avec lesquels elle a tourné : ce qui est parti vers l'usine mardi dernier a toujours une réponse.

* Ne changer que le nom, ou que la note, ne crée pas de version.
* Un enregistrement fait sur une version que quelqu'un d'autre a remplacée depuis est refusé avec `409`. Leur changement n'est jamais jeté en silence. L'éditeur envoie la version qu'il éditait.
* Vous pouvez appliquer une version plus ancienne en la choisissant dans le tiroir d'application ou en envoyant `"version": 2`. L'application dit qu'il s'agissait de la version 2.
* Le tiroir Versions montre chaque version avec qui l'a enregistrée et sa note. Il montre aussi ce qui a changé par rapport à la précédente, cible par cible.

Supprimer une recette supprime ses versions. Ses applications sont conservées, parce qu'elles sont ce qui a été envoyé à l'usine et que cet historique survit à la recette.

## Capturer une ligne en marche au lieu de saisir quarante cibles

Personne n'écrit à la main une recette de quarante cibles quand la ligne tourne déjà en grade A. **Capturer** prend les entités que vous choisissez et rédige une recette : le brouillon remet chacune à ce qu'elle tient maintenant, dans l'ordre où vous les avez choisies :

* La valeur d'un nombre.
* L'état marche ou arrêt d'un interrupteur.
* L'option d'une sélection.
* La position d'une vanne.
* La vitesse d'un moteur.
* Le mode d'une boucle, puis sa consigne.

Vous nommez le brouillon, l'élaguez, transformez en paramètres les nombres qui changent selon l'ordre, et enregistrez.

Une entité dont la valeur est inconnue ou non fiable est **refusée, pas capturée**. Cela couvre une lecture de qualité autre que bonne, `unknown`, `unavailable` et une entité désactivée. Une recette construite à partir d'une mauvaise lecture réécrit la mauvaise lecture dans l'usine chaque fois que quelqu'un l'applique.

## Les opérateurs appliquent les recettes, les ingénieurs les écrivent

Les opérateurs appliquent les recettes (`recipes.apply`), les admins les écrivent (`recipes.write`), et tout le monde les lit (`recipes.read`). Charger le grade A, c'est ce pour quoi l'opérateur est là. Décider de ce qu'est le grade A est un choix d'ingénieur.

Une recette peut nommer une permission plus étroite qui lui est propre, comme `"apply_permission": "recipes.apply.night_setback"`. L'appliquer exige alors aussi cette permission, que le rôle operator ne détient pas. Ajoutez-la à la liste de permissions de chaque personne autorisée à appliquer cette recette :

```json
["recipes.read", "recipes.apply", "recipes.apply.night_setback"]
```

`recipes.apply.*` donne celle de chaque recette, et un admin détient tout.

Un utilisateur sans la permission est refusé, et **le refus est consigné** : il figure dans l'historique de la recette avec son nom, comme toute autre application. L'entité scene fonctionne de la même façon.

Un agent ne détient les permissions d'aucun utilisateur : **un agent n'applique donc jamais une recette qui nomme sa propre permission**. Il peut lire la recette et demander si elle s'appliquerait, et la réponse dit pourquoi non.

## Une précondition arrête les bons chiffres au mauvais moment

```json
"precondition": "states['input_boolean.line_ready'] == 'on' and float(states['sensor.line_02_die_temp']) < 250"
```

La précondition est dans le langage d'automatisation. Quand quelqu'un appuie sur Appliquer, HotLoop l'évalue :

* Contre l'usine telle qu'elle est à cet instant.
* Avec les paramètres sous forme de `vars`.

Faux fait refuser la recette et le dit. La précondition protège contre l'application des bons chiffres au mauvais moment, et n'est pas un verrouillage de sécurité : un verrouillage vit dans l'automate, où il fonctionne encore quand le réseau ne fonctionne pas.

## Appliquer une recette depuis une règle, un script ou un agent

Une règle ou un script en applique une avec une étape `apply_recipe` (voir [Automatisations](/fr/iot/automations/)) :

```json
{"type": "apply_recipe", "params": {"recipeId": "grade_a", "params": {"speed": 250}}}
```

Elle applique la recette en tant que règle, `automation:<id>`, ou script, `script:<id>`, avec la source de cette exécution sur chaque écriture. Le parent de l'application est l'exécution. L'étape échoue sauf si chaque cible a été écrite. Une valeur non confirmée ne la fait pas échouer, et la trace dit `NOT confirmed by read-back`. La simulation d'un script vérifie aussi la recette.

Par MCP, trois outils la couvrent :

* `list_recipes` montre chaque recette avec ses cibles et ses paramètres.
* `validate_recipe` demande si l'une s'appliquerait maintenant.
* `apply_recipe` l'applique, avec une raison **obligatoire**.

Les écritures d'un agent portent la source `mcp` : la porte s'applique donc à chacune. Avec les écritures désactivées (`HOTLOOP_ALLOW_WRITES`), `apply_recipe` est refusé avant que quoi que ce soit soit vérifié. Voir [Accès des agents](/fr/iot/mcp/#recettes).

## Chaque recette est une entité que vous pouvez voir, appliquer et utiliser comme déclencheur

Chaque recette est une entité `scene`. Son état est l'heure de sa dernière application qui a écrit quelque chose, ou `unknown` avant la première. Ses attributs disent comment s'est passée la plus récente :

* `last_result`, `last_version`, `last_applied_by` et `last_application`.
* `unconfirmed`, quand autant de valeurs d'une application réussie n'ont pas été relues.

Sa tuile a un bouton Appliquer, et `scene.turn_on` l'applique, avec `params` et `version` dans les données. Une règle peut se déclencher sur son état, qui bouge une fois par application ayant écrit quelque chose. Supprimer une recette rend son entité orpheline, comme la suppression d'un script.

## L'historique garde chaque application, refus compris

Chaque application, refus compris, est une ligne de `recipe_applications`. La ligne contient la recette, la version et les paramètres, qui l'a appliquée, d'où et pourquoi, ainsi que l'identifiant d'appel, ce qu'est devenue chaque cible, et si elle a été relue.

La ligne est ouverte avant la première écriture et terminée après la relecture. Une application dont le processus meurt en cours de route dit donc quand même qu'elle a démarré. Le démarrage suivant du Gateway la marque `failed`, `interrupted by restart`, avec son identifiant d'appel dans l'audit des écritures. Rien ne la reprend.

Chaque application est une ligne du journal système sous la scène. C'est aussi une entrée du [journal](/fr/iot/logbook/), de type `recipe`, à côté des écritures qu'elle a faites. L'historique d'une recette garde ses 5 000 applications les plus récentes.

## Tous les processus voient chaque changement

Chaque changement d'une recette et chaque application est annoncé à tous les processus de la base de données. Une recette enregistrée sur un pod est celle qu'applique l'autre. Une application faite par un processus `--mcp-stdio` fait bouger l'entité scene du Gateway.

## Les recettes, versions et applications reviennent avec chaque sauvegarde

Les recettes, chaque version et chaque application figurent dans les sauvegardes et reviennent exactement comme elles étaient. Une application que la sauvegarde a saisie à mi-chemin revient `applying`. Elle est marquée `failed` au premier démarrage, comme après un plantage. Voir [Sauvegarde et restauration](/fr/iot/backup/).

## Chaque route de recette dans un seul tableau

[L'API HTTP](/fr/iot/api/#recettes) a chaque route. En bref :

| <span class="sr-only">Détails</span> | <span class="sr-only">Détails</span> |
|---|---|
| `GET /api/recipes` | chaque recette, son contenu actuel et sa dernière application |
| `POST /api/recipes` | en créer une, en version 1 |
| `POST /api/recipes/capture` | un brouillon d'après ce que contiennent les entités maintenant |
| `PUT /api/recipes/{id}` | enregistrer ; un nouveau contenu est une nouvelle version |
| `GET /api/recipes/{id}/versions` | chaque version, telle qu'enregistrée |
| `POST /api/recipes/{id}/validate` | s'appliquerait-elle maintenant ? rien n'est écrit |
| `POST /api/recipes/{id}/apply` | l'appliquer : `200` appliquée, `409` refusée, `502` partielle ou en échec |
| `GET /api/recipes/{id}/applications` | chaque application, refus compris |
