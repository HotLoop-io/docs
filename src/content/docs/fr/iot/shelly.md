---
title: "Appareils Shelly"
description: "Ajoutez un Shelly de n'importe quelle génération par son adresse. Chaque interrupteur, lumière, volet, entrée, compteur et capteur devient un tag, sans cloud."
---

Branchez un Shelly et donnez son adresse à HotLoop. Chaque interrupteur, lumière, volet, entrée, compteur de puissance et capteur qu'il possède apparaît en tag. Il n'y a ni broker ni cloud entre les deux : actionnez un relais au mur et HotLoop le voit au même instant.

Toutes les générations fonctionnent. Les appareils Gen2, Gen3 et Gen4 parlent la connexion native de HotLoop, un appel HTTP et un websocket en direct. Les appareils Gen1 d'origine se lisent par leur propre interface HTTP : cela couvre les Shelly 1, 1PM, 2.5, Plug S, Dimmer et le reste de la première gamme.

## Ajouter un Shelly en trois étapes

1. Ajoutez un appareil avec le protocole `shelly` et le nom d'hôte ou l'adresse IP du Shelly.
2. Si vous y avez défini un identifiant, mettez `{"password":"..."}` dans les options de l'appareil. L'utilisateur est `admin`. Un appareil Gen2 ou plus récent répond par sa propre authentification digest, et un appareil Gen1 par Basic.
3. Les tags s'ajoutent d'eux-mêmes à l'interrogation suivante. Rien n'est armé pour l'écriture tant qu'une personne ne l'a pas fait.

## Chaque composant devient les tags que vous attendez

| Composant | Tags |
|---|---|
| Interrupteur (Gen2+) | `switch:0.output`, `.apower`, `.voltage`, `.current`, `.freq`, `.pf`, `.aenergy.total`, `.temperature.tC` |
| Relais (Gen1) | `relay:0.output`, `.overpower` |
| Compteur d'énergie | `meter:0.power`, `.total` (Gen1), `pm1:0.apower` et `em:0.total_act_power` (Gen2+), `emeter:0.power` pour un EM ou 3EM Gen1 |
| Lumière et variateur | `light:0.output`, `.brightness` |
| Volet ou store | `cover:0.current_pos` (Gen2+), `roller:0.current_pos` (Gen1) |
| Entrée | `input:0.state`, et `event_cnt` sur Gen1 |
| Capteurs | `temperature`, `humidity`, `illuminance`, `smoke`, `flood`, niveau de batterie |
| L'appareil | `sys.uptime`, `wifi.rssi` |

Un champ que l'appareil n'envoie pas ne devient pas un tag. Ainsi, un Shelly sans compteur d'énergie n'a pas de tags de puissance.

Les compteurs d'énergie d'un appareil Gen1, qui comptent en Watt-minutes, sont donnés en Wh comme tous les autres.

## Armez un tag et HotLoop envoie la commande par Safe writes

Armez un tag pour l'écriture et HotLoop envoie la commande par Safe writes, comme toute autre écriture. Cela couvre l'`output` d'un interrupteur ou d'un relais, et l'`output` et la `brightness` d'une lumière, ainsi que le `current_pos` d'un volet et la cible d'un thermostat. Écrire une valeur que l'appareil refuserait, comme une luminosité de 140, est refusé avant de partir.

## Un changement atteint le tag à l'instant où il se produit

Un Shelly Gen2 ou plus récent garde un websocket ouvert vers HotLoop. Un changement dans n'importe quel composant arrive au tag aussitôt. Un appui sur un bouton ("input:0 double push") est dans le journal d'activité sous l'appareil. Tant que le websocket est actif, l'interrogation régulière ne coûte rien au Shelly. Si le websocket tombe, HotLoop lit l'appareil en HTTP jusqu'à son retour. Ainsi un tag n'est jamais périmé pour une raison que personne n'a vue.
