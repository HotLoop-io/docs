---
title: "Import d'écrans CODESYS"
description: "Exportez une visualisation CODESYS depuis l'IDE et importez-la comme écran HotLoop sur les variables de l'automate, avec les éléments non placés en tête."
---

:::note[Couvre aussi ce qui arrive]
Cette page couvre aussi quelques éléments plus récents que HotLoop core 4.33.1, la dernière version. Certaines parties peuvent ne pas figurer dans ce que vous avez installé. Les [notes de version](/fr/releases/) disent ce qui a changé.
:::

Vos opérateurs connaissent déjà leur écran CODESYS : il vous suit. Exportez-le depuis l'IDE et importez-le dans HotLoop. Il s'ouvre comme un écran HotLoop sur les variables du même automate. C'est la voie pour quitter WebVisu. L'automate continue d'exécuter son programme pendant que HotLoop le lit par le connecteur OPC UA, et l'écran est celui de HotLoop. HotLoop for CODESYS fait tourner l'Edge : c'est donc aussi son import.

## Exportez l'écran, importez le fichier et lisez ce qu'il a trouvé avant que rien ne soit enregistré

Dans l'IDE CODESYS, sélectionnez la visualisation dans l'arbre du projet et utilisez **Projet, Exporter**. C'est l'export natif de CODESYS, un fichier `.export`. Laissez **Exporter PLCopenXML** de côté, parce que ce fichier ne contient aucune visualisation. HotLoop le dit si vous le choisissez.

Sur l'écran Glass, choisissez **Importer**, prenez le fichier `.export` et choisissez **Lire le fichier**. Il vous dit :

* la visualisation trouvée (un fichier qui en contient plusieurs vous demande laquelle),
* chaque tag que l'écran lit et que cette installation n'a pas. Les variables arrivent sous la forme `plc/<GVL>.<variable>` : associez donc l'appareil `plc` à son appareil HotLoop et chaque tag suit d'un coup. Vous pouvez aussi associer les tags un par un,
* **à regarder** : chaque élément qu'il n'a pas mis sur l'écran, avec la raison, avant que rien ne soit enregistré.

Rien n'est enregistré tant que quelque chose gêne. L'import exige `dashboards.write`. Un bouton ou une consigne sur un tag qui n'est pas inscriptible est refusé, comme dans une construction : l'écran n'a donc jamais une commande que la porte refuserait.

Par l'API, c'est `POST /api/dashboards/import`. Envoyez `codesys` (le texte du fichier) à la place de `file`, et `visualization` pour en nommer une parmi plusieurs :

```json
{"codesys": "<ExportFile>...", "visualization": "Overview", "dryRun": true,
 "remap": {"devices": {"plc": "line-3"}}}
```

Le rapport contient les habituels `problems`, `warnings` et `remapped`. Il ajoute une `conversion` avec `mapped` (chaque élément et ce qu'il est devenu) et `unmapped` (chaque élément et pourquoi non).

## Chaque élément garde sa place, et la plupart de la boîte à outils passe

| Élément CODESYS | Dans HotLoop |
|---|---|
| Rectangle, rectangle arrondi, ellipse avec texte et une variable (`Temperature: %2.1f C`) | un afficheur : le tag de la variable, le texte avant elle comme légende, le texte après comme unité, les décimales issues du format |
| La même chose avec du texte et sans variable | une étiquette |
| Voyant | un voyant, allumé par la variable et coloré d'après la propre couleur du voyant (rouge est un défaut, jaune un avertissement, bleu une information, toute autre un voyant de marche). `NOT x` lit le tag dans l'autre sens |
| Indicateur, potentiomètre | un afficheur de la variable. Un bouton qui réglait une valeur reçoit aussi une carte de consigne avec l'échelle du cadran comme limites |
| Interrupteur à bascule, bascule, bouton-poussoir | un voyant qui montre l'état et une carte bouton : marche et arrêt pour une bascule, la valeur unique pour une pression |
| Polygone, polyligne et formes sans texte et sans variable (les tuyaux, la cuve, les cadres) | l'image derrière les symboles, dessinée d'après leurs points et leurs couleurs |
| Groupe | ses membres, placés à partir du coin du groupe |
| La variable **Invisible** d'un élément (`bInvisible`), ou celle de son groupe | une règle `show` sur le symbole : il n'est dessiné que tant que la variable dit que l'élément serait visible (`NOT x` l'inverse) |
| La variable **Toggle color** d'un élément | une règle `colors` sur le symbole : tant que la variable est active, il est peint de la teinte la plus proche de la couleur d'alarme de l'élément (le rouge est `bad`, le jaune et l'orange `warn`, le bleu `info`, le vert `ok` ; un élément sans couleur d'alarme propre est `bad`, comme le cadre d'alarme par défaut de CODESYS est rouge) |

Chaque élément garde sa place au pixel près. La page est la carte des symboles, dessinée comme une seule image mise à l'échelle : l'écran garde donc sa forme à toute taille et sur un téléphone.

## Tout ce qui ne passe pas est listé dans l'import, une ligne chacun

Rien n'est abandonné en silence. L'import liste chacun de ces cas avec sa raison, pour que vous sachiez exactement quoi placer à la main :

* **Les éléments sans symbole HotLoop** sont listés avec leur raison, pour que vous placiez une carte HotLoop pour chacun. Cela couvre une trace, un tableau, un curseur, un élément image et le reste de la boîte à outils.
* **Une variable qui est une expression** (`Temp * 2`, `a AND b`, un élément de tableau). HotLoop affiche un tag : ajoutez donc un tag pour l'expression et pointez un affichage dessus.
* **Une variable d'invisibilité ou de couleur à bascule sur une forme dessinée dans l'image de fond** (un tuyau, une cuve, un cadre). L'image est une seule image : la forme reste dessinée et garde sa couleur. L'import le dit avec la variable.
* **Tout autre réglage piloté par une valeur de l'automate** est listé. Cela couvre une variable de couleur de remplissage, de cadre ou de texte, un mouvement, un clignotement et une liste de textes. Le symbole est dessiné tel qu'il était, et la règle est signalée quand sa variable est simple.
* **Une courbe de Bézier** est dessinée en segments droits entre ses points. Un élément pivoté garde sa place et est dessiné sans rotation.
* **La taille de la page**, que l'export ne contient pas. La page est aussi grande que l'élément le plus extérieur, plus une marge.
* **Un texte de plus de 40 caractères** est coupé, et les cadrans arrivent sous forme de nombres.

Les styles de texte, polices et couleurs du style CODESYS sont ceux de HotLoop : l'écran suit le thème de HotLoop.

## Comment il lit le fichier, pour qu'aucun écran ne s'importe comme complet quand il ne l'est pas

CODESYS documente que l'export natif existe et qu'il est en XML. Il ne documente pas ce que contient le fichier. Le lecteur suit ici ce qu'écrit l'IDE lui-même (CODESYS 3.5 SP22, Visualization 4.10). Chaque élément stocke ses réglages comme une liste de membres numérotés. Le numéro est le CRC-32 du chemin du membre dans la description de l'élément, comme `m_StaticPosition.iX`.

Les arbres d'éléments de l'IDE listent chaque chemin avec son id (`ITypeNode.CompletePath` et `CRCIdNumber`). Les ids de deux variables viennent de là : 2880254039 pour la variable d'invisibilité (`m_pStateVariables..State.bInvisible`), et 1999528970 pour la variable de couleur à bascule (`m_pColorVariables..ToggleColor`). Le premier est l'id où l'exemple Refrigerator de CODESYS stocke le `NOT Glob_Var.DoorOpen` de son groupe.

Le lecteur est vérifié contre des valeurs lues dans l'export propre de l'IDE. L'exemple Refrigerator de CODESYS, son Live_Visu, s'importe avec 23 éléments placés sur 27. Les 4 qu'il signale sont des polygones que la variable de porte masque par leur groupe : ils restent dans l'image de fond, chacun dit dans l'import avec sa raison. Un réglage qui porte une variable et n'est pas lu est signalé comme ci-dessus : un écran ne s'importe donc jamais comme complet quand il ne l'est pas.

## Vérifiez les affichages contre l'usine et placez les commandes là où les opérateurs les attendent

Ouvrez l'écran et vérifiez les affichages contre l'usine. Placez les cartes de consigne et de bouton là où vos opérateurs les attendent. Un écran construit à la main et un écran importé sont, à partir de là, la même chose : il s'exporte comme [fichier d'écran](/fr/iot/screen-file/) et se versionne à chaque enregistrement. Il passe à une autre installation de la même façon.

## Faites passer de la même façon un écran TwinCAT .TcVIS

Un fichier TwinCAT `.TcVIS` est la même visualisation dans le XML d'archive d'objets de l'IDE. Il a les mêmes types d'éléments et les mêmes ids de membres : il passe donc par le même convertisseur. Il est vérifié contre le vrai exemple TwinCAT PackML (Beckhoff-USA-Community/PackML_PLC_Example, MIT), avec ses trois écrans.

- Boutons : chaque affectation simple dans l'action d'entrée d'un bouton devient une carte bouton qui écrit cette valeur dans X, par exemple `X := 5`, `X := TRUE` et `X := E_PMLCommand.ePMLCommand_Start`. La légende arrive comme étiquette. Une entrée Toggle configurée devient la paire de boutons, marche et arrêt. Un code qui est plus qu'une affectation (une condition, un appel, de l'arithmétique) est signalé avec son texte.
- Énumérations : les membres OMAC PackML (`E_PMLCommand`, `E_PMLUnitMode`) sont connus. Leurs numéros viennent de la configuration PackML_HMI_Example de Beckhoff et de la déclaration `E_PMLUnitMode` des SPT-Libraries. Toute autre énumération va dans les `enums` de l'import (`{"E_Own.eOwn_Go": 7}`). Un membre sans numéro connu est écrit par son nom, et le rapport le dit.
- Expressions : la variable d'un voyant et une variable d'invisibilité peuvent comparer un tag à un nombre, TRUE, FALSE ou un membre d'énumération. Les opérateurs sont `=`, `<>`, `<`, `<=`, `>` et `>=`. Elles peuvent aussi utiliser NOT, AND et OR, avec des parenthèses. Elles deviennent une règle de symbole. Voir DASHBOARDS.md pour la règle `lit` d'un voyant et les règles `show` et `colors` d'un symbole, qui peuvent combiner des règles avec `all` et `any`. La comparaison de deux tags, l'arithmétique et les appels sont signalés avec la partie que la règle ne peut pas dire.
- Cadres : un cadre montre une autre visualisation, envoyez donc les autres fichiers du projet avec le premier. Dans l'API, c'est `codesysRelated`, et dans la boîte de dialogue vous choisissez plusieurs fichiers, le premier étant l'écran. La visualisation du cadre est placée dans le cadre, et chaque entrée qu'elle prend est liée à la variable que le cadre a reçue. Le `HMI` de V_Module devient ainsi `MAIN.VFFSDemo.Sealer.PackMLBaseModule_HMI`. Un cadre dont la visualisation ne figure pas parmi les fichiers est signalé avec son nom.

L'ensemble PackML (V_Main avec V_Module et V_MachineModule) place 60 éléments, et aucun ne reste sans correspondance.
