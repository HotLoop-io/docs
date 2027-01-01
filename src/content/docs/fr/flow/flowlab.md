---
title: "FlowLab : bancs d'essai"
description: "Exécutez un onglet comme un diagramme pour bancs d'essai et enregistreurs de données : nœuds, boucles, fil d'erreur, port série, panneau et débogueur."
---

Construisez un banc d'essai ou un enregistreur de données en le dessinant, et regardez chaque valeur circuler sur la liaison. FlowLab est la partie de Flow faite pour ce travail. Son unité est le diagramme, l'autre façon dont Flow exécute un onglet. Dans un flux, un message traverse un nœud et n'importe quelle entrée le réveille. Dans un diagramme, chaque nœud s'exécute une fois par exécution, quand chaque entrée qui a une liaison contient une valeur. Deux nœuds sans liaison entre eux s'exécutent en même temps. C'est ainsi qu'on construit un banc d'essai ou un enregistreur de données : vous lisez un appareil, vous l'analysez, vous décidez s'il est stable, vous l'affichez et vous le consignez.

Les flux ne sont pas touchés par tout cela. Un onglet qui porte `ew_diagram` est laissé en dehors du runtime de messages, et tous les autres onglets s'exécutent exactement comme avant.

Ce que cela change pour vous : vous dessinez la logique une fois, vous appuyez sur Exécuter et vous regardez les valeurs circuler sur les fils. Toute personne qui a l'adresse du panneau peut suivre la même exécution sur un téléphone.

## Le fichier

Un diagramme est un onglet avec un objet `ew_diagram`. Ses nœuds sont des entrées ordinaires du fichier de flux. `wires` nomme le nœud vers lequel va une liaison, comme toujours. `ew_in` sur le nœud source dit sur quelle entrée de cette cible chaque liaison arrive, sous la même forme :

```json
{ "id": "a", "type": "dia-const", "z": "d", "value": "1", "x": 100, "y": 80,
  "ew_in": [["a"], []], "wires": [["sum"], []] }
```

Le fichier se charge et s'enregistre octet pour octet avec ces clés. Réglages de l'onglet :

| Clé | Ce qu'elle fait |
|---|---|
| `autostart` | `true` lance l'exécution au démarrage de Flow et après chaque déploiement, sans aucun navigateur ouvert. |
| `role` | `"body"` pour un diagramme qu'exécute une boucle. Un corps ne s'exécute pas seul. |

Chaque nœud a aussi une entrée facultative `after` et une sortie `done`. Reliez le `done` d'un nœud à l'`after` d'un autre et le second attend le premier, sans rien entre les deux. L'ordre est un fil que l'on voit et que l'on peut comparer avec diff.

## Exécution

Un diagramme s'exécute à partir de ce qui est déployé, donc ouvrez un onglet de diagramme dans l'éditeur et appuyez sur Run. La barre au-dessus du canevas propose :

- **Highlight execution** : chaque nœud attend un instant avant de s'exécuter pour que vous puissiez le suivre. La liaison qu'une valeur a traversée s'allume, et s'éteint d'elle-même au bout de dix minutes.
- **Pause, Resume, Step into, Step over, Step out** : le pas avance nœud par nœud, tandis que Over exécute tout le corps d'une boucle et Into s'arrête sur son premier nœud.
- **Break on selected** : un point d'arrêt sur le nœud sélectionné. Appuyez deux fois sur une liaison pour la sonder (elle garde ses 100 dernières valeurs) ou pour s'arrêter quand une valeur arrive. Une sonde ne change jamais une exécution.
- **Ouvrir le panneau** : la page de l'opérateur.

Survolez n'importe quel fil après une exécution pour voir la dernière valeur qu'il a transportée. Le bouton des problèmes énumère toutes les raisons pour lesquelles un diagramme ne peut pas s'exécuter, chacune avec le nœud et l'entrée.

| Appel | Ce qu'il fait |
|---|---|
| `GET /diagrams`, `GET /diagrams/{id}` | Ce qui est déployé, le panneau et la dernière valeur de chaque fil. |
| `GET /diagrams/{id}/trace` | Ce qu'a fait la dernière exécution, dans l'ordre : chaque nœud qui a démarré ou fini et chaque valeur qui a traversé un fil, avec les millisecondes depuis le début de l'exécution. Un diagramme qui ne s'est pas exécuté depuis son déploiement répond 404. |
| `POST /diagrams/{id}/run`, `/stop`, `/debug` | Nécessite `diagram.run`. Chacune est dans le journal d'audit avec son auteur. |
| `POST /diagrams/{id}/sub` | Envoyez `{flows, nodes, name}` et recevez le fichier de flux avec ces nœuds transformés en sous-diagramme. Lit et calcule seulement : rien n'est enregistré ni déployé. |
| `PUT /diagrams/{id}/controls/{node}` | Règle un contrôle. Vérifié selon son type, sa plage et ses choix. |
| `PUT /diagrams/{id}/breakpoints`, `/probes` | Les clés sont un id de nœud, `wire:<wire key>` ou `diagram:<tab>`. |

Les événements d'une exécution passent par le socket de l'éditeur, sous les noms `diagram/<id>/node`, `token`, `run`, `paused` et `values`.

## Nœuds

| Nœud | Ce qu'il fait |
|---|---|
| `dia-const`, `dia-math`, `dia-compare`, `dia-logic` | Valeurs et arithmétique. Les opérations mathématiques s'appliquent élément par élément sur les tableaux. |
| `dia-wait` | Attend, puis transmet son entrée. |
| `dia-bundle`, `dia-field`, `dia-array` | Enregistrements et tableaux. |
| `dia-while`, `dia-for` | Boucles. Le corps est un diagramme à part, nommé par son onglet. Les valeurs reportées partent d'un fil ou de Start values et ressortent telles qu'elles étaient au dernier passage. Une boucle for prend un nombre ou un tableau. Une boucle while s'exécute au moins une fois. |
| `dia-case` | Structure de cas. La valeur sur `selector` choisit un corps à exécuter, et seul ce corps s'exécute. Un booléen choisit `true` ou `false`, un nombre choisit le cas de cette valeur quelle que soit son écriture, et une chaîne ou un enum choisit le cas de ce nom. Les cas sont un objet JSON de nom de cas vers diagramme, et une valeur qu'aucun cas ne nomme exécute le cas par défaut. Sans cas par défaut, le nœud met une erreur sur son fil d'erreur, et le déploiement avertit qu'il n'y a pas de cas par défaut (un booléen avec les deux cas est exempté). Chaque corps doit renvoyer chaque résultat sous le même nom, et un corps qui ne le fait pas est un problème au déploiement. La sortie `case` dit quel cas s'est exécuté. |
| `dia-body-in`, `dia-body-out` | Les deux extrémités d'un corps. `iter` est le numéro du passage. `stop` termine une boucle while. Le nom d'une valeur reportée la renvoie au passage suivant. |
| `dia-serial-open`, `dia-serial-read`, `dia-serial-write` | Un port série. Les lectures se terminent sur un terminateur ou un nombre d'octets. |
| `dia-instr-open`, `dia-instr-query`, `dia-scpi-parse` | Un instrument de test, par adresse. Voir Instruments plus bas. |
| `dia-parse-reading`, `dia-stable` | Extraient un nombre et une unité d'une ligne, et disent si les dernières lectures concordent. |
| `dia-log-text` | Ajoute un enregistrement comme une ligne d'un fichier texte, avec une colonne d'heure. |
| `dia-daq-read` | Lit des échantillons d'une tâche d'acquisition de données sur du matériel NI, par le gRPC Device Server de NI. Voir Acquisition de données plus bas. |
| `dia-mqtt-out` | Publie sa valeur par un serveur MQTT que configure le fichier de flux, la même connexion que celle des nœuds MQTT. Marquez-le durable et un message que le broker manque est écrit sur disque et envoyé, dans l'ordre, au retour du broker, même après un redémarrage. |
| `dia-postgres-out` | Écrit un enregistrement comme une ligne d'une table PostgreSQL ou TimescaleDB, par le serveur que configure le fichier de flux, la même connexion que celle du nœud postgres. Marquez-le durable et une ligne que la base de données manque est gardée sur disque et écrite, dans l'ordre, à son retour. Voir Une base de données qui tombe plus bas. |
| `dia-log-tdms` | Ajoute un enregistrement à un fichier TDMS, un canal par champ. Voir plus bas. |
| `dia-control`, `dia-indicator`, `dia-chart` | Le panneau. |
| `dia-stats` | La moyenne, la valeur RMS, le minimum, le maximum et l'écart type d'un tableau. L'écart type divise par n moins un, il faut donc deux lectures. |
| `dia-integral` | L'aire sous un tableau par la méthode des trapèzes, sous forme d'un seul nombre ou d'une aire cumulée à chaque échantillon. |
| `dia-derivative` | La pente à chaque échantillon d'un tableau. |
| `dia-filter` | Un filtre de Butterworth passe-bas, passe-haut, passe-bande ou coupe-bande d'ordre 1 à 10, avec une fréquence de coupure en hertz. |

### Filtres

Le nœud filter est un filtre de Butterworth : plat là où il laisse passer, sans ondulation, et 3 dB plus bas à la fréquence de coupure. Sa conception part du filtre analogique et de la transformée bilinéaire. La fréquence de coupure est pré-déformée, si bien que le point à 3 dB tombe sur la fréquence que vous avez saisie. Il s'exécute comme une chaîne de sections du second ordre, donc un ordre élevé reste précis. Un passe-bande ou un coupe-bande d'ordre n a 2n pôles. La fréquence de coupure est au-dessus de zéro et en dessous de la moitié de la fréquence d'échantillonnage. Une conception impossible à construire figure dans la liste des problèmes avant l'exécution. La fréquence d'échantillonnage est une propriété, ou une entrée qui l'emporte sur elle. Le filtre garde sa mémoire d'un appel à l'autre au sein d'une exécution. Un tableau qu'une boucle découpe en morceaux ressort donc comme s'il avait été filtré d'un bloc. Chaque nouvelle exécution part du repos.

Ce n'est pas un filtre à phase linéaire, il retarde donc chaque fréquence différemment. Il n'a pas de mode à phase nulle qui filtre dans les deux sens. Choisissez un autre filtre quand le décalage entre deux signaux doit coïncider. Intégrale et dérivée prennent le temps entre échantillons sur une entrée `dt` en secondes ou une entrée `rate` en hertz. La propriété Samples per second est la troisième source.

### Journal TDMS

`dia-log-tdms` écrit les mesures prises par un banc d'essai dans un fichier TDMS, un format qu'ouvrent les outils d'acquisition et d'analyse de données. Reliez un enregistrement à `row`. Chaque champ de l'enregistrement est un canal d'un groupe. Un enregistrement avec `pressure`, `ok` et `operator` fait trois canaux. Un nombre est stocké en flottant 64 bits, vrai ou faux en booléen, et tout le reste en texte. Un champ qui contient une liste de nombres ajoute toute la liste, donc un bloc d'échantillons entre d'un coup. Réglages :

| Paramètre | Signification |
|---|---|
| `path` | Le fichier. Un fichier déjà présent est complété, de sorte qu'une exécution après l'autre construit un seul fichier. |
| `group` | Le groupe où vont les canaux. |
| `columns` | Les champs à enregistrer, dans l'ordre. Vide, il enregistre tous les champs, par nom. |
| `properties` | Un objet JSON de propriétés du fichier, comme `{"title": "bench 4", "station": 4}`, écrit au début de l'exécution. |
| `sync` | Activé par défaut : chaque ligne atteint le disque avant que le nœud ne termine. |

Chaque ligne est un segment, écrit d'un seul tenant. Si le courant est coupé au milieu de l'une d'elles, le fichier montre où elle a été tronquée. Un lecteur renvoie toutes les lignes avant elle, et l'exécution suivante répare la fin du fichier et continue. Le type d'un champ est fixé par la première ligne d'une exécution. Une ligne postérieure qui ne convient pas, comme du texte dans une colonne de nombres, va sur la liaison d'erreur comme entrée incorrecte. Le fichier reste tel qu'il était. Un nombre manquant s'écrit comme not-a-number.

Pour ouvrir le fichier, utilisez n'importe quel lecteur TDMS. La bibliothèque prend en charge des propriétés de canal comme `unit_string` et les propriétés de forme d'onde `wf_start_time`, `wf_increment` et `wf_samples`. Le nœud les laisse non définies.

Le lecteur accepte :

- les segments little endian et big endian
- les données entrelacées et contiguës
- des métadonnées omises d'un segment quand elles n'ont pas changé, et une nouvelle liste d'objets
- les entiers de 8, 16, 32 et 64 bits, les flottants de 32 et 64 bits, les booléens, le texte et les horodatages

Il refuse ceux-ci par leur nom, sans lire le fichier à moitié :

- les données brutes écrites par un pilote d'acquisition de données
- les données mises à l'échelle ou compressées
- les flottants à précision étendue
- les nombres à virgule fixe et les complexes

L'écrivain écrit des données little endian contiguës, et ces mêmes types.

### Le fil d'erreur

Les nœuds qui parlent au monde ont `err` en entrée et `err` en sortie. Une erreur est un enregistrement : un drapeau, un code numérique, le texte source et le nœud d'où elle vient. Un nœud qui reçoit une erreur ne travaille pas et la transmet. Un seul défaut au début d'une chaîne saute donc tout ce qui suit et apparaît une fois à la fin. Reliez une erreur à la sortie `err` du corps d'une boucle et la boucle s'arrête dessus. L'erreur apparaît sur la sortie d'erreur de la boucle. Un indicateur d'erreur du panneau passe au rouge sur un défaut et s'efface quand la valeur suivante arrive sans erreur.

### Une cible qui tombe

Un `dia-mqtt-out` durable envoie directement au broker tant qu'il répond. Quand le broker se tait, Flow enregistre le message dans son stockage durable avant que le nœud ne termine. Une pompe livre ensuite la file, du plus ancien au plus récent, quand la liaison revient. Tout ce qui entre pendant que d'autres attendent passe derrière eux, donc rien ne dépasse rien. La livraison depuis la file est au moins une fois. Un message dont l'envoi a expiré avant que le client remarque la liaison perdue peut quand même arriver à la reconnexion du client. Il peut donc arriver deux fois. La file vit dans le même stockage et sous le même quota de disque qu'une liaison durable. Elle se vide après un redémarrage sans exécution ni navigateur. Sans durable, un message que le broker rate est une erreur sur la liaison d'erreur.

### Une base de données qui tombe

`dia-postgres-out` écrit chaque enregistrement reçu comme une ligne, dans la table que vous nommez via un serveur `hotloop-flow-postgres`. Les champs de l'enregistrement vont dans les colonnes du même nom. Un enregistrement avec `n` et `sensor` remplit les colonnes `n` et `sensor`. Listez les colonnes, séparées par des virgules, pour n'en écrire que certaines ou pour fixer leur ordre. Laissez la liste vide et le nœud utilise les champs de l'enregistrement. Le nœud s'exécute une fois à chaque passage d'une boucle, donc une boucle écrit une ligne par passage. Une table ou une colonne qui n'est pas un simple nom est un problème au déploiement. Aucune instruction parasite n'atteint une exécution. Un nombre entier entre aussi bien dans une colonne entière, flottante ou numérique. Un enregistrement ou un tableau entre tel quel, ce qu'accepte une colonne json ou jsonb.

Nommez une **colonne de temps** et chaque ligne reçoit l'heure à laquelle elle est arrivée au nœud. C'est l'heure où la mesure a été faite, pas l'heure où elle a été écrite. Une ligne qui a attendu cinq minutes sur disque porte toujours la minute où elle a été faite.

Sans **Keep what the database misses**, une ligne que la base n'accepte pas est une erreur sur la liaison d'erreur du nœud. Avec cette option, la ligne entre directement tant que la base répond. Quand la base se tait, Flow enregistre la ligne dans son stockage durable avant que le nœud ne termine. La sortie `sent` du nœud dit `false`. Les lignes attendent sur disque et survivent à un redémarrage. Elles sont écrites dans l'ordre quand la base revient, et rien de ce qui entre ensuite ne les dépasse. Un retard est écrit à plusieurs lignes par instruction, jusqu'à 256. Un retard accumulé pendant l'absence de la base se rattrape en quelques secondes, pas à un aller-retour par ligne. Le test laisse 30,000 lignes en attente sur disque, la taille de cinq minutes à 100 par seconde. Toutes sont écrites dans l'ordre quelques secondes après le retour de la base.

La livraison depuis le disque est au moins une fois. Une ligne dont l'insertion a été envoyée quand la liaison est tombée peut avoir été validée avec la réponse perdue. Elle est renvoyée, donc elle peut être écrite deux fois, un lot au plus. Pour ne garder qu'une copie, donnez à la table une clé unique et choisissez **Skip** pour On conflict. La base écarte alors la seconde.

La base refuse certaines lignes pour ce qu'elles contiennent. Par exemple une valeur trop grande pour sa colonne, ou une clé déjà présente avec On conflict sur Error. Ces lignes seraient refusées à chaque fois. Flow la laisse passer avec un événement d'audit, `diagram.row_rejected`, qui porte la ligne, et écrit les lignes qui suivent. Une mauvaise ligne n'arrête donc jamais le journal. Une base en panne, une table qui n'existe pas encore et un mauvais mot de passe sont différents, car ces lignes attendent.

### Instruments

`dia-instr-open` prend une adresse. Utilisez `10.0.0.5:5025` pour un instrument LAN sur un socket brut, `serial:///dev/ttyUSB0?baud=19200&data=8&parity=E&stop=1` pour un instrument série, ou un simple `/dev/ttyUSB0` ou `COM3` pour du 9600 8N1. L'exécution ferme la session à sa fin. Si la liaison tombe, la requête suivante la rouvre et la chute est comptée sur la session.

`dia-instr-query` écrit une commande et le terminateur, puis lit la réponse. Choisissez texte (une ligne, sur `reply`), aucun (une simple écriture) ou bloc. Bloc lit un bloc binaire `#41024...` et sort les échantillons sur `samples` sous forme de tableau, en int8, uint8, int16, uint16, int32, float32 ou float64, big ou little endian. Un bloc indéfini `#0` se termine à la première fin de ligne. Une réponse qui n'arrive pas à temps est un délai dépassé sur la liaison d'erreur, avec l'adresse.

`dia-scpi-parse` lit une réponse texte comme une liste de nombres, un nombre, une identité ou un octet d'état. Une identité (`*IDN?`) devient fabricant, modèle, numéro de série et firmware, tandis qu'un octet d'état (`*STB?` ou `*ESR?`) devient les noms de ses bits positionnés.

### Série

Un port qui disparaît est un défaut sur la liaison d'erreur de la lecture, comme avec un câble arraché ou un adaptateur débranché. La lecture suivante tente de le rouvrir, une fois par seconde, et compte la perte et le retour. Sous Linux, le contrôle de flux d'un port est aucun, matériel (RTS et CTS) ou logiciel (XON et XOFF). Il se règle sur le terminal lui-même. Un pseudo-terminal montre le réglage arriver.

### Acquisition de données

`dia-daq-read` lit une tâche sur du matériel NI, comme un châssis CompactDAQ, via le gRPC Device Server ouvert de NI. Flow parle à ce serveur par le réseau, donc le matériel peut se trouver sur une autre machine. Flow n'a besoin d'aucun pilote NI ni d'aucune bibliothèque de fabricant, et reste un seul binaire statique.

**Sur la machine à laquelle le matériel est relié**, installez le pilote DAQmx de NI et le gRPC Device Server de NI (https://github.com/ni/grpc-device, sous licence MIT). Le serveur n'écoute que sur cette machine (`localhost`, port 31763) tant que son fichier de configuration ne dit pas autre chose. Pour l'atteindre depuis Flow sur une autre machine, mettez `address` dans son `server_config.json` à `[::]` ou à l'interface voulue. Activez TLS en définissant `server_cert` et `server_key`, plus `root_cert` pour le TLS mutuel. Placez les fichiers dans le dossier `certs` à côté de la configuration. Le README de NI donne les détails de la version que vous utilisez. Fermez le port par défaut non sécurisé du serveur sur un réseau d'usine, car quiconque peut l'atteindre peut commander le matériel.

**Dans le nœud**, réglez :

* `address` sur le `host:port` du serveur.
* `tls` à l'une de trois valeurs :
  * `off`, seulement pour un serveur sur la même machine.
  * `on`, où Flow vérifie le certificat du serveur par rapport à `caFile`, ou aux autorités du système s'il est vide.
  * `mutual`, où Flow présente aussi `certFile` et `keyFile`, que le serveur vérifie par rapport à son `root_cert`.
* `serverName` est le nom à chercher dans le certificat du serveur quand ce n'est pas l'hôte de `address`.
* `device` et `channels` pour nommer le matériel, comme `cDAQ1Mod1` et `ai0:3`, ou une liste comme `ai0, ai2`. `kind` vaut `voltage`, `current` ou `thermocouple`, avec `min` et `max` pour la plage attendue et `terminal` pour le câblage. Les thermocouples prennent un `tcType` et une `unit` et utilisent la compensation de soudure froide du module lui-même.
* `mode`, `rate` et `samples`. Le mode fini prend une acquisition de `samples` par canal à `rate` à chaque appel, en la relançant chaque fois. Le mode continu démarre la tâche au premier appel. Chaque appel lit alors les `samples` suivants, donc un nœud dans le corps d'une boucle lit un flux bloc par bloc. `trigger` démarre la tâche sur un front numérique à une borne comme `/cDAQ1/PFI0`.

`y` est un tableau d'échantillons pour un canal, ou un tableau de tableaux, un par canal dans l'ordre nommé. `dt` est le nombre de secondes entre les échantillons, un sur la fréquence. La durée d'un bloc en secondes est son nombre d'échantillons fois `dt`. Ainsi 1,000 échantillons à 1,000 échantillons par seconde couvrent 1.000 s. L'horloge propre de l'appareil date les échantillons, comme toujours. Flow ne fait que déplacer les données. Un refus du serveur ou du pilote sort sur `err` avec le code et le texte du pilote. Un serveur qui ne répond pas dans `callTimeoutSec` est un délai dépassé. La tâche vit le temps de l'exécution. Le serveur l'efface à la fin de l'exécution, donc le matériel est de nouveau libre.

L'entrée de tension analogique, l'entrée de courant analogique et l'entrée de température par thermocouple fonctionnent, en fini ou en continu, avec une horloge d'échantillonnage et un déclencheur de démarrage numérique facultatif.

Le nœud a été exécuté contre un serveur de substitution qui parle les mêmes appels et répond par une sinusoïde, et sur du matériel réel (2026-11-17).

## Le panneau

`/panel/<diagram id>` sur un runtime ouvre une page des commandes, indicateurs et graphiques du diagramme. Elle se connecte comme l'éditeur. Elle est faite pour être utilisée au pouce : rien n'y est plus petit qu'un doigt. Un graphique garde ses 1,024 derniers points sauf si vous le changez, et dit combien il en a laissé tomber. Un graphe remplace ses données à chaque tableau. Un graphique XY trace x contre y et garde aussi l'historique. Un graphique d'intensité prend une grille, un tableau de lignes de nombres de même longueur, jusqu'à 512 par 512. Il dessine chaque valeur comme une couleur de la plus petite à la plus grande. Chaque nouvelle grille remplace l'image. Un tableau plat ou une grille irrégulière est une erreur sur la liaison d'erreur du nœud.

Plusieurs personnes peuvent suivre une même exécution. Régler un contrôle depuis le navigateur nécessite `diagram.run`, est vérifié sur le serveur et inscrit dans le journal d'audit.

## Contrôles

Un `dia-control` a un **kind** (ce qu'il contient) et un **look** (comment le panneau le dessine). Le serveur vérifie chaque valeur par rapport au kind, quel que soit le look. Un script qui appelle `PUT /diagrams/{id}/controls/{node}` est donc soumis aux mêmes règles qu'un doigt. Ce qu'un opérateur règle est sur le panneau dès que le diagramme est déployé, avant la première exécution. Le nœud de commande remet cette valeur au diagramme à chaque exécution.

| Type | Aspects | Ce que le diagramme lit |
|---|---|---|
| `number` | `entry` (saisi), `spin` (saisi, avec un bouton moins et un bouton plus qui avancent selon `step` et s'arrêtent aux bornes de la plage), `slider`, `knob` | un nombre, tenu entre `min` et `max` quand ils sont réglés |
| `bool` | `switch`, `button` (un appui le met à vrai, et `latch` le remet quand le diagramme le lit), `led` (une LED sur laquelle on appuie) | vrai ou faux |
| `string` | une zone de texte | du texte |
| `enum` | une liste déroulante de `options` | une des options |
| `array` | une liste où l'opérateur ajoute et retire des éléments | une liste de nombres, d'interrupteurs ou de textes, selon `elem` ; `min` et `max` bornent chaque nombre, et `maxlen` borne la longueur |
| `record` | une entrée par champ | un objet avec exactement les `fields` (`rate:number, on:bool, note:string`), chaque champ toujours présent |

Un curseur et un bouton rotatif ont besoin d'une valeur minimale et d'une valeur maximale. Un bouton rotatif sans les deux est un avertissement au déploiement et est dessiné comme une saisie texte tant qu'il ne les a pas (un curseur faisait déjà de même). Le bouton est un cadran qui balaie 270 degrés : faites-le glisser tout autour à la souris ou au doigt, appuyez dessus pour le placer là, ou utilisez les touches fléchées (un `step`), Page précédente et Page suivante (dix pas), Début et Fin. Il écrit quand vous relâchez. La valeur initiale d'un tableau est du JSON (`[1, 2, 3]`) ou une simple liste séparée par des virgules (`1, 2, 3`), et la valeur initiale d'un enregistrement est un objet JSON (`{"rate": 3}`) ; un champ omis démarre vide. Un enregistrement sans champs, un nom de champ inconnu ou une valeur initiale qui ne convient pas est un problème au déploiement.

Chaque bouton, saisie, interrupteur et cadran du panneau mesure au moins 44 pixels dans les deux sens. La page ne défile pas latéralement sur un téléphone de 390 pixels.

Une commande est écrite quand elle est changée. Le diagramme la lit quand le nœud de commande s'exécute ; aucune commande ne lance une exécution ni ne déclenche un nœud d'elle-même quand elle change.

## Ce que ce n'est pas

Un diagramme s'exécute dans un processus Go sur un système d'exploitation généraliste. Le ramasse-miettes et l'ordonnanceur peuvent retarder un nœud de quelques millisecondes, donc un nœud ne peut pas promettre d'échéance. Le travail qui doit en tenir une relève d'un automate ou d'un runtime conçu pour cela. L'horloge propre de l'appareil date les échantillons d'un appareil d'acquisition de données, et Flow ne fait que déplacer les données.

## Tests d'un diagramme

Un fichier de tests de flux peut contenir un test de diagramme à côté des tests de messages. Il règle les contrôles du diagramme, l'exécute une fois avec le vrai moteur de diagrammes et dit ce que contiennent ses indicateurs :

```yaml
tests:
  - name: weighs and flags a heavy load
    diagram:
      name: Scale logger          # the diagram's name or id
      controls: {Limit: 10}       # by label or id, checked like an operator's entry
      expect:
        Weight: 12.5              # a number matches to within a millionth
        Heavy: true
        Reading: {min: 12, max: 13}
```

Une commande que le diagramme n'a pas, une valeur qu'il refuse, un indicateur qui n'en est pas un, un nom que deux choses partagent et un diagramme qui ne peut pas s'exécuter sont des erreurs avec leur raison. Un test de diagramme refuse un nœud qui sortirait du test, car il n'a pas de substitut pour lui. Cela couvre un port série, un instrument, un appareil d'acquisition de données, MQTT en sortie, une écriture HotLoop et un fichier de journal.

## La liste d'erreurs en CI/CD

`hotloop-flow test` et la porte de déploiement exécutent la vérification de l'éditeur sur chaque diagramme du fichier de flux. Un diagramme qui ne peut pas s'exécuter est listé comme `--- DIAGRAM: <diagram>: <node> input <port>: <reason>` et fait échouer le fichier même quand tous les tests passent. Le rapport JUnit porte chacun comme une erreur de type `diagram`. Un avertissement, comme une structure de cas sans cas par défaut, est listé et le fichier passe quand même.

## Formes d'onde

Une forme d'onde est un bloc d'échantillons régulièrement espacés qui sait quand il a commencé et de combien ils sont espacés, sous forme d'enregistrement sur la liaison : `{"type": "waveform", "t0": "2026-11-14T12:00:00Z", "dt": 0.001, "y": [...], "attrs": {"unit_string": "V"}}`. `dia-wave` en construit une à partir d'un tableau, en prenant le pas dans `dt`, sinon `rate`, sinon son réglage, et le début dans `t0`, sinon le moment où il s'exécute. `dia-wave-parts` en défait une, y compris la durée qu'elle couvre. Une forme d'onde contient au plus `maxSamples` échantillons (1,048,576 par défaut), et le reste est coupé et compté sur `dropped`. Les nœuds d'analyse acceptent une forme d'onde là où ils prennent un tableau, et ils utilisent son pas. `dia-log-tdms` écrit une colonne de forme d'onde comme un canal avec `wf_start_time`, `wf_increment`, `wf_samples` et les attributs comme propriétés du canal.

## Sous-diagrammes

`dia-sub` est un diagramme utilisé comme nœud. Ses entrées et sorties forment le connecteur. Chaque entrée est un `dia-body-in` de ce nom dans son corps, et chaque sortie est un `dia-body-out`. Une entrée est obligatoire sauf si son nom se termine par `?` (facultative) ou `~` (recommandée : il s'exécute sans elle et le déploiement avertit quand elle n'est pas reliée). Sélectionnez des nœuds et faites-en un sous-diagramme (`POST /diagrams/{id}/sub`). Les nœuds passent dans un nouvel onglet de corps et un `dia-sub` prend leur place. Le connecteur se déduit des liaisons qui traversent le bord de la sélection : une entrée pour chaque sortie source qui alimente la sélection, et une sortie pour chaque sortie sélectionnée qui alimente les nœuds extérieurs. Les liaisons extérieures sont rebranchées, donc une exécution donne les mêmes réponses qu'avant.

## Types d'enregistrement partagés

Un type d'enregistrement se nomme une fois, dans les réglages d'un onglet de diagramme, sous `types`. Chaque `dia-bundle` ou `dia-field` qui met `shape` à son nom est vérifié par rapport à cette unique définition :

```json
{"types": {"Reading": {"fields": {"pressure": "number", "ok": "boolean", "state": {"enum": ["idle", "run"]}}}}}
```

Un champ est `number`, `integer`, `boolean`, `string`, `timestamp`, `array`, `waveform`, `record:Name` (un autre type partagé) ou une énumération. Renommez un champ dans la définition, et chaque bundle qui utilise encore l'ancien nom est un problème au déploiement suivant. Il apparaît dans la même liste d'erreurs qu'une entrée non reliée, avec le nœud et le champ. Un bundle soumet chaque valeur au type de son champ quand il s'exécute. La liaison d'erreur porte une valeur qui ne convient pas. `Set.Schema` donne le même type en JSON Schema, ce que vérifient les liaisons typées.

## Rotation et rétention

`dia-log-text` et `dia-log-tdms` démarrent un nouveau fichier quand le fichier actif atteint `rotateMB` mégaoctets ou `rotateHours` heures. Ils gardent les `keep` fichiers terminés les plus récents. Le fichier terminé prend le nom du journal avec l'heure de sa fermeture avant l'extension (`bench.csv` devient `bench-20261114T120000Z.csv`). Le journal continue dans `bench.csv`, avec un nouvel en-tête, ou avec les propriétés du fichier réécrites pour TDMS. La rétention ne supprime que les fichiers qui correspondent à ce motif. Le journal actif et tout fichier qui se trouve simplement à côté restent. L'âge compte depuis la première écriture d'une exécution dans le fichier. Le journal texte s'ouvre dans un tableur et le journal TDMS est le format binaire pour les gros volumes de données.

## Modifier une structure de cas et choisir un diagramme

Les cas d'une structure case sont des lignes avec un nom de cas et un sélecteur de diagramme. Un second sélecteur fixe le cas par défaut. La propriété qui nomme le diagramme qu'exécute une boucle ou un sous-diagramme est aussi un sélecteur. Les sélecteurs listent les diagrammes FlowLab du fichier de flux et stockent l'id de l'onglet. Un nom écrit à la main dans un ancien fichier de flux s'affiche comme cet onglet et s'enregistre comme son id. Le runtime lit les deux de la même façon. Les valeurs stockées sont le même JSON qu'avant (`cases` est un objet de nom de cas vers diagramme). Un fichier de flux modifié dans la boîte de dialogue et un fichier modifié à la main sont donc le même fichier.

## Ouvrir un sous-diagramme sur place

Un nœud de sous-diagramme a une petite case à son coin supérieur droit. Appuyez dessus, ou sélectionnez le nœud et appuyez sur **Open in place** dans la barre du diagramme, et le nœud est dessiné ouvert à sa place : un cadre avec le nom du sous-diagramme, son connecteur nommé sur les deux bords (les entrées à gauche, les sorties à droite, avec les ports `after` et `done` et la liaison d'erreur comme tout nœud), et à l'intérieur les nœuds et liaisons de son corps. Rien ne s'ouvre dans une seconde fenêtre et l'onglet où vous êtes ne change pas. Les liaisons qui menaient au nœud mènent au connecteur du cadre. Une ligne pointillée discrète va de chaque nom de connecteur au nœud body in ou body out de ce nom. La case de la barre de titre du cadre (ou **Close in place**) le referme.

Ce qui est dessiné dans le cadre, ce sont les nœuds propres du corps, pas une copie. Sélectionnez-en un, faites-le glisser, double-cliquez pour ses propriétés, changez sa valeur ou supprimez-le. Cela modifie le corps en une seule étape annulable. Un déploiement l'enregistre. Déplacer le cadre par sa barre de titre déplace le nœud de sous-diagramme, et le corps avec lui. Une liaison relie deux nœuds d'un même diagramme. Une liaison d'un nœud extérieur vers un nœud intérieur est refusée avec des mots. Reliez au connecteur du cadre. Zoom, panoramique, ajustement et sélection par cadre fonctionnent comme partout ailleurs.

Les sous-diagrammes ouverts relèvent de votre façon de regarder le diagramme. Ce n'est pas dans le fichier de flux et ce n'est pas une étape d'annulation. Un rechargement les ferme tous, donc en ouvrir un ne change jamais ce qu'envoie un déploiement. Un sous-diagramme dans un sous-diagramme ouvert a sa propre case et peut aussi s'ouvrir, sur trois niveaux. Un corps déjà ouvert ailleurs ne s'ouvre pas une seconde fois, et un sous-diagramme dont le corps ramène à un diagramme déjà ouvert est dessiné fermé, donc un diagramme qui se contient lui-même ne peut pas faire boucler l'éditeur. Un corps nommé par rien, ou par un nom que deux diagrammes partagent, n'a pas de case, car le runtime ne le trouve pas. Les boucles et les structures case possèdent aussi des corps et ne s'ouvrent pas encore sur place.

## Créer un sous-diagramme dans l'éditeur

Avec des nœuds sélectionnés sur un diagramme, **Sélection vers un sous-diagramme** dans la barre demande un nom, appelle `POST /diagrams/{id}/sub` avec le fichier de flux que détient l'éditeur et charge la réponse comme une modification annulable : les nœuds passent dans un onglet à part et un nœud de sous-diagramme prend leur place, avec ses entrées et sorties déduites des fils qui traversent la sélection. Rien n'est enregistré avant le déploiement.

## Rejouer une exécution

Highlight execution ralentit une exécution pendant qu'elle tourne. **Replay last run**, en bas du canevas, rejoue une exécution terminée à partir de ce qu'elle a enregistré, pour que vous puissiez la suivre après coup. Il allume les liaisons et marque les nœuds comme l'exécution en direct, un événement à la fois, à la vitesse que vous choisissez (Slow, Normal, Fast ou Very fast), et à la fin le canevas montre ce que l'exécution a laissé. **Stop replay** l'arrête plus tôt. Il ne change rien dans le runtime et ne lance rien. Le bouton est désactivé pendant une exécution, et un rejeu se termine quand vous passez à un autre onglet.

Chaque exécution enregistre les démarrages et fins de ses nœuds et chaque valeur qui a traversé une liaison, jusqu'à 20,000 événements. Une exécution plus longue garde ses 20,000 premiers, le dit au rejeu, et le rejeu montre ce début, car un rejeu commençant au milieu n'aurait rien d'où partir. Les valeurs sont gardées comme les courts aperçus qu'affichent les liaisons. Un tableau de milliers d'échantillons se réduit à sa longueur et à ses premières valeurs. L'enregistrement est celui de la dernière exécution, et une nouvelle exécution le remplace ; il n'est pas conservé après un redémarrage. `GET /diagrams/{id}/trace` est le même enregistrement pour un script.

## Disposition rangée

**Tidy layout**, dans la barre d'onglets, organise les nœuds visibles pour que les données se lisent de gauche à droite. Aucune liaison ne traverse un nœud. La colonne d'un nœud est la plus longue chaîne de liaisons qui y mène. Une liaison qui saute des colonnes reçoit un couloir à travers elles, les nœuds d'une colonne sont ordonnés pour démêler les croisements, puis chaque longue liaison est vérifiée le long de la courbe avec laquelle elle est dessinée par rapport aux nœuds des colonnes qu'elle traverse, et un nœud gênant est écarté. Le bloc garde son coin supérieur gauche, et le tout est une seule modification annulable. Une boucle dans le câblage laisse sa liaison de fermeture hors du classement. Elle va à l'envers au lieu de faire boucler la disposition.

## Noms de fils

Une liaison d'un diagramme est nommée en son milieu, d'après la sortie d'où elle vient (`sum`, `result`, `iterations`). Son type figure à côté du nom quand l'une des extrémités en déclare un. Survoler la liaison montre toujours la dernière valeur qu'elle a portée.

## Zoom

Le canevas zoome de 5 pour cent à 400 pour cent autour du pointeur. Il expose son zoom en `data-zoom` sur le canevas.

## Régler un objet du panneau par son nom

`dia-panel-set` change une propriété d'une commande ou d'un indicateur pendant que le diagramme s'exécute, par l'étiquette de l'objet (ou son id). `visible` et `enabled` prennent true ou false, `color` prend red, amber, green, blue, gray ou default, `label` prend du texte, et `min` et `max` prennent un nombre pour une commande numérique. Une commande désactivée refuse ce que règle un opérateur, et un objet masqué n'est pas dessiné. Le panneau qu'un opérateur a ouvert suit. Un nom qui ne correspond à aucun objet, ou à plus d'un, est un problème au déploiement quand il est saisi sur le nœud. C'est une erreur sur la liaison quand il arrive par liaison. Une exécution démarre depuis le panneau tel qu'il a été conçu.

## Symboles

Chaque type de nœud FlowLab est dessiné avec un symbole à nous au milieu de son corps, à côté de son libellé. Un plus représente les maths, un sigma les statistiques, une sinusoïde une forme d'onde et une prise un port série. Ce sont de simples traits dessinés dans `web/src/lib/symbols.ts`. Un test échoue quand un type de nœud de diagramme nomme une icône qui n'est pas dessinée.

## Écrire sur un équipement : Safe writes

Un diagramme commande un équipement d'une seule façon : `dia-hotloop-write`. Il envoie sa valeur à un tag de HotLoop (`device/tag`, défini sur le nœud ou relié) via Safe writes de HotLoop. Safe writes vérifie, dans son propre ordre, que les écritures sont activées, que le tag est armé et que la valeur est dans la plage. Flow n'écrit jamais lui-même sur une machine. HotLoop consigne chaque tentative, refusée ou non, avec la raison `flow:<diagram>/<node id>`, si bien que sa piste d'audit nomme le diagramme et le nœud. Un refus est une erreur sur la liaison d'erreur du nœud avec la raison propre de la porte (code 5006). Il en va de même d'un HotLoop injoignable. Dans les deux cas l'écriture n'a pas lieu, et le nœud refuse de se déployer sans HotLoop sélectionné. Les nœuds série brut et instrument parlent à des instruments de banc (multimètres, alimentations, charges). Ceux-ci n'ont pas de tag dans HotLoop, donc ils ont leur propre interrupteur (ci-dessous).

## L'interrupteur d'écriture des instruments

Lire un instrument ne change rien et reste toujours ouvert. Écrire sur l'un peut tout changer : la sortie d'une alimentation, la haute tension d'un hipot, le courant d'une charge. Chaque instrument démarre donc avec ses écritures **désactivées**. Une écriture depuis un diagramme est refusée tant que quelqu'un qui détient la permission `instrument.write` n'a pas activé les écritures de cet instrument. Il le fait instrument par instrument.

- **Ce qui compte comme une écriture.** `dia-serial-write` est toujours une écriture. `dia-instr-query` est une lecture quand sa commande est une requête, c'est-à-dire que chaque instruction SCPI se termine par `?`, comme `*IDN?` ou `MEAS:VOLT?;MEAS:CURR?`. C'est une écriture dans le cas contraire, comme `OUTP ON`, `VOLT 5`, `*RST` ou `VOLT 5;MEAS:VOLT?`. Une commande reliée compte comme une écriture.
- **Quel instrument.** L'instrument est son adresse, `tcp://host:port` ou `serial:///dev/ttyUSB0`, sans les réglages série. Un instrument ouvert de deux façons n'a donc qu'un seul interrupteur.
- **Un refus** est une erreur sur la liaison d'erreur du nœud (code 5007) disant que les écritures vers cet instrument sont désactivées. L'instrument n'entend jamais la commande.
- **L'activer.** `PUT /instruments/writes` avec `{"instrument": "tcp://10.0.0.5:5025", "allowed": true, "note": "bench 2"}`, ce qui demande `instrument.write` (un admin l'a). Il est conservé dans `instrument-writes.json` dans le répertoire de données, donc un redémarrage ne change rien. `GET /instruments` liste chaque instrument ayant un interrupteur ou un diagramme déployé qui y écrirait. Il montre qui a réglé l'interrupteur et quels diagrammes et nœuds sont concernés.
- **Audit.** Chaque changement d'interrupteur est `instrument.switch`. Chaque écriture faite par un diagramme est `instrument.write`, ou `instrument.refused` quand elle est refusée. Chacune porte le diagramme, le nœud, l'instrument et la commande.
- **Le déploiement prévient.** Un nœud qui écrirait sur un instrument est une note sur le diagramme. Elle s'affiche dans les **notes** de la barre et dans la liste qu'imprime `hotloop-flow test`. La note nomme l'instrument et dit que ses écritures sont désactivées tant que quelqu'un ne les active pas. Les fichiers de flux qui ne font que lire ne changent pas.

## Importer un VI LabVIEW

Importez un `.vi` dans la boîte de dialogue Import de l'éditeur (ou `import_vi` via MCP, ou `POST /flows/import-vi`). FlowLab lit ce qu'il peut et liste, avant d'ajouter quoi que ce soit, ce qu'il ne reprend pas. Lisez docs/labview-import.md : il dit exactement ce qui est repris et ce qui ne l'est pas. En bref : le nom du VI, sa description, sa version, les noms de la face avant et les VI appelés arrivent sous forme de note dans un flux à part. Les liaisons et primitives du diagramme de blocs non, donc le diagramme est à vous de le dessiner avec ces noms à côté.
