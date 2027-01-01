---
title: "État durable, chiffres à l'appui"
description: "Un contexte qui survit à un redémarrage et des liaisons durables qui n'écrivent sur le disque que si la cible ne répond plus, avec les mesures."
---

Un historien arrêté pendant une heure ne devrait pas vous coûter une heure de mesures, tant que la panne tient dans le quota de disque (256 MiB par défaut : environ une heure à 100 mesures par seconde pour une mesure de 120 octets, mesuré sur 2.13.1). Un compteur dans un flux ne devrait pas repartir de zéro parce que le pod a changé de nœud. Les deux reposent sur un fichier SQLite placé sur le volume. Cette page explique ce qu'il contient, ce qu'il garantit, ce qu'il ne garantit pas et ce qu'il coûte à une carte flash.

Un seul fichier, `state.db`, dans le répertoire de données. Le contexte persistant et les files des fils durables le partagent, parce que deux stockages feraient deux choses à dimensionner, à sauvegarder et à garder synchronisées.

## Un contexte qui survit à un redémarrage

Le contexte de flux, global et de nœud est chargé depuis le fichier à la première utilisation d'une portée, puis vit en mémoire. Les lectures ne touchent jamais le disque, et `CompareAndSwap`, `Increment` et `Update` sont le même code qu'avant, atomique sous le même verrou. Après un redémarrage, vous retrouvez votre compteur et il repart de là. Un `CompareAndSwap` sur une valeur revenue du disque fonctionne toujours, y compris l'entier stocké par un nœud function.

Ce que vous cédez : les écritures ont un temps de retard. Une valeur modifiée attend `store.context.flushInterval` (30 secondes), puis tout ce qui a changé dans cette fenêtre part dans le fichier en une seule transaction. Dix mille incréments d'un compteur dans une fenêtre font une seule ligne écrite. Une valeur remise à ce qu'elle valait déjà ne produit aucune écriture, ce qui protège la carte SD sous un flux qui stocke la même température chaque seconde. Un arrêt propre écrit tout d'abord. Un `kill -9` ou une coupure de courant perd au plus l'intervalle. Réglez-le sur `0s` et chaque changement est écrit avant le retour de l'appel, au prix d'une carte plus sollicitée.

Seul ce qui survit à JSON survit à un redémarrage : nombres, chaînes, booléens, dates et heures, tampons d'octets, listes et objets. Si vous mettez une fonction ou un socket dans le contexte, le `set` échoue en nommant la clé et n'en stocke jamais la moitié. Le contexte d'un nœud disparaît avec le nœud, et celui d'un flux avec son onglet. Les deux partent au déploiement, dans le même nettoyage que celui de Node-RED.

## Liaisons durables

Marquez un fil comme durable sur le nœud d'où il part. La clé est `ew_durable`, une liste des ids des nœuds vers lesquels va ce fil. Le fichier de flux continue de se charger et de s'enregistrer octet pour octet, car les autres outils ignorent la clé :

```json
{
  "id": "count", "type": "function", "z": "line3", "x": 290, "y": 100,
  "ew_durable": ["influx"],
  "wires": [["influx", "reply"]]
}
```

Chaque liaison de `count` vers `influx` est maintenant durable. La liaison vers `reply` reste une liaison ordinaire.

Ce que fait une liaison durable :

- **N'écrit rien tant que la cible suit le rythme.** Les messages passent de la mémoire directement à la boîte de la cible, comme sur un fil ordinaire, et la base d'état n'est pas touchée. Une conception qui écrivait tout d'abord a atteint des centaines de gigaoctets par jour sur une carte flash pour couvrir une panne qui arrive quelques heures par an : c'est donc la règle.
- **Déborde sur disque quand elle ne suit plus.** Le fil se met à déborder dès que le gestionnaire de la cible renvoie une erreur, que sa boîte est pleine ou qu'elle ne tourne pas. À partir de là, chaque message est validé dans le fichier avant le retour du `Send` du nœud émetteur. Une fois l'émetteur passé à la suite, un `kill -9` ne peut plus emporter le message. Les messages déjà en route vers la cible sont détournés vers le disque, dans l'ordre, derrière celui qui a échoué. Dans l'exemple ci-dessus, `reply` vient en second dans le câblage. Tant que le fil déborde, un HTTP 200 signifie que la mesure est sur le disque.
- **Se vide dans l'ordre, par lots là où la cible les accepte.** Une pompe remet à la cible les messages les plus anciens du disque et attend qu'elle les prenne. Aucun message n'en double un autre. Une cible qui écrit dans une base de données peut prendre jusqu'à 256 messages d'un coup, en une seule écriture, et `influxdb out` le fait. Avec l'historien qui répond à une écriture en 8 ms, un arriéré se vidait à environ 110 mesures par seconde en envoyant les messages un par un, et une usine qui en envoie 100 par seconde n'y gagnait presque rien. Avec quelques centaines de mesures par écriture, il se vide à la vitesse que permettent les écritures. Toute autre cible reçoit toujours un message à la fois. Si un lot n'est pas pris, les messages qui précèdent le premier échec sont marqués comme traités. Celui-là est retenté seul avec la reprise décrite plus bas, et le reste repart en lot. Quand la file est vide, le fil revient en mémoire et cesse d'écrire.
- **Retente ce que la cible rate.** Le même message repart après 250 ms, puis 500 ms, en doublant jusqu'à 5 secondes, aussi longtemps qu'il le faut. Les nœuds Catch du flux sont prévenus du premier échec, pas de chaque nouvelle tentative. Une cible arrêtée, remplacée par un déploiement ou qui n'a pas réussi à démarrer est attendue, pas ignorée.
- **Survit à un redémarrage.** Tout ce qui reste sur le disque au retour du processus est livré en premier.
- **Respecte un quota de disque.** `store.durable.maxBytes` (256 MiB) couvre l'ensemble des fils durables, en comptant le corps de chaque message plus 64 octets. Quand il est plein, le nœud vers lequel va le fil tranche selon la politique de débordement qu'il a déjà. `block` attend jusqu'à `blockTimeout` qu'une place se libère, puis renvoie une erreur, et `drop-newest` refuse le message qui arrive. `drop-oldest` évince le plus ancien message qui n'est pas en cours de livraison, et `error` lève l'erreur vers un nœud Catch. Chaque cas est compté et annoncé comme un événement d'abandon. Une exception : un message déjà accepté en mémoire que le fil doit ensuite déplacer sur le disque entre même au-delà du quota, car le refuser reviendrait à abandonner un message plus ancien pour garder des plus récents. Le dépassement est au plus ce que contient la cible, c'est-à-dire sa boîte plus le message que sa goroutine a pris sans l'avoir encore commencé. Le quota peut donc afficher quelques messages de trop un instant. Le fichier est un peu plus gros que le quota, à cause de la surcharge de pages de SQLite et du journal d'écriture anticipée. Un test le remplit, le vide et le remplit encore six fois pour prouver qu'il ne grossit pas indéfiniment.
- **Affiche sa profondeur.** `hotloop_flow_durable_wire_depth{wire="..."}` donne les messages en attente, avec `_bytes`, `_delivered_total`, `_retries_total` et `_dropped_total` à côté, et `hotloop_flow_durable_bytes` face à `hotloop_flow_durable_max_bytes` donne le quota.
- **Ne redémarre pas le nœud.** Marquer une liaison comme durable sur un flux en cours d'exécution est un changement de câblage, comme déplacer une liaison.

Une liaison qui cesse d'être durable, ou qui est supprimée, voit sa file purgée, comptée comme abandonnée et annoncée. Ces messages n'ont nulle part où aller, et les garder remplirait le quota avec une file que personne ne voit.

### Ce qu'elle promet, et ce qu'elle ne promet pas

**Tant que le fil est sain, il existe une fenêtre de perte.** Ce qui est en mémoire, c'est la boîte de la cible et l'appel en cours, et un `kill -9` ou une coupure de courant l'emporte. C'est le prix de n'écrire rien. Avec une boîte de 1024 et une cible rapide, ce sont les messages d'une interrogation environ. Dès que le fil déborde, c'est-à-dire quand la cible est en panne et que les données sont menacées, il n'y a plus de fenêtre de perte. Le test avec kill -9 plus bas est fait en pleine panne pour cette raison, avec la file sur disque. Les tests ne tuent pas le runtime quand le fil est sain et compte, parce que la réponse est « quelques-uns sont perdus » et que c'est la conception.

**La livraison est au moins une fois.** La cible a pris un message quand son gestionnaire revient sans erreur. Le fil le marque ensuite comme traité sur disque. Un `kill -9` entre les deux signifie que le message repart après le redémarrage. Le nombre dépend de `store.durable.ackFlush`. Les marques sont écrites ensemble : avec la valeur par défaut de `100ms`, ce sont les messages terminés dans les 100 dernières ms. Avec `0s`, chaque marque est écrite avant l'envoi du message suivant, donc c'est au plus celui en vol, ou le lot en vol, jusqu'à 256 messages, pour une cible qui prend des lots.

Cela ressemble à une faille, alors voici ce qui la referme pour la cible visée. Un message qui traverse un fil durable reçoit `msg._queuedAt`, l'heure à laquelle il est entré dans le fil. `influxdb out`, sans horodatage configuré, écrit le point à cette heure. Une répétition est la même série à la même heure : InfluxDB y voit un écrasement, donc le nombre de lignes ne bouge pas. Cela règle aussi l'autre problème du stockage puis renvoi. Sans cela, chaque mesure retenue pendant une panne est horodatée au retour d'InfluxDB, et une heure d'historique atterrit en une minute. Une cible qui horodate à l'arrivée, comme un `now()` dans une insertion Postgres, stockerait une répétition deux fois. Elle placerait aussi l'heure rejouée au mauvais endroit. Utilisez `msg._queuedAt`.

**« Pris » vaut ce que vaut le nœud.** `influxdb out` fait son écriture dans le gestionnaire, donc pris signifie écrit. Un nœud qui passe le travail à une autre goroutine et revient a promis moins. Le fil ne peut pas être plus durable que ce à quoi il est relié.

**Certaines propriétés ne font pas le voyage.** Un descripteur vivant ne peut pas traverser un redémarrage ni recevoir de réponse après coup. Aussi `msg.req` et `msg.res` (ceux du nœud HTTP In) et tout ce qui ne se sérialise pas sont retirés des messages sur un fil durable. La première fois que cela arrive sur un fil, c'est journalisé avec le nom de la propriété. Le payload est toujours conservé. S'il ne peut pas être stocké, le message est refusé avec une erreur qui nomme le chemin.

**Un mauvais message peut bloquer un fil.** Une cible qui échoue toujours sur le même message le reçoit toujours, avec la pause de 5 secondes entre les essais, et les messages derrière attendent. Le compteur de reprises et la profondeur permettent de le voir. C'est le bon choix pour un historien en panne, mais le mauvais par défaut pour un message mal formé : on peut donc fixer une limite à un fil. Définissez `"ew_durable_attempts": {"influx": 20}` sur le nœud d'où il part, ou utilisez la boîte de dialogue du fil dans l'éditeur. Quand la cible a refusé un message autant de fois depuis la file, il part dans le flux comme une erreur du nœud qui l'a refusé, avec le message joint. Un nœud Catch peut le mettre de côté, et le fil avance. Sans la clé, rien ne change. Il n'y a toujours pas de file de rebut : un nœud Catch est l'endroit où vous la construisez, et `hotloop_flow_durable_wire_given_up_total` compte ce qui y est allé.

## Réglages

```yaml
store:
  path: ""              # empty is state.db in data.dir
  synchronous: normal   # normal | full
  context:
    persist: true
    flushInterval: 30s  # 0s writes every change at once
  durable:
    maxBytes: 268435456
    ackFlush: 100ms     # 0s marks each message before the next is sent
```

Environnement : `HOTLOOP_FLOW_STORE_PATH`, `HOTLOOP_FLOW_STORE_SYNCHRONOUS`, `HOTLOOP_FLOW_CONTEXT_PERSIST`, `HOTLOOP_FLOW_CONTEXT_FLUSH_INTERVAL`, `HOTLOOP_FLOW_DURABLE_MAX_BYTES`, `HOTLOOP_FLOW_DURABLE_ACK_FLUSH`. Le chart reprend les mêmes noms sous `store:` dans `values.yaml`.

`synchronous: normal` fait tourner le fichier en mode d'écriture anticipée sans fsync à chaque validation. Une validation survit à l'arrêt brutal du processus, ce qui est le test `kill -9` ci-dessous. Elle ne survit pas à une coupure de courant sur tous les systèmes de fichiers. `full` y survit, et `full` est celui qui use la carte.

## La preuve

Mesuré avec un vrai InfluxDB 2.9.1 sous Podman. Rien n'est simulé.

Un producteur envoie à un flux dans flow.json une mesure numérotée vingt fois par seconde. Le flux la compte dans le contexte de flux et l'envoie par un fil durable vers `influxdb out`. La mesure ne porte pas d'horodatage, donc un message livré deux fois ferait deux lignes. Un petit relais entre le flux et InfluxDB consigne chaque écriture qu'InfluxDB a acceptée. InfluxDB traite un point écrit deux fois à la même heure comme un seul point, si bien que les lignes seules ne peuvent pas révéler une répétition.

| Heure | Ce qui s'est passé |
|---|---|
| 00:13:53 | Le flux démarre, 20 mesures par seconde. |
| 00:14:53 | `podman kill` sur InfluxDB. Il reste arrêté dix minutes. La liaison déverse sur disque. |
| 00:19:54 | Cinq minutes plus tard, profondeur de file 5,989 sur disque. `kill -9` sur le runtime. |
| 00:19:59 | Le runtime redémarre, InfluxDB toujours arrêté. Il trouve 5,992 messages sur disque et continue d'en prendre de nouveaux. |
| 00:24:59 | InfluxDB démarre. Profondeur de file 11,989. |
| 00:25:25 | Vidage en cours, profondeur de file 5,987. `kill -9` sur le runtime encore, en pleine file. |
| 00:25:30 | Le runtime redémarre avec 5,948 sur disque. |
| 00:25:53 | Arriéré vidé. Quatre-vingt-dix secondes de plus d'entrée régulière, puis un décompte. |

```
deliveries      15987 writes InfluxDB answered 204 to
delivered twice 5 [7829, 7830, 7831, 7832, 7833]
sent            16185
accepted (200)  15982
failed          203
rows stored     15982
distinct seqs   15982
missing         0 []
doubled         0 []
unacked stored  0 []
```

Toutes les mesures auxquelles le flux a répondu 200 sont dans InfluxDB, une fois chacune. **Aucune ne manque, aucune n'est en double.** Les 203 qui ont échoué étaient des requêtes arrivées alors que le runtime était arrêté, c'est-à-dire le producteur qui reçoit un refus. Aucune n'a été stockée.

Cinq messages ont été remis deux fois à InfluxDB. Ce sont ceux que le second arrêt a surpris entre le moment où InfluxDB les a pris et celui où la marque « traité » est arrivée sur le disque, dans la fenêtre de `ackFlush`. Chacun portait le même `_queuedAt`, donc la seconde écriture a écrasé la première et le nombre de lignes n'a pas bougé. Voilà à quoi ressemble [au moins une fois](#ce-quelle-promet-et-ce-quelle-ne-promet-pas) quand tout se passe bien. C'est aussi ce qu'une cible qui horodate à l'arrivée aurait stocké en double.

Ce que cela ne couvre pas : un `kill -9` pendant que la liaison est saine. Les mesures en mémoire à ce moment sont perdues, par conception, et nous ne les avons pas comptées.

## Ce qu'elle écrit sur disque

`write_bytes` de `/proc/<pid>/io` est ce que le noyau a été prié d'envoyer au stockage pour le processus, écritures annulées déduites. C'est le chiffre qui compte pour une carte flash. Chaque ligne représente 300 secondes d'un scénario, après 30 secondes de stabilisation, avec disk-writes.sh. Le flux est le flux de preuve avec InfluxDB derrière, donc la charge est réelle.

```bash
BIN=./hotloop-flow SECS=300 bash docs/durable/disk-writes.sh
```

| Scénario | Débit | Vidage du contexte | Écrit par heure | Par jour |
|---|---|---|---|---|
| Repos, une liaison durable dans le flux | aucun | 5 s | 0 octet | 0 |
| Liaison durable saine, charge constante | 20 msg/s | 30 s | 1.7 MiB | 0.04 GB |
| Liaison durable saine, charge constante | 50 msg/s | 30 s | 1.2 MiB | 0.03 GB |
| Idem, contexte vidé toutes les 5 s | 20 msg/s | 5 s | 5.1 MiB | 0.12 GB |
| Idem, contexte vidé toutes les 5 s | 50 msg/s | 5 s | 4.2 MiB | 0.10 GB |
| Contexte seul, liaison ordinaire | 20 msg/s | 30 s | 1.2 MiB | 0.03 GB |
| Liaison qui déverse, InfluxDB arrêté | 20 msg/s | 5 s | 728 MiB | 17 GB |
| Liaison qui déverse, `synchronous: full` | 20 msg/s | 5 s | 1,011 MiB | 24 GB |

Lisez-le en trois parties.

**Au repos, rien n'est écrit.** Zéro octet en cinq minutes.

**Un fil sain n'écrit rien de lui-même.** Les lignes saines sont le contexte persistant, un compteur incrémenté à chaque message, et rien d'autre. La ligne « contexte seul » avec un fil ordinaire reste dans le bruit par rapport à elles. L'intervalle d'écriture du contexte était de cinq secondes jusqu'à ce tableau. À vingt messages par seconde, cela faisait 5,1 MiB par heure, 0,12 Go par jour, et trente secondes le ramènent à 1,7 MiB, d'où la valeur par défaut de trente. Un kill -9 perd alors jusqu'à trente secondes de contexte.

**Un fil qui déborde coûte cher, et seulement tant qu'il déborde.** Chaque message est sa propre validation, environ 10 Ko d'écritures chacun, parce que l'émetteur attend le disque. Dix minutes de panne à vingt par seconde font environ 120 MiB, une panne d'une journée entière environ 17 Go. C'est le prix du « sur disque avant que l'émetteur passe à la suite », payé seulement tant que l'historien est arrêté. La validation groupée partage une transaction entre émetteurs concurrents, mais un émetteur fait une validation.

Un dernier chiffre, parce qu'il m'a pris au dépourvu. À 100 messages par seconde, ce banc n'a pas maintenu le fil en bonne santé. La cible a cessé de suivre, et le fil a débordé et continué de déborder pendant toute l'exécution, 3548 MiB par heure. Nous n'avons pas cherché si le relais ou InfluxDB était le maillon lent. C'est la conception qui fonctionne comme écrit. « Saturé » compte comme ne pas suivre, donc une cible plus lente que son entrée met un fil durable sur le disque. À 50 messages par seconde, il est resté sain.

La conception précédente écrivait chaque message sur le disque d'abord. Sur le premier schéma (pages de 4 KiB, une table et un index), cela a mesuré 632 MiB par heure à 20 messages par seconde, même avec InfluxDB en bonne santé. Cela a mesuré 1163 MiB avec chaque marque « traité » écrite aussitôt. C'est de là que vient « le disque seulement pendant une panne ».

### Sur du matériel réel

Ces chiffres ont été mesurés sur une machine x86 sous WSL2, et le stockage durable a depuis tourné sur du matériel réel (2026-11-17). Les octets écrits dépendent du code et de la taille de page, donc les chiffres ci-dessus restent valables. Le comportement d'une carte avec eux (amplification d'écriture, usure) est une autre question. Il en va de même pour la mémoire, le temps de démarrage et les messages par seconde soutenus, et ces chiffres restent étiquetés avec l'endroit où ils ont été mesurés.
