---
title: "Convertir CODESYS WebVisu en HTML5"
description: "Convertissez CODESYS WebVisu en HTML5 dans HotLoop : exportez la visualisation depuis l'IDE et importez-la en écran Glass sur les mêmes variables d'automate."
sidebar:
  label: "WebVisu vers HotLoop"
---

Vos opérateurs ont déjà un écran CODESYS. Voici comment convertir CODESYS WebVisu en HTML5 : l'écran tourne dans HotLoop, dans n'importe quel navigateur et hors du runtime, sur les mêmes variables d'automate.

## Avant de commencer

HotLoop doit lire l'automate. [HotLoop for CODESYS](/fr/codesys/overview/) le fait par le serveur OPC UA du runtime lui-même, sans rien installer dans CODESYS. L'automate publie les variables avec une Symbol Configuration dans l'IDE, et l'écran les lit par les noms que le programmeur leur a donnés.

## 1. Exporter depuis l'IDE

Sélectionnez la visualisation dans l'arborescence du projet et utilisez **Projet, Exporter**, qui écrit un fichier `.export`. N'utilisez pas **Exporter PLCopenXML**, qui ne contient aucune visualisation, et HotLoop vous le dit si vous le choisissez. Un fichier `.TcVIS` de TwinCAT passe par le même convertisseur.

## 2. Lire le fichier

Sur l'écran Glass, choisissez **Importer**, sélectionnez le fichier `.export` et appuyez sur **Lire le fichier**. Avant que rien ne soit enregistré, il vous indique :

- la visualisation trouvée, et laquelle choisir si le fichier en contient plusieurs,
- chaque tag que l'écran lit et que cette installation n'a pas,
- **à vérifier** : chaque élément qu'il n'a pas pu placer à l'écran, avec la raison.

## 3. Associer les variables

Les variables arrivent sous la forme `plc/<GVL>.<variable>`. Associez l'appareil `plc` à l'appareil HotLoop sur lequel se trouve l'automate et tous les tags suivent d'un coup, ou associez-les un par un.

## 4. Importer

Rien n'est enregistré tant que rien ne gêne. Un bouton ou une consigne sur un tag non marqué comme inscriptible est refusé, comme dans une construction, si bien que l'écran n'a jamais de commande que la porte d'écriture refuserait.

## Ce que vous obtenez

Les affichages, libellés, voyants, interrupteurs, boutons, jauges, ainsi que les tuyaux et les cuves derrière eux passent, chaque élément à sa place au pixel et l'écran dessiné comme une seule image mise à l'échelle, de sorte qu'il garde sa forme sur un panneau mural comme sur un téléphone. Les variables Invisible et Toggle color deviennent des règles sur les symboles. [Import d'écrans CODESYS](/fr/iot/codesys-screen-import/) donne le tableau complet et la liste de ce qui ne passe pas, dit en une ligne chacun à l'import et jamais écarté en silence.

## Ensuite

Ouvrez l'écran, comparez les affichages à l'usine et placez les cartes de consigne et de bouton là où vos opérateurs les attendent. À partir de là, un écran importé et un écran fait à la main sont identiques : il s'exporte comme [fichier d'écran](/fr/iot/screen-file/), garde des versions à chaque enregistrement et passe à une autre installation de la même façon.
