---
title: "Passerelle OPC UA vers MQTT en Sparkplug B"
description: "Transformez un serveur OPC UA en MQTT Sparkplug B et resservez-le en OPC UA, via une passerelle qui s'abonne sans interroger. Gratuit, sans clé de licence."
sidebar:
  label: "OPC UA vers MQTT"
---

Votre machine fait tourner un serveur OPC UA, et le reste de l'usine veut ces valeurs en MQTT. HotLoop s'abonne au serveur, republie chaque valeur en Sparkplug B et la resert en OPC UA.

Vingt pilotes natifs réunissent OPC UA, Modbus et Sparkplug B dans un seul espace de noms qui vous appartient. C'est gratuit, sans clé de licence. [Configurez une démo gratuite](https://hotloop.io/free-demo/) sur votre propre serveur OPC UA.

## Gardez OPC UA PubSub dans le même flux que le reste de l'usine

OPC UA PubSub rejoint le même flux que tous les autres pilotes, si bien qu'un seul espace de noms porte toute l'usine. [Configurez une démo gratuite](https://hotloop.io/free-demo/).

## Pointez le Relay vers le serveur et lisez votre premier nœud

Nommez le serveur et les identifiants de nœud dans un seul fichier d'appareil, et le Relay les lit.

```json
{
  "devices": [
    {
      "id": "press-01",
      "name": "Press 1",
      "protocol": "opcua",
      "address": "opc.tcp://press-01.local:4840",
      "enabled": true,
      "pollIntervalMs": 1000
    }
  ],
  "tags": [
    {
      "deviceId": "press-01",
      "name": "Zone1_Temp",
      "address": "ns=2;s=Zone1.Temp",
      "dataType": "float",
      "enabled": true
    }
  ]
}
```

[Installez le Relay](/fr/relay/install/) avec Helm ou Podman Quadlet et nommez votre broker et votre groupe. Les tags apparaissent alors comme un nœud de périphérie Sparkplug B.

## Laissez le serveur pousser chaque changement au lieu d'interroger à chaque scrutation

Le pilote OPC UA demande au serveur d'envoyer une valeur quand elle change. Le serveur fixe une cadence qu'il peut tenir, si bien qu'aucun cycle ne répète la même question.

Un serveur qui refuse un abonnement reçoit des lectures groupées, et l'appareil continue de tourner. Si un abonnement ne livre rien, le pilote lit jusqu'à ce que l'appareil se reconnecte. Une première publication perdue ne laisse jamais une consigne en lecture mauvaise.

## Connectez-vous à un serveur sécurisé avec un nom d'utilisateur et un mot de passe

Le pilote a tourné contre Ignition 8.3.9 dans les deux sens, avec un nom d'utilisateur et un mot de passe sur un canal sécurisé. Le certificat et le magasin de confiance d'un serveur sécurisé résident dans le volume de données du relay et survivent au déplacement du pod. [La page des protocoles](/fr/iot/protocols/#opc-ua) liste tout le reste contre quoi il a tourné.

## Resservez les valeurs à votre SCADA en OPC UA

HotLoop Edge et le Gateway font tourner leur propre [serveur OPC UA](/fr/edge/opc-ua-server/). Un SCADA lit ce qu'ils collectent, même auprès d'appareils qui n'ont jamais parlé OPC UA. Utilisez le Gateway comme unique point d'accès OPC UA d'une ligne entière.

## Continuez avec Modbus, un espace de noms unifié et le store-and-forward

- [Modbus vers MQTT](/fr/guides/modbus-to-mqtt/), pour les appareils qui parlent Modbus.
- [Un espace de noms unifié sur Sparkplug B](/fr/guides/unified-namespace/).
- [Publication en périphérie et store-and-forward](/fr/edge/edge-publish/).
