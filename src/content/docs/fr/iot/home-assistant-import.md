---
title: "Importer une sauvegarde Home Assistant"
description: "Envoyez la sauvegarde, lisez le plan, confirmez. Automatisations, scripts et scènes arrivent en règles et scripts HotLoop, et chaque appareil trouve son entité."
---

Vous avez construit tout un foyer d'automatisations, de scripts et de scènes, et ils passent sans reconstruction. Téléversez la sauvegarde que Home Assistant a faite, lisez ce que HotLoop en fera, et confirmez. Vos automatisations, scripts et scènes arrivent sous forme de règles et de scripts HotLoop. Chaque appareil que Home Assistant connaissait est associé à l'entité que HotLoop a déjà pour lui.

L'import est la lecture d'un fichier : rien de ce que contient la sauvegarde ne s'exécute. HotLoop ne garde que les quelques fichiers de configuration dont il a besoin. Il saute la base de données de l'enregistreur et les médias au fil du flux.

## Importer une sauvegarde et confirmer le plan en cinq étapes

1. Dans Home Assistant, faites une sauvegarde (Paramètres, Système, Sauvegardes) et téléchargez le `.tar`. Une sauvegarde protégée par mot de passe convient : gardez le mot de passe à portée de main.
2. Rien à faire d'abord. La sauvegarde dit comment Home Assistant atteignait ses équipements, et l'import fait les mêmes connexions (voir « Les équipements auxquels Home Assistant était connecté » ci-dessous). Les équipements qui passent par un pont, ou qu'aucun pilote HotLoop ne parle, sont listés avec la façon de les faire entrer ([Découverte MQTT](/fr/iot/mqtt-discovery/), [Équipements Shelly](/fr/iot/shelly/), [Caméras ONVIF](/fr/iot/onvif/)).
3. Dans HotLoop, ouvrez Règles d'automatisation ou Procédures et choisissez Importer depuis Home Assistant. Choisissez le `.tar` et saisissez son mot de passe s'il en a un. Par l'API, c'est `POST /api/import/home-assistant` avec le `.tar` comme corps de la requête ([L'API HTTP](/fr/iot/api/)). Rien n'est encore créé : vous obtenez un plan et un jeton.
4. Lisez le plan. Chaque règle, script et scène dit ce qu'il adviendra d'elle. Chacune de celles qui peuvent être créées a une case, cochée.
5. Décochez tout ce que vous préférez laisser de côté et confirmez. Par l'API, c'est `POST /api/import/home-assistant/{token}`, avec `skip` pour la même chose.

Après le premier import, les appareils derrière le broker MQTT s'annoncent. Importez la même sauvegarde une seconde fois, et toute règle qui les attendait sort prête. Vous pouvez réimporter chaque fois que vous ajoutez un appareil. Un second import remplace ce qu'a créé le premier et laisse intact tout ce que quelqu'un a écrit à la main.

## Les appareils auxquels Home Assistant était connecté passent aussi

Home Assistant garde dans la sauvegarde chaque intégration qu'il avait configurée (`.storage/core.config_entries`), avec l'adresse et l'identifiant de connexion qu'il utilisait. Pour celles dont HotLoop a un pilote, le plan liste une connexion à créer, et la confirmation la crée :

| Intégration Home Assistant | Dans HotLoop |
|---|---|
| MQTT | Le broker, tel que HotLoop l'écoute pour la découverte ([Découverte MQTT](/fr/iot/mqtt-discovery/)), sous l'id `ha-<host>` (points remplacés par des tirets), avec le même identifiant et le même préfixe de découverte, TLS quand Home Assistant l'utilisait, et chaque équipement qu'il annonce est créé de lui-même |
| Shelly | Un équipement `shelly` à la même adresse, avec son mot de passe s'il en avait un ([Équipements Shelly](/fr/iot/shelly/)) |
| ONVIF | Un équipement `onvif` à la même adresse, avec son nom d'utilisateur et son mot de passe ([Caméras ONVIF](/fr/iot/onvif/)) |

Chaque identifiant est scellé avec la clé secrète de HotLoop avant d'être stocké. Il n'apparaît dans aucun plan ni aucune réponse d'API, et n'est jamais écrit dans un journal. Un HotLoop sans clé secrète ne crée pas de connexion qui porte un identifiant : le plan le dit, et dit quoi régler (`HOTLOOP_SECRET_KEY_FILE`). Une connexion que HotLoop a déjà, vers le même broker ou à la même adresse, est laissée telle quelle. Les connexions sont créées en premier, avant les règles.

Les appareils derrière un broker ne sont connus de HotLoop qu'une fois qu'ils s'annoncent. Cela se passe après la création de la connexion, ce qui explique qu'un second import rende prêtes les règles en attente. Il associe chaque entité par le `unique_id` que Home Assistant lui a donné, que l'appareil annonce de nouveau. Un Shelly ou une caméra devient un appareil, et ses tags apparaissent à la première interrogation. Une règle qui surveille l'une de leurs entités est associée à l'entité HotLoop ayant le même identifiant d'entité. Le plan liste chaque entité qu'il n'a pas associée, avec ce qu'il faut faire.

Les intégrations pour lesquelles HotLoop n'a pas de pilote (le protocole propre d'ESPHome, Hue, Zigbee, Z-Wave et Matter sans pont) sont listées comme avant, avec la façon de les faire entrer.

## Chaque appareil est d'abord associé par son unique_id

Le registre de Home Assistant donne un `unique_id` à chaque entité. Un appareil qui s'annonce au broker de HotLoop porte le même. HotLoop associe d'abord sur celui-ci, puis sur le même `entity_id`. Une règle qui surveillait `light.kitchen` dans Home Assistant surveille ce que HotLoop appelle maintenant cette lumière.

Une entité sans correspondance est listée avec ce qu'il faut faire. Vous pouvez :

* Faire entrer l'appareil par MQTT.
* Ajouter le Shelly ou la caméra par son adresse.
* Pour un appareil Zigbee, Z-Wave, Matter ou Thread, le rejoindre par son pont MQTT. Les ponts sont Zigbee2MQTT, Z-Wave JS UI et un pont Matter.

## Règles, scripts, scènes et zones passent, avec leurs déclencheurs et leurs actions

| Dans la sauvegarde | Dans HotLoop |
|---|---|
| `automations.yaml` | Une règle, id `ha_<id>`, description commençant par "Imported from Home Assistant" |
| `scripts.yaml` | Un script de même id |
| `scenes.yaml` | Un script, `scene_<name>`, qui règle chaque entité sur ce que la scène a enregistré. Une règle qui active la scène l'appelle |
| Registre des zones | Une zone dans l'arbre des équipements, et les appareils que Home Assistant y avait, placés là |
| Registres des entités et des appareils | La correspondance, et la zone en laquelle une action « éteindre les lumières de la cuisine » se déploie |

Déclencheurs qui passent :

* L'état, avec `from`, `to` et `for`.
* Un déclencheur d'état sur un attribut (`attribute`, avec `from` et `to`).
* L'état numérique, avec une seule limite, comme un franchissement.
* L'heure de l'horloge, et le motif horaire (heures et minutes).
* Le soleil, avec un décalage.
* Une personne qui arrive dans une zone ou la quitte.
* Le démarrage de Home Assistant, un topic MQTT et un webhook.

Les conditions qui passent sont l'état, l'état numérique, l'heure du jour et le jour de la semaine, et le modèle. Les `and`, `or` et `not` de ces conditions passent aussi.

Actions qui passent :

* Un appel de service sur des entités, ou sur les entités d'une zone pour ce domaine.
* Un appel par `homeassistant.turn_on`, `turn_off` et `toggle`.
* `script.turn_on`, et l'appel d'un script par son nom.
* `scene.turn_on`.
* Un délai.
* Une condition au milieu d'une séquence.
* `choose`, et `if`.
* `repeat` avec un nombre.
* `wait_template` avec son délai d'attente.
* `stop`.

L'appel exige un service que possède l'entité HotLoop de ce domaine.

## Les noms et les données sont ceux de HotLoop : chaque appel est donc traduit exactement

Home Assistant et HotLoop écrivent certains services et leurs données différemment. Chaque appel est traduit avant d'être fait, exactement :

* `cover.open_cover` devient `cover.open`.
* `cover.set_cover_position` devient `cover.set_position`.
* Les services de vannes suivent le même schéma.
* La luminosité d'une lumière va de 0 à 100 dans HotLoop. Elle vient de `brightness_pct` telle quelle, et de `brightness` (0 à 255) mise à l'échelle et arrondie.

Une donnée pour laquelle le service de HotLoop n'a pas de champ fait refuser la règle, parce qu'elle change ce que fait la lumière : par exemple une couleur, une température de couleur et une transition. Une scène est le seul endroit où elle est laissée de côté à la place : la scène règle toujours la luminosité et l'allumage ou l'extinction. Les `notes` du plan disent quelles couleurs elle ne règle pas.

## Les zones atterrissent dans l'arbre de l'usine

Chaque zone de la sauvegarde devient une zone dans l'arbre de l'usine de HotLoop. Les appareils que Home Assistant y avait y sont placés dès qu'ils sont dans HotLoop. Le pack maison ([Le pack maison](/fr/iot/home-pack/)) construit un tableau de bord pour chacune. Une zone que HotLoop a déjà sous ce nom est rejointe, pas dupliquée. Un appareil que quelqu'un a déjà placé, ou qui suit un appareil que quelqu'un a placé, reste où il est. Une zone encore vide est tout de même créée, et le plan le dit. Réimportez une fois les appareils présents.

## Les modèles passent sous forme d'expressions

HotLoop calcule une condition ou une valeur écrite comme un seul `{{ expression }}` à l'exécution de la règle, avec son propre langage d'expressions. L'importateur lit :

* `states('light.kitchen')` et `is_state('light.kitchen', 'on')`, avec une liste d'états.
* `has_value(...)`, `state_attr(...)`, `is_state_attr(...)` et `states.light.kitchen.state`.
* `now()` avec `.hour`, `.minute`, `.day`, `.month`, `.year`, `.weekday()` et `.isoweekday()`.
* `trigger.entity_id`, `trigger.to_state.state` et `trigger.from_state.state`.
* `and`, `or`, `not`, les comparaisons, `in`, `not in`, `is none`, l'arithmétique, `~` et `x if y else z`.
* Les filtres `float` (avec une valeur par défaut), `int`, `round`, `abs`, `lower`, `upper`, `string` et `length`.

Chaque entité d'un modèle est nommée en clair : le plan peut ainsi dire en quelle entité HotLoop chacune est devenue. Une valeur dans un appel de service qui est un modèle entier est calculée à l'exécution de l'étape, par exemple `brightness: "{{ states('sensor.lux') | int }}"`.

## Choose, if et repeat deviennent de petits scripts

La séquence de HotLoop s'exécute de haut en bas : une branche est donc construite avec ce qu'elle a. Les conditions sont calculées une seule fois, à l'étape, dans l'ordre où Home Assistant les calcule. Chaque branche devient un petit script à elle, `<rule>_b1`, `<rule>_b2`. L'étape appelle chacun et l'attend, en ne disant de démarrer qu'à la branche choisie. Une branche qui change ce que lit une condition ultérieure ne peut pas en choisir une seconde. Les scripts sont créés avec la règle et portent le marqueur de l'import : le prochain import les remplace avec tout le reste.

Un `repeat` avec un compteur est écrit autant de fois, jusqu'à 20.

## Arriver dans une zone et la quitter

Arriver dans une zone, c'est l'état de la personne qui devient la zone, et la quitter, c'est le changement depuis celle-ci ([Présence et le Foyer](/fr/iot/presence/)). La personne de HotLoop est dans la plus petite zone qui contient le téléphone : une personne qui entre dans une zone située dans une autre a donc quitté la plus grande selon cette lecture, et le plan le dit. Une zone que HotLoop n'a pas encore fait attendre la règle.

## Ce qu'il ne devine pas

Une chose que HotLoop ne peut pas dire exactement fait refuser tout l'élément, et le plan la nomme. Une règle qui commande un équipement s'exécuterait et ferait la mauvaise chose si elle arrivait avec la moitié de ses étapes, ou avec un déclencheur qui se déclenche sur autre chose que ce sur quoi il se déclenchait. C'est pire que de ne pas arriver.

Ceux-ci sont `unsupported`, avec la raison dans le plan :

* Un modèle qui n'est pas une seule expression.
* Un modèle qui utilise une fonction, un filtre ou une variable hors de la liste ci-dessus.
* Une `condition` ou un `stop` (autre que celui qui fait échouer l'exécution) à l'intérieur d'un `choose` ou d'un `if`. Home Assistant y termine toute l'exécution, alors qu'une branche est un script qui ne terminerait que lui-même.
* `repeat` avec `while`, `until` ou `for_each`.
* `repeat` avec un `count` sous forme de modèle, un nombre hors de 1 à 20, ou `repeat.index`.
* `choose` ou `if` imbriqués au-delà de la limite de profondeur des scripts.
* `parallel` et `wait_for_trigger`.
* Un `wait_template` sans délai d'attente.
* Un déclencheur d'attribut avec un temps de maintien.
* Les déclencheurs d'appareil, d'événement, de calendrier et de modèle.
* Les cibles d'appareil et d'étiquette.
* Toute clé d'un déclencheur ou d'une condition que l'importateur ne lit pas. Une clé comme `weekday` change le sens d'un déclencheur.

Trois autres statuts :

* **waiting** : elle se convertit, mais nomme une entité que HotLoop n'a pas encore. Ajoutez l'appareil et réimportez.
* **exists** : HotLoop a une règle ou un script sous cet id qu'un import n'a pas créé. C'est le vôtre, et il reste tel quel.
* **ready** : exacte, chaque entité trouvée. Confirmer la crée.

Une règle arrive armée sauf si Home Assistant l'avait désactivée. Quelques différences n'arrêtent pas l'import, et le plan les signale dans `notes` :

* Un déclencheur d'état sans `attribute` suit l'état, pas les attributs.
* Un planning s'exécute à la minute.
* Un webhook vit à l'adresse `/api/webhook/<id>` de HotLoop.

## Les sauvegardes protégées s'ouvrent avec le mot de passe que vous envoyez

Une sauvegarde faite avec un mot de passe est chiffrée, et HotLoop la lit avec ce mot de passe. Il lit SecureTar versions 1, 2 et 3, soit toutes les sauvegardes que Home Assistant a écrites. Envoyez le mot de passe avec le fichier : la boîte de dialogue a un champ pour cela, et par l'API c'est l'en-tête `X-Backup-Password`. Le mot de passe ouvre le fichier et n'est conservé nulle part. Un mauvais mot de passe est refusé par son nom, avant que quoi que ce soit soit lu.

## Permissions : l'import est celui d'un admin

Créer une règle est `automations.write` et créer un script est `scripts.write`. L'import exige les deux : c'est donc celui d'un admin. Chaque règle et chaque script passent par les mêmes contrôles que ceux qu'enregistre une personne. La règle est d'abord compilée, et ce qu'elle écrit passe par la porte d'écriture comme toute autre règle.

Le plan est conservé 30 minutes, pour la personne qui l'a téléversé, et n'est utilisable qu'une fois.
