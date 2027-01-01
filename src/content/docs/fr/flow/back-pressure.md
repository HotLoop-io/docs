---
title: "Plafonds de file contre les OOM kill"
description: "Mettez un plafond à chaque file, choisissez ce qui se passe à ce plafond et voyez sur un graphe chaque message qui n'a pas tenu avant un OOM kill."
---

La panne classique d'un moteur de flux sur une machine en périphérie, c'est un pod qui gonfle jusqu'à ce que Kubernetes le tue. Le journal qu'il laisse n'explique rien à celui qui tient l'astreinte. Flow met donc un plafond à chaque endroit où un message ou un octet peut s'accumuler. La longueur de file, le pic, les envois bloqués et les abandons de chaque nœud sont des métriques que vous pouvez tracer et sur lesquelles vous pouvez alerter. Flow règle aussi sa limite mémoire Go à 85 pour cent de celle du conteneur, si bien que le ramasse-miettes travaille davantage à mesure que le tas s'en approche. Chaque plafond est une décision écrite et documentée dans la [compatibilité Node-RED](/fr/flow/compatibility/), donc aucune limite n'est jamais une surprise.

| Ce qui peut s'accumuler | Ce qui l'arrête |
|---|---|
| La boîte de réception d'un nœud | Un plafond (1024 par défaut) et l'une de quatre politiques de débordement |
| Files de délai et de limitation de débit | Un plafond ; au-delà, le message est refusé vers un nœud Catch |
| Minuteries de Trigger | Un plafond |
| Sortie de `exec` | Limitée par flux ; une troncature lève une erreur |
| Processus `exec` | Une limite de concurrence ; au-delà, ils sont refusés |
| Lectures de fichiers | Limitées, avec des modes par ligne et par blocs |
| Corps de requêtes HTTP | Limités |
| Attente d'une réponse HTTP | Un 504 après un délai |
| Connexions et trames TCP | Bornées |
| Files d'envoi WebSocket | Bornées ; un client lent est déconnecté |

Vous définissez la politique de débordement globalement et la surchargez par nœud :

| Politique | Ce qui se passe |
|---|---|
| `block` | L'émetteur attend qu'il y ait de la place, jusqu'à `blockTimeout`. La contre-pression remonte en amont, ce qui est presque toujours la bonne réponse. |
| `drop-newest` | Le message qui arrive est écarté. Compté et annoncé. |
| `drop-oldest` | La tête de la file part pour faire de la place. Compté et annoncé. Pour « seule la dernière mesure compte ». |
| `error` | L'envoi est refusé et remonté à un nœud Catch, pour que le flux décide. |

Chaque abandon est compté, poussé vers l'éditeur comme événement et exporté comme métrique sur laquelle vous pouvez alerter. Quand une limite mord, vous l'apprenez par un graphe, pas par un opérateur.

## Un nœud occupé ne ralentit jamais le reste du flux

Chaque instance de nœud a sa propre goroutine et sa propre boîte d'entrée. Les messages restent ordonnés au sein d'un nœud et s'exécutent en parallèle entre les nœuds. Un nœud Function qui fait un vrai travail occupe un cœur, donc l'éditeur, l'API, le websocket et tous les autres flux continuent d'avancer.

## Deux branches ne peuvent jamais corrompre le message l'une de l'autre

Quand une liaison se divise, chaque nœud à l'autre bout reçoit sa propre copie du message. Deux branches qui se croient propriétaires du message ne peuvent pas se corrompre. L'ordre dans lequel vous avez câblé les branches ne change jamais le comportement d'une sœur, donc les bogues dépendant de l'ordre ne peuvent pas apparaître ici.

Copier un petit message (une mesure et un topic) prend de 411 à 453 ns et 680 octets. Une chaîne de cinq nœuds déplace un message toutes les 1.14 à 1.40 µs, copies comprises. La copie compte pour une grosse charge binaire. Un tampon de 1 MiB coûte de 128 à 156 µs et un mégaoctet de plus sur le tas pour chaque destinataire. Les grosses charges binaires voyagent donc sous forme d'`ImmutableBytes`, qui partage le tampon au lieu de le copier. Le même message de 1 MiB coûte **de 250 à 279 ns et 360 octets.** Les nœuds de fichier et HTTP livrent déjà leurs charges binaires ainsi, vous en profitez sans rien demander.

## Les compteurs restent justes sous charge et survivent à un redémarrage

Le contexte de flux et le contexte global ont `get` et `set`, ainsi que `CompareAndSwap`, `Increment` et `Update`. Deux branches qui font lire-modifier-écrire sur un même compteur se font concurrence et perdent des mises à jour. Avec `Increment`, il n'y a rien à disputer.

Le contexte survit aussi à un redémarrage. Les contextes de flux, global et de nœud vivent dans un fichier SQLite sur le volume. Chaque portée se charge à sa première utilisation et écrit en différé. Un compteur ou un verrou dans un flux est là où vous l'avez laissé quand le pod revient. Les opérations atomiques sont le même code qu'avant. Les changements sont regroupés en une écriture toutes les trente secondes. Une valeur fixée à ce qu'elle était n'écrit rien, donc une carte SD ne voit que les vrais changements. Un arrêt propre écrit tout. Un `kill -9` conserve tout jusqu'au dernier lot, et `store.context.flushInterval` règle cet intervalle. Les détails, et ce que cela coûte à une carte, sont dans [docs/durable](/fr/flow/durable-state/).
