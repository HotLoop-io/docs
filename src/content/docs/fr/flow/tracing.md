---
title: "Trace des messages"
description: "Cliquez sur un message de débogage pour voir son trajet, rejouez-le dans un brouillon, faites d'une trace un test et envoyez des spans à OpenTelemetry."
---

Une valeur dérape à 2 h du matin et le panneau de débogage vous donne la valeur, rien de plus. Il ne dit pas lequel des neuf nœuds traversés l'a modifiée, ni combien de temps le plus lent l'a gardée, ni à quoi elle ressemblait en entrant. La méthode habituelle : semer des nœuds Debug dans le flux, déployer, attendre que ça se reproduise, puis les retirer.

Chaque message qui entre dans le flux reçoit donc une trace. Chaque message de débogage du panneau a un bouton **Trace** : un clic éclaire sur le canevas le chemin pris par ce message, avec les nœuds traversés et les fils parcourus allumés et tout ce qu'il n'a jamais touché atténué. Chaque nœud indique combien de temps il a gardé le message (`8.3 µs`, ou `8.3 µs ×3` quand il en a traité trois morceaux). Le panneau Trace à côté énumère chaque saut dans l'ordre, avec le message tel que ce nœud l'a reçu. Cliquez sur une ligne et vous êtes sur le nœud. Un saut en échec est rouge, avec l'erreur dessous.

Il suit le message là où il va réellement :

- **À travers une division.** Une lecture devient trois. Les trois figurent dans la trace, chacune comme son propre saut à chaque nœud après la division.
- **À travers une jonction.** Le saut après une jonction a pour parents tous les messages que la jonction a reçus, et pas seulement le dernier arrivé. Les trois branches qui l'alimentaient sont toutes éclairées.
- **À travers un sous-flux.** Les nœuds à l'intérieur s'exécutent comme des copies avec leurs propres ids, donc les sauts sont consignés sous ces ids. Le canevas éclaire l'instance du sous-flux, parce que c'est le nœud de l'onglet que vous regardez.
- **Jusqu'à un Catch.** Le nœud en échec porte l'erreur sur son saut. Le Catch qui l'a reçue est le saut suivant, marqué comme atteint par une erreur.

La trace voyage avec le message, mais elle n'est pas dedans. Aucun flux ne peut la lire ni la casser avec `msg = {...}`, et elle n'apparaît jamais dans un nœud Debug, un test ou un payload sur le câble.

## Elle ne peut pas grossir

Elle tourne sur la ligne qu'elle surveille, donc chaque dimension est bornée, et les limites se trouvent sous `trace:` dans la [configuration](/fr/flow/configuration/) :

| Limite | Valeur par défaut |
|---|---|
| Traces conservées, les plus récentes | 256 |
| Sauts qu'une trace conserve, pour qu'une boucle ne puisse pas s'écrire sans fin | 512 |
| Plus gros message dont un saut garde une copie | 16 KiB |
| Le tout, compté approximativement, les plus anciennes oubliées d'abord | 16 MiB |
| Nouvelles traces démarrées par seconde | 1,000 |

Un message de plus de 16 KiB garde ses temps et est marqué comme trop gros pour être affiché ; il ne peut être ni rejoué ni transformé en test. Au-delà de 1,000 nouvelles traces par seconde, le reste des messages de cette seconde n'est pas tracé. Sinon, un capteur qui parle cent mille fois par seconde paierait une trace pour chacun. Un message ignoré, ou dont la trace a été évincée alors qu'il était encore en route, reste non tracé jusqu'à la fin de son trajet. Démarrer une nouvelle trace à mi-chemin ne ferait que remplir le tampon de queues de parcours dont les têtes ont disparu. Tout est compté sur `/metrics`, vous voyez donc quand cela arrive.

L'essai d'endurance : **un million de messages à travers cinq nœuds, 2026-10-18**, sur la même machine que [les chiffres ci-dessus](/fr/flow/overview/#les-chiffres). Heap après un GC forcé, relevé tous les cent mille messages :

| Traçage | Heap, à chaque point de contrôle | Messages par seconde |
|---|---|---|
| Traçage désactivé | **1.3 MiB** | 192,596 |
| Traçage de chaque message (`perSecond: 0`) | **2.7 MiB** | 115,770 |
| Limites par défaut | **4.0 MiB** | 195,199 |

C'est le même chiffre aux dix points de contrôle. Le traceur a tenu 808,448 octets dans 256 traces du premier point de contrôle au dernier, a oublié 999,744 du million en route et ne s'est jamais approché de ses 16 MiB. Tracer chaque message a un coût : cette chaîne est passée de 192k par seconde à 116k. C'est pourquoi la limite par défaut existe. À 1,000 traces par seconde, le coût passe inaperçu, et en dessous une trace pèse environ 3 KB. Si vous voulez tout de même chaque message, réglez `perSecond: 0` et lisez la première ligne de ce tableau avant de décider. Reproduisez-le avec :

Si le heap cesse d'être plat, le test échoue.

## Le rejouer dans un brouillon

Vous avez trouvé la mauvaise valeur, vous pensez tenir le correctif et vous avez modifié un nœud sur le canevas. Inutile de déployer pour le savoir. **Replay into draft** prend le message qui a lancé la trace et le rejoue dans le flux tel qu'il est sur votre canevas à l'instant, déployé ou non. Il vous dit où le message finit, comparé à où il avait fini la première fois.

« Finit » désigne les endroits où le message s'est arrêté : un nœud Debug, un MQTT Out, un Switch qui n'a rien reconnu ou un Join encore en attente. Pour chacun, la comparaison indique que c'est identique, ou quelles propriétés ont changé (`payload: "HIGH" -> "CRITICAL"`). Elle indique aussi quand l'original s'est arrêté là et pas le rejeu, ou l'inverse. Le chemin du rejeu est éclairé sur le canevas, vous voyez donc où le brouillon l'a envoyé. **Back to the original trace** remet la première.

Il s'exécute comme un [test de flux](/fr/flow/tests/), dans un processus fils avec le vrai runtime et les vrais nœuds, pour la même raison : votre brouillon démarre chaque nœud et rien ne peut toucher l'installation. Un nœud qui aurait appelé un service web répond donc par le vide, et un flux dont la sortie dépend d'une réponse apparaît comme une différence. C'est le résultat honnête : il ne prétendra jamais avoir parlé à un automate avec lequel il n'a pas parlé.

## Une trace devient un test

**Make test** dans le panneau Trace rédige un [test de flux](/fr/flow/tests/#des-tests-depuis-léditeur) à partir de toute la trace. Il injecte le message d'origine à la source par laquelle il est entré et attend, à chaque endroit où il s'est terminé et qu'un test peut surveiller, ce que ce nœud a reçu. Ce sont les deux mêmes clics qu'un test créé depuis un message de débogage, en mieux pour les flux tordus, car une trace se souvient de chaque extrémité atteinte par un message. Une division vers trois nœuds Debug donne trois attentes, là où un message de débogage en donnait une.

Quand il ne peut pas, il dit pourquoi. Une trace née dans un sous-flux, sur la deuxième sortie d'une source ou d'un message trop gros pour être conservé ne peut pas être reconstituée comme un test l'exige. Un message écarté par un Switch ne finit nulle part où un test puisse l'observer, il est donc refusé. Un test vide passerait sans rien vérifier.

## OpenTelemetry

Pointez-le vers un collecteur et chaque saut part sous forme de span :

```yaml
trace:
  otlp:
    endpoint: http://collector:4318   # OTLP over HTTP; /v1/traces is added
    headers: {x-api-key: ...}         # if the collector wants one
    serviceName: hotloop-flow
```

Une trace est une trace OpenTelemetry et un saut est un span. Le saut qui a envoyé le message en est le parent. Le span d'une jonction a le premier pour parent et les autres pour liens. Chaque span porte l'id du nœud, son type, l'id du message, le nombre de messages que le nœud a renvoyés et le port de sortie par lequel il a été atteint. Une erreur est un span avec un statut d'erreur. **Les messages restent chez vous.** Un payload, ce sont les données d'une usine, et un collecteur est le serveur de quelqu'un d'autre : ne sort donc que la forme du trajet et ses temps.

Il parle OTLP/HTTP avec l'encodage JSON défini par la spécification, écrit à la main dans un seul fichier. Cela évite d'embarquer le SDK OpenTelemetry, avec son protobuf et son gRPC, pour faire le même unique POST. Le binaire a un budget de taille et nous ne le dépensons pas pour ça. Un client écrit à la main se prouve de la seule façon qui compte : il relit ce que le collecteur dit avoir reçu. Chaque id de span, parent, lien, nom, attribut et statut d'erreur doit correspondre. Aucun mock dans ce test, nulle part. Si le collecteur est en panne, l'export abandonne les spans et les compte, et le flux ne s'en aperçoit jamais. Vous le savez quand `hotloop_flow_otlp_spans_failed_total` passe au-dessus de zéro.
