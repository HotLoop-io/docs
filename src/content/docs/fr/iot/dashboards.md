---
title: "IHM haute performance et IHM web"
description: "Logiciel d'IHM haute performance et IHM web dans le navigateur. HotLoop Glass tourne sur un panneau, un mur, un téléphone. Gratuit, sans clé de licence."
sidebar:
  label: "Glass"
---

Une usine avec un écran par poste finit avec quarante écrans que personne ne peut changer sans un ingénieur. HotLoop Glass les remplace par des pages de cartes que quelqu'un de l'atelier construit une fois : des jauges, des tendances, des listes d'entités, un bouton qui démarre la pompe, un plan d'étage avec les températures placées là où sont les zones. Construisez-en autant que l'usine en a besoin. Donnez chacun aux rôles qui en ont besoin, ou à l'écran unique où il vit. L'ancien tableau n'est que l'un d'eux.

Glass existe dans HotLoop IoT, Edge et Gateway, et le Relay n'a ni interface ni écrans Glass. Le mode panneau Glass est construit à partir de cette page et de rien d'autre : le reste de la page se lit donc comme il le fait.

## IHM haute performance, conçue pour ISA-101

Des écrans surchargés ralentissent les opérateurs. HotLoop Glass vous donne des écrans d'opérateur haute performance, conformes à ISA-101, qui restent calmes quand la ligne est chargée. [Parlez à un ingénieur](https://hotloop.io/talk-to-an-engineer/).

## Une IHM ISA-101 que les opérateurs lisent d'un coup d'œil

L'IHM ISA-101 est la manière de garder l'image propre. HotLoop Glass suit cette pratique pour que votre équipe voie l'état de la ligne, pas un mur de couleurs. [Essayez HotLoop gratuitement](/fr/iot/install/).

## IHM web et logiciel d'IHM web dans le navigateur

Arrêtez de construire un client différent pour chaque poste. HotLoop Glass est une IHM web et un logiciel d'IHM web que vous ouvrez dans un navigateur. [Essayez HotLoop gratuitement](/fr/iot/install/).

## IHM mobile et IHM dans le navigateur, sur l'appareil que vous avez déjà

L'IHM mobile et l'IHM dans le navigateur, c'est le même écran sur un téléphone, une tablette ou un panneau. HotLoop Glass est cet écran, et c'est un logiciel d'IHM adaptatif : une seule mise en page qui passe d'un PC de panneau à un téléphone. [Téléchargez HotLoop](/fr/iot/install/) et ouvrez Glass sur votre téléphone.

## Pourquoi un écran Glass ne commande jamais l'usine et n'a jamais besoin d'une mise en page pour téléphone

**Une carte ne commande rien.** La première question de conception pour toute page de boutons est de savoir si la page est une seconde façon de conduire l'usine. Elle ne l'est pas. Une carte nomme un tag, une entité, un script ou une recette, et le navigateur en fait ce que fait tout autre écran. Un bouton d'écriture envoie `POST /api/write`. Les commandes d'une entité appellent `POST /api/services`. Un bouton de script ouvre l'invite d'exécution de l'écran Scripts, et une carte de recette ouvre le tiroir d'application de l'écran Recettes. Chacun a sa propre permission et rencontre Safe writes : un écran Glass ne peut donc pas non plus être un contournement. `dashboards.write` garde qui décide de ce que sont les boutons. C'est un choix d'ingénieur, réservé à l'admin pour la même raison qu'écrire un script.

Un écran Glass enregistré par un admin ne fait donc rien tant qu'un opérateur n'appuie pas sur quelque chose. Ce que fait l'appui est exactement ce que fait l'appui sur tout autre écran, jusqu'à la ligne d'audit.

**Une mise en page est un flux, pas des coordonnées.** Les cartes vont dans l'ordre de lecture. Chacune dit sa largeur sur douze colonnes et sa hauteur en lignes, et ne sait rien de l'endroit où elle atterrit. Vous avez douze colonnes sur un PC de panneau, six sur un portable avec une autre fenêtre à côté, deux sur une tablette et une sur un téléphone. Une mise en page en positions de pixels n'est juste que sur un seul écran. Le mode panneau Glass doit être juste sur l'écran qu'a la machine.

Personne ne construit donc jamais la version téléphone, parce qu'il n'y en a pas.

**Les enregistrements nomment la version.** Deux personnes qui modifient un même écran Glass, cela arrive au changement d'équipe. Un enregistrement porte la `version` à laquelle il a été ouvert. Un enregistrement périmé est refusé par un `409` qui dit qui est arrivé le premier. Sans cela, la seconde personne qui appuie sur Enregistrer supprime l'après-midi de la première, et aucune des deux ne le voit.

## Le modèle derrière chaque écran Glass

```json
{
  "id": "line-2",
  "name": "Line 2",
  "description": "The extruder, for the floor.",
  "kind": "cards",
  "roles": ["operator", "admin"],
  "homeFor": ["operator"],
  "screens": ["line-2-panel"],
  "position": 1,
  "version": 3,
  "cards": [
    {"id": "temp", "type": "gauge", "title": "Zone 1", "w": 3, "h": 3,
     "config": {"tag": "press-01/Zone1_Temp"}},
    {"id": "go", "type": "button", "w": 3, "h": 1,
     "config": {"tag": "line-02/Speed", "value": 250, "label": "Run at 250", "confirm": true}}
  ]
}
```

- **`id`** se compose de lettres minuscules, de chiffres, de tirets et de tirets bas, et commence par une lettre. Il est dans l'adresse et ne change jamais, et `wall` est celui du tableau mural.
- **`kind`** vaut `cards`, ou `wall` pour le tableau mural.
- **`roles`** sont les rôles à qui l'écran Glass est proposé. Vide veut dire tous les rôles. Quiconque détient `dashboards.write` voit tous les écrans Glass quoi qu'il dise, parce qu'il faut pouvoir réparer celui que personne d'autre ne peut ouvrir. Un rôle à qui un écran n'est pas proposé obtient un `404` pour lui, par son nom : un viewer ne peut pas apprendre ce qui existe en demandant.
- **`homeFor`** sont les rôles pour qui il s'ouvre quand ils arrivent sans adresse demandant quoi que ce soit. Un rôle en a au plus un, et l'écran Glass doit être proposé aux rôles dont il est l'accueil.
- **`screens`** sont les écrans physiques pour lesquels il est fait. Un nom d'écran appartient à un seul écran Glass.
- **`position`** ordonne le sélecteur, et les nouveaux écrans vont en dernier.
- **`cards`** sont dans l'ordre de lecture, jusqu'à 60 par écran Glass et 2 Mo pour toutes.
- **`version`** monte de un à chaque enregistrement.

Une carte a un `id`, unique dans son écran Glass et créé par la page. Elle a un `type`, un `title` facultatif, `w` (1 à 12) et `h` (1 à 8). Son `config` dépend du type. Omettez `w` et `h` et la valeur par défaut du type est utilisée. Un config est vérifié strictement : une clé que le type n'a pas est une erreur, et ce qui est stocké a toutes les valeurs par défaut remplies. Une carte qui nomme un tag, une entité, un script ou une recette qui n'existe pas est refusée à l'enregistrement de l'écran Glass. Il en va de même d'un bouton sur un tag non inscriptible, ou dont le nombre sort de la plage du tag : la porte refuserait chaque appui, et c'est la personne qui construit qui doit l'entendre, pas celle qui appuie.

## Les cartes

| Type | Ce que c'est | Config | Taille par défaut |
|---|---|---|---|
| `status` | Appareils actifs, tags qui remontent, alarmes, historien, durée de fonctionnement : le bandeau du Board | aucune | 12 x 1 |
| `gauge` | Un tag comme le cadran du Board, avec sa plage et ses limites d'alarme marquées | `tag` | 3 x 3 |
| `value` | Un tag comme un grand nombre, coloré selon son état d'alarme | `tag`, `decimals` | 3 x 2 |
| `trend` | Jusqu'à six tags de 15 minutes à une semaine | `tags`, `minutes`, `labels` | 6 x 3 |
| `entities` | Les entités que vous choisissez, comme leurs propres tuiles avec leurs propres commandes | `entities` (jusqu'à 30) | 6 x 3 |
| `alarms` | La liste des alarmes, avec Acquitter pour qui le peut | `outstanding`, `limit`, `devices`, `equipment` | 6 x 3 |
| `button` | Écrit une valeur dans un tag, après confirmation | `tag`, `value`, `label`, `confirm` | 3 x 1 |
| `script` | Lance un script par l'invite de l'écran Scripts | `script`, `label` | 3 x 1 |
| `recipe` | Choisit une recette parmi huit au plus et ouvre son tiroir d'application | `recipes` | 4 x 2 |
| `markdown` | Texte : titres, listes, gras, italique, code, liens http(s) | `text` | 4 x 2 |
| `camera` | Un instantané qui se rafraîchit, ou un flux JPEG de mouvement | `url`, `stream`, `refreshSec` | 6 x 4 |
| `map` | Un plan d'usine avec des tags en direct placés dessus | `image`, `markers` | 6 x 5 |
| `setpoint` | Un nombre saisi pour un tag, avec limites, une unité et une confirmation, et ce que l'appareil renvoie | `tag`, `label`, `min`, `max`, `step`, `unit`, `decimals`, `confirm` | 3 x 3 |
| `machine` | Une machine en une tuile : son état, son étape, son temps de cycle, deux à quatre lectures et une petite tendance, et un toucher qui ouvre son écran | `running`, `fault`, `online`, `stage`, `clock`, `readings`, `trend`, `screen` | 3 x 3 |
| `bits` | Bits d'alarme ou d'état sous forme d'une grille compacte de cellules nommées | `bits`, `tone` | 4 x 2 |
| `symbols` | Une image d'une machine ou d'un procédé : des symboles placés au pixel sur un fond, reliés par des tuyaux, dessinés à partir de leurs tags | `image`, `width`, `height`, `symbols`, `pipes`, `view` | 8 x 5 |

Voici ce qu'il vaut la peine de savoir sur les cartes qui ne sont pas évidentes :

- **`button`** envoie `value` du type sous lequel elle a été enregistrée. Un nombre est un nombre, `true` est un booléen et une chaîne est du texte. `1` et `1.0` sont des écritures différentes sur un automate et la porte décide d'après le type JSON : la carte ne transforme donc jamais l'un en l'autre. `confirm` est actif sauf si on le désactive, et la carte demande alors « ceci commande un vrai équipement » avec la valeur courante et une raison qui va dans la piste d'audit (`Glass screen <id> / <card>` si elle est laissée vide). Le désactiver est une décision d'ingénieur pour un panneau où maintenir le bouton est le but. Le réglage « Confirmer avant d'écrire » des Réglages le remet en actif.
- **`alarms`** liste les alarmes de toute l'usine sauf si vous la pointez quelque part. `devices` est une liste d'ids d'appareils. `equipment` est une liste d'ids de nœuds d'équipement issus de `GET /api/equipment`. Un nœud peut se trouver à n'importe quel niveau : un site, une zone, une ligne ou une cellule. Un nœud représente chaque appareil placé à ce nœud ou en dessous : la page d'une zone montre donc les alarmes de la zone et de personne d'autre. Avec les deux, une alarme est listée quand elle est sur l'un ou l'autre. Omettez-les, ou laissez-les vides, et la carte est toute l'usine, ce que faisait chaque carte enregistrée avant ces champs. La limite compte ce qui reste après le filtre, et `outstanding` écarte toujours ce qui est revenu à la normale et acquitté. Une carte limitée à un endroit sans alarmes dit « ici », pour que personne ne la lise comme une usine calme. Une carte dont l'équipement a été supprimé depuis le dit, au lieu de montrer une liste vide. L'équipement est stocké sous l'id du nœud : renommer ou déplacer un nœud ne casse donc jamais la carte. HotLoop refuse l'écran Glass à l'enregistrement quand un appareil ou un nœud n'existe pas. Dans le constructeur, vous tapez le chemin (`Plant 2 / Scrubbers / Kettle 3`) et il garde l'id. Cette carte lit l'arbre : un rôle a donc besoin de `equipment.read`, que les operators et les viewers ont.

```json
{
  "id": "kettle-alarms", "type": "alarms", "title": "Scrubber alarms", "w": 6, "h": 3,
  "config": { "outstanding": true, "limit": 10, "equipment": [14], "devices": ["oven-1"] }
}
```

- **`trend`** trace la fenêtre que vous avez demandée, qui se termine maintenant, et pas seulement la durée que les mesures ont couverte. `minutes: 480` est un axe des huit dernières heures, avec un repère à chaque heure pleine dans le fuseau horaire de la personne qui regarde. Un tag qui n'a pas bougé est une ligne plate à sa dernière bonne mesure. C'est ce à quoi ressemble un broyeur arrêté ou une vanne fermée. L'historien ne garde une mesure que lorsqu'une valeur franchit sa bande morte, si bien qu'une fenêtre peut contenir une mesure, ou aucune. Rien sur la ligne n'est inventé. Ce que le tag tenait au début de la fenêtre est sa dernière bonne mesure avant elle (`GET /api/history` le dit avec `carry=true`). La ligne est cette valeur depuis le début de la fenêtre jusqu'à la première mesure qu'elle contient. Après la dernière mesure, elle est tenue jusqu'à la dernière fois où le tag a donné signe de vie, et jamais au-delà de maintenant. Il n'y a pas de ligne avant la première mesure que quiconque ait. Un tag dont la dernière mesure avant la fenêtre était mauvaise n'a aucun report, car ce qu'il tenait est inconnu. Une série de mauvaises mesures est un trou, comme toujours. Une mesure seule est une ligne jusqu'à maintenant, ou un point s'il n'y a nulle part où la tracer.

La légende nomme chaque ligne par le nom propre du tag, le même nom que montre la carte numérique, sans l'appareil devant. Deux lignes de même nom venant d'appareils différents gardent leurs ids complets, pour que vous puissiez les distinguer. `labels` est un objet facultatif qui associe un tag de `tags` au texte que vous voulez à la place, de 1 à 80 caractères. HotLoop refuse une étiquette pour un tag qui n'est pas tracé. L'infobulle au survol montre toujours l'id complet à côté de l'étiquette.

```json
{
  "id": "mills", "type": "trend", "title": "Mill temperatures", "w": 6, "h": 3,
  "config": {
    "tags": ["plant-5-temperatures/Large Sand Mill Temperature", "plant-5-temperatures/Small Sand Mill Temperature"],
    "minutes": 480,
    "labels": { "plant-5-temperatures/Large Sand Mill Temperature": "Large mill" }
  }
}
```

- **`camera`** charge l'adresse dans le navigateur et non sur le serveur. Chaque rôle qui ouvre l'écran Glass peut lire le config d'une carte. HotLoop refuse donc une adresse contenant un identifiant ou un jeton à l'enregistrement de l'écran Glass. Utilisez une adresse du réseau de l'usine qui n'en demande aucun, ou un proxy qui ajoute la connexion. Une image fixe est rechargée toutes les `refreshSec` secondes avec un paramètre de requête `_hl`, si bien que le navigateur ne montre jamais la première indéfiniment.
- **`map`** est une image avec des repères. L'image est une adresse http(s), ou une image téléversée dans la carte (png, jpeg, webp ou gif, jusqu'à 500 Ko, stockée dans la carte). Les repères sont des tags, placés en pourcentage de la largeur et de la hauteur de l'image : ils restent là où on les a mis à toute taille. C'est un plan d'étage et non une carte de rues. Une carte en tuiles exige un serveur de tuiles sur internet, et le PC de panneau d'une usine ne peut en général pas en atteindre un.
- **`setpoint`** sert à un nombre que quelqu'un tape, comme une température, une vitesse ou un niveau. Le champ connaît l'unité du tag (ou le `unit` de la carte) et ses limites. Les limites sont `min` et `max` ensemble, ou la plage propre du tag quand la carte n'en donne pas. Une carte ne peut que resserrer la plage du tag, jamais l'élargir. Safe writes refuse une valeur hors de la plage du tag, quoi que dise une carte. HotLoop refuse une carte qui en offre davantage à l'enregistrement de l'écran Glass. Il refuse aussi une carte sur un tag qui contient du texte ou un interrupteur, et un `button` couvre ceux-là. Hors des limites, hors du `step` ou pas un nombre, la saisie le dit sous le champ et **Set** reste inactif. ****Set** demande d'abord, avec la valeur courante et une raison pour la piste d'audit. Il ne saute la question que si la carte a été construite avec `confirm` désactivé et que les Réglages ne le remettent pas. Puis il passe par `POST /api/write`, avec le même interrupteur général d'écriture, le même drapeau inscriptible, la même permission de rôle et la même ligne d'audit que toute autre écriture. La carte attend ensuite que la lecture de l'appareil montre la valeur. Elle regarde deux secondes de plus et dit ce que l'appareil contient :
- « Relu 70 C depuis l'appareil : c'est la valeur envoyée ».
- « L'appareil a pris 70 C puis l'a changé en 60 C », quand l'automate a pris l'écriture et l'a ramenée à sa propre limite.
- « L'appareil rapporte 60 C, pas 70 C », quand la lecture ne l'a jamais montrée.

La ligne « dans l'appareil maintenant » est en permanence la lecture en direct. Elle montre aussi un programme d'automate qui réécrit la valeur plus tard. Tant que l'appareil n'a pas de bonne lecture, parce qu'un automate est éteint ou injoignable, le champ et Set sont inactifs. La carte dit que l'appareil ne répond pas : une écriture serait simplement refusée.

- **`symbols`** est une image d'une machine. `width` et `height` sont la taille propre de la page en pixels (800 sur 450 si omis). `image` est un fond facultatif, une adresse http(s) ou une image téléversée dans la carte, comme pour `map`. `symbols` est une liste d'éléments placés au pixel depuis le coin supérieur gauche : `{"id": "p1", "type": "pump", "x": 120, "y": 300, "tag": "plc/bPumpRun"}`. La page est dessinée comme une seule image mise à l'échelle : chaque symbole garde donc sa place à toute taille de carte et sur un téléphone. Les types sont :
- `pump`, `motor` et `fan`, qui tournent tant que le tag est actif.
- `valve`, ouverte ou fermée.
- `tank`, rempli entre `min` et `max`, ou la plage du tag, ou 0 à 100.
- `heater` et `lamp`, allumés tant qu'ils sont actifs.
- `pipe`, où ce qu'il contient bouge tant que son tag facultatif est actif.
- `readout`, le nombre, avec `unit` et `decimals`.
- `label`, du texte fixe.

`invert` lit un tag à l'envers. Le `tone` d'une lampe (`ok`, `warn`, `bad` ou `info`) est la couleur dans laquelle elle s'allume. Une lampe de marche est verte et une lampe de défaut est rouge, et le tag dit seulement quand elle est allumée.

N'importe quel symbole peut porter deux règles qui lisent un tag. `show` le fait apparaître seulement tant que la règle tient (`"show": {"tag": "plc/bDoorOpen", "op": "off"}`). Tant qu'elle ne tient pas, le symbole n'est pas dessiné. Le constructeur le montre estompé pour qu'on puisse encore le choisir. `colors` compte jusqu'à quatre règles, chacune avec un `tone` (`ok`, `warn`, `bad` ou `info`). La première qui tient peint le symbole dans ce ton, quoi que dise son propre tag. Quand aucune ne tient, il est dessiné comme il l'était. Une règle est `tag`, un `op` et, pour les comparaisons qui en ont besoin, une `value`. Les ops sont `on` (le tag n'est pas 0, par défaut), `off`, `eq`, `ne`, `gt`, `ge`, `lt` et `le`. Une règle dont le tag n'a pas de bonne lecture ne tient pas et ne cache rien : une connexion perdue ne fait donc jamais disparaître un symbole. Une règle peut aussi combiner des règles. `{"all": [...]}` tient tant que chacune tient, et `{"any": [...]}` tient tant que l'une tient, comme le ET et le OU d'un automate. Elles s'imbriquent sur trois niveaux et huit parties au plus, et n'ont pas de tag propre. Un tag perdu fait qu'un `all` ne tient pas, et un `any` tient grâce aux autres. Une lampe peut porter une règle `lit` à la place de son tag. Utilisez-la pour une lampe allumée par une comparaison ou une combinaison (`"lit": {"tag": "plc/Mode", "op": "eq", "value": 3}`), et elle n'a alors besoin d'aucun tag. Les tags des règles sont des tags que l'écran nomme : un fichier d'écran les liste donc et les déplace avec le reste.

Un symbole dit son état en mots autant qu'en couleur, avec une légende et un titre. Il est dessiné en rouge ou en ton chaud quand son tag est en alarme ou en est revenu. Il est estompé avec « pas de lecture » quand le tag n'a pas de bonne lecture. Le mouvement s'arrête quand la personne a demandé à son système d'en avoir moins. HotLoop dessine les symboles pour HotLoop, et aucun n'est emprunté. Un symbole avec un tag ouvre ce tag quand on clique dessus, comme une épingle sur un plan d'étage. Il ne commande rien : mettez donc une carte `setpoint` ou `button` à côté pour cela. Dans le constructeur, vous déplacez un symbole au pointeur ou aux touches fléchées (Maj déplace de dix pixels), ou donnez ses pixels par un nombre.

**Symboles de procédé et tuyaux.** Une carte de symboles est aussi un P&ID. Outre les types ci-dessus, elle place `controlvalve`, `checkvalve`, `compressor`, `heatexchanger`, `filter`, `vessel`, `flowmeter`, `instrument`, `junction`, `source` et `sink`. Un `instrument` est une bulle ISA : son `label` est fait des lettres, et il montre le nombre de son tag. Un symbole a `rot` (`90`, `180` ou `270`) pour le tourner d'un quart de tour autour de son centre. Le texte ne tourne pas. La plupart des symboles ont des points de connexion. Une pompe a `in` et `out`. Une cuve a `top`, `bottom`, `left-1` à `left-3` et `right-1` à `right-3`. Une vanne a `w` et `e`. Un tuyau en joint deux :

  ```json
  "pipes": [
    { "id": "tank-out", "from": { "symbol": "tank-1", "port": "bottom" },
      "to": { "symbol": "p1", "port": "in" }, "medium": "water", "tag": "plc/Flow" }
  ]
  ```

  Seul ce qui est joint est stocké. La page calcule le tracé partout où elle dessine le tuyau : elle utilise des angles droits, laisse un dégagement autour de chaque symbole et prend le moins de coins possible. Un tuyau sort d'un symbole dans la direction que regarde son point de connexion. Déplacez un symbole et ses tuyaux se retracent pendant qu'il bouge, dans le constructeur et dans un fichier enregistré. Un T est un symbole `junction` avec trois tuyaux dessus (ses points `n`, `e`, `s` et `w` sont tous en son centre). Dans le constructeur, déposer un tuyau sur un autre tuyau le scinde avec une jonction pour vous.

`medium` est l'un de `process` (par défaut), `water`, `wastewater`, `fuel`, `oil`, `air`, `steam`, `gas`, `chemical`, `coolant`, `hydraulic`, `vacuum`, `nitrogen`, `power` ou `signal`. Chacun a sa couleur. Signal et power ont aussi leur propre motif de ligne : la couleur ne distingue donc jamais à elle seule deux tuyaux. `tag` (avec `invert`) dit quand le fluide circule dans le tuyau, de `from` vers `to`. `flow` le dit avec une règle, les mêmes règles que `show` et `colors` d'un symbole. Un tuyau sans aucun des deux est dessiné plein et immobile. `label` compte jusqu'à 24 caractères le long du tuyau. Un tuyau tient un tag ou une règle, pas les deux, et une page compte jusqu'à 120 symboles et 240 tuyaux.

**La barre d'outils.** Chaque carte de symboles a une barre d'outils en haut à droite, quand elle est consultée et quand elle est construite. Elle offre zoom avant, zoom arrière, ajuster la page, la mini-carte et la vue haute performance. Le zoom se fait aussi par Ctrl et la molette, ou `+`, `-` et `0` sur la page. Une molette seule continue de faire défiler l'écran Glass. Faites glisser la page pour la déplacer. Une fois zoomé, la mini-carte montre toute la page avec un cadre là où vous êtes. Appuyez ou faites glisser dessus pour y aller.

La vue haute performance est la page grise ISA-101. Elle dessine des équipements gris et des tuyaux gris. En marche ou ouvert reçoit un remplissage plus sombre au lieu du vert. Le fluide du tuyau s'affiche sous forme d'un code court à côté (W pour l'eau, S pour la vapeur, SIG pour le signal). La couleur n'apparaît que sur ce qui est en alarme ou peint par une règle. `view` réglé sur `hp` fait ouvrir une page dans cette vue. La barre d'outils bascule dans les deux sens pour qui regarde, et rien n'est stocké par cela. Le flux n'est animé que quand la personne n'a pas demandé moins de mouvement à son système.

- **`machine`** est une machine sur une carte, si bien que quarante machines font quarante tuiles et non quatre cents cartes. Le titre de la carte est le nom de la machine. Son état est le premier qui convient, dans cet ordre. Elle est en **défaut** quand la règle `fault` tient, et **hors ligne** quand une règle `online` donnée ne tient pas. Elle est **en marche** quand la règle `running` tient ou, sans règle `running`, quand l'étape est au-dessus de zéro. Sinon elle est **au repos**. Une machine dont personne n'a encore rien entendu est au repos, ce qui se dessine calmement et non comme une erreur. Un tag sans bonne lecture ne met jamais une machine en défaut ou hors ligne. Les règles sont les règles de symbole : `tag`, `op`, `value`, et `all` ou `any` d'entre elles. La même règle qui allume un voyant dit donc qu'une machine est en marche.

`stage` est un tag, et `names` associe le numéro d'étape, sous forme de texte, à son nom. Un exemple est `{"tag": "dryer-5/stage", "names": {"1": "Freeze"}}`. Un nombre sans nom se lit « Étape 3 » dans la langue de la personne, et zéro se lit comme aucune étape. `clock` est le temps dans le cycle, à partir d'un tag `hours`, `minutes` et `seconds` (n'importe lequel), et il s'affiche comme `3:25` pendant un cycle. Les registres d'une machine au repos gardent son dernier cycle : elle n'en montre donc aucun.

`readings` sont jusqu'à six nombres. Chacun a un `tag`, un `label` (jamais le nom brut du tag) et une `unit` et des `decimals` facultatifs. L'unité propre du tag s'applique sinon. `invalid` liste les valeurs qu'un appareil envoie pour « aucun capteur », comme le 2519 qu'envoie un thermocouple qui lit ouvert sur certains automates. `min` et `max` donnent la plage crédible : une lecture hors de l'une ou de l'autre s'affiche comme un tiret. Il en va de même d'une lecture sans bonne lecture, et une valeur sentinelle n'est jamais lue comme une température.

`trend` est une petite ligne d'un tag sous les lectures. Elle prend `tag` et `minutes` (5 à 10080, 60 si omis). `screen` est l'id de l'écran Glass qu'ouvre un appui. HotLoop ne le cherche pas à l'enregistrement de l'écran, parce que les écrans s'enregistrent dans n'importe quel ordre. Un écran absent, ou non proposé à cette personne, laisse la tuile sans lien. Sur un affichage mural (plus bas), une tuile n'est pas un lien.

Une tuile ne commande rien : elle ne nomme donc aucun tag d'écriture. Sa typographie est dimensionnée d'après la largeur propre de la tuile et, sur un affichage mural, sa hauteur aussi : une tuile se lit ainsi de la même façon sur un téléphone et sur un téléviseur. Voici une carte de machine entière :

```json
{
  "id": "d5", "type": "machine", "title": "Dryer 5", "w": 3, "h": 3,
  "config": {
    "running": { "tag": "dryer-5/cycle_running" },
    "fault": { "tag": "dryer-5/fault" },
    "stage": { "tag": "dryer-5/stage", "names": { "1": "Freeze", "2": "Dry" } },
    "clock": { "hours": "dryer-5/cycle_02", "minutes": "dryer-5/cycle_01" },
    "readings": [
      { "tag": "dryer-5/ice_bank_01", "label": "Ice bank 1", "unit": "°F", "decimals": 0, "invalid": [2519] },
      { "tag": "dryer-5/chamber_vac", "label": "Vacuum", "decimals": 2 }
    ],
    "screen": "dryer-5"
  }
}
```

- **`bits`** est un mot d'alarme ou d'état sous forme de bits nommés, jusqu'à 64. Chaque entrée a un `tag` et un `label`. Le libellé est son nom complet, qui est l'infobulle de la cellule et ce que dit un lecteur d'écran. Un `short` facultatif de six caractères au plus est ce que montre la cellule, ou son numéro si omis. Une cellule est allumée tant que son tag est actif, dans le `tone` de la carte : `bad` (par défaut), `warn`, `ok` ou `info`. La cellule dit « activé » ou « désactivé » en mots autant qu'en couleur. `invert` lit un bit à l'envers. Un bit sans bonne lecture est terne avec un bord en pointillés, et il n'est ni allumé ni une erreur. Sous la grille, la carte dit combien sont actifs et nomme les trois premiers.
- **Un nombre n'est jamais coupé.** La carte `value` dimensionne son nombre à la largeur de la carte : `-1234.56` et `12345` se lisent donc en entier dans une carte étroite, et l'unité compte dans la largeur.
- **`markdown`** est construit en nœuds DOM et jamais en HTML : rien de ce qu'on y tape ne peut devenir du balisage ou un script. Un lien s'écrit `[text](https://...)` ou `[text](screen:dryer-5)`. Le second ouvre un autre écran Glass dans HotLoop, et l'id après `screen:` est un id d'écran. C'est un lien seulement là où cet écran est proposé à cette personne, et pas sur un affichage mural. Ailleurs, il se lit comme ses mots.
- **`gauge`, `value`, `map`, `setpoint`** affichent « n'est plus sur ce gateway » si leur tag est supprimé après l'enregistrement de l'écran Glass. Vous ne voyez jamais un cadran qui ne bouge jamais.

## La carte panneau

Une carte `panel` est tout un écran d'opérateur dessiné comme l'a disposé un ingénieur. Des éléments sont placés dans une boîte (texte, boutons, interrupteurs, champs, barres, images, autres boîtes), chacun avec les couleurs, le texte et la visibilité qui suivent l'usine. Les appuis, les relâchements et les saisies font des choses. C'est ce que devient un projet Perspective à l'arrivée ([Import Perspective](/fr/iot/perspective-import/)), et cela reste une carte. Un fichier d'écran la porte, les rôles qui peuvent ouvrir l'écran Glass la voient, et une carte ne commande rien d'elle-même. Chaque écriture qu'un bouton fait est un `POST /api/write` au nom de la personne qui a appuyé, et rencontre la même porte.

La configuration garde le texte que les gens ont écrit, si bien qu'un fichier d'écran se lit comme l'écran dont il vient :

* `width`, `height` : la boîte dans laquelle les éléments sont placés, mise à l'échelle de l'écran.
* `root` : une boîte. Une boîte place ses enfants par fraction (`mode` percent, `pos` x, y, w, h de 0 à 1) ou au pixel (`fixed`). Les types d'éléments sont `box`, `text`, `button`, `toggle`, `input`, `number`, `image`, `bar`, `alarms`, `alarmlog`, `view`, `spark`, `flow` et `alarmbanner`.
* `props` : ce que montre l'élément (`text`, `enabled` et `style`, entre autres). Un style est une liste autorisée de propriétés CSS sans adresse dedans.
* `bind` : une propriété et l'expression qui la pilote, par exemple `"style.backgroundColor": "if(tag(\"[edge]M1/Sts_Run\"), \"#D7E5DC\", \"#E1E5E7\")"`. Le langage d'expressions a `tag`, `if`, `isGood`, `getBit`, `numberFormat`, `toStr`, `replace`, `now`, `dateExtract`, `dateFormat`, `upper`, `isAuthorized` et quelques autres. Il a les opérateurs `+ - * / % = != < <= > >= && || !`. Il lit `{view.params.x}`, `{view.custom.x}`, `{page.props.path}` et `{session.props.auth.user.userName}`. Un tag sans bonne lecture est une mauvaise valeur, et `isGood` la distingue.
* `on` : un événement (`action`, `press`, `release`, `cancel`, `leave`, `startup`, `shutdown`) et le gestionnaire. Le gestionnaire est un petit Python avec affectation, `if`, `for`, `def`, appels, listes, dictionnaires, tranches, et les opérateurs arithmétiques et binaires. Il lit et écrit des tags, ouvre et ferme des fenêtres contextuelles, navigue, vérifie les niveaux de sécurité de la personne et interroge les alarmes. Un gestionnaire qui appelle autre chose ne peut pas être enregistré.
* `params`, `custom` : les paramètres du panneau et ses propres valeurs, chacun avec une expression qui le tient à jour. Une face avant prend ses paramètres de ce qui l'a ouverte.
* `path`, `route`, `hidden`, `popup`, `docks` : l'adresse dont le panneau est une page, si le sélecteur le liste, comment s'ouvre une fenêtre contextuelle, comment les autres l'ouvrent et les panneaux dessinés le long de son haut et de son bas.
* `spark` : une petite tendance d'un tag tirée de l'historique, qui finit à la lecture que la page tient maintenant. Elle prend `props.tag` ou une liaison sur `tag`, plus `minutes`, `step`, `min`, `max`, `threshold`, `color`, `unit` et `format`.
* `flow` : une piste qui bouge tant que sa liaison `active` est vraie (`direction` 1 ou -1, `thickness`, `color`). Elle est immobile quand la liaison est fausse, et immobile pour une personne qui demande moins de mouvement à son appareil.
* `alarmbanner` : la pire alarme en cours, avec sa priorité par nombre et par forme autant que par couleur, le décompte à chaque priorité, et Acquitter pour qui détient `alarms.ack`. `readOnly: true` retire le bouton, pour un tableau mural.
* `themes` : les propriétés personnalisées CSS que les styles d'un panneau lisent sous la forme `var(--name)`, un jeu pour `light` et un pour `dark`, appliqués quand la personne change de thème. Un panneau avec un seul jeu le dessine dans les deux.
* `phone` : le `path` du panneau qu'un écran de moins de 700 pixels de large dessine à sa place, disposé pour un téléphone à sa taille naturelle.
* `tags` : quel appareil est chaque fournisseur de tags. `[edge]A/B` est le tag `A/B` de l'appareil que nomme `tags.edge` : déplacer un panneau vers un autre automate est donc une seule entrée (`remap.devices`).

L'enregistrement analyse tout et nomme chaque problème par élément. Un écran de panneau peut peser 4 MiB avec ses images dedans.

## Le tableau mural garde chaque jauge que vous avez déjà épinglée

Le tableau mural est l'écran Glass `wall`, de type `wall`. Il est toujours là et ne peut pas être supprimé, et il n'a aucune carte. Ses jauges sont les tags épinglés sur l'écran Tableau, conservés dans le réglage propre du tableau là où ils ont toujours été. `GET` et `PUT /api/board`, l'adresse `#board`, le sélecteur d'épingles et le glisser pour organiser sont intacts.

Être un écran Glass lui donne le sélecteur et les affectations. C'est la première pastille de chaque écran Glass, et le Tableau a aussi la barre. Il peut être proposé à certains rôles, être l'accueil d'un rôle, et être celui d'un écran physique. Un téléviseur au mur ouvre `/?screen=wall-tv` et obtient le Tableau sans l'en-tête ni les onglets.

## Rôles et écrans

**Par rôle.** `roles` décide à qui un écran Glass est proposé, et `homeFor` décide où atterrit un rôle. Un opérateur dont l'accueil est `line-2` ouvre HotLoop sur la Ligne 2. Avec un fragment d'URL dans l'adresse (`#alarms`), la page s'ouvre là où l'adresse le dit.

**Par écran.** Un écran est un affichage physique. Ouvrez HotLoop à `/?screen=<name>` et il montre l'écran Glass dont `screens` porte ce nom. Il n'a ni en-tête, ni onglets, et des cibles tactiles plus grandes. Personne qui passe devant un PC de panneau n'a besoin d'un moyen de sortir de la page. Un nom qu'aucun écran Glass n'a le dit et ne montre jamais autre chose.

**Un affichage mural s'adapte à son écran.** Sur un écran ouvert de cette façon, les cartes se partagent toute la hauteur de l'affichage, si bien qu'un tableau conçu pour un téléviseur 1920 x 1080 est le même tableau sur un 3840 x 2160, sans défilement : les lignes sont des tranches égales de l'écran, le `h` d'une carte dit combien de tranches elle prend, et la typographie d'une tuile machine, d'une grille de bits et d'une carte nombre est dimensionnée d'après la carte, si bien qu'une carte se lit aussi bien au fond de la salle que sa voisine. Mettez la carte des alarmes en premier et elle est en haut. Ajoutez `&theme=dark` à l'adresse (`/?screen=wall-tv&theme=dark`) pour un affichage sombre à fort contraste ; l'affichage le retient, si bien que l'adresse n'en a besoin qu'une fois, et `&theme=light` le remet comme avant. Rien sur un affichage mural n'est un lien ou un bouton, si bien qu'une tuile n'y ouvre pas un autre écran.

**Un panneau connecte les gens, pas lui-même.** Quand personne n'est connecté, il montre un seul champ « PIN ou badge ». Un opérateur tape son PIN ou scanne son badge, et le panneau ouvre l'écran Glass. Un lecteur émulant un clavier tape le badge dans le champ. Son nom et un bouton **Se déconnecter** sont dans le coin, puisque l'en-tête qui les montrerait a disparu. Chaque écriture qu'un bouton de cet écran Glass fait passe par Safe writes au nom de cette personne. La piste d'audit et le Journal la nomment : « olga a écrit 250 dans line-02/Speed », pas « panel-3 ». Après quinze minutes sans que personne touche l'écran (un réglage), le panneau la déconnecte et revient au champ. Une écriture envoyée ensuite est refusée. Un admin donne à chaque personne un code sous **Réglages, Utilisateurs**. Ce qu'est un badge, comment le code est stocké et ce qu'il ne fait pas se trouvent dans [Authentification et utilisateurs](/fr/iot/authentication/#panneaux-kiosque--pin-ou-badge-et-déconnexion-à-linactivité).

Sur votre propre ordinateur, rien de cela ne s'applique. Vous vous connectez avec votre mot de passe, l'écriture d'un bouton passe directement par la porte et vous consigne, et il n'y a pas de déconnexion sur inactivité. Un panneau connecté avec un compte d'opérateur permanent, comme il fallait faire tourner un panneau avant les PIN, fonctionne toujours et écrit toujours sous ce compte. Ne donnez aucune telle connexion à un panneau partagé.

C'est le mode panneau Glass : un écran Glass avec `screens` défini, sur une machine qui ouvre cette adresse, avec les personnes qui s'y connectent par PIN ou badge.

**Un panneau saisit sans clavier.** Le navigateur d'un PC de panneau est Firefox en mode kiosque sous Linux, et il ne dessine aucun clavier. Un écran tactile sans rien de branché ne peut prendre ni un PIN ni une consigne. Quand vous touchez un champ, HotLoop dessine donc un clavier le long du bas de l'écran :

- un **pavé PIN** à la connexion, présent dès que le panneau demande un PIN (un mauvais code le remet). Le PIN s'affiche en points, et chaque chiffre, zéro initial compris, est gardé tel que saisi
- un **pavé numérique** pour une consigne, une case numérique et tout champ qui prend un nombre, avec une touche de signe là où un nombre négatif est permis et un point décimal là où une fraction l'est. Il tient le nombre entre le min et le max du champ. Un chiffre qui le ferait dépasser le maximum est refusé et le pavé dit quelle est la limite. Entrée sur un nombre hors plage reste ouvert et le dit. La première touche après l'ouverture du pavé sur un nombre remplace ce nombre : une consigne se fait donc en touchant, tapant, Entrée
- un **clavier** pour le texte, avec les lettres de la langue de la page. L'allemand, le français, l'espagnol, l'italien, le norvégien, le vietnamien, le bulgare et le grec ont le leur. Il ajoute une page de nombres et de symboles pour les noms et adresses de tags, Maj et une touche Retour arrière maintenue

Le pavé ne recouvre jamais le champ où l'on tape. Une boîte de dialogue ou la connexion se réduit dans la place au-dessus. Une page fait défiler le champ hors du pavé. Un panneau, qui ne défile pas, est relevé juste assez. Entrée fait ce que fait Entrée sur un clavier (une boîte de dialogue appuie sur son bouton principal, un formulaire envoie), puis ferme le pavé. Échap, la touche de masquage et un toucher en dehors aussi, et un toucher sur le champ le ramène. Un clavier physique fonctionne comme toujours avec le pavé levé, et le pavé suit ce qu'il tape.

Le pavé s'affiche sur chaque panneau et sur tout écran tactile sans souris. Sur un téléphone ou une tablette, il sert aux nombres et aux PIN, parce que le clavier propre du téléphone est meilleur pour le texte. Sur un ordinateur avec une souris, il reste absent. Il est activé sauf si vous le désactivez, **par écran**. **Réglages, Clavier à l'écran** choisit Automatique, Toujours (une souris le fait aussi apparaître) ou Désactivé pour l'écran qui est devant vous. L'adresse d'un panneau peut le dire tout net, ce qui distingue chaque panneau du suivant : `/?screen=press&keys=off`, ou `keys=always`. L'adresse l'emporte sur le choix stocké. Un champ qui ne doit jamais avoir le pavé porte `data-osk="off"`, et `data-osk="pin"` ou `data-osk="number"` choisit le pavé d'un champ que la page dessine.

Le clavier a des lettres pour les alphabets latin, cyrillique et grec. Sur un panneau en arabe, en hindi, en japonais, en coréen ou en chinois, les touches restent latines. Une personne qui écrit dans cette écriture utilise un clavier physique. Les nombres et les PIN sont les mêmes dans toutes les langues.

## Construire un écran Glass dans le navigateur, sans fichier à éditer

Celui qui détient `dashboards.write` (les administrateurs) voit **Modifier** sur un écran Glass et **Nouvel écran Glass** dans la barre. Pendant la modification :

- les cartes sont inertes : en saisir un bouton pour le déplacer ne peut donc pas l'actionner
- glissez une carte sur une autre pour l'y mettre, ou utilisez les flèches de sa barre d'outils, dont un téléphone a besoin parce qu'un écran tactile ne commence pas un glissement
- glissez le coin pour redimensionner : la largeur s'aligne sur une colonne de douze et la hauteur sur une ligne
- l'engrenage modifie la carte, le bouton copie la duplique et la croix la supprime
- **Réglages** est le nom, à qui elle est proposée, pour qui elle s'ouvre d'abord, ses écrans physiques et sa place dans le sélecteur

Rien n'est enregistré avant **Enregistrer**, et **Abandonner** jette les changements. Un `409` à l'enregistrement veut dire que quelqu'un a enregistré le premier, et la page propose de charger sa version.

**Exporter** (à côté de Modifier) enregistre l'écran Glass affiché sous forme de fichier. **Importer** (dans la barre à côté de Nouvel écran Glass, pour qui détient `dashboards.write`) en charge un dans cette installation. Un écran est la donnée d'un client : il passe donc d'une installation à l'autre sans que personne ne le reconstruise. Voir [Fichiers d'écran](/fr/iot/screen-file/).

## Mise en page : douze colonnes qui se replient jusqu'à une

| Largeur | Colonnes | Une carte de `w` prend |
|---|---|---|
| Plus de 1100 px | 12 | `w` |
| 700 à 1100 px | 6 | la moitié de `w`, arrondie au-dessus |
| 480 à 700 px | 2 | une, ou les deux quand `w` dépasse 4 |
| Moins de 480 px | 1 | tout |

Les lignes font 76 px avec un écart de 16 px sur les mises en page larges. Sur un téléphone, une carte est aussi haute que son contenu, avec un plancher issu de ses lignes : rien n'est donc coupé. Le sélecteur défile latéralement à l'intérieur de lui-même, et la page jamais.

## Sur un téléphone

L'interface web s'installe sur un téléphone et s'ouvre sans connexion. C'est la même page avec un manifeste, des icônes et un service worker, servie par HotLoop lui-même. Il n'y a rien à construire et rien à installer sur le serveur.

**L'installer.** Sur Android, le menu de Chrome propose **Installer l'application**. Sur un iPhone, la feuille de partage de Safari propose **Sur l'écran d'accueil**. Elle s'ouvre en plein écran avec le nom de l'usine, et sur Android un appui long sur son icône propose Alarmes et Glass. Un navigateur n'installe une page et n'exécute un service worker qu'en **https**, ou sur `localhost`. Sur l'adresse `http://` simple d'une usine, HotLoop s'ouvre dans un onglet exactement comme toujours. Il ne peut pas y être installé, et il ne fonctionne pas hors ligne. Mettez un certificat devant pour les téléphones, dans l'ingress ou le proxy inverse que vous avez déjà. Quand un navigateur refuse de l'installer, il vous dit pourquoi dans les outils de développement de Chrome, sous Application, Manifest.

**Ce qu'il garde.** La page elle-même, et la dernière réponse aux lectures qu'une personne consulte : la liste des alarmes, les écrans Glass, les lectures et états d'entités, les appareils et les tags, l'état, l'arbre de l'usine et le tableau. Tant que la page est ouverte et connectée, il les demande une fois par minute pour avoir quelque chose à ouvrir. Il s'arrête quand le téléphone est dans une poche. Ouvrez-le sans connexion et la page se charge. La liste des alarmes et les écrans Glass montrent ce que le téléphone a vu en dernier. Une barre en bas le dit, avec l'heure :

```
Offline. This is what this phone last saw as of 10/22/2026, 05:42:23. Nothing you
do here is sent until the connection is back.
```

Quand la connexion revient, en quelques secondes, la barre disparaît, l'écran se rafraîchit à partir de réponses en direct et le flux en direct se reconnecte.

**Hors ligne et jamais connecté.** Un téléphone qui a l'application mais n'est pas connecté n'a rien à montrer sans connexion. Il n'a jamais été connecté, ou s'est déconnecté, ce qui vide ce qu'il gardait. Il montre donc l'écran de connexion et dit pourquoi : HotLoop ne répond pas d'ici, et il continue d'essayer. Dès que HotLoop répond, la page se recharge d'elle-même sur la vraie connexion. Elle ne montre jamais une application vide.

**Ce qu'il ne fait jamais.** Une page hors ligne n'envoie rien qui change quoi que ce soit. HotLoop refuse une écriture avant qu'elle quitte la page, qu'il s'agisse d'une valeur vers un tag, d'un script, d'une recette ou d'un acquittement. Il dit pourquoi :

```
You are offline, so nothing was sent. Everything here is as of 10/22/2026, 05:42:23.
Try again when the connection is back.
```

Le service worker ne répond pas à une écriture, ne la garde pas et ne la met pas en file, et il n'a pas de synchronisation en arrière-plan. Seule une personne qui regarde une réponse en direct envoie jamais une commande à un équipement. Un bouton pressé sans connexion n'attend pas quelque part pour partir plus tard. Acquitter depuis une notification est une autre chose et exige le réseau de la même façon, parce que l'application ntfy appuie sur son propre bouton.

**Ce qu'il ne garde pas.** Le flux en direct, les tendances et l'historique, le journal, les réglages, les utilisateurs, la politique d'escalade et tout ce qui touche aux notifications. Certains sont trop gros et différents à chaque fois pour valoir la peine d'être gardés. D'autres contiennent des choses, comme les topics et comptes ntfy des gens, qui n'ont pas leur place dans le cache d'un téléphone. Ces écrans ont besoin que HotLoop réponde.

**Sur le téléphone.** Ce qu'il garde vit dans le stockage de cache du navigateur de ce téléphone, 200 réponses au plus, les plus anciennes écartées d'abord. **Se déconnecter le vide**, de même qu'une session expirée ou révoquée (le premier `401` le vide). Seule une session connectée est jamais gardée : un téléphone hors ligne ne s'ouvre donc jamais sur les données de quelqu'un d'autre. Une nouvelle version de HotLoop reçoit un cache de page à elle, et l'ancien est supprimé. La page est récupérée en direct dès qu'il y a une connexion : une nouvelle version ou une usine renommée s'affiche donc à la prochaine ouverture.

**Où c'est testé.** On demande à Chrome lui-même si le manifeste s'analyse et si la page est installable. Les vérifications sont aucune erreur de manifeste, aucune erreur d'installabilité, et des icônes qui sont de vrais PNG de la taille que dit le manifeste. Le même test retire ensuite le serveur, pour la page comme pour le worker, et recharge. La page s'ouvre, et la liste des alarmes et un écran Glass montrent ce qui a été gardé. Une écriture vers un tag et un Acquitter sont tous deux refusés. Une fois la connexion revenue, l'alarme est toujours non acquittée et l'audit des écritures est vide. Se déconnecter vide ce qui était gardé. Un second test tient le source du worker à la règle ci-dessus. Exécuté sur du métal nu (2026-11-17), y compris l'installation sur un vrai téléphone, Safari sur un iPhone, et le Wi-Fi d'une vraie usine qui tombe.

## Permissions : tout le monde lit, les admins construisent, les droits de celui qui appuie décident d'une écriture

| Droit | Lecteur | Opérateur | Administrateur |
|---|---|---|---|
| `dashboards.read` | oui | oui | oui |
| `dashboards.write` | non | non | oui |

La lecture est celle de chaque rôle, filtrée par `roles`, et l'écriture celle de l'admin. Ce que peut faire une carte quand on appuie dessus relève des permissions propres de la personne qui appuie. Un viewer voit un bouton d'écriture désactivé, et le serveur le refuserait s'il passait outre.

## L'API pour lire, enregistrer et supprimer des écrans Glass

| Méthode | Route | Droit |
|---|---|---|
| `GET` | `/api/dashboards` | `dashboards.read` |
| `POST` | `/api/dashboards` | `dashboards.write` |
| `GET` | `/api/dashboards/{id}` | `dashboards.read` |
| `PUT` | `/api/dashboards/{id}` | `dashboards.write` |
| `DELETE` | `/api/dashboards/{id}` | `dashboards.write` |
| `GET` | `/api/dashboards/{id}/export` | `dashboards.read` |
| `POST` | `/api/dashboards/import` | `dashboards.write` |

La référence avec les corps et les erreurs est dans [L'API HTTP](/fr/iot/api/#glass). Chaque création, enregistrement et suppression est consigné comme un événement `config` sur le sujet `dashboard:<id>`. Le Journal dit qui a changé ce que montre un panneau.

La table est `dashboards`, ajoutée dans la migration 0023 pour PostgreSQL, TimescaleDB et SQLite. Elle ne fait qu'ajouter ([Les migrations n'ajoutent que](/fr/iot/migrations/)). L'application crée la ligne du tableau mural la première fois qu'on la lui demande, et la migration ne le fait pas : une base restaurée à partir d'une sauvegarde antérieure aux écrans Glass la retrouve donc.

## Ce que Glass laisse à d'autres outils

- **Des mises en page au pixel près.** C'est voulu, comme plus haut. Si le HMI d'une machine exige une commande à un endroit fixe, c'est un écran construit pour cette machine.
- **La visibilité par carte.** Un écran Glass est proposé à des rôles, et pas une carte. Deux publics avec des cartes différentes sont deux écrans Glass.
- **Une carte en tuiles.** Voir la carte `map`.
- **Des écrans Glass dans le Relay.** Il n'a pas d'interface.
