---
title: "Blueprints de règles"
description: "Écrivez une règle avec des blancs, remplissez-la pour chaque pompe. Chaque règle garde sa version du blueprint : une modif ne change pas 40 règles."
---

Un blueprint est une règle écrite une fois, avec des blancs. « Quand *ce moteur* tourne depuis plus longtemps que *cette durée*, dis-le, et arrête-le *si je te le demande*. » Quelqu'un qui sait ce que la règle doit faire l'écrit une seule fois. Tous les autres remplissent les blancs, par pompe, par cuve et par ligne, et obtiennent à l'arrivée une automatisation ordinaire.

L'alternative, c'est ce que toute usine a déjà : quarante pompes avec la même règle copiée sur chacune. Le jour où quelqu'un trouve le bogue, il est corrigé sur trente-sept d'entre elles. Les copies dérivent, et un blueprint avec quarante jeux d'entrées non.

Ce qui en sort est une règle normale. Elle se trouve sur l'écran Automatisations à côté de celles écrites à la main, et le même moteur l'arme. Chaque écriture qu'elle fait passe par Safe writes sous le nom `automation:<id>`, auditée, refus compris. Il n'y a ni exécuteur de blueprint ni porte dérobée : il y a un formulaire, et il y a une règle.

## Une règle garde la version du blueprint dont elle est issue : la pompe 7 ne change jamais un mercredi

**Une règle garde la version du blueprint dont elle est issue.**

Modifiez un blueprint et sa version monte, mais pas une seule règle qui en est issue ne change. La règle de la pompe 7, qui était juste mardi, ne devient pas discrètement une autre règle parce que quelqu'un a modifié son blueprint mercredi. Celui qui l'a modifié pensait à la pompe 12, et la pompe 7 est celle qui inonde le sous-sol.

Passer une règle à la nouvelle version est une **mise à niveau**, et une mise à niveau, c'est quelqu'un qui la demande :

1. L'écran Automatisations le dit sur la règle : *Issue du blueprint Moteur en marche trop longtemps, version 1*, et *version 2 disponible*.
2. **Examiner la mise à niveau** montre exactement ce qui change, partie par partie, avant et après. Il montre aussi ce que la règle ferait si elle se déclenchait maintenant. Chaque écriture est soumise aux contrôles de la porte, et rien n'a encore changé.
3. **Mettre à niveau** applique exactement ce qui a été examiné. Si le blueprint a encore évolué entre-temps, ou si quelqu'un d'autre a mis la règle à niveau, la mise à niveau est refusée : vous regardez de nouveau. Ce que vous avez examiné est ce qui entre, ou rien n'entre.

La mise à niveau est consignée avec son auteur : *automation upgraded from blueprint pump_watch version 1 to 2*.

Si quelqu'un a modifié la règle à la main depuis sa création, l'examen montre cette modification comme remplacée. Aucun changement ne disparaît sans avoir d'abord été à l'écran.

## Un blueprint, c'est des entrées plus un modèle

```json
{
  "id": "pump_watch",
  "name": "Pump start watch",
  "description": "Says when a pump starts, with the limit it runs to.",
  "inputs": [
    {"name": "pump", "label": "Pump", "type": "entity", "domain": ["switch"], "required": true},
    {"name": "limit", "label": "Limit", "type": "number", "min": 0, "max": 100, "step": 5, "unit": "%", "required": true}
  ],
  "template": {
    "triggers": [{"type": "state", "entityId": {"!input": "pump"}, "to": "on"}],
    "condition": "float(states['sensor.tank_level']) < ${limit}",
    "actions": [
      {"type": "log_event", "params": {"message": "${pump} started, running to ${limit}%"}}
    ],
    "mode": "skip"
  }
}
```

* **`id`** se compose de lettres minuscules, de chiffres et de tirets bas, et commence par une lettre.
* **`inputs`** sont les blancs, typés. Ce sont les mêmes champs que partout ailleurs dans HotLoop :
  * `number` avec `min`, `max`, `step` et `unit`.
  * `text` avec `max_length` et `pattern`.
  * `boolean`.
  * `select` avec `options`.
  * `entity` avec les `domain` qu'il accepte.
  * `duration` (des secondes, ou `90s`, `1h30m`).
  * `alarm` et `tag`.

  Chacun peut être `required` ou avoir un `default`.
* **`template`** est la règle, dans le langage d'automatisation ([Automatisations](/fr/iot/automations/)). Il contient `description`, `triggers`, `condition`, `actions`, `mode`, `minIntervalSec` et `maxRuntimeSec`. Il ne contient pas `id`, `name` ni `enabled`, parce qu'ils appartiennent à chaque règle qui en est issue.

### Chaque blanc devient la valeur de l'entrée, avec son type

**`{"!input": "pump"}`** comme valeur est remplacé par la valeur de l'entrée, avec son type. Un entity_id arrive dans `entityId` sous forme de chaîne, et une durée arrive dans `forSec` sous forme de nombre. Une entrée facultative que personne n'a remplie vaut `null`.

**`${pump}`** à l'intérieur d'une chaîne est remplacé aussi, et la façon dépend de l'endroit :

* Dans une expression, elle entre comme **littéral**. Cela couvre ces endroits :
  * La `condition` d'une règle.
  * L'`expression` d'une action.
  * Une valeur dans `dataExpressions`, `argExpressions`, `fieldExpressions` ou `paramExpressions`.
  * Tout ce qui se trouve entre `{{` et `}}` dans un message.

  Une chaîne est mise entre guillemets, un nombre est un nombre, et `true`, `false` et `nil` restent tels quels. La condition ci-dessus, avec une limite de 40, devient `float(states['sensor.tank_level']) < 40`.
* Partout ailleurs, c'est du texte brut : `switch.pump_1 started, running to 40%`.

**`${counter.domain}`** est le domaine d'une entrée de type entité. Utilisez-le pour un nom de service qui doit correspondre au genre d'entité choisi. `"${counter.domain}.reset"` donne `counter.reset` pour un compteur d'automate et `input_counter.reset` pour un compteur helper.

Ce guillemetage est toute la raison pour laquelle une entrée de texte peut s'utiliser sans risque dans une expression. Tapez `' || true || '` dans une entrée de texte et la condition compare avec cette chaîne, exactement telle que tapée : elle ne devient jamais une partie de l'expression. Une entrée de texte ne peut d'ailleurs pas contenir `{{` du tout. Chaque message qu'envoie une règle exécute comme une expression ce qui se trouve entre `{{` et `}}` au moment de l'envoi : une valeur tapée dans un formulaire ne peut jamais en devenir une.

### HotLoop vérifie un blueprint à son enregistrement, pas quand quelqu'un l'essaie

* Chaque blanc nomme une entrée, et `.domain` ne suit qu'une entrée de type entité.
* Chaque entrée est utilisée quelque part. Une entrée que le modèle ignore est un champ de formulaire qui ne fait rien, et quelqu'un perdra un après-midi dessus.
* Rempli avec des valeurs d'exemple du type de chaque entrée (ou de sa valeur par défaut), le modèle produit une règle qui compile. Une entrée de texte qui devient une URL a besoin d'un `pattern` qui le dit, sinon le contrôle d'URL refuse l'exemple. Le motif est `https?://\S+`.

## Remplissez le formulaire, vérifiez d'abord, puis créez la règle

Sur l'écran **Blueprints**, **Utiliser** ouvre le formulaire : l'id et le nom de la règle, et chaque entrée sous la bonne commande : un nombre avec sa plage, une liste, ou un sélecteur d'entité. Vous avez alors deux boutons :

* **Vérifier d'abord** répond avec la règle qu'il créerait et ce que cette règle ferait si elle se déclenchait maintenant. Il évalue la condition et soumet chaque écriture et chaque appel de service aux contrôles propres de Safe writes sous `automation:<id>`. Il montre le premier refus dans les mots de la porte. Rien n'est stocké, écrit ni audité.
* **Créer la règle** la crée, armée sauf si vous décochez. Elle apparaît sur l'écran Automatisations en indiquant d'où elle vient.

Chaque entrée est vérifiée d'abord et **jamais déplacée pour rentrer**. 150 pour une entrée dont le maximum est 100 est refusé, pas discrètement ramené à 100. `"12"` pour un nombre est refusé, pas interprété. Chaque entrée fausse est signalée d'un coup : le formulaire revient donc avec la liste complète. Une valeur que la règle elle-même refuse est refusée dans les mots de la règle, par exemple une durée de deux jours pour une attente qui peut valoir un jour au plus. Rien n'est créé tant que tout n'est pas juste.

Créer une règle **n'en remplace jamais une**. Un id déjà pris, par une règle écrite à la main ou créée depuis un blueprint, est refusé.

Par l'API, c'est `POST /api/blueprints/{id}/instantiate`, avec `?dry_run=true` pour la vérification. Voir [L'API HTTP](/fr/iot/api/#blueprints).

## Cinq blueprints sont livrés dans la boîte

Ils sont livrés dans le binaire. Ils sont en lecture seule. **Copier** en fait un à vous sous un nouvel id, en commençant à la version 1, à changer comme vous voulez.

| Blueprint | Entrées | Ce que fait la règle |
|---|---|---|
| `motor_running_too_long` | un moteur, la durée de marche permise (une heure par défaut), s'il faut l'arrêter | Quand le moteur est resté `running` aussi longtemps d'une traite, journalise un avertissement. Si on le demande, l'arrête avec `motor.stop`. |
| `tank_high_level_stop_pump` | un capteur de niveau, la limite, la pompe (un moteur) | Quand le niveau est à la limite ou au-dessus, que la qualité de la mesure est bonne et que la pompe n'est pas déjà arrêtée, arrête la pompe et le journalise. |
| `alarm_to_notify` | une alarme, l'état sur lequel agir (`unack-active` par défaut), une URL de webhook | Quand l'alarme passe à cet état, envoie en POST `{"text": "Alarm temp-hi is unack-active"}` à l'URL. |
| `device_silent_cycle_its_port` | le capteur de connexion d'un appareil, combien de temps il peut rester silencieux (5 minutes par défaut), le tag de cycle d'alimentation de l'appareil et du port UniFi, combien de temps attendre après (3 minutes par défaut), une alarme, l'écart minimal entre deux exécutions (une heure par défaut) | Quand l'appareil est éteint depuis ce temps, cycle une fois l'alimentation du port de son switch par Safe writes, attend son retour, et s'il ne revient pas, déclenche l'alarme. Le pilote refuse un second cycle du même port dans les 15 minutes et ne cycle jamais un port qui porte le réseau. Éprouvé sur un vrai point d'accès sur un vrai switch, voir [UniFi Network](/fr/iot/unifi/). |
| `shift_schedule_counter_reset` | un auxiliaire de planification, un compteur (d'automate ou auxiliaire) | Quand la planification passe à actif, remet le compteur à zéro et le journalise. |

Lisez ces notes avant de vous y fier :

* **`tank_high_level_stop_pump` est une commodité, pas un verrouillage de sécurité.** Un déclenchement qui protège des personnes ou l'usine relève de l'automate, câblé là où il le faut, et non de quoi que ce soit qui tourne sur un réseau. Celui-ci évite à quelqu'un de surveiller un niveau, et ne remplace pas le contacteur de niveau haut.
* Il n'agit pas sur une lecture à laquelle il ne peut pas se fier. Un niveau de mauvaise qualité n'arrête rien, parce qu'un arrêt fondé sur un chiffre sans valeur reste un arrêt.
* **`shift_schedule_counter_reset` se déclenche quand le planning s'active.** Deux blocs de planning qui se touchent forment un seul tronçon actif. Donnez à chaque équipe son propre bloc, comme 06:00 à 13:59 et 14:00 à 21:59 : le planning est alors inactif entre les deux pendant une minute. Sinon, seule la première équipe de la série remet le compteur à zéro.
* **`alarm_to_notify`** sert pour un salon de discussion ou un système de tickets. Pour appeler un téléphone, avec limites de débit, relances et liens d'acquittement, utilisez les notifications qu'envoie HotLoop lui-même ([Notifications d'alarme](/fr/iot/notifications/)).

## Les opérateurs créent des règles depuis des blueprints, et les ingénieurs écrivent les blueprints

| <span class="sr-only">Détails</span> | lecteur | opérateur | administrateur |
|---|---|---|---|
| Voir les blueprints (`blueprints.read`) | oui | oui | oui |
| En faire une règle, mettre une règle à niveau (`blueprints.apply`) | non | oui | oui |
| Écrire, modifier, copier, supprimer un blueprint (`blueprints.write`) | non | non | oui |

Les opérateurs peuvent créer des règles parce que le blueprint est l'endroit où un ingénieur a décidé ce que fait la règle. Choisir quelle pompe elle surveille est exactement le choix qu'un opérateur fait toute la journée. La partie dangereuse, ce que la règle commande, a été décidée à l'écriture du blueprint, par quelqu'un qui détient `blueprints.write`. Supprimer ou modifier la règle à la main ensuite reste `automations.write`, admin.

Supprimer un blueprint dont une règle est issue est refusé, et le refus nomme les règles. Supprimez-les d'abord. Un blueprint intégré ne peut être ni modifié ni supprimé.

## Les agents prévisualisent d'abord, puis créent la règle

Un agent dispose de `list_blueprints`, `preview_blueprint` et `instantiate_blueprint`. Il dispose aussi de `upgrade_blueprint_automation`, `create_blueprint`, `update_blueprint` et `delete_blueprint`. Il trouve le bon blueprint, détermine les entrées, montre ce que la règle ferait, et la crée. Il passe par la route qu'utilise l'écran, avec les mêmes contrôles d'entrées. Le nom de l'agent est inscrit contre elle dans le journal.

Une règle est un ordre permanent de commander des équipements chaque fois que son déclencheur se déclenche : la prévisualisation passe donc en premier. Chaque écriture que la règle fait ensuite rencontre Safe writes. Voir [Accès des agents](/fr/iot/mcp/#blueprints).

## Où sont stockés les blueprints et leurs règles

* **Les blueprints** que l'usine a écrits sont dans la table `blueprints`. Les intégrés sont dans le binaire et ne sont jamais stockés.
* **Une règle créée depuis un blueprint** est une ligne de `automations` comme les autres. Elle porte `blueprint_id`, `blueprint_version` et `blueprint_inputs`, qui disent d'où elle vient. `GET /api/automations` les donne comme `blueprintId`, `blueprintVersion` et `blueprintInputs`.
* **Chaque changement** est dans le journal système et dans le journal, avec son auteur :
  * *blueprint created*.
  * *blueprint saved, now version 2*.
  * *automation made from blueprint motor_running_too_long version 1*.
  * *automation upgraded from blueprint pump_watch version 1 to 2*.
  * *blueprint deleted*.
* **Les sauvegardes** portent à la fois les blueprints et l'épinglage de chaque règle : une usine restaurée propose exactement les mises à niveau qu'elle proposait avant. Une sauvegarde antérieure aux blueprints restaure chaque règle comme écrite à la main.
* Une règle dont le blueprint a disparu continue de tourner exactement comme elle est, par exemple celle d'un blueprint intégré qu'une version ultérieure a retiré. Il n'y a simplement rien vers quoi la mettre à niveau.
