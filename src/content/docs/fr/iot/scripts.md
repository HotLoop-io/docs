---
title: "Scripts de procédure"
description: "Écrivez un cycle une fois, nommez-le, lancez-le d'une règle, d'un écran ou de MCP. L'essai à blanc passe par la vraie barrière d'écriture avant tout geste."
---

Chaque usine a une poignée de procédures qu'elle exécute exactement de la même façon à chaque fois : le cycle CIP, la purge de ligne et le changement vers le produit B en sont trois. Le jour où une quatrième automatisation reçoit une copie et que seules trois reçoivent la correction, c'est le jour où cela vous mord. Vous écrivez donc la procédure une fois, vous lui donnez un nom, et tout ce qui en a besoin l'appelle par ce nom :

* Un opérateur, depuis l'écran Scripts.
* Une règle, avec une étape `call_script`.
* Un agent, avec `run_script`.
* N'importe quoi d'autre, par `POST /api/services/script/turn_on`.

Un script parle le langage d'automatisation et s'exécute sur le même exécuteur de séquences que les actions d'une règle. Chaque écriture qu'il fait passe par Safe writes. Il n'a pas de porte dérobée, et n'en a jamais eu.

## Un script est une séquence nommée avec des entrées typées

```json
{
  "id": "cip_cycle",
  "name": "CIP cycle",
  "description": "Caustic wash, rinse, done. Tank must be empty.",
  "fields": [
    {"name": "minutes", "label": "Wash time", "type": "number", "min": 5, "max": 60, "step": 5, "unit": "min", "required": true},
    {"name": "circuit", "type": "select", "options": ["tank_1", "tank_2"], "default": "tank_1"}
  ],
  "sequence": [
    {"type": "condition", "params": {"expression": "float(states['sensor.cip_tank_level']) < 5"}},
    {"type": "call_service", "params": {"entityId": "switch.cip_pump", "service": "switch.turn_on"}},
    {"type": "delay", "params": {"seconds": 5}},
    {"type": "wait", "params": {"expression": "float(states['sensor.cip_return_temp']) > 70", "timeoutSec": 900}},
    {"type": "log_event", "params": {"message": "CIP on {{ vars.circuit }} for {{ vars.minutes }} minutes"}},
    {"type": "call_service", "params": {"entityId": "switch.cip_pump", "service": "switch.turn_off"}}
  ],
  "mode": "skip",
  "maxRuntimeSec": 1800
}
```

* **`id`** se compose de lettres minuscules, de chiffres et de tirets bas, et commence par une lettre. C'est aussi l'id d'objet de son entité : celui-ci est donc `script.cip_cycle`, et il ne change jamais.
* **`fields`** sont ce que prend une exécution. Ce sont les mêmes entrées typées que partout dans HotLoop :
  * `number` avec `min`, `max`, `step` et `unit`.
  * `text` avec `max_length` et `pattern`.
  * `boolean`.
  * `select` avec `options`.
  * `entity` avec les `domain` qu'il accepte.
  * `duration` (des secondes, ou `90s`, `1h30m`).
  * `alarm` et `tag`.

  Chaque champ peut être `required` ou avoir un `default`. Une valeur par défaut que son propre champ refuserait est refusée à l'enregistrement. Une étape lit un champ sous la forme `vars.<name>`.
* **`sequence`** est tout le langage d'automatisation, et [Automatisations](/fr/iot/automations/) donne chaque étape. Les types d'étapes sont :
  * `call_service`, `write_tag`, `condition`, `wait` et `stop`.
  * `call_script`, `set_variable`, `delay`, `log_event` et les autres.
* **`mode`** et **`maxRuntimeSec`** sont décrits plus bas.

Un script est compilé à l'enregistrement, comme une règle. Tout ceci est refusé à l'enregistrement :

* Une étape qui ne se décode pas.
* Une expression qui ne compile pas.
* Une attente plus longue que ce qu'une exécution peut supporter.
* Un champ qui n'a pas de sens.

Vous le découvrez dans l'éditeur, pas à 3 h du matin avec la pompe à mi-lavage.

## Les champs sont vérifiés et jamais corrigés : la valeur est celle que quelqu'un a saisie

Avant l'exécution de la première étape, HotLoop vérifie ce que l'exécution a reçu contre les champs. Chaque valeur doit être de celles que son champ accepte, et chaque champ obligatoire doit être présent. Un champ que le script n'a pas est une erreur, pas quelque chose qu'on ignore en silence.

**Une valeur n'est jamais déplacée pour rentrer.** Ceci est refusé, pas corrigé :

* 70 minutes sur un champ dont le maximum est 60 est refusé, pas ramené à 60.
* `"12"` pour un nombre est refusé, pas interprété.
* 12,5 sur un pas de 5 est refusé, pas arrondi.

La valeur qui va ensuite commander un équipement est exactement celle que quelqu'un a saisie, sinon rien ne s'exécute. Une exécution refusée ne laisse aucune exécution derrière elle, parce que rien n'a démarré.

## Lancer un script depuis l'écran, une tuile, l'API, une règle ou un agent

| Depuis | Comment | Nécessite |
|---|---|---|
| L'écran Scripts | **Exécuter** sur sa carte, remplissez le formulaire | `scripts.run` |
| Son entité | **Exécuter** sur sa tuile, ou `POST /api/services/script/turn_on` avec les champs comme données | `scripts.run` |
| L'API | `POST /api/scripts/{id}/run` avec `{"fields": {...}, "reason": "..."}` | `scripts.run` |
| Une règle | une étape `call_script` | le droit de la règle elle-même |
| Un agent | `run_script` par MCP | écritures MCP activées |

Les opérateurs lancent les scripts et les admins les écrivent. Lancer le cycle CIP, c'est à cela que sert le bouton. Décider quelles vannes le cycle CIP ouvre est un choix d'ingénieur, et le reste.

Une exécution répond dès qu'elle a démarré, avec son id. Demandez-lui de `wait` et elle répond quand elle se termine : la réponse porte son résultat et la trace de chaque étape. **Arrêter** annule chaque exécution du script là où elle en est, dans tous les processus, y compris une attente ou un délai. Utilisez `POST /api/scripts/{id}/stop` ou `script.turn_off`. Tout ce qu'une étape avait déjà écrit reste écrit. Défaire est aussi une écriture, faite sans que personne l'ait demandée, vers un équipement qui a déjà bougé : c'est la décision de l'opérateur, pas la nôtre.

## Chaque écriture passe par la barrière

Un script s'exécute sous le nom **`script:<id>`**. Chaque écriture qu'il fait, chaque appel de service et chaque ligne de journal portent ce nom comme acteur. Chaque écriture est auditée à ce nom dans `GET /api/writes`, refusée ou non. La **source** est celui qui a lancé l'exécution : `ui` depuis l'écran, `automation` depuis une règle, `mcp` depuis un agent.

Cela compte parce que la porte décide d'après la source : un script qu'un agent lance écrit donc comme `mcp`. Avec `HOTLOOP_ALLOW_WRITES` désactivé, chacune de ses écritures est refusée, et le `write_tag` propre à l'agent le serait aussi. `run_script` et le `script.turn_on` d'un agent refusent d'emblée dans ce cas : ils ne lancent pas un script dont chaque écriture va rebondir.

L'exécution enregistre qui l'a demandée (`actor`), comment (`source`) et ce qui l'a appelée (`parent` : `automation_run:812`, `script_run:77`). Vous pouvez remonter d'une écriture à la règle, au script et à la personne ou à l'agent derrière.

## Vérifier un script contre l'usine en direct avant de le lancer

Utilisez `POST /api/scripts/{id}/run?dry_run=true`, **Vérifier d'abord** dans le tiroir d'exécution, ou `run_script` avec `dryRun`. Les champs sont vérifiés de la même façon. Puis chaque étape est parcourue contre l'usine telle qu'elle est maintenant :

* Chaque `write_tag` et `call_service` est soumis aux contrôles propres de Safe writes, le même code que celui de l'écriture réelle. Une simulation ne peut donc pas dire oui à quelque chose que l'écriture réelle refuserait. Rien n'est écrit et rien n'est audité.
* Une `condition` est évaluée maintenant, et une condition fausse termine le parcours là où elle terminerait l'exécution.
* Un `set_variable` est lié, si bien que les étapes suivantes voient ce qu'elles verraient.
* Un `call_script` parcourt le script qu'il appelle, ses étapes numérotées sous l'appel (`3.1`, `3.2`).
* Un `wait`, un `delay` et tout ce qui n'écrit sur aucun équipement sont `not_checked` : par exemple un message, un appel HTTP et une alarme levée. Une simulation n'attend pas quinze minutes pour vous dire ce que la cuve lira alors.

La première écriture qui serait refusée termine le parcours, parce qu'elle terminerait l'exécution. La réponse le dit dans les mots de la porte : `step 2 (call_service): cip/pump: this tag is not marked writable`.

Une simulation propre est un conseil, pas une promesse. Un appareil peut tomber et quelqu'un peut désarmer un tag. Une attente laisse à l'usine tout le temps de changer d'avis entre votre vérification et l'étape.

## Les modes d'exécution décident ce que fait une seconde exécution

Le mode dit ce que demandait une exécution pendant qu'une autre exécution du même script est en cours. Il utilise les mêmes mots qu'une règle, à une différence près.

| Mode | Une deuxième exécution |
|---|---|
| `skip` | refusée, `409`, et une exécution `skipped` dans l'historique qui dit pourquoi. **Le défaut**, et la bonne réponse pour tout ce qui commande des équipements |
| `queue` | attend son tour et démarre quand celle qui la précède est terminée. Un seul rang : une troisième est refusée |
| `restart` | annule celle en cours là où elle en est, puis démarre une fois qu'elle est arrêtée. Deux exécutions ne se chevauchent jamais |
| `parallel` | s'exécute en parallèle |

La file d'attente d'une règle abandonne en silence l'exécution en attente la plus ancienne, et celle d'un script refuse la plus récente à voix haute. Une règle est déclenchée par un déclencheur qui s'en moque. Quelqu'un, ou quelque chose, demande un script et peut attendre la réponse : « votre exécution n'a jamais eu lieu, discrètement » n'est pas une réponse.

Une étape `call_script` qui attend un script occupé échoue (`script busy`). Une étape qui n'attend pas le note dans la trace et continue : tout ce qu'elle devait faire était de démarrer le script.

`maxRuntimeSec` borne une exécution, et vaut cinq minutes quand il est à zéro. Une exécution qui le dépasse est `timed_out`, entre deux étapes comme au milieu d'une attente.

## Les scripts qui en appellent d'autres s'arrêtent avant la boucle

Une étape `call_script` lance un script depuis une règle ou depuis un autre script. Avec `wait`, l'étape prend le résultat du script comme le sien. Le script fait partie de l'exécution qui l'a appelé : annulez l'appelant, ou laissez-le dépasser son temps, et le script qu'il attend s'arrête aussi. Sans `wait`, le script est démarré et laissé finir de lui-même.

Deux limites empêchent un script de boucler :

* **Un script qui s'appellerait lui-même est refusé à l'enregistrement**, directement ou par toute chaîne d'autres scripts. Le refus dit `script b would call itself: b calls a calls b`. Il en va de même pour une modification qui ferme une boucle.
* **Cinq niveaux de profondeur, à l'exécution.** Un sixième script dans une chaîne fait échouer l'étape qui l'aurait appelé, et la chaîne avec elle. Une boucle peut passer l'enregistrement quand deux processus enregistrent ses deux moitiés au même instant : l'exécution la rattrape. Un script déjà en cours dans sa propre chaîne est refusé, pas lancé une seconde fois.

## Chaque script est une entité que vous pouvez voir, lancer et utiliser comme déclencheur

Chaque script est une entité, `script.<id>`, de plateforme `script`. Son état est `on` tant qu'une exécution est en cours, dans n'importe quel processus, et `off` quand il n'y en a aucune. Ses attributs portent son `mode`, ses `fields` et le nombre d'exécutions en cours (`current`). Ils disent aussi quand il a démarré pour la dernière fois et comment cela s'est terminé.

L'entité figure sur l'écran Entités avec un bouton **Lancer**, dans `list_entities` par MCP et dans `/api/states`. Une règle peut avoir un déclencheur d'état dessus : « quand le cycle CIP passe à off, consigne le lot ». Supprimer un script rend son entité orpheline, comme la suppression d'une définition d'alarme. Un admin supprime l'orpheline quand plus rien n'y fait référence.

## L'historique d'exécution montre qui a lancé quoi, et comment cela s'est terminé

Chaque exécution est une ligne de `script_runs`. La ligne contient qui l'a lancée et comment, et les champs reçus après leur vérification. Elle contient la trace de chaque étape, avec les entrées résolues et non les modèles, ainsi que la façon dont l'exécution s'est terminée et pourquoi.

Vous la lisez par `GET /api/scripts/{id}/runs` et le tiroir d'exécution. Le [journal](/fr/iot/logbook/) montre les exécutions de script comme de type `script`, et les retrouve par l'entité du script ou par tout ce qu'une exécution a écrit. L'historique garde les 500 exécutions les plus récentes de chaque script, la même limite que pour les exécutions d'automatisation.

La ligne d'une exécution est ouverte avant sa première étape et terminée après sa dernière. À l'arrêt du processus, il annule chaque exécution en cours là où elle en est et enregistre `cancelled: interrupted by restart`. Un plantage peut couper une exécution sans personne pour terminer sa ligne : le Gateway la marque de la même façon à son démarrage suivant.

**Rien ne reprend une exécution.** Reprendre à l'étape quatre d'un cycle CIP une heure plus tard, sans qu'on l'ait demandé, est pire que de dire qu'il s'est arrêté : l'usine a continué sa vie.

## Plus d'un processus exécute des scripts, et tous sont d'accord

Le Gateway et un processus `--mcp-stdio` à côté (ou deux pods en cours de déploiement) exécutent tous deux des scripts. L'état d'une exécution vit dans la base de données, et chaque processus écoute les changements sur `hotloop_script`. Donc :

* Un script démarré dans un processus est `on` dans l'entité de chaque processus.
* Un script enregistré sur un pod est le script de l'autre. Ses exécutions y sont annulées si ses étapes ont changé.
* **Arrêter** arrête chaque exécution, dans chaque processus.

Un mode d'exécution est tenu par processus. Deux processus peuvent chacun démarrer une exécution d'un script `skip` au même instant. Quand l'assistant d'un agent et l'écran de l'opérateur lancent une même procédure dans la même seconde, c'est votre équipe qui décide de ce qui se passe : aucun verrou de notre part ne tranche.

## Les scripts et leurs exécutions reviennent avec chaque sauvegarde

`scripts` et `script_runs` figurent dans chaque sauvegarde et reviennent à la restauration, avec l'historique. Une exécution que la sauvegarde a saisie en cours de route revient `running`. Elle est marquée `interrupted by restart` au premier démarrage, comme toute autre. Voir [Sauvegarde et restauration](/fr/iot/backup/).

## Permissions de chaque route de script, par rôle

Chaque route, son droit et ses réponses se trouvent dans [l'API HTTP](/fr/iot/api/#scripts).

| Droit | lecteur | opérateur | administrateur |
|---|---|---|---|
| `scripts.read` : les lister, leurs exécutions | oui | oui | oui |
| `scripts.run` : exécuter, essai à blanc, arrêter, `script.turn_on`/`turn_off` | non | oui | oui |
| `scripts.write` : créer, modifier, supprimer | non | non | oui |
