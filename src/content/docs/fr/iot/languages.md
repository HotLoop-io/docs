---
title: "Langues de l'interface web"
description: "L'interface web en anglais et treize autres langues, arabe de droite à gauche, au choix dans la barre du haut ou sur la carte de connexion."
---

Un opérateur qui lit l'écran dans sa propre langue commet moins d'erreurs au pupitre. L'interface web de HotLoop IoT, Edge et Gateway existe en anglais et en 13 autres langues. HotLoop for CODESYS fait tourner l'interface d'Edge : c'est donc aussi le cas. Les langues sont :

* L'espagnol (es), le français (fr), l'italien (it) et l'allemand (de).
* Le norvégien bokmål (nb), le bulgare (bg), le grec (el) et le coréen (ko).
* Le japonais (ja), le vietnamien (vi), l'hindi (hi) et le chinois simplifié (zh-Hans).
* L'arabe (ar), disposé de droite à gauche.

Choisissez-en une dans la liste des langues de la barre du haut, ou sur la carte de connexion. Le choix est conservé dans ce navigateur. Sans choix, la page prend la première des langues du navigateur que HotLoop propose, et l'anglais si aucune ne correspond. Une langue n'apparaît dans la liste que lorsque son fichier est complet.

La langue règle plus que les mots :

* Chaque mot de chaque écran.
* L'ordre et les marques des nombres, comme la virgule décimale en allemand, en français et en espagnol.
* Les dates et les heures, sur une horloge de 24 heures.
* Les formes du pluriel : l'arabe en a six.
* Le sens de la page.

Les noms de produits et de protocoles (HotLoop, Modbus, OPC UA, MQTT, Sparkplug, CODESYS, UniFi) restent tels qu'écrits. Les valeurs de l'usine sont affichées telles quelles : noms de tags, noms d'appareils, messages d'alarme saisis par quelqu'un et texte d'erreur renvoyé par le serveur.

## Chaque écran est complet dans chaque langue du sélecteur

* Chaque écran est dessiné à partir d'un message par phrase. Une langue n'est jamais une demi-page de ses propres mots et une demi-page d'anglais. Elle n'apparaît dans le sélecteur que lorsque chaque écran est complet.
* Les pluriels suivent les règles CLDR d'Unicode pour chaque langue. « 1 appareil », « 2 appareils » et les six formes de l'arabe se lisent comme un locuteur natif l'attend.
* Les nombres et les dates viennent du formatage propre du navigateur pour la langue choisie. Un lecteur allemand voit 1.234,5 et un lecteur américain voit 1,234.5.
* Changer de langue redessine tous les écrans d'un coup, sans rechargement, tandis que l'anglais se charge avec la page. Chaque autre langue n'est téléchargée que lorsque quelqu'un la choisit : une usine qui travaille dans une seule langue ne télécharge jamais les douze autres.
* La mise en page se retourne d'elle-même pour l'arabe. Marges, alignement et espacement basculent tous avec la langue.

Un test de navigateur de la suite complète le prouve sur la vraie page. Il ouvre HotLoop dans chaque langue à une largeur de bureau et de téléphone et parcourt chaque écran. Il vérifie ces points :

* Le sens est le bon.
* Rien ne défile latéralement.
* Aucun message ne s'affiche comme un texte de remplacement.
* Les nombres se lisent à la façon de la langue.
* Le choix survit à un rechargement.

## Le texte du serveur, la documentation et les valeurs du chart restent dans leurs propres mots

* Le texte envoyé par le serveur : les messages d'erreur de l'API, les messages de notification et d'alarme, et la CLI. L'interface les affiche tels qu'ils arrivent.
* La documentation, les noms du serveur OPC UA, le broker MQTT et les valeurs du chart Helm.
