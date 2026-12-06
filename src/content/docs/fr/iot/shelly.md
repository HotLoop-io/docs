---
title: "Appareils Shelly"
description: "Ajoutez un Shelly de n'importe quelle génération par son adresse. Chaque interrupteur, lumière, volet, entrée, compteur et capteur devient un tag, sans cloud."
---

Branchez un Shelly, donnez son adresse à HotLoop, et chaque interrupteur, lumière, volet, entrée, compteur d'énergie et capteur qu'il possède apparaît comme un tag, sans broker et sans cloud entre les deux. Actionnez un relais au mur et HotLoop le sait à la même seconde.

Toutes les générations fonctionnent : les appareils Gen2, Gen3 et Gen4 parlent la connexion native de HotLoop (un appel HTTP et un websocket en direct), et les Gen1 d'origine (le Shelly 1, 1PM, 2.5, Plug S, Dimmer et le reste de la première gamme) sont lus par leur propre interface HTTP.

## En ajouter un

1. Ajoutez un appareil avec le protocole `shelly` et le nom d'hôte ou l'adresse IP du Shelly.
2. Si vous avez défini un identifiant dessus, mettez `{"password":"..."}` dans les options de l'appareil. L'utilisateur est `admin`. Un appareil Gen2 ou plus récent répond avec son propre accès digest et un Gen1 avec Basic.
3. Les tags s'ajoutent d'eux-mêmes à la prochaine interrogation. Rien n'est autorisé en écriture tant qu'une personne ne l'autorise pas.

## Ce que vous obtenez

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

Un champ que l'appareil n'envoie pas ne devient pas un tag, donc un Shelly sans compteur d'énergie n'a pas de tags de puissance.

Les compteurs d'énergie d'un appareil Gen1 (qui comptent en watts-minute) sont donnés en Wh comme tous les autres.

## Commande

Autorisez un tag en écriture et HotLoop envoie la commande par Safe writes comme toute autre écriture : l'`output` d'un interrupteur ou d'un relais, l'`output` et la `brightness` d'une lumière, la `current_pos` d'un volet, la consigne d'un thermostat. Une valeur que l'appareil refuserait (une luminosité de 140) est refusée avant de partir.

## À la seconde où ça arrive

Un Shelly Gen2 ou plus récent garde un websocket ouvert vers HotLoop. Un changement dans n'importe quel composant arrive au tag aussitôt, un appui sur un bouton ("input:0 double push") est dans le journal d'activité sous l'appareil, et tant que le websocket est actif l'interrogation régulière ne coûte rien au Shelly. Si le websocket tombe, HotLoop lit l'appareil en HTTP jusqu'à son retour, si bien qu'un tag n'est jamais périmé pour une raison que personne n'a vue.
