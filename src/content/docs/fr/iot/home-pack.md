---
title: "Le pack maison"
description: "Un appel crée un écran Home et un écran par pièce à partir de vos entités et zones. Relancez-le et vos modifications restent."
---

Une maison démarre avec des écrans déjà construits. Un appel lit les entités que vous avez et les pièces où elles se trouvent. Il construit un écran Home et un écran par pièce.

```
POST /api/home/dashboards?dry_run=true     what it would build, nothing changes
POST /api/home/dashboards                  build it
```

Il exige `dashboards.write` : c'est donc un admin qui le lance ([L'API HTTP](/fr/iot/api/)).

## Le pack construit un écran Accueil, un écran par pièce, et plus

**Accueil** (`home`) contient la bande d'état et les alarmes encore ouvertes. Il a aussi des boutons de scène :

* Un bouton, par son nom, pour chaque script dont l'id commence par `scene_`. Douze au plus s'affichent.
* Les scènes viennent d'un import Home Assistant ([Importer une sauvegarde Home Assistant](/fr/iot/home-assistant-import/)) ou d'un script que vous nommez ainsi.
* Le bouton est celui du script. Il demande ce que demande le script et passe par la porte d'écriture comme toute exécution.

**Un écran par pièce** (`home_kitchen`) : la pièce est une zone de l'arborescence des équipements. Une entité appartient à la zone la plus proche à son niveau ou au-dessus. Ses cartes :

| Carte | Contient |
|---|---|
| Lumières | lumières |
| Interrupteurs | interrupteurs, ventilateurs, booléens d'entrée, humidificateurs |
| Portes, serrures et volets | serrures, volets, vannes, portes de garage |
| Climat | climatisation et chauffe-eau |
| Capteurs | capteurs binaires et capteurs |
| Commandes | boutons, sélecteurs, nombres |
| Plus | tout ce qu'un écran de pièce peut afficher |

Une carte contient douze entités, et une pièce qui en a plus reçoit une autre carte, "Lumières (13 à 24)". Les entités masquées, désactivées et orphelines sont laissées de côté. Les scripts, règles, scènes, mises à jour et événements aussi : ce ne sont pas des choses d'une pièce.

**Énergie de la maison** (`home_energy`) apparaît quand la maison a des compteurs d'énergie ([Énergie](/fr/iot/energy/#une-maison--solaire-une-batterie-et-chaque-appareil)). Il a une carte pour chaque chose que la maison possède, et aucune pour ce qu'elle n'a pas :

| Carte | Contient |
|---|---|
| Du réseau aujourd'hui | ce que les compteurs réseau ont consommé et coûté |
| Solaire aujourd'hui | ce que les panneaux ont produit |
| Batterie aujourd'hui | ce qui est entré dans la batterie et ce qui en est sorti |
| Gaz, eau et chaleur aujourd'hui | les autres compteurs, avec ce qu'ils coûtent |
| Ce que chaque appareil a consommé aujourd'hui | une ligne pour chaque compteur d'appareil |

Les capteurs d'énergie qui ne sont dans aucune pièce se trouvent sur cet écran, et non dans Other.

**Caméras** (`home_cameras`) apparaît quand une caméra est réglée pour être enregistrée ([Caméras ONVIF](/fr/iot/onvif/#enregistrer-sur-le-nœud)). Il contient une image de chaque caméra connectée. L'image vient de la route d'instantané propre à ce nœud et se rafraîchit toutes les cinq secondes. Il contient aussi une carte Mouvement et une carte Personnes avec le capteur de chaque caméra. L'écran montre qui est vu maintenant, et une règle peut se déclencher dessus. Une caméra qui se trouve dans une pièce a aussi ses capteurs sur l'écran de cette pièce.

**Autre** (`home_other`) contient les entités qui ne sont dans aucune zone. Mettez un appareil dans une pièce et relancez le pack.

## Capturer une scène et remettre la maison comme elle était

Une scène est l'état de la maison à un instant donné, conservé pour pouvoir le rétablir. Exemples : Bonne nuit, Film, Je suis rentré.

```
POST /api/scenes/capture
{"name":"Good night","entities":["light.hall","light.porch","lock.front","cover.bedroom_blinds"]}
```

Cela crée le script `scene_good_night`, qui remet chacun de ces éléments à ce qu'il est maintenant :

* Les lumières reviennent allumées à leur luminosité, ou éteintes.
* Les interrupteurs, les ventilateurs à leur vitesse et les serrures reviennent aussi.
* Les volets et les vannes reviennent ouverts, fermés ou à une position ([L'API HTTP](/fr/iot/api/)).

La prochaine exécution du pack met son bouton sur l'écran Accueil, et dire son nom le lance. C'est un script comme un autre : chaque écriture qu'il fait passe par la porte d'écriture sous le nom `script:scene_good_night`.

Une scène est gardée entière ou pas du tout. Un état inconnu, une mauvaise lecture, un capteur : la capture est refusée et dit lequel. Elle ne crée jamais une scène qui s'exécute avec quelque chose en moins. Capturer de nouveau le même nom remplace la scène par l'état actuel de la maison. Un script de cet id écrit à la main par quelqu'un n'est jamais remplacé.

## Relancez le pack chaque fois qu'une nouvelle lumière apparaît

Chaque écran que construit le pack a une description qui commence par "Home pack". Une deuxième exécution les reconstruit, si bien qu'une nouvelle lumière apparaît. Elle conserve les rôles, les rôles maison, les noms d'écran et la position que quelqu'un a donnés à l'écran. Un écran Glass du même id créé à la main est laissé tel quel. La réponse indique `skip` et pourquoi.

Une pièce où il ne reste plus rien n'est pas supprimée. Supprimez son écran sur la page des écrans Glass si vous voulez qu'elle disparaisse.
