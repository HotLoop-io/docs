---
title: "E/S Arduino"
description: "Branchez un Arduino, ses broches, ce sont des tags. Lisez un interrupteur, pilotez un relais, variez une LED, tournez un servo ou lisez l'I2C, par USB ou TCP."
---

Un Arduino sur un câble USB fait partie de l'usine. Chargez le sketch StandardFirmata fourni avec l'IDE Arduino. Ajoutez la carte à HotLoop, et ses broches sont des tags. Lisez un interrupteur, pilotez un relais, variez une LED, tournez un servo ou lisez un capteur sur le bus I2C. Rien ne tourne sur l'hôte à part HotLoop.

Il fonctionne avec l'Arduino Uno et toute autre carte qui exécute un firmware Firmata. Connectez-vous en série USB, ou par un socket TCP pour les cartes sur le réseau.

## Ajouter une carte

1. Mettez StandardFirmata sur la carte (Fichier, Exemples, Firmata, StandardFirmata).
2. Ajoutez un appareil avec le protocole `firmata`. L'adresse est le port série, comme `/dev/ttyACM0` ou `serial:/dev/ttyUSB0`. Pour une carte sur le réseau, utilisez `host:port`.
3. Les options, toutes facultatives : `{"baudRate":57600,"samplingMs":19,"bootWaitMs":5000}`. 57600 est la vitesse de StandardFirmata. Les sketches plus récents utilisent 115200. `bootWaitMs` est le délai d'attente pour une carte qui redémarre à l'ouverture de son port.

HotLoop demande à la carte ce qu'elle possède. Il crée un tag en lecture seule pour chaque broche numérique (`D2`, `D3`, ... selon la numérotation de la carte). Il en crée aussi un pour chaque entrée analogique (`A0` à `A5` sur un Uno). Les broches 0 et 1 forment la ligne série et sont laissées de côté.

## Broches

| Adresse | Ce que c'est |
|---|---|
| `D13` | une broche numérique : une entrée jusqu'à ce qu'une personne l'autorise en écriture et écrive, puis une sortie |
| `D2:in`, `D2:pullup` | une entrée, avec la résistance de pull-up activée sur demande |
| `D13:out` | une sortie dès le départ, qui garde sa valeur après une reconnexion |
| `D9:pwm` | une sortie PWM, de 0 à la valeur maximale de la broche (255 sur un Uno) |
| `D10:servo` | un servo, de 0 à 180 degrés |
| `A0` | une entrée analogique, la lecture brute (0 à 1023 sur un Uno) ; l'échelle du tag la convertit en volts ou en degrés |
| `I2C:0x48:0x00:2` | 2 octets du registre 0 du périphérique I2C à l'adresse 0x48, en un seul nombre |

Les écritures I2C envoient le registre et la valeur sur ce nombre d'octets. Autorisez `I2C:0x40:0x01:1` en écriture et écrivez 126 pour mettre le registre 1 à 0x7E. Omettez le registre (`I2C:0x48::2`) pour un périphérique qui n'en a pas. Un périphérique qui ne répond pas donne une qualité mauvaise avec l'adresse dans la raison, jamais un chiffre périmé.

## Toujours franc

Une entrée numérique ne signale que lorsqu'elle change, si bien qu'une broche calme et une carte morte se ressemblent. HotLoop demande à la carte sa version de protocole à chaque interrogation. La carte répond toujours, donc une carte disparue apparaît comme absente en une seule interrogation. Une carte qui redémarre seule est repérée (elle annonce son firmware sans qu'on le lui demande) et HotLoop reconfigure toutes les broches.

Toute écriture passe par Safe writes comme les autres, et une broche que vous n'avez pas autorisée n'est jamais pilotée.
