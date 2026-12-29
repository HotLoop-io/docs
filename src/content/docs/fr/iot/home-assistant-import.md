---
title: "Importer une sauvegarde Home Assistant"
description: "Envoyez la sauvegarde, lisez le plan, confirmez. Automatisations, scripts et scènes arrivent en règles et scripts HotLoop, et chaque appareil trouve son entité."
---

Apportez la maison que vous avez construite. Envoyez la sauvegarde faite par Home Assistant, lisez ce que HotLoop va en faire, et confirmez. Vos automatisations, scripts et scènes arrivent en règles et scripts HotLoop. Chaque appareil que Home Assistant connaissait est associé à l'entité que HotLoop a déjà pour lui.

C'est la lecture d'un fichier. Rien de la sauvegarde ne s'exécute. HotLoop ne garde que les quelques fichiers de configuration dont il a besoin. La base de données du recorder et les médias de la sauvegarde sont ignorés au passage du fichier.

## Comment ça se passe

1. Dans Home Assistant, faites une sauvegarde (Paramètres, Système, Sauvegardes) et téléchargez le `.tar`. Une sauvegarde avec mot de passe convient : gardez le mot de passe sous la main.
2. Rien à faire d'abord. La sauvegarde dit comment Home Assistant atteignait ses équipements, et l'import fait les mêmes connexions (voir « Les équipements auxquels Home Assistant était connecté » ci-dessous). Les équipements qui passent par un pont, ou qu'aucun pilote HotLoop ne parle, sont listés avec la façon de les faire entrer ([Découverte MQTT](/fr/iot/mqtt-discovery/), [Équipements Shelly](/fr/iot/shelly/), [Caméras ONVIF](/fr/iot/onvif/)).
3. Dans HotLoop, ouvrez Automation rules ou Procedures et choisissez Import from Home Assistant. Sélectionnez le `.tar` et saisissez son mot de passe s'il en a un. Via l'API, c'est `POST /api/import/home-assistant` avec le `.tar` comme corps de la requête ([L'API HTTP](/fr/iot/api/)). Rien n'est créé. Vous obtenez un plan et un jeton.
4. Lisez le plan. Chaque règle, script et scène dit ce qu'il adviendra d'elle. Chacune de celles qui peuvent être créées a une case, cochée.
5. Décochez ce que vous préférez laisser de côté et confirmez. Via l'API, c'est `POST /api/import/home-assistant/{token}`, avec `skip` pour la même chose.

Après le premier import, les équipements derrière le broker MQTT s'annoncent, importez donc la même sauvegarde une seconde fois : toutes les règles qui les attendaient sortent prêtes. Vous pouvez importer de nouveau chaque fois que vous ajoutez un équipement. Un second import remplace ce que le premier a créé et laisse tranquille tout ce que quelqu'un a écrit à la main.

## Les équipements auxquels Home Assistant était connecté

Home Assistant garde dans la sauvegarde chaque intégration qu'il avait configurée (`.storage/core.config_entries`), avec l'adresse et l'identifiant qu'il utilisait. Pour celles dont HotLoop a un pilote, le plan liste une connexion à faire, et la confirmer la crée :

| Intégration Home Assistant | Dans HotLoop |
|---|---|
| MQTT | Le broker, tel que HotLoop l'écoute pour la découverte ([Découverte MQTT](/fr/iot/mqtt-discovery/)), sous l'id `ha-<host>` (points remplacés par des tirets), avec le même identifiant et le même préfixe de découverte, TLS quand Home Assistant l'utilisait, et chaque équipement qu'il annonce est créé de lui-même |
| Shelly | Un équipement `shelly` à la même adresse, avec son mot de passe s'il en avait un ([Équipements Shelly](/fr/iot/shelly/)) |
| ONVIF | Un équipement `onvif` à la même adresse, avec son nom d'utilisateur et son mot de passe ([Caméras ONVIF](/fr/iot/onvif/)) |

Chaque identifiant est scellé avec la clé secrète de HotLoop avant d'être stocké, n'apparaît dans aucun plan ni aucune réponse de l'API, et n'est jamais écrit dans un journal. Un HotLoop sans clé secrète ne crée pas de connexion portant un identifiant : le plan le dit et indique quoi définir (`HOTLOOP_SECRET_KEY_FILE`). Une connexion que HotLoop a déjà, vers le même broker ou à la même adresse, est laissée telle quelle. Les connexions sont créées en premier, avant les règles.

HotLoop ne connaît les équipements derrière un broker qu'une fois qu'ils s'annoncent, ce qui arrive après la création de la connexion. C'est pourquoi un second import rend prêtes les règles en attente : il fait correspondre chaque entité par le `unique_id` que Home Assistant lui avait donné, que l'équipement annonce de nouveau. Un Shelly ou une caméra devient un équipement et ses tags apparaissent à la première interrogation. Une règle qui surveille l'une de leurs entités est associée à l'entité HotLoop de même identifiant d'entité, et le plan liste chaque entité qu'il n'a pas pu associer, avec ce qu'il faut faire.

Les intégrations pour lesquelles HotLoop n'a pas de pilote (le protocole propre d'ESPHome, Hue, Zigbee, Z-Wave et Matter sans pont) sont listées comme avant, avec la façon de les faire entrer.

## Comment un appareil est associé

Le registre de Home Assistant donne à chaque entité un `unique_id`. Un appareil qui s'annonce au broker de HotLoop porte le même. Donc HotLoop associe d'abord sur celui-là, puis sur le même `entity_id`. Une règle qui surveillait `light.kitchen` dans Home Assistant surveille ce que HotLoop appelle maintenant cette lumière.

Une entité sans correspondance est listée avec ce qu'il faut faire. Faites entrer l'appareil par MQTT, ou ajoutez le Shelly ou la caméra par adresse. Pour un appareil Zigbee, Z-Wave, Matter ou Thread, utilisez son pont MQTT. C'est-à-dire Zigbee2MQTT, Z-Wave JS UI ou un pont Matter.

## Ce qui passe

| Dans la sauvegarde | Dans HotLoop |
|---|---|
| `automations.yaml` | Une règle, id `ha_<id>`, description commençant par "Imported from Home Assistant" |
| `scripts.yaml` | Un script de même id |
| `scenes.yaml` | Un script, `scene_<name>`, qui règle chaque entité sur ce que la scène a enregistré. Une règle qui active la scène l'appelle |
| Registre des zones | Une zone dans l'arbre des équipements, et les appareils que Home Assistant y avait, placés là |
| Registres des entités et des appareils | La correspondance, et la zone en laquelle une action « éteindre les lumières de la cuisine » se déploie |

Déclencheurs : état (avec `from`, `to` et `for`), état numérique (une limite, en franchissement), heure. Aussi motif horaire (heures et minutes), soleil avec décalage, démarrage de Home Assistant, sujet MQTT et webhook.

Conditions : état, état numérique, heure du jour et jour de la semaine, modèle, et `and`, `or` et `not` de ceux-ci.

Actions : un appel de service sur des entités, ou sur les entités d'une zone de ce domaine. Les appels `homeassistant.turn_on`, `turn_off` et `toggle` fonctionnent aussi. Appeler un script par son nom fonctionne aussi. De même `script.turn_on` et `scene.turn_on`. Le délai et une condition au milieu d'une séquence fonctionnent également. L'appel exige un service que possède l'entité HotLoop de ce domaine.

## Les noms et les données sont ceux de HotLoop

Home Assistant et HotLoop écrivent certains services et leurs données différemment. Chaque appel est traduit avant d'être fait, exactement. `cover.open_cover` devient `cover.open`. `cover.set_cover_position` devient `cover.set_position`. Les services de vannes de même. La luminosité d'une lumière est le 0 à 100 de HotLoop. Elle vient de `brightness_pct` tel quel, et de `brightness` (0 à 255) mis à l'échelle et arrondi. Les données pour lesquelles le service de HotLoop n'a pas de champ (une couleur, une température de couleur, une transition) font refuser la règle. Elles changent ce que fait la lumière. Une scène est le seul endroit où elles sont omises. La scène fixe toujours la luminosité et l'allumage ou l'extinction. Les `notes` du plan disent quelles couleurs elle ne fixe pas.

## Zones

Chaque zone de la sauvegarde devient une zone de l'arbre des équipements de HotLoop. Les appareils que Home Assistant y avait y sont placés une fois dans HotLoop. Le pack maison ([Le pack maison](/fr/iot/home-pack/)) construit un tableau de bord pour chacune. Une zone que HotLoop possède déjà sous ce nom est rejointe, pas dupliquée. Un appareil que quelqu'un a déjà placé, ou qui suit un appareil que quelqu'un a placé, reste où il est. Une zone encore vide est tout de même créée, et le plan le dit. Importez de nouveau une fois les appareils présents.

## Modèles

Une condition ou une valeur écrite comme un seul `{{ expression }}` est calculée à l'exécution de la règle. Elle utilise le langage d'expressions de HotLoop. Ce que lit l'importeur :

- `states('light.kitchen')` et `is_state('light.kitchen', 'on')`, avec une liste d'états. Aussi `has_value(...)`, `state_attr(...)`, `is_state_attr(...)` et `states.light.kitchen.state`
- `now()` avec `.hour`, `.minute`, `.day`, `.month`, `.year`, `.weekday()` et `.isoweekday()`
- `trigger.entity_id`, `trigger.to_state.state` et `trigger.from_state.state`
- `and`, `or`, `not`, comparaisons, `in`, `not in`, `is none`, arithmétique, `~` et `x if y else z`
- les filtres `float` (avec une valeur par défaut), `int`, `round`, `abs`, `lower`, `upper`, `string` et `length`

Chaque entité d'un modèle est nommée en clair. Le plan peut dire en quelle entité HotLoop chacune est devenue. Une valeur d'un appel de service peut être un modèle entier (`brightness: "{{ states('sensor.lux') | int }}"`). Elle est calculée à l'exécution de l'étape.

## Choose, if et repeat

La séquence de HotLoop s'exécute de haut en bas, donc une branche est construite avec ce qu'elle a. Les conditions sont évaluées une fois, à l'étape, dans l'ordre où Home Assistant les évalue. Chaque branche devient un petit script à elle, `<rule>_b1`, `<rule>_b2`. L'étape appelle chacun et l'attend. Seule la branche choisie reçoit l'ordre d'avancer. Une branche qui change ce que lit une condition ultérieure ne peut pas choisir une seconde branche. Les scripts sont créés avec la règle et portent la marque de l'importation. L'importation suivante les remplace avec tout le reste.

Un `repeat` avec un compteur est écrit autant de fois, jusqu'à 20.

## Zones

Arriver dans une zone, c'est l'état de la personne qui devient la zone. En partir, c'est qu'il en change ([Présence et foyer](/fr/iot/presence/)). La personne de HotLoop est dans la plus petite zone qui contient le téléphone. Une personne qui entre dans une zone située dans une autre a quitté la plus grande selon cette lecture. Le plan le dit. Une zone que HotLoop n'a pas encore fait attendre la règle.

## Ce qu'il ne devine pas

Une seule chose que HotLoop ne peut pas dire exactement fait refuser l'élément entier, et le plan la nomme. Une règle qui commande des équipements pourrait arriver avec la moitié de ses étapes. Elle pourrait arriver avec un déclencheur qui se déclenche sur autre chose que ce qu'il déclenchait. Elle s'exécuterait et ferait la mauvaise chose, ce qui est pire que de ne pas arriver.

Donc ceux-ci sont `unsupported`, avec la raison dans le plan. Un modèle Jinja qui n'est pas une seule expression n'est pas pris en charge. `choose` et `if` arrivent comme scripts d'aide de branche. Un `repeat` avec un `count` entier de 1 à 20 est écrit ce nombre de fois. Un `repeat` avec `while`, `until` ou `for_each` n'est pas pris en charge. Un compte gabarit, un compte hors de 1 à 20 et `repeat.index` ne sont pas pris en charge non plus. Un `choose` ou un `if` imbriqué au-delà de la limite de profondeur des scripts est refusé. Une `condition` simple, ou un `stop` qui ne fait pas échouer l'exécution, dans une branche est refusé. `parallel` et `wait_for_trigger` ne sont pas pris en charge. Un `wait_template` sans délai n'est pas pris en charge. Les déclencheurs d'attribut sont exclus, tout comme ceux d'appareil, de zone, d'événement, de calendrier et de modèle. Les cibles d'appareil et d'étiquette sont aussi exclues. Toute clé d'un déclencheur ou d'une condition que l'importateur ne lit pas est exclue. Une clé comme `weekday` change le sens d'un déclencheur.

Trois autres statuts :

- **waiting** : il se convertit, mais nomme une entité que HotLoop n'a pas encore. Ajoutez l'appareil et réimportez.
- **exists** : HotLoop a une règle ou un script de cet id qu'une importation n'a pas créé. Il est à vous et reste tel quel.
- **ready** : exact, toutes les entités trouvées. Confirmer le crée.

Une règle arrive armée sauf si Home Assistant l'avait désactivée. Quelques différences n'arrêtent pas l'importation, et le plan les signale dans `notes`. Le déclencheur d'état de HotLoop suit l'état, pas ses attributs. Une planification s'exécute à la minute. Un webhook vit à `/api/webhook/<id>` de HotLoop.

## Sauvegardes protégées

Une sauvegarde faite avec un mot de passe est chiffrée. HotLoop la lit avec ce mot de passe. Il lit SecureTar versions 1, 2 et 3, ce qui couvre toute sauvegarde que Home Assistant a écrite. Envoyez le mot de passe avec le fichier. La boîte de dialogue a un champ pour cela. Via l'API, c'est l'en-tête `X-Backup-Password`. Le mot de passe ouvre le fichier et n'est conservé nulle part. Un mauvais mot de passe est refusé par son nom, avant que quoi que ce soit soit lu.

## Droits

Créer une règle demande `automations.write` et créer un script `scripts.write`. L'importation exige les deux, c'est donc l'affaire d'un administrateur. Chaque règle et script passe par les mêmes contrôles que ceux qu'une personne enregistre. La règle est d'abord compilée. Ce qu'elle écrit passe par la porte d'écriture comme pour toute autre règle.

Le plan est conservé 30 minutes, pour la personne qui l'a envoyé, et utilisé une seule fois.
