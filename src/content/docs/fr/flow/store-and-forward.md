---
title: "Store and forward : gardez chaque mesure"
description: "Marquez une liaison comme durable : les messages vont sur disque, dans l'ordre, quand le nœud derrière ne répond plus. Ils survivent à un kill -9."
---

Un historien lent ou arrêté n'a jamais à vous coûter une mesure. Marquez une liaison comme durable. Tant que le nœud à l'autre bout suit, c'est une liaison ordinaire et elle n'écrit rien sur disque. Dès que ce nœud cesse d'accepter des messages, la liaison déverse dans le même fichier SQLite avant que l'émetteur ne continue. Une pompe les livre ensuite du plus ancien au plus récent jusqu'à ce que la cible accepte chacun. Une cible qui écrit en base en une seule fois (InfluxDB le fait) reçoit des lots de 256 au plus. Les autres reçoivent un message à la fois. Ainsi, quand l'historien tombe, les mesures s'accumulent sur disque au lieu de bloquer le flux ou d'être abandonnées. Elles entrent, dans l'ordre, à son retour. Une liaison durable saine n'écrit rien, donc un `kill -9` perd ce qui était en mémoire, environ une lecture d'interrogation. C'est le prix d'une liaison qui laisse votre disque tranquille tant que la cible est là.

```json
{ "id": "count", "type": "function", "ew_durable": ["influx"], "wires": [["influx", "reply"]] }
```

Inutile d'écrire la clé à la main : double-cliquez sur la liaison dans l'éditeur et cochez *Durable*.

Une liaison durable survit à un redémarrage, garde l'ordre, respecte un quota de disque et expose sa profondeur sous `hotloop_flow_durable_wire_depth`. Le quota est de 256 MiB par défaut. La politique de débordement du nœud à l'autre bout décide ce qui cède quand le disque est plein. La livraison est au moins une fois. La garantie exacte, et comment `influxdb out` reste correct malgré tout, sont dans [docs/durable](/fr/flow/durable-state/).

La preuve est `docs/durable/store-and-forward.sh`. Il lance un vrai InfluxDB 2.9.1 sous Podman à vingt mesures par seconde. Il arrête InfluxDB dix minutes puis le relance. Flow lui-même a été tué par `kill -9` une fois en pleine panne et une fois en plein vidage. Résultat : 15,982 mesures acceptées et 15,982 lignes stockées, aucune manquante, aucune en double. Une liaison durable saine n'écrit rien d'elle-même. Avec le contexte vidé toutes les trente secondes, tout le processus a écrit 1.7 MiB par heure à vingt messages par seconde. Cela fait 0.04 GB par jour. Les tableaux et les commandes sont dans [docs/durable](/fr/flow/durable-state/).

## Passez au message suivant quand la cible en refuse un pour de bon

Par défaut, une liaison retente un message en échec, et la pause grandit jusqu'à cinq secondes. Rien derrière ce message n'avance, ce qui est exactement juste pour un historien en panne. Une mesure mal formée que l'historien n'acceptera jamais exige une issue, et Flow en a une. Elle démarre quand vous donnez à la liaison un nombre fixe de tentatives.

```json
{ "id": "count", "type": "function", "ew_durable": ["influx"], "ew_durable_attempts": { "influx": 20 }, "wires": [["influx", "reply"]] }
```

Donnez à la liaison un nombre fixe de tentatives, dans la boîte de dialogue de la liaison de l'éditeur ou comme ci-dessus. Quand la cible refuse un message ce nombre de fois, la liaison lève une erreur depuis ce nœud vers le flux. Le message y est joint comme pour toute erreur de nœud, et la liaison passe au suivant. Un nœud Catch de ce flux reçoit l'erreur. Il peut mettre le message de côté, alerter ou l'écrire ailleurs, donc branchez-en un. Sans Catch, l'erreur s'affiche dans la barre latérale de débogage et le message est perdu. Un Catch voit le même message deux fois : au premier refus, en mémoire, puis quand la liaison abandonne. Le compte est par message et tenu en mémoire, donc un redémarrage le remet à zéro. `hotloop_flow_durable_wire_given_up_total` compte les messages abandonnés, à côté de la profondeur. Une limite qui n'est pas un entier de 1 ou plus est signalée, et la liaison continue de réessayer.
