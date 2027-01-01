---
title: "Assistants"
description: "Les valeurs des gens de l'usine, comme l'objectif de lot ou l'équipe : interrupteurs, nombres, listes, textes, compteurs, minuteries, plannings"
---

Une partie de ce sur quoi tourne une usine ne vit jamais dans un registre :

* « La ligne 2 est en changement de série. »
* « L'objectif du lot d'aujourd'hui est de 1 250 kg. »
* « L'équipe B est en poste. »
* « Douze pièces au rebut depuis la dernière remise à zéro. »
* « Il reste neuf minutes à la purge. »

Ces valeurs appartiennent aux gens de l'usine, et les règles et les écrans en ont besoin tout autant. Un helper est une valeur que possèdent les gens de l'usine, et HotLoop en a sept sortes.

Un helper est une entité comme les autres, avec un `entity_id`, un état, des attributs et des services. Il se place dans l'arbre de l'usine, et il apparaît dans :

* `/api/states`.
* L'écran Entités.
* `list_entities` par MCP.
* Le déclencheur d'état d'une automatisation.

Ce qui change, c'est l'endroit où vit sa valeur : HotLoop la garde dans la base de données, et **aucun service d'un helper n'écrit jamais un tag**.

## Sept sortes de helpers couvrent interrupteurs, nombres, choix, textes, compteurs, minuteries et plannings

| Domaine | État | Options | Services |
|---|---|---|---|
| `input_boolean` | `on` / `off` | `initial` (true/false), `restore` | `turn_on`, `turn_off`, `toggle` |
| `input_number` | le nombre, `"1250"` | `min`, `max` (les deux obligatoires), `step` (1 par défaut), `mode` (`slider` ou `box`), `initial`, `restore`, et une `unit_of_measurement` | `set_value {value}`, `increment`, `decrement` |
| `input_select` | le choix | `choices` (obligatoire, jusqu'à 100), `initial`, `restore` | `select_option {option}`, `select_next {cycle}`, `select_previous {cycle}` |
| `input_text` | le texte | `max_length` (par défaut et plafond 255), `pattern`, `initial`, `restore` | `set_value {value}` |
| `input_counter` | un nombre entier | `initial` (0 par défaut), `step` (1 par défaut), `min`, `max`, `restore` | `increment`, `decrement`, `reset`, `set_value {value}` |
| `timer` | `idle` / `active` / `paused` | `duration_sec` (obligatoire, de 1 seconde à 7 jours), `restore` | `start {duration}`, `pause`, `cancel`, `finish` |
| `schedule` | `on` / `off` | `schedule` (obligatoire) | aucun : il suit l'horloge |

Le compteur est `input_counter`, pas `counter`. `counter` est déjà le composite d'automate dont la remise à zéro écrit un tag, et il reste exactement ce qu'il est.

HotLoop vérifie chaque option à l'enregistrement du helper, et vérifie `initial` contre toutes les autres. Un `input_number` de 0 à 100 qui démarre à 150 est refusé, pas démarré à 100. Une option qu'un domaine ne prend pas est une erreur, pas un réglage ignoré en silence. Les options de helper (`initial`, `restore`, `choices`, `duration_sec`, `mode`, `schedule`) sont refusées sur tous les autres domaines pour la même raison.

## Un admin crée un helper en une seule étape

Un admin crée des helpers (`entities.write`). Utilisez **Nouveau helper** sur l'écran Entités, ou l'API :

```
POST /api/helpers
{"name": "Batch target", "domain": "input_number", "unit_of_measurement": "kg",
 "options": {"min": 0, "max": 5000, "step": 50, "initial": 1000}}
```

L'`entity_id` est formé à partir du nom (`input_number.batch_target`) sauf si vous en donnez un. Deux autres routes suivent :

* `PUT /api/helpers/{entity_id}` change son nom, son icône, son unité ou ses options.
* `DELETE /api/helpers/{entity_id}` le supprime avec sa valeur.

Toute l'API figure dans [L'API HTTP](/fr/iot/api/#assistants).

Un changement d'options qui laisserait la valeur actuelle du helper en dehors d'elles est refusé : restreindre une plage au-delà de la valeur, ou retirer le choix sélectionné. Fixez d'abord la valeur, ou choisissez des options qui l'incluent. Une valeur n'est jamais déplacée pour rentrer.

## Les opérateurs règlent les helpers, et un helper n'écrit aucun tag

Quiconque détient `helpers.write` règle les helpers. Les operators le détiennent, parce que conduire le sélecteur d'équipe et compter les rebuts relève de l'exploitation et non de la configuration. Les viewers ne le détiennent pas. Ce n'est pas `values.write`, parce qu'un helper n'écrit aucun tag.

Régler un helper est un appel de service d'entité, le même appel que prend toute autre entité :

```
POST /api/services/input_counter/increment   {"entity_id": "input_counter.scrap", "reason": "short shot"}
POST /api/services/timer/start               {"entity_id": "timer.purge", "duration": "0:15:00"}
```

La réponse dit ce qu'est le helper maintenant : `{"call_id": "...", "state": "13", "writes": []}`. `?dry_run=true` fonctionne aussi : il répond dans les mêmes mots que l'appel réel, sans rien changer.

Un helper a sa propre tuile sur l'écran Entités. Chaque changement est d'abord confirmé, avec une raison, comme toute autre commande. La tuile porte les commandes pour qui détient `helpers.write`.

Depuis MCP, il n'y a pas de nouvel outil :

* `list_entities` trouve les helpers.
* `get_states` les lit.
* `call_service` les règle.

Un agent ne change un helper que si `HOTLOOP_ALLOW_WRITES` est activé, le même interrupteur qu'il faut pour écrire un tag. Un helper ne déplace aucun équipement, mais des règles agissent sur lui : un agent qui bascule l'interrupteur de changement de série lance tout ce que fait la règle de changement de série.

## Une valeur qu'un helper n'accepte pas est refusée, jamais écrêtée

Une valeur refusée ne change rien. Sont refusés :

* Un nombre hors de `min`..`max`, ou hors de son `step` (compté à partir de `min`).
* Un `increment` qui dépasserait `max`, ou un `decrement` qui passerait sous `min`. Ils sont refusés et non arrêtés à la limite, parce que « arrêté à la limite » est une valeur que personne n'a demandée.
* Une option qui n'est pas l'un des choix, et `select_next` après le dernier choix avec `cycle: false`.
* Un texte plus long que `max_length`, ou qui ne correspond pas à `pattern`. Le texte entier doit correspondre.
* Un compte qui n'est pas un nombre entier, ou qui dépasse le `min` ou le `max` du compteur.
* Une minuterie mise en pause alors qu'elle ne tourne pas, ou annulée ou terminée alors qu'elle est inactive.
* Une minuterie lancée pour moins d'une seconde ou plus de sept jours.
* Un helper désactivé, un appelant sans `helpers.write`, et un agent dont les écritures MCP sont désactivées.

Chaque refus est un avertissement dans le journal système (`GET /api/events`) contre le helper. Il dit qui a demandé et pourquoi c'était refusé, exactement comme un acquittement d'alarme refusé. Une erreur dans la requête elle-même est l'erreur de l'appelant : elle répond 400 et n'enregistre rien. Par exemple un champ que le service ne prend pas, ou `"50"` là où un nombre est attendu.

## Chaque changement est consigné, avec qui, quoi et pourquoi

Chaque changement est une ligne du journal système contre le helper. La ligne dit qui a fait le changement, de quoi à quoi, et l'identifiant d'appel. Elle dit aussi d'où venait le changement et la raison, s'il y en avait une.

```
otto   input_counter.increment: 12 -> 13; reason: short shot
system timer finished: active -> idle, due at 2026-09-27T21:10:00Z
```

La ligne est écrite dans la même transaction que la valeur : il n'y a jamais de changement sans sa ligne ni de ligne sans son changement.

Un changement d'état est aussi une ligne du [journal](/fr/iot/logbook/). Il est écrit dans la même transaction, avec le même qui, la même source et le même identifiant d'appel. Le processus qui a fait le changement l'écrit, quel qu'il soit : le changement d'un agent par `--mcp-stdio` est donc consigné aussi, et une seule fois. Les lignes de helper ne sont jamais limitées en débit, parce que chacune est quelqu'un qui décide quelque chose. Un appel qui ne change rien figure dans le journal système mais pas dans le journal : un nombre réglé à la valeur qu'il a déjà en est un exemple.

## Un helper garde sa valeur à travers un redémarrage

Le Gateway revient avec l'équipe toujours B et le compteur toujours à 13. Mettez `restore: false` sur un helper qui doit repartir à neuf à chaque fois, comme un compteur « depuis le dernier redémarrage ». Le Gateway le remet à sa valeur initiale au démarrage et le dit dans le journal.

Seul le Gateway lui-même fait cela. Un processus `--mcp-stdio` qu'un agent lance à côté d'un Gateway en marche détient les mêmes helpers et entend chaque changement. Il ne réinitialise jamais rien, parce que remettre à zéro les valeurs de l'usine à chaque connexion d'un agent serait absurde.

## Une minuterie suit l'horloge murale : un redémarrage ne l'allonge pas

Une minuterie lancée pour dix minutes se termine dix minutes plus tard, quoi qu'il arrive entre-temps. Un redémarrage de deux minutes lui en laisse huit à courir. Une minuterie en pause reste en pause, avec le temps qu'il lui restait, à travers autant de redémarrages qu'il faut, et `start` la reprend.

Une minuterie arrivée à terme **pendant qu'aucun HotLoop ne tournait** est remise à `idle` au prochain démarrage de HotLoop. `finished_late_at` est fixé à l'heure où elle était due, et un avertissement entre dans le journal. **Rien ne se déclenche pour elle.** Une règle qui attendait que cette minuterie passe à idle ne s'exécute pas. Le premier regard du moteur sur elle après un démarrage est une base de référence, pas un changement. Ce qu'elle chronométrait, une purge ou une cuisson, s'est passé il y a longtemps ou pas du tout : le faire maintenant, en retard et sans qu'on l'ait demandé, est pire que de dire qu'on l'a manqué. Cherchez `finished_late_at` et décidez.

Une minuterie n'est pas un verrouillage de sécurité. Elle tourne sur l'horloge d'un processus, à travers une base de données et un réseau, à la seconde et en général à la milliseconde. Tout ce qui doit s'arrêter à temps relève de l'automate.

## Un planning est actif dans ses blocs et inactif en dehors

```json
{"schedule": {
  "mon": [{"from": "06:00", "to": "14:00", "data": {"crew": "A"}},
          {"from": "14:00", "to": "22:00", "data": {"crew": "B"}}],
  "fri": [{"from": "22:00", "to": "06:00", "data": {"crew": "C"}}]
}}
```

* Les jours vont de `mon` à `sun`. Une heure s'écrit `HH:MM` ou `HH:MM:SS`, et `24:00` est la fin d'une journée.
* Un bloc dont `to` est antérieur à `from` passe minuit : le 22:00 à 06:00 du vendredi est actif jusqu'à samedi 06:00.
* Les blocs qui se touchent forment un seul tronçon actif. Les blocs qui se chevauchent sont refusés, parce que savoir quelles données s'appliquent serait une devinette.
* Tant qu'un bloc est actif, son `data` figure dans les attributs de l'entité (`crew: "B"`). `next_event` dit toujours quand le planning change ensuite.
* Un planning se lit sur l'horloge murale, dans le fuseau du site (`HOTLOOP_SITE_TIMEZONE`). Une équipe qui commence à 06:00 commence à 06:00 aussi le jour du changement d'heure. La nuit où l'on avance les horloges, l'heure qui n'existe pas n'est pas active ; la nuit où on les recule, l'heure qui se produit deux fois est active les deux fois.

## Tous les processus qui détiennent des helpers sont d'accord

HotLoop annonce chaque changement avec le `NOTIFY` de Postgres, et chaque processus qui détient les helpers écoute. Un helper réglé dans un processus montre sa nouvelle valeur dans tous les autres en un aller-retour. Un helper créé ou supprimé dans un processus apparaît ou disparaît dans les autres. Un changement fait par `PUT /api/helpers/{entity_id}` est repris de la même façon. Un changement fait par `PUT /api/entities/{entity_id}` atteint les autres à leur prochaine synchronisation du registre, comme pour toute entité.

Chaque écriture est conditionnée à la révision de la ligne. Deux processus qui comptent le même compteur en même temps ne perdent jamais un compte. Un seul des deux termine une minuterie qu'ils détiennent tous les deux.

## Les helpers reviennent avec chaque sauvegarde

Les helpers figurent dans chaque sauvegarde. Leur configuration est avec les entités, et leurs valeurs sont dans `helper_state`, révisions comprises. Une usine restaurée revient avec l'équipe, les objectifs et les comptes qu'elle avait. Une minuterie qui tournait tourne toujours sur l'horloge murale. Si elle est arrivée à terme entre-temps, elle revient inactive et marquée en retard, comme ci-dessus.

## Les règles agissent sur les helpers et les règlent

```json
{"triggers": [{"type": "state", "entityId": "input_boolean.changeover", "to": "on"}],
 "actions": [{"type": "call_service", "params": {"entityId": "number.line_2_speed_sp",
   "service": "number.set_value", "data": {"value": 0}}}]}
```

L'écriture de la règle sur le tag passe par Safe writes comme toute autre, avec la règle comme acteur. `states['input_select.shift'] == 'B'` fonctionne dans une condition. Une règle peut aussi régler un helper avec `call_service`, comme elle règle un interrupteur.
