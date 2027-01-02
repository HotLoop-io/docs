---
title: "Passerelle Modbus TCP et Modbus vers MQTT"
description: "Passerelle Modbus TCP pour automates et compteurs : quatre ordres de mots, numérotation 40001, Modbus vers MQTT en une étape. Gratuit, sans clé de licence."
sidebar:
  label: "Modbus vers MQTT"
---

Votre compteur, variateur ou automate parle Modbus, et quelque chose en amont veut ces valeurs en MQTT. HotLoop est le chemin le plus court, et il continue de fonctionner quand le réseau tombe. Choisissez l'une des trois voies selon l'usage du boîtier.

| Voie | À utiliser quand |
|---|---|
| [Relay](/fr/relay/overview/) | Vous voulez un boîtier sans écran près de la machine qui interroge et transmet, sans base de données et sans écran. |
| [Gateway, Edge ou IoT](/fr/gateway/overview/) | Vous voulez des écrans, des alarmes et un historien à côté de l'interrogation, et un broker dans le même processus. |
| [Flow](/fr/flow/overview/) | Vous voulez le câbler vous-même, avec une transformation entre le registre et le topic. |

## Une passerelle Modbus vers MQTT pour la ligne que vous exploitez déjà

Faites passer Modbus vers MQTT en un seul saut et gardez les tags dans un espace de noms qui vous appartient. [Configurez une démo gratuite](https://hotloop.io/free-demo/).

## Passerelle Modbus TCP : choisissez l'ordre des mots imprimé dans votre manuel

Les constructeurs ne s'accordent pas sur le registre qui vient en premier dans un float32. HotLoop gère les quatre ordres de mots, ABCD, CDAB, BADC et DCBA, sous les noms qu'impriment les manuels des constructeurs. Définissez une valeur par défaut de l'appareil et remplacez-la par tag. Le résultat est le float que détient l'appareil, dès la première lecture.

[Essayez vos deux registres dans la démo de l'ordre des mots.](https://hotloop.io/integrations/modbus/#wo-title)

## Modbus vers MQTT en une seule étape

HotLoop lit les appareils Modbus TCP et RTU et les publie sur votre broker MQTT, en topics simples ou en Sparkplug B. Il sert les mêmes valeurs en OPC UA. Placez le Relay sans écran sur n'importe quel boîtier bon marché à côté de la machine. Les lectures sont mises en file sur disque quand la liaison montante tombe et rejouées quand elle revient. Vous gardez les données et vous perdez le code de colle.

[Suivez Modbus vers MQTT pas à pas.](https://hotloop.io/modbus-to-mqtt/)

## Une passerelle d'automates pour toute l'usine

Modbus, c'est le cheval de trait des données d'usine depuis 1979. HotLoop est une passerelle d'automate avec vingt et un pilotes natifs. Le même boîtier lit OPC UA, EtherNet/IP, S7comm, MTConnect et plus encore à côté de Modbus. Le pilote Modbus a été vérifié contre de vrais serveurs Modbus en TCP sur du bare metal, testé le 2026-11-17. Chaque pilote liste ce contre quoi il a été testé. Ajoutez l'historique et les alarmes dans HotLoop Gateway et un seul outil couvre le site.

[Découvrez HotLoop Gateway.](https://hotloop.io/gateway/)

## Publiez Modbus depuis un Relay avec un seul fichier d'appareil

Donnez au relay un broker sur lequel publier et un identifiant de groupe Sparkplug. Il lit un fichier d'appareil, et `protocol` et `address` font de l'appareil un appareil Modbus.

```json
{
  "devices": [
    {
      "id": "meter-01",
      "name": "Line meter",
      "protocol": "modbus",
      "address": "10.0.1.50:502",
      "enabled": true,
      "pollIntervalMs": 1000
    }
  ],
  "tags": [
    {
      "deviceId": "meter-01",
      "name": "Voltage",
      "address": "holding:100:float32:CDAB",
      "dataType": "float",
      "enabled": true
    }
  ]
}
```

Installez le relay avec [Helm ou Podman Quadlet](/fr/relay/install/) et pointez-le vers le broker. Chaque lecture part alors comme un nœud de périphérie Sparkplug B, avec naissances, numéros de séquence et morts conformes à la spécification.

## Écrivez l'adresse du registre comme votre manuel l'imprime

Les erreurs Modbus sont silencieuses. Un float sur deux registres avec le mauvais ordre de mots donne un nombre plausible qui n'est pas la vérité. Lisez ces quatre lignes avant de vous fier à un écran.

```
holding:100:float32:CDAB    a float across registers 100-101, word-swapped
holding:40:bit3             bit 3 of register 40
input:12:int16              a signed input register
coil:5                      a single coil
```

- **Ordre des mots.** Les quatre ordres, `ABCD`, `CDAB`, `BADC` et `DCBA`, sont pris en charge. Définissez une valeur par défaut de l'appareil avec `byteOrder` et remplacez-la par tag avec le quatrième champ.
- **Numérotation.** Les adresses sont brutes et comptées à partir de zéro. Si vos schémas utilisent une numérotation de type 40001, définissez `oneBased: true` et écrivez les numéros des schémas.
- **Blocs.** Les registres adjacents et quasi adjacents sont fusionnés en une seule requête, si bien que soixante tags se résument à une poignée de lectures.

La [page des protocoles](/fr/iot/protocols/#modbus-tcprtu) contient la référence complète et indique contre quoi le pilote a été testé.

## Gardez chaque lecture quand la liaison montante tombe

Le relay met les lectures en file dans un fichier sur disque. Quand le broker revient, la file se vide en commençant par la plus ancienne, avant que les lectures en direct ne partent. Chaque lecture rejouée est marquée `is_historical`, si bien que l'hôte en amont ne prend jamais une relecture pour la valeur courante du tag. La file contient jusqu'à 64 MiB par défaut. La livraison se fait au moins une fois, donc assurez-vous que ce qui la consomme accepte un doublon après un plantage en plein rejeu.

## Publiez depuis le broker du Gateway sans rien déployer de plus

HotLoop exécute un broker MQTT dans le même processus, actif par défaut, à l'écoute sur le port 1883. Ajoutez l'appareil Modbus au Gateway et publiez sur ce broker avec [la publication en périphérie](/fr/edge/edge-publish/). Une petite installation n'a rien de plus à déployer. Pour de nombreux sites ou un fan-out intensif, pointez-le vers Mosquitto, EMQX ou un autre broker dédié. [La page du broker intégré](/fr/iot/broker/) explique quand utiliser lequel.

## Remodelez la valeur avec Flow avant qu'elle n'atteigne le topic

Flow dispose de nœuds de lecture et d'écriture Modbus et de nœuds MQTT 5. Reliez une lecture Modbus à une sortie MQTT, avec un nœud Function ou Change entre les deux pour remodeler la valeur. Le [démarrage rapide](/fr/flow/quick-start/) met Flow en route.

## Continuez avec un espace de noms unifié, OPC UA et le Relay

- [Construisez un espace de noms unifié sur Sparkplug B](/fr/guides/unified-namespace/) avec le même relay.
- [OPC UA vers MQTT](/fr/guides/opc-ua-to-mqtt/), pour les appareils qui parlent OPC UA.
- [Installez le Relay](/fr/relay/install/).

## Les réponses aux questions que les acheteurs posent en premier

### Qu'est-ce qu'une passerelle Modbus TCP ?

Une passerelle Modbus TCP lit les registres des automates, variateurs et compteurs et transmet les valeurs à tout ce qui en a besoin. HotLoop le fait avec un pilote Modbus natif. Il sert les valeurs en OPC UA, MQTT et Sparkplug B.

### Comment faire passer Modbus vers MQTT ?

HotLoop interroge les appareils Modbus TCP et RTU et les publie sur un broker MQTT, en topics simples ou en Sparkplug B. Le Relay sans écran fait le même travail sur un boîtier bon marché à côté de la machine. Il met les lectures en file sur disque jusqu'au retour de la liaison montante.

### HotLoop est-il une passerelle d'automates pour plus que Modbus ?

Oui. HotLoop livre vingt et un pilotes natifs. Ils comprennent OPC UA, Modbus TCP et RTU, MQTT et Sparkplug B, EtherNet/IP, S7comm, MTConnect, BACnet/IP et SNMP. Chaque pilote liste ce contre quoi il a été testé.
