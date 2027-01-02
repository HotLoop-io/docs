---
title: "Arbre de l'usine"
description: "Un seul arbre ISA-95 de l'entreprise à l'équipement, plus des libellés, pour que règles et agents parlent de la pompe et non du registre 40001."
---

Une usine s'organise déjà d'elle-même, et chaque SCADA, MES et historien qu'elle possède utilise l'ISA-95. Les niveaux sont entreprise, site, zone, ligne, cellule, unité et équipement. HotLoop utilise cet arbre unique, et non une liste pour les étages, une autre pour les zones et une troisième pour les appareils. Voir [Entités](/fr/iot/entities/) pour ce qui s'y accroche.

## Sept niveaux couvrent une entreprise jusqu'au moteur

| Niveau | Ce que c'est en général |
|---|---|
| `enterprise` | L'entreprise |
| `site` | Une usine |
| `area` | Un service ou un bâtiment : Conditionnement, Utilités, Parc de cuves |
| `line` | Une ligne de production |
| `cell` | Une cellule de travail sur une ligne, ou une cellule de procédé dans une usine de production par lots |
| `unit` | Une unité de production : un réacteur, un refroidisseur, un four |
| `equipment` | Une machine ou une partie de machine : une pompe, un skid, un moteur |

Un enfant est toujours d'un niveau inférieur à son parent : un site ne va donc jamais sous une ligne. Il peut sauter des niveaux : une unité directement sous une zone convient, de même qu'une ligne directement sous un site dans une usine sans zones. La seule exception est `equipment` dans `equipment`, parce qu'un skid contient des pompes et qu'une pompe contient un moteur. L'ISA-95 cesse de nommer des niveaux bien avant qu'une usine cesse d'imbriquer des choses. Un nœud peut être à la racine à n'importe quel niveau, et la plupart des usines commencent à `site`.

Deux frères de même niveau et de même nom sont le même endroit : l'arbre refuse donc le second.

Un nœud ne peut jamais devenir son propre ancêtre : déplacer un nœud sous lui-même ou sous l'un de ses descendants est refusé. La seule façon d'obtenir une boucle est de modifier la table `equipment` à la main. Si quelqu'un le fait, rien de ce qui parcourt l'arbre ne se bloque. Modifier un nœud de la boucle est refusé : le message nomme les nœuds et dit de mettre à NULL le `parent_id` de l'un d'eux.

## Le texte de site, de zone et de ligne fonctionne toujours et reste aligné sur l'arbre

Chaque appareil a des champs texte libres `site`, `area` et `line` depuis avant l'existence de l'arbre. Ils ne disparaissent pas. L'éditeur d'appareil de la 4.15 les écrit. `list_devices` et `describe_device` les lisent, de même que chaque agent et script écrit contre eux. HotLoop garde donc le texte et l'arbre alignés, dans les deux sens, dans la même transaction que le changement.

**Enregistrer un appareil avec du texte et sans `equipmentId`** retrouve le site, la zone et la ligne que le texte nomme, ou les crée. Chacun se place sous le précédent, et l'appareil atterrit sur le plus profond. Deux appareils au même texte atterrissent sur le même nœud, et rien n'est jamais dupliqué. Le texte envoyé est le texte stocké, exactement. Un client qui ne sait rien de l'arbre reçoit ce qu'il a toujours reçu, plus un `equipmentId` qu'il peut ignorer.

**Enregistrer un appareil avec un `equipmentId` qui le déplace** prend le texte du chemin du nœud. Le texte qui l'accompagnait est remplacé. Placez un appareil sur une cellule sous `Plant A / Packing / Line 2` : son texte devient `Plant A`, `Packing` et `Line 2`.

Deux détails rendent cela sûr pour les clients qui ne connaissent pas l'arbre :

* Un texte qui dit encore ce que dit le nœud actuel de l'appareil le laisse où il est. Le texte n'a que trois colonnes : un appareil sur une cellule ou une machine sous sa ligne ne peut donc dire que la ligne. L'enregistrer avec ce même texte ne le remonte pas à la ligne.
* Un client peut lire un appareil et renvoyer le tout, `equipmentId` compris, avec le texte modifié. Il obtient la modification du texte. L'`equipmentId` qu'il a renvoyé est celui que l'appareil avait déjà : ce n'est donc pas un déplacement. Le texte décide.

Un site est retrouvé où qu'il soit, pas seulement à la racine. Placer `Plant A` sous une entreprise ne fait pas créer un second site par le prochain appareil qui dit `Plant A`.

**Renommer ou déplacer un nœud** réécrit le texte de chaque appareil situé à ce nœud ou en dessous, dans la même transaction. Si une partie échoue, rien n'a eu lieu. Garder les deux alignés visait à éviter un arbre qui dit une chose et un texte d'appareil qui en dit une autre. La réponse et le journal système listent chaque appareil dont le texte a changé.

### La mise à niveau construit l'arbre à partir du texte que vous avez déjà

La mise à niveau construit l'arbre à partir du texte que porte déjà chaque appareil existant :

* Un site par nom de site distinct.
* Une zone par nom de zone distinct sous son site.
* Une ligne par ligne distincte sous sa zone.
* Chaque appareil sur le nœud le plus profond que son texte nomme.

Un appareil avec une zone et sans site reçoit une zone à la racine. Un appareil avec une ligne et sans zone reçoit une ligne directement sous son site. Un texte fait uniquement d'espaces ne nomme rien.

La mise à niveau utilise le texte exactement tel que stocké, espaces et casse compris. Ce sont les noms de l'arbre qui réécrivent ensuite le texte. Rogner pendant la mise à niveau renommerait en silence chaque appareil qui avait une espace parasite. Le texte d'aucun appareil ne change à la mise à niveau. Chaque appareil que la mise à niveau a placé, enregistré de nouveau sans modification, reste où il est et n'ajoute rien à l'arbre.

## Un nœud qui contient quelque chose ne peut pas être supprimé

**Un nœud qui contient quelque chose est refusé**, qu'il s'agisse de nœuds enfants ou d'appareils placés dessus. Déplacez-les d'abord. Le refus nomme ce qui gêne.

L'alternative était de rattacher les enfants au parent du nœud supprimé. Cela déplace chaque appareil en dessous et réécrit leur texte, sous un nœud que personne n'a touché. Cela peut aussi mettre une ligne directement sous un site sans zone entre les deux, et personne n'a dessiné cet arbre. Retirer la place des appareils laisserait à la place leur texte nommer un endroit qui n'existe plus : le prochain enregistrement de l'un d'eux recréerait discrètement le nœud. Les deux sont des surprises, et un refus qui dit quoi déplacer n'en est pas une.

Les entités placées sur un nœud supprimé perdent leur placement et reviennent à suivre leur appareil.

## Les entités aussi se placent dans l'arbre : un tag peut vivre dans le four pendant que son automate vit dans les Utilités

Chaque réponse d'entité porte trois champs de plus :

| Champ | Quoi |
|---|---|
| `equipment_id` | Où l'entité elle-même est placée, ou null quand elle va simplement là où va son appareil |
| `area_id` | Le `area` le plus proche au niveau du nœud de l'entité ou au-dessus, ou le nœud de son appareil quand elle n'en a pas. Tout ce qui regroupe par zone lit ce champ. Null quand il n'y a pas de zone au-dessus |
| `labels` | Les label_ids de l'entité |

La place propre d'une entité l'emporte sur celle de son appareil. Cela compte pour un appareil qui est tout un automate : son tag de température appartient au four, et son tag de refroidisseur aux Utilités. Placez une entité avec `PUT /api/entities/{entity_id}` :

```json
{ "equipment_id": 42, "labels": ["critical"] }
```

`"equipment_id": null` revient à suivre l'appareil, et `labels` remplace tout l'ensemble. Les deux exigent `entities.write`, comme tout autre champ du registre.

## Les libellés marquent appareils et entités avec les noms que votre équipe utilise déjà

Un libellé est une étiquette au sens courant, comme `critical`, `line 1 utilities` ou `calibrate quarterly`. Appareils et entités en portent autant qu'on veut.

Un libellé a un `label_id` et un `name`. HotLoop fabrique le `label_id` à partir du nom la première fois, avec des minuscules, des chiffres et des tirets bas. Une collision reçoit `_2`, puis `_3`. Il ne change jamais, parce que les automatisations et les écrans s'y réfèrent. Le nom peut changer quand vous voulez. Vous pouvez aussi choisir vous-même le `label_id` à la création.

Supprimer un libellé l'enlève de tout ce qui le porte.

Les libellés d'appareil se définissent avec `PUT /api/devices/{id}/labels`, pas avec `POST /api/devices`. Chaque client qui enregistre un appareil aujourd'hui envoie l'appareil entier sans libellés : il les effacerait à chaque enregistrement.

## Chaque route d'équipement et de libellé, avec sa permission

Les endpoints d'équipement et de libellé utilisent des noms de champs en snake_case, comme les endpoints d'entités. L'arbre est le registre de zones du modèle d'entités, façonné pour les mêmes consommateurs. Le nouveau champ de l'appareil est `equipmentId`, en camelCase, comme le reste de l'API des appareils.

| Endpoint | Autorisation | Quoi |
|---|---|---|
| `GET /api/equipment` | `equipment.read` | Chaque nœud, avec son `path` de noms depuis la racine. Filtre : `?level=` |
| `GET /api/equipment/{id}` | `equipment.read` | `{"equipment", "children", "devices", "entities"}` : le nœud, les nœuds directement dessous, et ce qui est placé directement dessus |
| `POST /api/equipment` | `equipment.write` | `{"parent_id", "level", "name", "description"}` |
| `PUT /api/equipment/{id}` | `equipment.write` | N'importe lequel de `name`, `description`, `level`, `parent_id` (null pour la racine). Répond `{"equipment", "devices_rewritten"}` |
| `DELETE /api/equipment/{id}` | `equipment.write` | Refusé avec un 409 tant que quoi que ce soit se trouve en dessous |
| `GET /api/labels` | `equipment.read` | Chaque libellé |
| `GET /api/labels/{label_id}` | `equipment.read` | `{"label", "devices", "entities"}` qui le portent |
| `POST /api/labels` | `equipment.write` | `{"label_id"?, "name", "color", "icon", "description"}` |
| `PUT /api/labels/{label_id}` | `equipment.write` | Nom, couleur, icône, description. Jamais le label_id |
| `DELETE /api/labels/{label_id}` | `equipment.write` | Le retire de tout |
| `PUT /api/devices/{id}/labels` | `equipment.write` | `{"labels": [...]}`, l'ensemble complet |
| `POST /api/devices` | `devices.write` | Gagne l'`equipmentId` facultatif, comme ci-dessus |
| `GET /api/devices/{id}` | `devices.read` | Gagne `labels` à côté de `device` et `tags` |

Deux permissions gouvernent les routes :

* Chaque rôle détient `equipment.read`, parce que le site et la zone d'un appareil disaient déjà à un viewer où sont les choses.
* Seul l'admin détient `equipment.write`, parce que renommer ou déplacer un nœud est de la configuration : cela réécrit le site, la zone et la ligne de chaque appareil dessous.

Chaque changement entre dans le journal système, catégorie `config`, sujet `equipment:<id>` ou `label:<label_id>`.

## Les agents MCP voient le même texte qu'avant, plus l'arbre

`list_devices` et `describe_device` répondent à partir du texte, comme toujours, et leur sortie ne change pas. Vous pouvez réorganiser l'arbre autour d'un appareil sans rien déplacer de ce qu'un agent voit : mettez une entreprise au-dessus de son site, une cellule sous sa ligne, ou ajoutez un libellé. Quand l'arbre change le texte, comme le fait un renommage, un agent voit le nouveau texte, comme si quelqu'un l'avait saisi dans l'appareil.

`list_entities` est l'endroit où les agents voient l'arbre. Il filtre par nœud et tout ce qui est dessous, et donne la place de chaque entité. Voir [Accès des agents](/fr/iot/mcp/#entités).

## Les sauvegardes emportent l'arbre, et les anciennes se restaurent toujours

`equipment`, `labels`, `entity_labels` et `device_labels` sont dans la sauvegarde, de même que les nouvelles colonnes `equipment_id`. `equipment` se référence lui-même (`parent_id`), ce qu'une restauration ne sait pas ordonner : après le déplacement d'un nœud, un parent peut facilement être stocké après son enfant. La contrainte est `DEFERRABLE INITIALLY DEFERRED` : elle est vérifiée à la validation de la restauration, une fois toutes les lignes en place. Il en va de même pour tout ce qui réécrit l'arbre en plusieurs instructions.

Une sauvegarde faite avant cette version se restaure toujours, bien que ses fichiers `devices` et `entities` aient une colonne de moins. Une nouvelle colonne est toujours ajoutée à la fin : la restauration les charge donc dans les premières colonnes de la table, et la nouvelle prend sa valeur par défaut. La restauration place ensuite chaque appareil restauré dans l'arbre d'après son texte, comme l'aurait fait la mise à niveau.

## Construire l'arbre sur l'écran Plant

L'écran Plant montre l'arbre sur le côté, avec une carte pour le nœud choisi. La carte contient son chemin, les appareils qui s'y trouvent, les entités qui y sont placées et ce qui se trouve dessous. Un admin peut :

* Ajouter un nœud à la racine ou sous celui qui est choisi.
* Renommer un nœud, changer son niveau, le déplacer ou le supprimer.
* Placer un appareil sur un nœud ou l'en retirer.
* Définir les libellés d'un appareil.

La liste des niveaux ne propose que ceux que les règles permettent, par rapport au parent comme aux enfants déjà dessous. Un déplacement ne propose que les parents sous lesquels peut aller un nœud de ce niveau : jamais le nœud lui-même ni rien de ce qui est dessous. Le serveur revérifie tout. Un refus, comme une suppression avec quelque chose encore dessous, s'affiche exactement comme le serveur l'a écrit. Déplacer un appareil est le même enregistrement que celui de l'éditeur d'appareil, avec un `equipmentId`, et le texte suit l'arbre comme décrit plus haut.

Les libellés se gèrent au bas de l'écran. Chacun a un nom, une couleur et une description, et le `label_id` est choisi une fois et fixé. Les entités reçoivent leur place et leurs libellés depuis leur tiroir sur l'écran Entités.

Tous les autres voient le même écran sans rien sur quoi appuyer.
