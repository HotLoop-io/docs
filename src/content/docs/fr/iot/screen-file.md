---
title: "Fichiers d'écran"
description: "Exportez un écran Glass vers un fichier et importez-le ailleurs, avec chaque tag, appareil et script listé et une correspondance pour les noms différents."
---

Un écran appartient à un client, et il voyage sous forme de fichier. Exportez un écran Glass d'une installation et importez-le dans une autre. Rien à son sujet ne vit dans le code de HotLoop : ni la mise en page, ni les noms de tags, ni le texte. Le même fichier fonctionne dans HotLoop IoT, Edge et Gateway, parce qu'ils font tourner un seul jeu d'écrans Glass ([HotLoop Glass](/fr/iot/dashboards/)).

Le Relay n'a ni interface ni écrans. Les écrans Glass de Flow font partie de ses flux, qui ont leur propre Import et Export. Pour HotLoop for CODESYS, les écrans sont ceux d'Edge.

## Exporter depuis l'écran Glass, importer dans la barre

Sur l'écran Glass, **Exporter** (à côté de Modifier) enregistre `<id>.hotloop-screen.json`. **Importer**, dans la barre à côté de Nouvel écran Glass, lit un fichier. Il vous dit ce dont le fichier a besoin et ce qui manque ici. Vous associez chaque tag, appareil, entité, script ou recette manquant à un qui existe. Il revérifie ensuite et enregistre.

Importer exige `dashboards.write` : c'est donc le fait d'un admin. Exporter exige `dashboards.read`, et l'écran Glass doit être l'un de ceux qu'on vous propose.

Par l'API, utilisez [`GET /api/dashboards/{id}/export`](/fr/iot/api/#get-apidashboardsidexport) et [`POST /api/dashboards/import`](/fr/iot/api/#post-apidashboardsimport). C'est ce qu'appelle l'écran. Un import n'enregistre jamais ce que la construction du même écran Glass refuserait.

Les écrans livrés avec HotLoop viennent aussi sous forme de fichiers d'écran : voir SCREEN-TEMPLATES.md.

## Le fichier est du JSON simple, jusqu'à 4 MiB, avec tout ce dont l'écran a besoin

Le fichier est du JSON UTF-8, jusqu'à 4 MiB.

```json
{
  "format": "hotloop-screen",
  "formatVersion": 1,
  "exported": { "product": "edge", "version": "4.22.1", "at": "2026-11-19T16:00:00Z" },
  "screen": {
    "id": "line-2",
    "name": "Line 2",
    "kind": "cards",
    "roles": ["operator", "admin"],
    "homeFor": ["operator"],
    "screens": ["line-2-panel"],
    "position": 1,
    "cards": [
      { "id": "temp", "type": "gauge", "title": "Zone 1", "w": 3, "h": 3, "config": { "tag": "press-01/Zone1_Temp" } }
    ]
  },
  "requires": {
    "tags": [ { "key": "press-01/Zone1_Temp", "dataType": "float", "unit": "C", "writable": false } ],
    "entities": [], "scripts": [], "recipes": [], "devices": [], "equipment": []
  }
}
```

**`format` et `formatVersion`.** `format` vaut toujours `hotloop-screen`, et `formatVersion` est un entier à partir de 1. Un HotLoop lit sa propre version et les plus anciennes. Il refuse une version plus récente et dit quelle version est le fichier et laquelle il lit. Un champ ajouté au fichier est une nouvelle version, parce qu'un lecteur refuse un champ qu'il ne connaît pas et qu'un champ abandonné sans un mot est pire qu'un refus. Ceci est la version 1.

**`exported`.** Il dit quel produit et quelle version ont écrit le fichier, et quand. Il s'adresse à la personne qui lit le fichier : rien n'en est décidé. Ce sont les types de cartes qui décident si un HotLoop peut afficher l'écran, et un type de carte inconnu est refusé par son nom.

**`screen`.** C'est l'écran Glass tel que le tient l'API des écrans Glass, sans la comptabilité propre à l'installation : `version`, `updatedBy`, `createdAt` et `updatedAt`. `description` est omise quand elle est vide.

Les cartes sont dans l'ordre de lecture. Chacune a sa taille (`w` sur 12 colonnes, `h` en lignes) et son `config`, exactement comme [HotLoop Glass](/fr/iot/dashboards/#les-cartes) décrit chaque type.

La mise en page est un flux de cartes, jamais des coordonnées en pixels. Une carte de symboles place ses symboles au pixel sur sa propre page, dans son config. Ses tuyaux s'y trouvent à côté. Un tuyau enregistre ce qui relie quel point de connexion de quel symbole, dans quel milieu, et le tag avec lequel il coule. Un tracé n'est jamais dans le fichier : la page le recalcule là où l'écran s'ouvre, si bien qu'un P&ID revient dessiné comme il est parti.

**Les ressources sont à l'intérieur.** Un plan d'étage sur une carte de plan et le fond d'une carte de symboles sont des URL de données PNG en base64, dans le `config` de la carte. Un fichier est tout l'écran : l'envoyer, c'est envoyer aussi l'image. Les limites sont celles de l'écran Glass : 700 Ko par image et 2 MiB par écran.

**Les liens entre écrans.** Le `screen` d'une carte `machine` et un lien markdown de la forme `[text](screen:dryer-5)` nomment un autre écran Glass par id. Ils ne sont pas dans `requires`, et un import ne les vérifie pas. Les écrans d'une usine s'importent dans n'importe quel ordre. Là où l'écran manque ou n'est pas proposé à la personne, la tuile et le lien se lisent comme du texte simple. Un fichier d'écran garde les ids tels qu'écrits : importez les écrans qu'ouvre une tuile avec les mêmes ids.

**`requires`.** Il liste ce dont l'écran a besoin sur l'installation où il atterrit, calculé à partir des cartes :

* Chaque tag que l'écran lit. Chacun vient avec le type et l'unité qu'il avait là où il a été exporté. Il dit aussi si un bouton ou une consigne y écrit.
* Les ids d'entités, de scripts, de recettes, d'appareils et d'équipements que nomment les cartes.

Il est destiné aux personnes et aux outils qui veulent regarder avant d'importer. L'import le recalcule à partir des cartes et ne se fie jamais à ce bloc. Quand le type d'un tag dans le fichier diffère de celui du tag sur lequel il atterrit, c'est un avertissement.

**Le tableau mural n'est pas exporté.** C'est l'ensemble de jauges épinglées d'une installation, pas une mise en page. L'exporter donne un `400`, et un fichier dont le `kind` est `wall` est refusé.

**Affectations.** `roles`, `homeFor`, `screens` et `position` sont dans le fichier, si bien qu'un écran revient tel qu'il est parti. Ce sont aussi les éléments les plus liés à une installation : le nom d'un panneau appartient à un seul écran Glass d'une installation, et un rôle n'a qu'un accueil. Un import les applique. Il le dit (`assignment`) quand cette installation donne déjà ce nom d'écran ou l'accueil de ce rôle à un autre écran Glass. **Ignorer les affectations** omet `screens` et `homeFor` et garde `roles`.

## Un import passe cinq contrôles avant que rien ne soit enregistré

Rien n'est enregistré tant que chaque contrôle n'est pas passé :

1. **Le fichier.** C'est du JSON, avec le bon `format` et une version que cette version lit. Il n'a aucun champ que cette version ne connaît pas, et son type est `cards`.
2. **Vos modifications.** Vous pouvez lui donner un nouvel id ou un nouveau nom, ignorer les affectations et régler la **correspondance**. La correspondance contient `tags` (clé entière vers clé entière, telle que le fichier nomme le tag ou telle qu'il se lit une fois l'appareil déplacé) et `devices` (id vers id, qui déplace aussi la partie appareil de chaque tag que la correspondance `tags` ne nomme pas : passer un écran d'un automate à un autre est donc une seule entrée). Elle contient aussi `entities`, `scripts`, `recipes` et `equipment`, qui associent les ids un par un, parce que les ids sont des nombres qui n'ont de sens que là où ils ont été créés. La légende d'une tendance suit son tag. Une entrée de correspondance qu'aucune carte n'a utilisée est un avertissement, parce qu'une correspondance qui n'a rien fait est la façon dont un écran finit par pointer vers l'ancienne chose.
3. **Les règles propres de l'écran Glass.** Elles couvrent l'id, le nom, le config de chaque carte, les tailles et la limite en octets. Elles sont vérifiées sous la forme stockée.
4. **Tout ce que nomment les cartes, sans exception.** Chaque tag, entité, script, recette, appareil et id d'équipement manquant est listé, pas seulement le premier : un seul passage dit quoi associer. Un bouton ou une consigne sur un tag non inscriptible est `writable`. Une valeur de bouton ou une limite de consigne hors de la plage du tag est `screen`. Un rôle qui n'existe pas est aussi `screen`.
5. **L'id et les affectations.** Un id déjà pris est `exists`, sauf si vous avez demandé de le **remplacer**. Remplacer enregistre par-dessus cet écran Glass à la version qu'il a maintenant : un enregistrement fait pendant que vous regardiez donne donc un `409`, pas un écrasement.

Un essai à blanc fait tout cela et n'enregistre rien. L'import est consigné comme un événement `config` sur l'écran Glass. L'événement dit qui a importé, depuis quel produit et quelle version, et combien de cartes.

## Passer un écran d'une installation à une autre en quatre étapes

1. Exportez sur la première installation.
2. Sur la seconde, assurez-vous que les appareils et les tags que l'écran lit existent. Ils portent des adresses qui appartiennent à l'usine : un fichier d'écran ne les porte donc pas.
3. Importez. Si les noms de tags diffèrent, associez-les dans la boîte de dialogue, ou associez l'appareil si c'est seulement lui qui diffère.
4. L'écran s'ouvre sur la seconde installation comme il l'était sur la première.

## Un projet Perspective arrive sous forme de panneaux

Un projet Ignition Perspective entier arrive sous forme de panneaux, de nombreux écrans à la fois. Il utilise [son propre import](/fr/iot/perspective-import/) et non un fichier d'écran. Un panneau s'exporte et s'importe comme fichier d'écran, comme n'importe quelle autre carte.

## Une visualisation CODESYS arrive de la même façon

Le même import lit une visualisation CODESYS, l'export natif de l'IDE, et en fait l'écran. Il dit ce qu'il a laissé de côté : [Import d'écrans CODESYS](/fr/iot/codesys-screen-import/).

## La version 1 laisse de côté les appareils, les tags, le tableau mural et les signatures

La version 1 laisse de côté les appareils et les tags qu'un écran lit : leurs adresses sont celles de l'usine et non celles de l'écran. Elle laisse aussi de côté le tableau mural, plusieurs écrans dans un fichier et une signature sur le fichier. Un fichier est du JSON simple : lisez-le avant d'importer un fichier qu'on vous a envoyé.
