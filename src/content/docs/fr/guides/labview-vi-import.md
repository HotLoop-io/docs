---
title: "Alternatives à LabVIEW : importez vos VI"
description: "Alternatives à LabVIEW qui lisent vos VI : importez le VI, lancez le banc sur le diagramme, ouvrez la face avant sur mobile. HotLoop FlowLab est gratuit."
sidebar:
  label: "Import de VI LabVIEW"
---

Vous avez des programmes LabVIEW, et FlowLab fait tourner le même genre de banc d'essai. Importez un VI et FlowLab l'ouvre et liste ce qu'il contient et ce qui demande encore votre main. Vous partez du câblage même du VI, jamais d'une page blanche.

## Faites le travail de LabVIEW sur une usine qui vous appartient

Vous voulez le travail de LabVIEW sur l'atelier. HotLoop est compatible avec LabVIEW et fait le même travail. Il connecte la machine, garde l'historique et place un écran dans le navigateur. [Configurez une démo gratuite](https://hotloop.io/free-demo/).

## Des alternatives à LabVIEW qui pensent en flux de données

Dans un diagramme FlowLab, chaque nœud s'exécute une fois, quand chaque entrée câblée a une valeur. Deux nœuds sans fil entre eux s'exécutent en même temps. C'est ainsi que pense un banc : lire un appareil, l'analyser, vérifier qu'il est stable, l'afficher, le consigner.

Les boucles while et for transportent une valeur d'un passage au suivant. Une erreur circule sur un fil à part. Une barre d'exécution vous donne l'exécution en surbrillance, des sondes, des points d'arrêt et le pas à pas. FlowLab compte 37 types de nœuds qui lui sont propres.

[Ouvrez FlowLab dans la documentation.](/fr/flow/flowlab/)

## Apportez vos VI LabVIEW et gardez leur câblage

Importez un .vi et FlowLab l'ouvre comme un onglet de diagramme avec les fils propres du VI. Vous obtenez les constantes avec leurs valeurs et chaque borne de la face avant comme commande ou indicateur. Les appels d'autres VI arrivent par leur nom, et les boucles et structures case arrivent avec leur corps.

Les 425 VI de l'éditeur d'icônes de NI, sous licence MIT, sont passés par le lecteur. Le nombre de fils correspondait à celui du lecteur de référence indépendant sur chacun. Une primitive arrive comme un nœud nommé, câblé là où elle était. Remplacez-la par le nœud FlowLab qui fait le même travail et le diagramme s'exécute. La boîte de dialogue d'import liste ce qui est arrivé avant que rien ne soit ajouté.

[Importez un VI LabVIEW, pas à pas.](/fr/guides/labview-vi-import/)

## Importez un VI depuis l'éditeur Flow ou l'API d'administration

Dans l'éditeur Flow, choisissez **Importer** et sélectionnez le fichier `.vi`. La boîte de dialogue liste chaque écart, et rien n'est ajouté tant que vous n'appuyez pas sur **Importer**. Lire un VI n'enregistre ni ne déploie rien.

Via l'API d'administration, appelez `POST /flows/import-vi` avec le nom du fichier et le VI en base64. Un agent appelle l'outil `import_vi`.

## Voyez exactement ce qui arrive

- La description du VI et la version de LabVIEW qui l'a enregistré.
- Les noms de la face avant, dans l'ordre où le fichier les conserve.
- Le diagramme, sous forme d'onglet de diagramme FlowLab avec les fils propres du VI.
- Les constantes avec leurs valeurs lues par type, et chaque borne de la face avant comme commande ou indicateur.
- Les appels d'autres VI par leur nom, les boucles et les structures case, et le diagramme de chaque structure comme onglet à part.
- Les étiquettes libres et les commentaires du diagramme.

Le résultat arrive sous forme de flux. Un commentaire sur le premier dit tout cela, si bien qu'un VI importé ne passe jamais pour un diagramme que vous avez dessiné.

## Ce que vous terminez à la main

LabVIEW numérote ses primitives, et la table de ce que fait chaque numéro reste à l'intérieur de LabVIEW. Une primitive arrive comme un nœud LabVIEW nommé, câblé là où elle était. Remplacez-la par le nœud FlowLab qui fait le même travail et le diagramme s'exécute. La liste d'erreurs nomme chacune d'elles.

FlowLab ne devine jamais à sa place. Une supposition donne des chiffres qui paraissent justes et ne le sont pas, la pire réponse sur un banc d'essai.

À chaque fois, la boîte de dialogue liste ce que le lecteur laisse de côté :

- les réglages à l'intérieur des nœuds,
- les valeurs par défaut, plages et formats des commandes de la face avant,
- la disposition de la face avant,
- le contenu des VI qu'il appelle.

Chaque VI appelé est son propre fichier, importez-le donc aussi.

## Preuve : le lecteur a traité plus de 425 VI réels

Le lecteur a traité les 425 VI de l'éditeur d'icônes de NI sous licence MIT, enregistrés par LabVIEW. Sur chacun, son nombre de fils est égal au nombre de signaux que trouve le lecteur indépendant pylabview dans le même fichier. Aucun fil ne manque de source ou de propriétaire, et aucun VI n'est refusé. [FlowLab](/fr/flow/flowlab/) détaille le reste du modèle de diagramme. Le [démarrage rapide de Flow](/fr/flow/quick-start/) vous donne un runtime où importer.

## Les réponses aux questions que les ingénieurs d'essais posent en premier

### Quelles sont les meilleures alternatives à LabVIEW pour un banc d'essai ?

HotLoop FlowLab garde vos VI et dessine le flux de données dans un navigateur. Il importe un .vi, tourne sous Linux et écrit un journal TDMS que vous ouvrez avec les outils mêmes de NI.

### FlowLab peut-il ouvrir un VI LabVIEW ?

Oui. Choisissez le .vi dans la boîte de dialogue Importer de l'éditeur Flow. FlowLab lit les noms de la face avant et le diagramme. Cela couvre les constantes, les bornes, les appels d'autres VI, les boucles, les structures case et les fils entre eux. Il liste ce qui est arrivé avant que rien ne soit ajouté.

### Existe-t-il une alternative gratuite à LabVIEW pour Linux ?

Oui. FlowLab fonctionne sous Linux et s'ouvre dans un navigateur. L'usage domestique de HotLoop est gratuit, tout comme celui des écoles, des organisations à but non lucratif et des administrations. L'usage en entreprise passe par EmberNET, où il est gratuit aussi.
