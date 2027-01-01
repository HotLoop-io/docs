---
title: "Preuve : quatre lecteurs concordent"
description: "Comment la bibliothèque a été compilée, exécutée et relue par quatre lecteurs indépendants, et le seul point où deux d'entre eux diffèrent."
---

Cette page couvre l'essai de la 1.0.0. L'essai de la 1.1.0, avec horodatages et le `.package`, est dans les [notes de version 1.1.0](/fr/releases/transmitter-1-1-0/). La bibliothèque a depuis tourné sur matériel réel (2026-11-17).

## Elle compile proprement : 0 erreur, 0 avertissement

* Bibliothèque : compile avec 0 erreur et 0 avertissement dans le ScriptEngine de CODESYS 3.5.22.30 (SP22 Patch 3).
* L'application d'exemple compile contre la bibliothèque installée avec 0 erreur et 0 avertissement, prête à télécharger. Elle cible l'appareil CODESYS Control for Linux SL (4102, 0000 0005, 4.20.0.0).

## Elle se charge et s'exécute sur CODESYS Control for Linux SL 4.22.0.0

CODESYS Control for Linux SL 4.22.0.0 charge l'application comme projet de démarrage. Il rapporte `Application started` et `CODESYS Control ready`. Il fonctionne en mode démo, faute de licence runtime.

## Quatre lecteurs indépendants lisent chaque valeur directement sur le câble

L'application d'exemple a deux éditeurs. Le groupe d'écrivains 1 et l'écrivain de jeu de données 1 utilisent l'encodage Variant (1142 octets). Le groupe d'écrivains 2 et l'écrivain de jeu de données 2 utilisent l'encodage RawData (1144 octets). Dix-sept champs chacun : un de chaque type pris en charge par la bibliothèque, un tableau REAL de 250 éléments, un tableau INT de 4 éléments et deux compteurs.

Quatre lecteurs indépendants l'ont lu.

| Lecteur | Ce que c'est | Variant | RawData |
|---|---|---|---|
| Un décodeur écrit à partir de la spécification | écrit uniquement à partir d'OPC 10000-14 et 10000-6, qui lit aussi les mêmes variables sur le serveur OPC UA du runtime et les compare | chaque champ égal à celui de l'automate, aucun trou dans les numéros de séquence des NetworkMessage et DataSetMessage sur la capture | idem |
| Une pile OPC UA PubSub indépendante | un abonné avec des métadonnées de DataSet des 17 champs | les 15 valeurs vérifiées sont égales, y compris la chaîne, les deux tableaux et le TIME | les 11 scalaires numériques sont égaux. Cette pile ne lit ni les chaînes RawData de quelque longueur que ce soit, ni les tableaux RawData |
| L'abonné UADP de HotLoop core | le driver de HotLoop core 4.19.4 et de toutes les versions suivantes, exécuté contre un runtime actif avec la disposition RawData indiquée dans ses types de DataSet | 21 valeurs vérifiées égales, y compris la chaîne, le TIME et les éléments 0, 1, 124 et 249 du tableau REAL de 250 et les quatre du tableau INT, et les deux compteurs qui avancent entre deux lectures espacées de 3 secondes | les mêmes 21 valeurs et les mêmes deux compteurs. 62 key frames reçues, aucune refusée |
| Un second décodeur | le décodeur UADP de notre propre code récepteur, exécuté sur 222 datagrammes capturés avec la disposition des 17 champs | les 111 messages décodés, chaque valeur vérifiée correcte | les 111 messages décodés, chaque valeur vérifiée correcte, les tableaux avec leur longueur Int32 et leur remplissage |

## Les tableaux et chaînes RawData suivent le texte de la spécification

Cette bibliothèque écrit un nombre d'éléments Int32 avant chaque tableau RawData. Elle écrit une chaîne sous la forme d'une longueur Int32, de ses octets, puis d'un remplissage de zéros jusqu'à MaxStringLength. C'est ce que fait la pile de référence de l'OPC Foundation. Elle suit le texte de la spécification : OPC 10000-14 7.2.4.5.11 (« traité comme un type de données Structure », avec un remplissage « jusqu'à la taille maximale indiquée par ArrayDimensions ou MaxStringLength ») avec OPC 10000-6 5.2.5 (« les tableaux à une dimension sont encodés comme une séquence d'éléments précédée du nombre d'éléments encodé comme une valeur Int32 »).

L'abonné du cœur de HotLoop et le second décodeur lisent les tableaux RawData de cette façon, avec la longueur et le remplissage. Les deux décodent le RawData de cette bibliothèque.

Une différence avec la pile de référence : celle-ci lève une exception quand une chaîne dépasse MaxStringLength. Cette bibliothèque coupe la chaîne à une limite de caractère, parce qu'une tâche d'automate n'a nulle part où lever l'exception.

## Ce qu'il faut vérifier sur votre propre automate

* L'essai a eu lieu sur CODESYS Control for Linux SL 4.22.0.0 en x86-64. La bibliothèque est en Structured Text, et la gestion de l'ordre des octets pour une cible big endian est écrite. Vérifiez-la sur votre propre automate.
* Multicast : le bloc règle le TTL, le loopback et l'interface d'envoi pour un groupe multicast. Vérifiez le groupe sur votre propre réseau.
* Le bloc compte les échecs d'envoi et attend plus longtemps avant de réessayer quand le réseau disparaît ou qu'une adresse manque. Le programme continue son cycle.
* En mode démo, le runtime s'arrête à la fin de sa fenêtre de deux heures, comme CODESYS l'indique.
