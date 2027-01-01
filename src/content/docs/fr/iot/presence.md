---
title: "Présence et foyer"
description: "Des entités de personne et de zone qui suivent chaque téléphone, des zones avec un rayon, des rôles de foyer et des règles comme quand Kim rentre."
---

Où se trouvent les gens du foyer, voilà ce qu'une règle veut savoir. Un téléphone dit où est sa personne, et HotLoop détermine de quelle zone il s'agit. Les entités `person.<id>` et `zone.<id>` en découlent, et une règle, un tableau de bord et l'assistant vocal les lisent comme n'importe quel état. Essayez « quand Kim rentre à la maison », « y a-t-il quelqu'un ? » et « qui est à l'école ? ».

## Une entité personne et une entité zone disent qui est où

| Entité | État | Attributs |
|---|---|---|
| `person.kim` | la zone où se trouve Kim : `home`, l'id d'une autre zone, `not_home`, ou `unknown` tant que son téléphone n'a pas rapporté une fois | `friendly_name`, `zone_name`, `since`, `last_report`, `gps_accuracy`, `battery`, `source`, `user` |
| `zone.home` | combien de personnes s'y trouvent | `persons` (leurs ids), `radius` |

Aucune ne prend de service. Personne n'est déplacé par un appel : seul le rapport du téléphone déplace une personne.

**Les coordonnées ne sont pas des attributs.** Chaque rôle qui lit les entités lirait où se trouve quelqu'un au mètre près. `GET /api/presence` les renvoie et exige `presence.read`, que détiennent un adulte et un admin. Un enfant ou un invité ne l'a pas.

## Les zones sont des cercles, et le plus petit cercle gagne

`home` existe dès que le site a un emplacement. Définissez-le avec `HOTLOOP_SITE_LATITUDE` et `HOTLOOP_SITE_LONGITUDE` : c'est un cercle de 100 m à cet endroit. Redessinez-le, et ajoutez l'école, le bureau et le chalet, avec `PUT /api/presence/zones` ([L'API HTTP](/fr/iot/api/#présence)). Une zone est un centre et un rayon de 10 m à 100 km. Là où des zones se chevauchent, une position est dans la plus petite qui la contient : un bâtiment à l'intérieur d'un campus est donc le bâtiment.

## Un téléphone rapporte une position ou une zone

`POST /api/presence/report` accepte l'un de ces deux cas :

* **Une position** : `latitude`, `longitude` et `accuracyM`. HotLoop détermine la zone.
* **Une zone** : `zone` est un id de zone ou `not_home`. C'est pour un téléphone dont la géorepérage a déjà décidé : un Raccourci iPhone ou une automatisation Android qui s'exécute à l'arrivée et au départ le fait.

Il accepte aussi `battery` et `source`, tous deux facultatifs. Un relevé pire que 200 m ne peut pas dire de quel côté du bord d'une zone se trouve la personne : il est gardé comme dernier relevé et ne déplace personne. Il répond `202` avec `zoneChanged: false`. Un téléphone rapporte pour la personne à laquelle son compte est lié, et seul un admin rapporte pour quelqu'un d'autre.

`since` est le moment où la personne est entrée dans la zone où elle se trouve. Ainsi « à la maison depuis 17:40 » survit à un téléphone qui rapporte toutes les quelques minutes.

## Configurer un foyer en un seul appel

`PUT /api/presence/persons` crée les personnes, et chacune peut être liée au compte HotLoop avec lequel elle se connecte. Deux personnes ne peuvent pas partager un compte. Le rôle du compte décide de ce qu'elles peuvent faire ([Authentification et utilisateurs](/fr/iot/authentication/#rôles-du-foyer)), et le lien décide de quel téléphone rapporte pour elles.

## Une personne est une entité : tout déclencheur d'état lit donc une personne

| Quand | Déclencheur |
|---|---|
| Kim rentre | état de `person.kim` vers `home` |
| Kim part | état de `person.kim` depuis `home` |
| il n'y a personne | état de `zone.home` vers `0` |
| quelqu'un arrive | état de `zone.home` depuis `0` |
| Ben arrive à l'école | état de `person.ben` vers `school` |

## Chaque changement de zone est dans le journal et dans l'historien

Chaque changement de zone d'une personne est un changement d'état. Il figure dans le journal (« person Kim changed to home (was not_home) ») et dans l'historien. L'assistant vocal le relit sous forme de chronologie parlée. Les rapports eux-mêmes ne sont pas conservés au-delà du dernier.

## Où HotLoop garde les données de présence, et comment un téléphone les atteint

Les personnes, les zones et les dernières positions sont gardées dans les réglages de la base. Le Gateway et un processus d'agent à côté voient le même foyer. Le Gateway reçoit les rapports, et chaque processus relit tout toutes les trois secondes.

L'usage à distance se fait uniquement par le maillage EmberNET. Un téléphone loin de la maison atteint HotLoop par sa propre identité de maillage, et aucun port n'est ouvert sur la maison.
