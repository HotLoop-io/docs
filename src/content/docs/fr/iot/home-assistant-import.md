---
title: "Importer une sauvegarde Home Assistant"
description: "Envoyez la sauvegarde, lisez le plan, confirmez. Automatisations, scripts et scènes arrivent en règles et scripts HotLoop, et chaque appareil trouve son entité."
sidebar:
  badge:
    text: Next release
    variant: caution
---

:::caution[Dans la prochaine version]
HotLoop core 4.25.7 est la dernière version et ne contient pas encore ce que décrit cette page. Une installation de 4.25.7 ne correspondra pas à cette page.
:::

Apportez la maison que vous avez construite. Envoyez la sauvegarde faite par Home Assistant, lisez ce que HotLoop va en faire, et confirmez. Vos automatisations, scripts et scènes arrivent en règles et scripts HotLoop. Chaque appareil que Home Assistant connaissait est associé à l'entité que HotLoop a déjà pour lui.

C'est la lecture d'un fichier. Rien de la sauvegarde ne s'exécute. HotLoop ne garde que les quelques fichiers de configuration dont il a besoin. La base de données du recorder et les médias de la sauvegarde sont ignorés au passage du fichier.

## Comment ça se passe

1. Dans Home Assistant, faites une sauvegarde sans mot de passe (Paramètres, Système, Sauvegardes) et téléchargez le `.tar`.
2. Pointez d'abord vos appareils vers HotLoop, pour qu'il y ait quelque chose à associer. Envoyez les appareils MQTT vers le broker de HotLoop ([Découverte MQTT](/fr/iot/mqtt-discovery/)). Ajoutez les Shelly et les caméras par adresse ([Appareils Shelly](/fr/iot/shelly/), [Caméras ONVIF](/fr/iot/onvif/)).
3. `POST /api/import/home-assistant` avec le `.tar` comme corps de la requête ([L'API HTTP](/fr/iot/api/)). Rien n'est créé. Vous obtenez un plan et un token.
4. Lisez le plan. Chaque règle, script et scène dit ce qui lui arrivera.
5. `POST /api/import/home-assistant/{token}` pour le créer, avec `skip` pour ce que vous préférez laisser de côté.

Vous pouvez réimporter chaque fois que vous ajoutez un appareil. Une deuxième importation remplace ce que la première a créé et laisse tranquille tout ce que quelqu'un a écrit à la main.

## Comment un appareil est associé

Le registre de Home Assistant donne à chaque entité un `unique_id`. Un appareil qui s'annonce au broker de HotLoop porte le même. Donc HotLoop associe d'abord sur celui-là, puis sur le même `entity_id`. Une règle qui surveillait `light.kitchen` dans Home Assistant surveille ce que HotLoop appelle maintenant cette lumière.

Une entité sans correspondance est listée avec ce qu'il faut faire. Faites entrer l'appareil par MQTT, ou ajoutez le Shelly ou la caméra par adresse. Pour un appareil Zigbee, Z-Wave, Matter ou Thread, utilisez son pont MQTT. C'est-à-dire Zigbee2MQTT, Z-Wave JS UI ou un pont Matter.

## Ce qui passe

| Dans la sauvegarde | Dans HotLoop |
|---|---|
| `automations.yaml` | Une règle, id `ha_<id>`, description commençant par "Imported from Home Assistant" |
| `scripts.yaml` | Un script de même id |
| `scenes.yaml` | Un script, `scene_<name>`, qui règle chaque entité sur ce que la scène a enregistré. Une règle qui active la scène l'appelle |
| Registres d'entités, d'appareils et de zones | L'association, et la zone en laquelle se développe une action "éteindre les lumières de la cuisine" |

Déclencheurs : état (avec `from`, `to` et `for`), état numérique (une limite, en franchissement), heure. Aussi motif horaire (heures et minutes), soleil avec décalage, démarrage de Home Assistant, sujet MQTT et webhook.

Conditions : état, état numérique, heure du jour et jour de la semaine, et `and`, `or` et `not` de ceux-ci.

Actions : un appel de service sur des entités, ou sur les entités d'une zone de ce domaine. Les appels `homeassistant.turn_on`, `turn_off` et `toggle` fonctionnent aussi. Appeler un script par son nom fonctionne aussi. De même `script.turn_on` et `scene.turn_on`. Le délai et une condition au milieu d'une séquence fonctionnent également. L'appel exige un service que possède l'entité HotLoop de ce domaine.

## Ce qu'il ne devine pas

Une seule chose que HotLoop ne peut pas dire exactement fait refuser l'élément entier, et le plan la nomme. Une règle qui commande des équipements pourrait arriver avec la moitié de ses étapes. Elle pourrait arriver avec un déclencheur qui se déclenche sur autre chose que ce qu'il déclenchait. Elle s'exécuterait et ferait la mauvaise chose, ce qui est pire que de ne pas arriver.

Donc ceux-ci sont `unsupported`, avec la raison dans le plan. Les modèles Jinja n'importe où (dans une condition, une valeur, un délai) ne sont pas pris en charge. Pas plus que `choose`, `if`, `repeat`, `parallel`, `wait_template` et `wait_for_trigger`. Les déclencheurs d'attribut sont exclus, tout comme ceux d'appareil, de zone, d'événement, de calendrier et de modèle. Les cibles d'appareil et d'étiquette sont aussi exclues. Toute clé d'un déclencheur ou d'une condition que l'importateur ne lit pas est exclue. Une clé comme `weekday` change le sens d'un déclencheur.

Trois autres statuts :

- **waiting** : il se convertit, mais nomme une entité que HotLoop n'a pas encore. Ajoutez l'appareil et réimportez.
- **exists** : HotLoop a une règle ou un script de cet id qu'une importation n'a pas créé. Il est à vous et reste tel quel.
- **ready** : exact, toutes les entités trouvées. Confirmer le crée.

Une règle arrive armée sauf si Home Assistant l'avait désactivée. Quelques différences n'arrêtent pas l'importation, et le plan les signale dans `notes`. Le déclencheur d'état de HotLoop suit l'état, pas ses attributs. Une planification s'exécute à la minute. Un webhook vit à `/api/webhook/<id>` de HotLoop.

## Sauvegardes protégées

Une sauvegarde faite avec un mot de passe est chiffrée. Faites-en une sans mot de passe dans Home Assistant et importez-la.

## Droits

Créer une règle demande `automations.write` et créer un script `scripts.write`. L'importation exige les deux, c'est donc l'affaire d'un administrateur. Chaque règle et script passe par les mêmes contrôles que ceux qu'une personne enregistre. La règle est d'abord compilée. Ce qu'elle écrit passe par la porte d'écriture comme pour toute autre règle.

Le plan est conservé 30 minutes, pour la personne qui l'a envoyé, et utilisé une seule fois.
