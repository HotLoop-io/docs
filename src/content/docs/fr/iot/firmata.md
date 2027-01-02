---
title: "E/S Arduino"
description: "Branchez un Arduino, ses broches, ce sont des tags. Lisez un interrupteur, pilotez un relais, variez une LED, tournez un servo ou lisez l'I2C, par USB ou TCP."
---

Un Arduino sur un câble USB devient une partie de l'usine. Chargez le croquis StandardFirmata fourni avec l'IDE Arduino et ajoutez la carte à HotLoop : ses broches sont alors des tags. Lisez un interrupteur, pilotez un relais, variez une LED, tournez un servo ou lisez un capteur sur le bus I2C. Rien ne tourne sur l'hôte que HotLoop.

Il fonctionne avec l'Arduino Uno et toute autre carte qui exécute un firmware Firmata. Connectez-vous en série USB, ou par un socket TCP pour les cartes sur le réseau.

## Ajouter une carte en trois étapes

1. Mettez StandardFirmata sur la carte (Fichier, Exemples, Firmata, StandardFirmata).
2. Ajoutez un appareil avec le protocole `firmata`. L'adresse est l'une de celles-ci :

* Un port série, comme `/dev/ttyACM0` ou `serial:/dev/ttyUSB0`.
* `host:port`, pour une carte sur le réseau.

3. Toutes les options sont facultatives. Un jeu complet ressemble à `{"baudRate":57600,"samplingMs":19,"bootWaitMs":5000}`.

`bootWaitMs` est le temps d'attente pour une carte qui redémarre à l'ouverture de son port. StandardFirmata tourne à 57600, alors que les croquis plus récents utilisent 115200.

HotLoop demande à la carte ce qu'elle a et crée un tag en lecture seule pour :

* Chaque broche numérique (`D2`, `D3`, ... comme la carte les numérote).
* Chaque entrée analogique (`A0` à `A5` sur un Uno).

Les broches 0 et 1 sont la ligne série et sont laissées tranquilles.

## Les adresses de broches disent ce que fait chacune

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

## Une carte morte apparaît comme partie dès l'interrogation suivante

Une entrée numérique ne rapporte que lorsqu'elle change : une broche calme et une carte morte se ressemblent donc. HotLoop demande à la carte sa version de protocole à chaque interrogation. La carte répond toujours : une carte disparue apparaît donc comme partie dès l'interrogation suivante. HotLoop remarque une carte qui redémarre d'elle-même, parce qu'elle annonce son firmware sans qu'on le lui demande. Il reconfigure alors chaque broche.

Chaque écriture passe par Safe writes comme toute autre, et une broche que vous n'avez pas armée n'est jamais pilotée.
