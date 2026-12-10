---
title: "Présence et foyer"
description: "Des entités de personne et de zone qui suivent chaque téléphone, des zones avec un rayon, des rôles de foyer et des règles comme quand Kim rentre."
---

Où sont les personnes du foyer. Un téléphone dit où se trouve sa personne, HotLoop détermine de quelle zone il s'agit, et les entités `person.<id>` et `zone.<id>` suivent. Une règle, un tableau de bord et l'assistant vocal les lisent comme n'importe quel autre état. Essayez « quand Kim rentre », « y a-t-il quelqu'un ? » et « qui est à l'école ? ».

## Ce qu'il y a

| Entité | État | Attributs |
|---|---|---|
| `person.kim` | la zone où se trouve Kim : `home`, l'id d'une autre zone, `not_home`, ou `unknown` tant que son téléphone n'a pas rapporté une fois | `friendly_name`, `zone_name`, `since`, `last_report`, `gps_accuracy`, `battery`, `source`, `user` |
| `zone.home` | combien de personnes s'y trouvent | `persons` (leurs ids), `radius` |

Aucune n'accepte de service. Personne n'est déplacé par un appel. Le rapport du téléphone est la seule chose qui déplace une personne. **Les coordonnées ne sont pas des attributs.** Tout rôle qui lit les entités lirait où se trouve quelqu'un au mètre près. Elles sont dans `GET /api/presence`. Cette route demande `presence.read`. Un adult et un admin l'ont. Un kid ou un guest non.

## Zones

`home` existe dès que le site a un emplacement. Définissez-le avec `HOTLOOP_SITE_LATITUDE` et `HOTLOOP_SITE_LONGITUDE`. C'est un cercle de 100 m sur ce point. Redessinez-le, et ajoutez l'école, le bureau et le chalet, avec `PUT /api/presence/zones` ([L'API HTTP](/fr/iot/api/#présence)). Une zone est un centre et un rayon de 10 m à 100 km. Quand des zones se chevauchent, une position est dans la plus petite qui la contient. Ainsi un bâtiment dans un campus est le bâtiment.

## Ce qu'envoie un téléphone

`POST /api/presence/report` avec l'une de ces deux choses :

- **une position** : `latitude`, `longitude` et `accuracyM`. HotLoop détermine la zone.
- **une zone** : `zone` est un id de zone ou `not_home`. C'est pour un téléphone dont le propre géorepérage a déjà décidé. Un Raccourci iPhone ou une automatisation Android qui s'exécute à l'arrivée et au départ le fait.

et éventuellement `battery` et `source`. Une mesure pire que 200 m pourrait tomber de part ou d'autre du bord d'une zone. Elle est gardée comme dernière mesure et ne déplace personne. Elle répond `202` avec `zoneChanged: false`. Un téléphone rapporte pour la personne à laquelle son compte est lié ; seul un admin rapporte pour une autre.

`since` est le moment où la personne est entrée dans la zone où elle se trouve. Ainsi « à la maison depuis 17:40 » survit à un téléphone qui rapporte toutes les quelques minutes.

## Configurer un foyer

`PUT /api/presence/persons` crée les personnes. Chacune peut être liée au compte HotLoop avec lequel elle se connecte. Deux personnes ne peuvent pas en partager un. Le rôle du compte décide de ce qu'elles peuvent faire ([Authentification et utilisateurs](/fr/iot/authentication/#rôles-du-foyer)) ; le lien décide de quel téléphone rapporte pour elles.

## Règles

Une personne est une entité, donc tout déclencheur qui lit un état lit une personne.

| Quand | Déclencheur |
|---|---|
| Kim rentre | état de `person.kim` vers `home` |
| Kim part | état de `person.kim` depuis `home` |
| il n'y a personne | état de `zone.home` vers `0` |
| quelqu'un arrive | état de `zone.home` depuis `0` |
| Ben arrive à l'école | état de `person.ben` vers `school` |

## Historique

Chaque changement de zone d'une personne est un changement d'état. Il figure dans le journal (« personne Kim est passée à home (était not_home) ») et dans l'historien. L'assistant vocal le relit sous forme de chronologie parlée. Les rapports eux-mêmes ne sont pas conservés au-delà du dernier.

## Où cela vit

Les personnes, les zones et les dernières positions sont conservées dans les réglages de la base de données. Ainsi le Gateway et un processus d'agent à côté voient le même foyer. Le Gateway reçoit les rapports ; chaque processus relit toutes les trois secondes.

L'usage à distance se fait uniquement par le maillage EmberNet. Un téléphone hors de la maison atteint HotLoop avec sa propre identité de maillage. Aucun port n'est ouvert sur la maison.
