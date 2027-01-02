---
title: "Météo"
description: "Une station météo de toit en une seule entité, avec point de rosée, indice de chaleur et refroidissement éolien calculés sur la machine, sans cloud."
---

Une station météo sur le toit de l'usine apparaît comme une seule chose à l'écran. HotLoop n'appelle personne pour savoir qu'il pleut : la station le dit. Une Ecowitt ou une Tempest rapporte en MQTT, une Davis ou une Vaisala en Modbus, et tout le reste en OPC UA. Une lecture de n'importe laquelle est déjà un tag. Une entité météo, ce sont les tags d'une station, chacun dans son rôle : la température, l'humidité, la pression, le vent, la pluie et l'ensoleillement.

Pas de service météo, pas de clé d'API, pas d'internet. Un site dont la liaison montante est tombée il y a trois semaines affiche quand même la température de son propre toit. Pour savoir où est le soleil, voir [le soleil](/fr/iot/sun/) : HotLoop le calcule à partir de la latitude et de la longitude du site, sans aucune station.

## Construire une station en nommant ses tags

Un admin construit une entité météo comme on construit un moteur (voir [Entités](/fr/iot/entities/#équipements-composites)) : en nommant les tags. Sur l'écran Entités, choisissez Nouvel équipement, puis Météo. Ou utilisez l'API :

```json
POST /api/entities
{
  "domain": "weather",
  "name": "Roof station",
  "bindings": [
    {"role": "temperature", "device_id": "roof", "tag_name": "Temp"},
    {"role": "humidity",    "device_id": "roof", "tag_name": "Humidity"},
    {"role": "wind_speed",  "device_id": "roof", "tag_name": "Wind"},
    {"role": "wind_bearing","device_id": "roof", "tag_name": "Bearing"}
  ]
}
```

Seul `temperature` est obligatoire. Une station sans pluviomètre n'a pas de `rain_rate` et n'affiche aucune ligne de pluie. Chaque rôle prend un tag numérique, et aucun n'est écrit. Une station est lue et jamais commandée : aucun tag n'a donc à être armé et l'entité ne prend aucun service.

| Rôle | <span class="sr-only">Détails</span> | Attribut produit |
|---|---|---|
| `temperature` | obligatoire, l'état | `unit_of_measurement` |
| `humidity` | humidité relative, en pourcentage | `humidity` |
| `pressure` | pression de l'air, dans l'unité du tag | `pressure` |
| `wind_speed` | vent moyen | `wind_speed` |
| `wind_gust` | la rafale récente la plus forte | `wind_gust` |
| `wind_bearing` | d'où vient le vent, de 0 à 360 degrés | `wind_bearing` |
| `rain_rate` | l'intensité de la pluie en ce moment | `rain_rate` |
| `rain_today` | la pluie depuis minuit | `rain_today` |
| `solar_radiation` | le rayonnement solaire sur le capteur, en général en W/m² | `solar_radiation` |
| `uv_index` | l'indice UV | `uv_index` |

Chaque attribut porte aussi `<name>_unit` avec l'unité de son tag. Un écran n'a jamais à deviner si la pression est en hPa ou en inHg.

## Le point de rosée, l'indice de chaleur et le refroidissement éolien sont calculés sur le boîtier

Une station envoie rarement ces trois valeurs : HotLoop les calcule donc à partir de ses propres lectures :

| Attribut | À partir de | Comment |
|---|---|---|
| `dew_point` | température, humidité | La formule de Magnus (Sonntag 1990), vérifiée sur les tables psychrométriques de 0 à 30 °C |
| `heat_index` | température, humidité | La régression de Rothfusz du National Weather Service avec ses deux ajustements publiés. Il n'existe qu'à partir de 80 °F (26,7 °C), car c'est là que le NWS cesse de l'utiliser |
| `wind_chill` | température, vitesse du vent | L'indice NWS de 2001. Il n'existe qu'à 50 °F (10 °C) ou moins avec un vent de plus de 3 mph, la plage sur laquelle il a été ajusté |

Elles reviennent dans l'unité propre de la température : une station en degrés Fahrenheit obtient un point de rosée en degrés Fahrenheit. HotLoop convertit ces unités et les lit depuis l'unité du tag :

* Température : °C, °F et K.
* Vent : m/s, km/h, mph, nœuds et ft/s.

Un tag de température sans unité n'est pas converti au jugé. Le `unit_of_measurement` propre à l'entité peut dire ce que c'est, et sans l'un ni l'autre, rien n'est calculé à partir de lui.

Un indice de chaleur ou un refroidissement éolien manquant n'est pas une panne :

* Sous 80 °F, il n'y a pas d'indice de chaleur.
* Dans un air calme ou chaud, il n'y a pas de refroidissement éolien.

La carte n'a aucune ligne pour l'un ni l'autre.

## Une lecture manquante n'est jamais affichée comme zéro

Une entité météo n'est jamais optimiste, et elle ne comble jamais un trou avec un nombre :

* Un capteur qui n'est pas lié n'est pas une ligne.
* Un capteur lié qui ne peut pas être lu maintenant est nommé dans `unavailable` et laissé hors des attributs. Son tag peut être mauvais, son appareil en panne, ou rien n'est encore arrivé. La carte affiche **Indisponible** là où serait son nombre.
* Une lecture qui ne peut pas être une mesure est traitée de la même façon : une humidité au-dessus de 105 pour cent, un azimut hors de 0 à 360 degrés, une pluviométrie ou une vitesse de vent négatives.
* Une humidité de 101 ou 102, que lit un capteur dans le brouillard, s'affiche comme 100. La petite lecture négative d'un pyranomètre la nuit s'affiche comme 0.
* Une valeur calculée à partir d'une lecture indisponible est elle aussi indisponible, et elle est nommée : sans humidité, il n'y a ni `dew_point` ni `heat_index`.
* Si la température ne peut pas être lue, l'état est `unknown`. Il est `unavailable` quand l'appareil est en panne. Le reste de la carte montre quand même ce que disent les autres capteurs.

## Une seule tuile montre chaque lecture que donne la station

Une station météo est une tuile sur l'écran Entités. Elle montre la température en gros caractères, puis une ligne par lecture dans un ordre fixe :

* L'humidité.
* La pression.
* Le vent et sa direction.
* Les rafales.
* L'intensité de la pluie et la pluie du jour.
* L'ensoleillement et l'indice UV.
* Le point de rosée, l'indice de chaleur et le refroidissement éolien.

La température a la courbe de tendance habituelle. La carte se lit dans toutes les langues de l'interface et s'affiche de droite à gauche en arabe.

## Les agents lisent et construisent une station avec cinq outils MCP

Les agents utilisent les outils que possède chaque entité, plus un qui liste ce que prend une station :

| Outil | Fait |
|---|---|
| `list_composite_entities` | Lit ce que `create_entity` peut créer, chaque domaine avec ses rôles, ceux qui sont obligatoires et ceux qu'un service écrit. La météo a dix rôles, un obligatoire, et aucun service |
| `create_entity` | Construit une station à partir de tags, comme `POST /api/entities`. Il faut un motif et l'interrupteur d'écriture MCP, comme pour tout changement |
| `get_states` | En lit une : l'état est la température, et le texte que lit un modèle énumère tous les attributs à côté, `unavailable` compris |
| `list_entities` | Trouve les stations avec `domain: weather` |
| `delete_entity` | En supprime une |

`call_service` sur une entité météo est refusé, parce qu'elle ne prend aucun service.

## Ce que vous apporte une station météo

* **Les mesures de votre propre station.** La météo, c'est ce que mesure votre station, sans service de prévisions entre les deux.
* **L'historique est celui du tag.** La courbe de tendance de la tuile est celle du tag de température. Tous les autres tags figurent dans l'historien comme n'importe quel autre.
* **La station arrive d'abord sous forme de tags.** Ajoutez son appareil (MQTT, Modbus ou OPC UA), puis liez les tags.
