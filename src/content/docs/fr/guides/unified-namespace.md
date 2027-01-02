---
title: "Logiciel d'espace de noms unifié Sparkplug B"
description: "Construisez un espace de noms unifié sur MQTT Sparkplug B : les Relays publient depuis les machines, un broker sert de hub et le Gateway est l'hôte primaire."
sidebar:
  label: "Espace de noms unifié"
---

Un espace de noms unifié est un lieu unique, généralement un broker MQTT, où chaque machine publie ses données sous un nom cohérent. Tout ce qui a besoin d'une valeur la lit là et ne va jamais jusqu'à l'appareil. HotLoop vous fournit chaque rôle avec des pièces qui existent déjà.

| Rôle | Composant HotLoop | Ce qu'il fait |
|---|---|---|
| Nœud de périphérie | [Relay](/fr/relay/overview/) | Interroge les machines et les publie en Sparkplug B, avec une file sur disque pour les coupures. |
| Hub | [Le broker intégré](/fr/iot/broker/), ou le vôtre | Porte l'espace de noms. |
| Hôte primaire | [Gateway](/fr/gateway/overview/) | Suit les naissances et les morts, garde l'historique, déclenche les alarmes et écrit les lectures dans votre base de données. |

## Un logiciel d'espace de noms unifié, alimenté par 21 pilotes natifs

Cessez de laisser vos données dans des flux séparés : HotLoop les écrit dans un seul espace de noms qui vous appartient. [Configurez une démo gratuite](https://hotloop.io/free-demo/).

## Hôte primaire MQTT Sparkplug B, fidèle à la spécification

HotLoop fait ce que demande la spécification et que la plupart des intégrations ignorent. Il publie une naissance STATE retenue avec un testament correspondant, si bien que les nœuds de périphérie voient l'hôte tomber sans délai d'attente. Il suit la séquence de chaque nœud et demande à un nœud de s'annoncer à nouveau quand il saute un numéro ou quand l'hôte se reconnecte. Il associe chaque mort à la bonne naissance, de sorte qu'un certificat de mort périmé ne fait jamais tomber la session en cours.

[Configurez une démo gratuite et connectez votre premier nœud.](https://hotloop.io/free-demo/)

## Un logiciel d'espace de noms unifié avec des pièces livrées dès aujourd'hui

Les données de chaque machine arrivent au même endroit, avec un nom et un état. HotLoop vous fournit chaque pièce. Les Relays publient depuis la machine et un broker MQTT sert de hub. Le Gateway fait office d'hôte primaire Sparkplug et garde l'historique et les alarmes. Lancez le broker intégré, ou pointez tout vers Mosquitto, EMQX ou n'importe quel autre broker. Installez avec Helm ou Podman Quadlet.

[Construisez votre espace de noms unifié, pas à pas.](https://hotloop.io/unified-namespace/)

## Étape 1 : choisissez le broker qui convient à votre usine

Une usine avec une poignée de relays n'a besoin que du broker intégré, actif par défaut sur le port 1883. Des hôtes Sparkplug indépendants, un fan-out très élevé, un pontage entre sites ou du clustering appellent Mosquitto, EMQX ou un autre broker dédié. Pointez le Gateway et les relays vers lui. [La page du broker](/fr/iot/broker/) trace la frontière.

## Étape 2 : placez un Relay sur chaque machine et nommez l'espace de noms

[Installez le relay](/fr/relay/install/), renseignez `edgePublish.broker`, un `edgePublish.group` pour l'usine et un `edgePublish.node` stable par machine. Les noms de groupe et de nœud deviennent la première partie de chaque topic. Choisissez-les comme vous voulez que l'espace de noms se lise.

Chaque relay interroge avec les pilotes du Gateway lui-même, dont OPC UA, Modbus, EtherNet/IP, S7comm, MTConnect et HTTP. Il transmet chaque valeur comme un nœud de périphérie Sparkplug B. Les fichiers d'appareil se trouvent dans [Modbus vers MQTT](/fr/guides/modbus-to-mqtt/) et [OPC UA vers MQTT](/fr/guides/opc-ua-to-mqtt/).

## Étape 3 : faites du Gateway l'hôte primaire et lisez l'espace de noms

Ajoutez le broker comme appareil MQTT et lisez l'espace de noms avec des adresses `spb:`.

```
spb:Plant|press-line-3||Node/Uptime       a node-level metric
spb:Plant|press-line-3|press-01|Zone1_Temp   a device metric
```

Sa naissance `STATE` retenue porte un testament correspondant, si bien que les nœuds de périphérie voient l'hôte tomber sans délai d'attente. Il suit le numéro de séquence glissant de chaque nœud et demande un rebirth quand l'un d'eux manque. [La page des protocoles](/fr/iot/protocols/#mqtt-et-sparkplug-b) donne les détails.

## Gardez l'espace de noms complet quand le réseau tombe

Un relay met les lectures en file sur disque. Quand le broker revient, il les rejoue dans l'ordre, chacune marquée `is_historical`, si bien que l'espace de noms comble le trou. La file contient jusqu'à 64 MiB par défaut.

## Ajoutez la machine suivante depuis le Gateway, sans vous déplacer jusqu'au boîtier

Un fichier d'appareil poussé depuis le Gateway s'applique à chaud sur un relay, sans redémarrage. Ajouter un appareil est une modification faite au Gateway, pas un déplacement jusqu'au boîtier. [La gestion du parc](/fr/gateway/fleet/) explique comment enregistrer des relays et pousser des fichiers.

## Les réponses aux questions que les acheteurs posent en premier

### Qu'est-ce que MQTT Sparkplug B ?

Sparkplug B donne une structure aux topics et aux charges utiles MQTT. Les naissances annoncent ce qu'un nœud possède et les morts annoncent qu'il a disparu. Les numéros de séquence permettent à un hôte de remarquer un trou et de demander un rebirth. HotLoop implémente les deux côtés.

### HotLoop fonctionne-t-il comme hôte primaire Sparkplug B ?

Oui. HotLoop fonctionne comme une application hôte primaire complète. Il publie une naissance STATE retenue avec un testament correspondant et suit la séquence de chaque nœud. Il demande aussi des rebirths et associe chaque mort à la bonne naissance.

### HotLoop est-il un logiciel d'espace de noms unifié ?

Oui. Le Relay est le nœud de périphérie Sparkplug B et un broker MQTT est le hub. Le Gateway est l'hôte primaire qui garde l'historique et les alarmes.
