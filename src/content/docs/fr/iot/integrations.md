---
title: "Intégrations guidées"
description: "Pointez HotLoop vers un appareil dont vous avez l'adresse, voyez ce qu'il contient et gardez les points voulus. SNMP, BACnet/IP et OPC UA, lecture seule."
---

Vous connaissez l'adresse d'un appareil et voulez ses lectures sur un écran Glass cet après-midi. Une intégration les y amène. Vous pointez HotLoop vers l'appareil, répondez à quelques questions et voyez ce qu'il contient. Vous gardez ensuite les points voulus, et l'intégration crée l'appareil et ses tags. Les entités en découlent comme pour tout tag : les nouveaux points sont dans l'API des entités, dans les automatisations et sur les écrans Glass une minute plus tard.

Un appareil entre dans HotLoop de trois façons, faites pour cohabiter :

| <span class="sr-only">Détails</span> | Qui la lance | Ce qu'il faut |
|---|---|---|
| [Découverte MQTT](/fr/iot/mqtt-discovery/) | L'appareil, en s'annonçant sur un broker | Un éditeur qui parle l'un des formats |
| [Découverte réseau](/fr/iot/network-discovery/) | Le réseau, en étant écouté | Rien de la part de l'appareil ; elle vous dit ce qu'elle a entendu et comment HotLoop pourrait lui parler |
| **Intégrations** (cette page) | Vous, avec une adresse | Un appareil qui répond à son propre protocole |

Une intégration n'écrit jamais sur l'appareil pendant sa configuration. Rien de ce qu'elle crée n'est armé : un point trouvé est un point dont personne n'a encore décidé qu'il peut être commandé. Chaque tag créé par une configuration est donc en lecture seule jusqu'à ce que quelqu'un l'arme. Vous armez les tags un par un dans l'éditeur de tags, comme pour un tag de toute autre source. Une fois qu'une personne en a armé un, il s'écrit par Safe writes comme n'importe quel tag.

## Quatre intégrations sont livrées, chacune éprouvée contre un vrai serveur

| Intégration | Protocole | Vérifiée avec |
|---|---|---|
| Serveur OPC UA (`opcua`) | [OPC UA](/fr/iot/protocols/#opc-ua) | Un vrai serveur OPC UA |
| Appareil SNMP (`snmp`) | [SNMP](/fr/iot/protocols/#snmp) | Un vrai agent SNMP, v1, v2c et v3 |
| Appareil BACnet/IP (`bacnet`) | [BACnet/IP](/fr/iot/protocols/#bacnetip) | Une pile BACnet indépendante |
| Automate CODESYS (`codesys`) | [CODESYS](/fr/iot/protocols/#codesys) | CODESYS Control for Linux SL 4.22.0.0, exécutant deux vrais programmes d'automate, dont un bien plus volumineux |

D'autres s'ajoutent sur ce cadre à mesure qu'on peut les éprouver sur un vrai serveur.

## Envoyer les lectures de HotLoop vers l'extérieur au lieu de faire entrer un appareil

Une intégration fait entrer un appareil. Pour envoyer les lectures et les événements de HotLoop vers un broker Kafka, voir [le flux d'événements de l'API Kafka](/fr/iot/historian-targets/#api-kafka-flux-dévénements) sous les cibles d'historien. Il couvre Apache Kafka et Redpanda avec TLS, SASL, certificats client, Kerberos et OAuth. Il ajoute un registre de schémas si vous en avez un, avec les lectures sur un topic et le journal système sur un autre.

Pour les envoyer en OPC UA PubSub (UADP sur UDP), ou pour lire ceux d'un éditeur, voir [OPC UA PubSub](/fr/iot/protocols/#opc-ua-pubsub-uadp). En lire un est un appareil de protocole `opcua-pubsub`. Il n'a pas de flux de configuration, parce qu'un datagramme porte des positions de champs et aucun nom.

## SNMP

À utiliser pour un switch, un onduleur, une PDU, un compteur d'énergie ou tout ce qui fait tourner un agent SNMP. Les questions suivent la version, et il n'y a pas de communauté par défaut :

* La version 2c demande une communauté.
* La version 3 demande un utilisateur et seulement les phrases secrètes que son niveau de sécurité exige.

Le sondage parcourt le groupe système, les tables d'interfaces, les ressources de l'hôte, la table de charge et les sorties extend d'un agent SNMP. Ce sont les objets que HotLoop sait nommer. Le sondage montre chacun avec ce que l'agent a dit qu'il contient à l'instant. Il **suggère** ceux que veut une personne qui pointe vers un nouvel appareil :

* Le nom, l'emplacement et la durée de fonctionnement de l'appareil, affichés en secondes et non en centièmes comme l'agent.
* L'état opérationnel de chaque interface et ses compteurs d'erreurs.
* Les compteurs d'octets de chaque interface, ceux de 64 bits quand l'agent les a.
* Les charges moyennes.
* Toutes les lignes extend.

Les notes du sondage disent combien de points suggérés sont des compteurs, parce qu'un compteur sur un graphique veut un débit.

Tout ce que l'agent a d'autre reste lisible : configurez-le à la main comme un tag dont l'adresse est l'OID. [Le pilote SNMP](/fr/iot/protocols/#snmp) dit ce que devient un tag et ce que fait un objet manquant. Il dit aussi pourquoi une mauvaise communauté v2c ressemble à un appareil mort.

La configuration ne fait que lire. Un tag que vous armez s'écrit par un SET SNMP, par Safe writes : voir [le pilote SNMP](/fr/iot/protocols/#snmp).

## BACnet/IP

À utiliser pour un contrôleur d'automatisation de bâtiment, un compteur, un thermostat ou tout ce qui est sur le réseau IP et parle BACnet. Les questions sont :

* L'adresse de l'appareil.
* L'instance de l'appareil, si vous la connaissez. HotLoop refuse alors un autre appareil qui répondrait à cette adresse.
* La carte réseau d'où envoyer, si la machine en a deux.

Le sondage demande à l'appareil qui il est et lit sa liste d'objets. Il lit ensuite :

* Chaque objet analogique, binaire et multi-états qu'il trouve.
* Les valeurs entières, analogiques larges, accumulateur et chaîne de caractères.

Pour chacun, il lit le nom, la description, les unités, la valeur courante et les indicateurs d'état. Il montre chacun avec ce qu'il vient de lire, et suggère les cent premiers. Les unités arrivent sous forme d'étiquette et, quand elles en désignent une, de classe d'appareil : une entrée `degrees-celsius` devient donc une température en `°C`.

Les notes du sondage disent combien d'objets signalent un défaut et combien sont hors service. Un objet en défaut lit mauvais jusqu'à ce que l'appareil l'efface. Un objet hors service lit incertain, parce que sa valeur est celle qu'on lui a écrite. La description d'un objet multi-états liste ses états, et son échantillon montre l'état aussi bien que le nombre.

La configuration ne fait que lire. Un tag que vous armez s'écrit par WriteProperty, par Safe writes, à la priorité que nomme son adresse. HotLoop n'atteint pas un appareil derrière un routeur BACnet. Voir [le pilote BACnet/IP](/fr/iot/protocols/#bacnetip) pour ce qui est couvert ou non.

## CODESYS

À utiliser pour un automate qui exécute un runtime CODESYS Control. Les questions sont celles d'OPC UA : l'adresse, la sécurité, et un nom d'utilisateur et un mot de passe si la gestion des utilisateurs de l'automate est activée. Trois autres sont facultatives :

* La partie de l'application à lister.
* Les noms de l'automate et de l'application.
* Combien d'éléments d'un tableau lister.

Le sondage se connecte au serveur OPC UA du runtime et trouve l'automate et son application. Il liste les variables que l'application exporte (sa Symbol Configuration) sous les noms que le programmeur a écrits, chacune avec son type et si elle peut être écrite. Il suggère les variables propres de l'application, pas les éléments de ses tampons. Ses notes disent combien de tableaux il n'a listés qu'en partie. Un automate sans rien d'exporté apprend comment exporter quelque chose.

Un appareil CODESYS est lu une fois par seconde : c'est la fréquence à laquelle le pilote demande au serveur OPC UA du runtime de regarder chaque variable. Un écran a donc environ une seconde de retard sur l'automate, pas plus. La valeur par défaut du runtime est de cinq secondes, ce qui est lent pour un écran : une pompe démarre et la page le dit cinq secondes plus tard. Changez l'intervalle d'interrogation de l'appareil, ou son `samplingIntervalMs`, pour en demander plus. Le plancher auquel tout appareil est tenu et les OperationLimits du serveur s'appliquent toujours.

Ajoutez `"dashboard": true` à la requête de configuration, et les points que vous gardez reçoivent aussi un écran Glass. Il porte le nom de l'appareil et contient :

* Un titre.
* Une tendance des nombres qui bougent.
* Les alarmes de l'appareil.
* Une carte de valeur pour chaque point, sous un titre pour sa liste de variables. C'est un premier écran fait à partir du programme tel qu'il est, et il s'édite comme tout écran Glass. Rien dessus ne commande quoi que ce soit, et chaque tag reste en lecture seule jusqu'à son armement.

Un automate dont le runtime redémarre ou dont un nouveau programme est téléchargé est repris tout seul. Voir [le pilote CODESYS](/fr/iot/protocols/#codesys).

## Trois appels vous mènent d'une adresse à un appareil avec ses tags

Les deux premiers appels n'enregistrent rien.

1. **Demander.** `GET /api/integrations` liste chaque intégration et ses questions. Chaque question a un genre (`text`, `number`, `bool`, `choice` ou `secret`), une valeur par défaut, et dit si elle est obligatoire. Quand elle ne compte qu'après une autre réponse, elle a `showWhen`. Un écran se dessine à partir de cela et de rien d'autre, ce qui explique qu'une nouvelle intégration n'exige aucun nouvel écran.
2. **Regarder.** `POST /api/integrations/{id}/probe` prend les réponses et les vérifie. Il se connecte à l'appareil réel avec le pilote propre de l'intégration et rapporte ce qu'il est et ce qu'il contient. Le rapport contient un nom suggéré, ce que l'appareil dit de lui-même et des notes à lire. Il contient aussi chaque point trouvé sous forme d'enregistrement en forme de tag, avec un `sample` de ce qui a été lu : vous pouvez le comparer au chiffre de l'afficheur de la machine.
3. **Garder.** `POST /api/integrations/{id}/setup` prend les mêmes réponses et les noms des points à garder.
   * Aucun nommé garde ceux marqués `suggested`.
   * Il crée l'appareil et ses tags et recharge le runtime : l'appareil est donc activé et interrogé.
   * Une intégration capable de disposer un premier écran Glass (CODESYS) le fait quand la requête contient `"dashboard": true`. Elle répond alors avec l'id de l'écran Glass.

La configuration regarde de nouveau l'appareil au lieu de se fier au sondage : l'idée qu'un client se fait de ce qu'il a trouvé il y a une minute est une affirmation. Les points sont vérifiés contre l'appareil tel qu'il est au moment où il est créé. Un nom qui n'y figure pas est un `400`, pas un point sauté, parce que quelqu'un l'a demandé par son nom.

Une configuration qui échoue en cours de route, avec l'appareil enregistré et les tags non, supprime l'appareil qu'elle vient de créer. Un appareil qui existe déjà est refusé avec un `400` et jamais écrasé. Pour ajouter des points à un appareil que vous avez, utilisez son Parcourir et Importer.

## Les réponses sont vérifiées avant toute tentative

Le cadre vérifie chaque réponse contre sa question avant qu'une intégration la voie, et signale tous les problèmes d'un coup : un formulaire se corrige une fois, pas une fois par erreur :

* Une question obligatoire laissée vide donne « X is required ».
* Un nombre doit être un entier dans la plage de la question.
* Un choix doit être l'un de ses choix.
* Un booléen doit être un booléen.
* Une réponse à une question que l'intégration ne pose pas est refusée, pas ignorée : un `pasword` mal orthographié supprimé sans un mot est un appareil qui échoue à se connecter sans aucun indice sur la raison.
* Un secret ne peut pas être le marqueur `[redacted]` que l'API montre à la place d'un secret stocké : le renvoyer stockerait le marqueur comme mot de passe.
* Une question qui n'est pas affichée (`showWhen`) est ignorée et n'est pas obligatoire.

Les identifiants sont gardés comme ceux d'un appareil : scellés au repos quand HotLoop a une clé de scellement, et masqués dans chaque réponse d'API et chaque erreur. Un sondage n'enregistre jamais ce qu'on lui a donné.

## Un appareil qui ne répond pas reçoit le message propre du pilote

La réponse est un `502` avec ce qui s'est mal passé : elle dit « could not reach the device: ... » quand rien ne s'est connecté, et « connected, but could not list its points: ... » quand la connexion a eu lieu puis que l'appareil n'a plus répondu. C'est la réponse de l'appareil à lire, pas une défaillance de HotLoop ni une mauvaise requête. Un port fermé, une mauvaise communauté ou un pare-feu aboutissent tous ici, et le message est celui du pilote.

## Qui peut sonder et configurer

Chaque produit porte deux permissions :

* `devices.write` pour sonder et configurer, qui traversent le réseau depuis la machine HotLoop. Enregistrer un appareil l'exige aussi.
* `devices.read` pour lister.

Les routes figurent dans [L'API HTTP](/fr/iot/api/#intégrations).

## Ajouter une intégration pour un protocole que vous pouvez éprouver contre un vrai serveur

Une intégration est un type Go à trois méthodes et un appel `Register` dans son `init` :

* `Info()` dit ce qu'elle est : id, nom, protocole du pilote, comment demander l'adresse, et les questions.
* `Configure()` transforme les réponses vérifiées en adresse et en bloc de configuration propre au pilote. Il refuse ce qu'une question ne peut pas exprimer.
* `Discover()` atteint le vrai appareil et indique ce qu'il contient.

Au démarrage, le cadre refuse une intégration qui ne peut pas être une entrée du catalogue. Ce sont ces cas :

* Un id en double.
* Un protocole que le modèle ne déclare pas.
* Une question sans libellé.
* Un choix sans choix.
* Une valeur par défaut qui n'est pas une réponse valide.
* Un `showWhen` qui nomme une question qui n'existe pas.

Un test tient aussi chaque intégration à un protocole dont un pilote est compilé.

Là où il n'y a pas de vrai serveur à faire tourner, il n'y a pas d'intégration. La [feuille de route](/fr/roadmap/) dit lesquelles attendent du matériel.
