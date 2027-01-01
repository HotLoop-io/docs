---
title: "Convertir CODESYS WebVisu en HTML5"
description: "Convertissez CODESYS WebVisu en HTML5 dans HotLoop : exportez la visualisation de l'IDE, importez-la en écran Glass sur les mêmes variables d'automate."
sidebar:
  label: "WebVisu vers HotLoop"
---

Vos opérateurs ont déjà un écran CODESYS. Convertissez CODESYS WebVisu en HTML5 et faites tourner cet écran dans HotLoop, hors du runtime, sur les mêmes variables d'automate. Il s'ouvre dans n'importe quel navigateur.

## Avant de commencer : laissez HotLoop lire l'automate

[HotLoop for CODESYS](/fr/codesys/overview/) lit l'automate par le serveur OPC UA du runtime lui-même, sans rien installer dans CODESYS. L'automate publie les variables avec une Symbol Configuration dans l'IDE. L'écran les lit sous les noms que le programmeur leur a donnés.

## 1. Exporter depuis l'IDE

Sélectionnez la visualisation dans l'arborescence du projet et utilisez **Project, Export**, qui écrit un fichier `.export`. **Export PLCopenXML** ne contient aucune visualisation, et HotLoop vous le dit si vous choisissez celui-là. Un fichier `.TcVIS` de TwinCAT passe par le même convertisseur.

## 2. Lisez le fichier et voyez ce qui arrive avant d'enregistrer quoi que ce soit

Sur l'écran Glass, choisissez **Importer**, sélectionnez le fichier `.export` et appuyez sur **Lire le fichier**. Avant que rien ne soit enregistré, il vous indique :

- la visualisation trouvée, et laquelle choisir si le fichier en contient plusieurs,
- chaque tag que l'écran lit et dont cette installation a encore besoin,
- **À regarder de près** : chaque élément qu'il a laissé hors de l'écran, avec la raison.

## 3. Associez les variables de l'automate à vos tags en une seule opération

Associez l'appareil `plc` à l'appareil HotLoop sur lequel se trouve votre automate et tous les tags suivent. Vous pouvez aussi les associer un par un. Les variables arrivent sous la forme `plc/<GVL>.<variable>`.

## 4. Importez quand plus rien ne bloque

Rien n'est enregistré tant que quelque chose bloque. Un bouton ou une consigne sur un tag non marqué comme inscriptible est refusé, comme lors d'une compilation. L'écran n'a jamais de commande que la porte d'écriture refuserait.

## Ce que vous obtenez : tout l'écran, à sa place au pixel près

Les affichages, libellés, voyants, interrupteurs, boutons, jauges, ainsi que les tuyaux et cuves derrière eux arrivent. Chaque élément reste à sa place au pixel près, et l'écran est dessiné comme une seule image mise à l'échelle. Il garde sa forme sur un panneau mural comme sur un téléphone. Les variables d'invisibilité et de changement de couleur deviennent des règles sur les symboles. [L'import d'écrans CODESYS](/fr/iot/codesys-screen-import/) donne le tableau complet et la liste de ce qui ne passe pas. L'import le dit en une ligne pour chacun et n'en écarte jamais un en silence.

## Ouvrez ensuite l'écran et faites-le vôtre

Ouvrez l'écran. Comparez les affichages avec l'usine, puis placez les cartes de consigne et de bouton là où vos opérateurs les attendent. À partir de là, un écran importé et un écran construit à la main sont identiques. Chacun s'exporte en [fichier d'écran](/fr/iot/screen-file/) et garde une version à chaque enregistrement. Chacun passe à une autre installation de la même façon.
