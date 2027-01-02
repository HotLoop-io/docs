---
title: "Le soleil"
description: "Lever, coucher, aube, crépuscule et position du soleil calculés sur le boîtier à partir de la latitude et de la longitude, sans service météo ni internet."
---

Dites à HotLoop où se trouve l'usine et il sait où est le soleil. Il calcule sur le boîtier le lever, le coucher, l'aube, le crépuscule et le midi solaire, ainsi que la hauteur et l'azimut du soleil. Tout vient d'une latitude et d'une longitude : il n'y a ni service météo, ni clé d'API, ni internet. Un site dont la liaison montante est tombée il y a trois semaines allume quand même l'éclairage de la cour au crépuscule. C'est toute la raison pour laquelle ce n'est pas un appel au cloud de quelqu'un.

## Deux variables suffisent et les entités soleil apparaissent

Deux variables, en degrés décimaux, nord et est positifs :

| Variable | Exemple | <span class="sr-only">Détails</span> |
|---|---|---|
| `HOTLOOP_SITE_LATITUDE` | `41.4993` | nord positif |
| `HOTLOOP_SITE_LONGITUDE` | `-81.6944` | est positif, donc toute l'Amérique est négative |

Dans le chart, ce sont `plant.latitude` et `plant.longitude`. Définissez les deux ou aucune. Une demi-position, un nombre hors de la planète ou `41°29'58"N` arrête HotLoop au démarrage avec la variable nommée. Un lever de soleil calculé à partir d'une faute de frappe est faux de plusieurs heures et paraît parfaitement raisonnable sur un écran. Prenez les nombres sur n'importe quelle carte : clic droit, copier les coordonnées.

Sans elles, il n'y a pas d'entités soleil. Une règle avec un déclencheur solaire n'est pas armée, et le journal système dit quelles deux variables définir. L'écran Réglages affiche les deux, en lecture seule. Un lever de soleil est ce sur quoi se déclenchent les règles : il bouge donc avec un déploiement relu.

## Trois entités donnent aux règles l'état du soleil

| Entité | État | <span class="sr-only">Détails</span> |
|---|---|---|
| `binary_sensor.sun_up` | `on` du lever au coucher | attributs `next_dawn`, `next_sunrise`, `next_noon`, `next_sunset`, `next_dusk`, dans le fuseau horaire du site |
| `sensor.sun_elevation` | degrés au-dessus de l'horizon, négatif en dessous | degrés entiers |
| `sensor.sun_azimuth` | degrés dans le sens horaire depuis le nord vrai, 90 est l'est | degrés entiers |

Elles sont de plateforme `sun`, elles lisent, et elles ne prennent aucun service. `sun_up` est calculé exactement : il bascule à la seconde même où se déclenchent les déclencheurs de lever et de coucher, pas d'après la hauteur arrondie.

La hauteur et l'azimut sont en degrés entiers. Le soleil bouge d'environ un quart de degré par minute : un dixième de degré voudrait dire un nouvel état, une ligne de journal et un point d'historique toutes les 24 secondes. Personne n'automatise sur cette précision. Une règle qui veut « le soleil est à plus de 10 degrés » l'obtient au degré près.

Sous le soleil de minuit ou dans la nuit polaire, le prochain coucher ou lever peut être à des semaines. L'attribut le dit. S'il n'y en a aucun dans l'année, il dit `none within a year` et n'est jamais discrètement omis.

## Déclencher une règle au coucher du soleil, moins une demi-heure

```json
{"type": "sun", "event": "sunset", "offsetSec": -1800}
```

L'événement est `dawn`, `sunrise`, `noon`, `sunset` ou `dusk`. `offsetSec` le décale, négatif pour avant et de six heures au plus dans les deux sens (voir [Automatisations](/fr/iot/automations/#déclencheurs-solaires)). `binary_sensor.sun_up` fonctionne aussi avec un déclencheur `state` ordinaire. Dans une condition, `states['binary_sensor.sun_up'] == 'off'` veut dire « seulement après la tombée de la nuit ».

## Ce que veut dire chaque heure solaire

* **Lever et coucher** : le moment où le bord supérieur du soleil est sur l'horizon. L'allocation standard pour la courbure de la lumière par l'air place le centre 0,833 degré sous l'horizon. C'est ce que chaque almanach et chaque téléphone entendent par lever.
* **Aube et crépuscule** : le crépuscule civil, avec le centre 6 degrés en dessous. L'éclairage extérieur s'écrit autour de cette ligne, parce qu'après le crépuscule civil il faut des lumières pour travailler dehors.
* **Midi solaire** : le moment où le soleil est plein sud (plein nord au sud de l'équateur) et au plus haut. C'est rarement 12:00 à l'horloge. Au bord ouest d'un fuseau horaire, en été, c'est bien après treize heures.
* **Hauteur** : l'endroit où le soleil paraît être, corrigé de la réfraction. L'azimut se compte depuis le nord vrai, pas magnétique.

Les heures solaires sont établies pour un horizon au niveau de la mer. Une usine dans une vallée perd le soleil derrière la crête avant le coucher. HotLoop ne connaît pas la crête : mettez donc un décalage sur le déclencheur.

## Les calculs sont ceux de la NOAA, et ils concordent avec les tables publiées par la NOAA

Les calculs sont ceux de la NOAA, tirés des équations derrière son [calculateur solaire](https://gml.noaa.gov/grad/solcalc/) du Global Monitoring Laboratory. Ces équations sont celles des *Astronomical Algorithms* de Jean Meeus. HotLoop les porte telles quelles, singularité comprise : le midi solaire de la NOAA lit l'équation du temps vers minuit UT et non à midi. Cela vaut des secondes, et c'est conservé pour que HotLoop concorde avec la NOAA à la seconde.

Les données de test contiennent les tables que le calculateur de la NOAA a publiées pour 2026 en six endroits, chaque cellule copiée telle qu'imprimée. Les tables couvrent le lever, le coucher et le midi solaire. Les six endroits sont :

* Cleveland et Austin, de part et d'autre d'un changement d'heure d'été.
* Londres, sur le méridien.
* Sydney, dans l'hémisphère sud.
* Quito, sur l'équateur.
* Utqiagvik, au nord du cercle polaire, avec deux mois de nuit polaire et près de trois de soleil de minuit.

Le test lit les 4 380 cellules de lever et de coucher. Chaque passage doit tomber à moins de deux secondes de la minute imprimée par la NOAA. Chacun des 2 190 midis doit tomber à moins d'une seconde, et environ 97 pour cent s'arrondissent à la même minute. Les autres sont à une seconde environ d'une demi-minute : ce sont deux calculateurs en désaccord sur le dernier chiffre, pas sur le soleil. Chaque jour où la NOAA dit qu'il n'y a ni lever ni coucher, HotLoop dit la même chose.

La NOAA ne publie aucune table de crépuscule : l'aube et le crépuscule sont donc tenus à leur définition. Au crépuscule de HotLoop, les mêmes calculs placent le centre du soleil à 6 degrés en dessous, à un cinquantième de degré près.

La NOAA dit que sa méthode est bonne à environ une minute entre les cercles polaires. Elle se dégrade vers les pôles : le soleil y rase l'horizon, et une minuscule erreur sur sa hauteur se compte en minutes à l'horloge. Utqiagvik passe le même seuil que partout ailleurs. Aux pôles mêmes, la méthode jour par jour peut manquer l'unique lever de l'année. Si vous exploitez une usine au pôle Sud, mettez-y un planning.
