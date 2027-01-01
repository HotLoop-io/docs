---
title: "Veille chaude avec un bail"
description: "Deux installations de Flow se partagent un travail : un bail dans PostgreSQL et une barrière sur chaque écriture vers un équipement, donc une seule écrit."
---

Deux installations de Flow peuvent se partager le travail d'une seule. L'une est l'écrivain : elle est la seule à envoyer quoi que ce soit aux équipements. L'autre est la veille. Elle exécute les mêmes flux, lit, s'abonne et garde son contexte chaud, mais retient toute écriture vers les équipements jusqu'à ce qu'elle prenne la place de l'écrivain. Si l'écrivain meurt, se bloque ou perd sa liaison, la veille reprend la main en à peu près la durée d'un bail. Celle qui était l'écrivain ne peut plus écrire tant qu'elle n'a pas regagné le bail.

C'est pour le cas où un redémarrage n'est pas assez rapide et où un second écrivain est pire qu'une courte attente. Si un redémarrage est assez rapide, une seule installation et une replanification Kubernetes sont plus simples, et c'est ce que fait le chart par défaut.

## Fonctionnement

Le bail est une ligne dans un PostgreSQL que les deux installations peuvent joindre. L'écrivain le renouvelle toutes les quelques secondes. La veille le réclame au même rythme et ne l'obtient qu'une fois qu'il a expiré. À chaque changement de titulaire, le numéro de barrière de la ligne augmente, et Flow le signale.

Chaque écriture vers un équipement pose la même question juste avant d'envoyer : est-ce que je détiens le bail, avec plus de durée restante que ce qu'une écriture demande ? Sinon, l'écriture est refusée avec une erreur comptabilisée qui atteint le nœud Catch du flux. Rien n'est envoyé, pas même une connexion. Cette vérification, faite au moment de chaque écriture, empêche deux installations d'écrire en même temps :

- Le titulaire compte son bail à partir du moment où il l'a demandé, pas du moment où la réponse est revenue, si bien qu'il ne se croit jamais plus de temps que la base de données.
- Le titulaire cesse d'écrire quand il lui reste moins de bail que ce qu'une écriture demande (`writeMargin`), et cela avant l'expiration du bail. La veille ne peut prendre le bail qu'après son expiration. Il y a donc un intervalle, jamais de chevauchement.
- Un titulaire gelé puis dégelé, ou coupé puis reconnecté, trouve son bail disparu et refuse ses écritures. Il demande ensuite le bail comme n'importe qui.
- L'horloge de la base de données décide quand le bail se termine, si bien que deux machines dont les horloges divergent s'accordent quand même sur qui le détient.

Les écritures qui posent cette question sont celles qui peuvent commander un équipement : `modbus write`, `s7 write`, `opcua write` et `ethernetip write`, en direct ou via les Safe writes de HotLoop, ainsi que les nœuds `hotloop script` et `hotloop recipe`. Dans un diagramme FlowLab, ce sont l'écriture série, une commande d'instrument qui écrit (en plus de l'interrupteur d'écriture propre à cet instrument) et l'écriture HotLoop. L'envoi d'un message à un broker MQTT, à une base de données ou une notification ne passe pas par la barrière. Ce n'est pas une commande vers un équipement, et sa répétition est sans danger là où une consigne répétée peut compter. Un test de flux remplace le monde extérieur et n'est jamais retenu.

## Ce que cela coûte et ce que cela ne vous donne pas

- **Le temps de reprise** est à peu près la durée du bail. Avec les valeurs par défaut (bail de 15 secondes, renouvelé toutes les 5 secondes, marge de 5 secondes), une veille a repris la main 14,7 secondes après l'arrêt brutal de l'écrivain. Avec un bail de 6 secondes, 5,7 secondes. Un écrivain qui s'arrête proprement rend le bail, et la veille a repris la main en 0,35 seconde.
- **Une écriture plus longue que `writeMargin`** peut survivre au bail. Gardez les délais d'expiration de protocole des nœuds qui écrivent en dessous. Une écriture déjà en vol quand un processus est gelé a déjà passé sa vérification et peut encore arriver.
- **Au moins une fois.** Un automate qui a accepté une écriture dont l'accusé s'est perdu voit le nouvel écrivain la renvoyer. C'est sans risque pour une consigne, pas pour une impulsion ou un incrément : écrivez des consignes, pas des deltas.
- **Les files restent locales.** Les fils durables et le contexte sont sur le disque de chaque installation. Ce qui était en file chez un écrivain mort n'est pas chez la veille.
- **La base de données est une dépendance.** Un écrivain qui ne peut pas l'atteindre ne peut pas renouveler, donc il cesse d'écrire quand son bail devient trop court. Placez le bail sur une base de données au moins aussi disponible que l'équipement qu'elle protège.

## Mise en place

Installez Flow deux fois, en deux releases Helm ou deux unités Quadlet, chacune avec son propre volume. Pointez les deux vers le même bail. Donnez à la seconde le même fichier de flux qu'à la première et gardez-le à jour avec un envoi vers les stations ([Envoi vers les stations d'un tenant](/fr/flow/stations/)). Flow ne copie pas les flux entre les deux.

| Réglage | Environnement | De quoi il s'agit |
|---|---|---|
| `failover.urlFile` | `HOTLOOP_FLOW_FAILOVER_URL_FILE` | Un fichier contenant l'URL PostgreSQL de la base de données du bail. La définir active le failover. |
| `failover.name` | `HOTLOOP_FLOW_FAILOVER_NAME` | Le bail. Le même sur les deux. Par défaut `flow`. |
| `failover.holder` | `HOTLOOP_FLOW_FAILOVER_HOLDER` | Le nom propre de cette installation. Il doit différer entre les deux et vaut par défaut le nom d'hôte. |
| `failover.ttl` | `HOTLOOP_FLOW_FAILOVER_TTL` | La durée d'une attribution, donc à peu près le délai de bascule. Par défaut `15s`. |
| `failover.renewEvery` | `HOTLOOP_FLOW_FAILOVER_RENEW_EVERY` | La fréquence à laquelle le titulaire redemande. Par défaut un tiers du ttl. |
| `failover.writeMargin` | `HOTLOOP_FLOW_FAILOVER_WRITE_MARGIN` | La durée de bail qu'il doit rester à une écriture. Par défaut `5s`. |

Flow refuse de démarrer quand les réglages feraient passer le titulaire sous sa marge entre deux renouvellements, comme avec une marge aussi longue que le ttl.

Dans le chart, ce sont `failover.urlSecret`, `failover.name`, `failover.ttl`, `failover.renewEvery` et `failover.writeMargin`. Le premier est un Secret dont la clé contient l'URL, monté comme fichier et jamais placé dans le ConfigMap. Avec Quadlet, ce sont les variables d'environnement ci-dessus, et l'URL est un secret Podman monté comme fichier :

```ini
Environment=HOTLOOP_FLOW_FAILOVER_URL_FILE=/run/secrets/flow-lease-url
Environment=HOTLOOP_FLOW_FAILOVER_NAME=line3
Secret=hotloop-flow-lease-url,type=mount,target=flow-lease-url
```

## Le voir

- `GET /failover` (et l'outil MCP `get_failover`) indique si cette installation est `active`, `standby` ou `lost`. Il dit aussi qui détient le bail, le numéro de barrière qu'il détient, et combien d'écritures il a retenues, selon ce qui écrivait. Il demande `status.read` et n'existe que lorsque le failover est en place.
- L'éditeur affiche une bannière sur une veille et sur un titulaire qui a perdu son bail.
- Le point de terminaison des métriques comporte `hotloop_flow_failover_active`, `hotloop_flow_failover_epoch`, `hotloop_flow_failover_takeovers_total` et `hotloop_flow_failover_refused_total{op}`.
- Les deux installations consignent quand elles prennent le bail et quand on le leur retire.

## Ce contre quoi il a tourné

La preuve a tourné sur deux vrais processus Flow, face à un vrai PostgreSQL et à un serveur Modbus TCP qui journalise chaque écriture, chaque installation écrivant une valeur étiquetée toutes les 200 ms. Avec l'écrivain arrêté en plein flux, la veille a repris la main après un bail, et aucune écriture de la veille n'est venue avant la dernière écriture de l'écrivain ni après elle (0 et 0). Avec l'écrivain gelé plus longtemps que le bail puis dégelé, il n'a plus écrit. Avec l'écrivain arrêté proprement, la veille a repris la main en 0,35 seconde. Un test pour chaque voie d'écriture ci-dessus montre que l'écriture d'une veille ou d'un titulaire périmé est refusée avant que rien ne soit envoyé. Il montre aussi que la même écriture part quand la barrière est ouverte.

