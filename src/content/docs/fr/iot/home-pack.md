---
title: "Le pack maison"
description: "Un appel crée un écran Home et un écran par pièce à partir de vos entités et zones. Relancez-le et vos modifications restent."
sidebar:
  badge:
    text: Next release
    variant: caution
---

:::caution[Dans la prochaine version]
HotLoop core 4.25.7 est la dernière version et ne contient pas encore ce que décrit cette page. Une installation de 4.25.7 ne correspondra pas à cette page.
:::

Une maison démarre avec des écrans déjà construits. Un appel lit les entités que vous avez et les pièces où elles se trouvent. Il construit un écran Home et un écran par pièce.

```
POST /api/home/dashboards?dry_run=true     what it would build, nothing changes
POST /api/home/dashboards                  build it
```

Il demande `dashboards.write`, donc c'est l'affaire d'un administrateur ([L'API HTTP](/fr/iot/api/)).

## Ce que vous obtenez

**Home** (`home`) contient la bande d'état et les alarmes encore ouvertes. Il a un bouton pour chaque script dont l'id commence par `scene_`, jusqu'à douze, par nom. Les scènes viennent d'un import Home Assistant ([Importer une sauvegarde Home Assistant](/fr/iot/home-assistant-import/)). Elles viennent aussi d'un script que vous nommez ainsi. Le bouton est celui du script. Il demande ce que le script demande et passe par la porte d'écriture comme toute exécution.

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

**Autres** (`home_other`) : les entités sans zone. Mettez un appareil dans une pièce et relancez le pack.

## Le relancer

Chaque écran que construit le pack a une description qui commence par "Home pack". Une deuxième exécution les reconstruit, si bien qu'une nouvelle lumière apparaît. Elle conserve les rôles, les rôles maison, les noms d'écran et la position que quelqu'un a donnés à l'écran. Un écran Glass du même id créé à la main est laissé tel quel. La réponse indique `skip` et pourquoi.

Une pièce qui n'a plus rien dedans n'est pas supprimée. Supprimez son écran dans la page des écrans Glass si vous voulez l'enlever.
