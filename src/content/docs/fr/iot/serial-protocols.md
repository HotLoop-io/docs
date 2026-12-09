---
title: "Appareils série et protocoles texte"
description: "Mettez en ligne récepteurs AV, projecteurs, écrans, matrices, éclairage et piscines avec un seul pilote. Écrivez, testez et partagez vos définitions."
---

Beaucoup d'équipements parlent par lignes de texte ou par trames simples sur un socket ou un port série. Cela inclut les récepteurs AV, projecteurs, écrans, matrices de commutation, processeurs d'éclairage et contrôleurs de piscine et d'alarme. HotLoop a un seul pilote pour tous, `serialdef`, et le protocole n'est pas dans le pilote. C'est une **définition** écrite dans HotLoop. Elle comprend un petit fichier YAML pour le cadrage. Elle comprend un script Lua facultatif en bac à sable pour ce qu'un modèle ne peut pas dire. Elle comprend des vecteurs de test qui doivent passer avant l'enregistrement. Environ vingt-cinq familles sont fournies. N'importe qui peut en écrire une, l'ajouter et la partager.

## Ajouter un appareil

1. Ajoutez un appareil avec le protocole `serialdef`.
2. L'adresse dit où et comment, comme le montre ce tableau :

| Adresse | Ce qu'elle fait |
|---|---|
| `192.168.1.40` ou `192.168.1.40:23` | un protocole texte sur un socket, sur le port de la définition quand aucun n'est donné |
| `tcp://host:4999` | la même chose, dite à voix haute ; aussi un adaptateur série en mode socket simple |
| `rfc2217://host:4001` | un port série sur un adaptateur réseau qui parle RFC 2217. La vitesse, les bits de données, la parité et les bits d'arrêt sont envoyés à l'adaptateur, donc les réglages de la définition atteignent la ligne |
| `serial:/dev/ttyUSB0`, `/dev/ttyUSB0`, `COM3` | un port série de cette machine, comme un adaptateur USB |

3. Les options : `{"definition":"denon-avr-telnet"}`. Toutes suivent. `definition` est l'id. `version` fixe une version, et vide donne la plus récente. `transport` (`type`, `port`, `baud`, `dataBits`, `parity`, `stopBits`) remplace les réglages de ligne de la définition. `username`, `password` et `setId` vont au script de la définition. Celui-ci les lit comme `opts.username`, `opts.password` et `opts.id`. `staleSeconds` fait lire comme mauvais un état plus ancien que cela.
4. Tags. L'adresse d'un tag est un **état** que lit la définition (`power`, `volume`). Ou c'est une **action** que la définition peut envoyer. Exemples : `action:power_on` et `action:output_set?id=3` avec des paramètres fixes. Un état est en lecture seule sauf si une action de la définition dit qu'elle le `sets`. Alors écrire le tag envoie cette action avec la valeur écrite. Browse liste chaque état et action de la définition.

La même définition fonctionne sans changement sur un socket, un adaptateur série réseau et un port série USB. Seule l'adresse (et les réglages de ligne) change. Une ligne qui est active avec un appareil devenu silencieux est déclarée tombée. Cela arrive quand l'appareil n'a rien dit pendant trois fois son interrogation la plus lente. Le runtime se reconnecte alors, comme pour tout pilote.

Modbus n'est pas un protocole texte. Le pilote Modbus de HotLoop parle déjà Modbus TCP, RTU et RTU encapsulé dans TCP. Donc un adaptateur dans son mode Modbus (un USR-W610, une passerelle Waveshare, un Elfin EW11) est un appareil Modbus. Le pilote texte sert aux modes brut et RFC 2217 de l'adaptateur.

## Une définition

```yaml
id: denon-avr-telnet            # lower case; the name a device's options use
version: 1.0.0                  # semver; every save is a new version, never a replacement
label: Denon AVR (telnet or RS-232)
transport: { type: tcp, port: 23, baud: 9600 }     # tcp, rfc2217 or serial; the device can override
framing:
  encoding: ascii               # ascii, utf8 or binary
  terminator: "\r"              # ends a frame, both ways; send_terminator to differ
  idle_timeout_ms: 200          # or end a frame after this much silence
  gap_ms: 50                    # least time between two commands sent
checksum: none                  # none, sum8, neg8, xor8, crc16-modbus, crc16-xmodem, crc32
polling:
  - { command: "PW?", every_s: 30 }
map:
  - action: power_on
    format: "PWON"
  - action: volume_set
    format: "MV{volume:02d}"    # {name:03d}, {name:02x}, {name:.1f}, {name:s}; {{ and }} are braces
    param: volume               # what the one value written to a tag is called in the format
    sets: volume                # writing the tag called volume sends this
  - state: power
    match: "^PW(ON|STANDBY)$"   # a regular expression (Go's syntax)
    value: "$1"                 # default: group 1, or the whole match
tests:
  - { in: "PWON\r", state: { power: "ON" } }
  - { action: power_on, out: "PWON\r" }
```

Tout ce qu'une définition peut dire :

* **transport** : `type`, `port`, `baud`, `data_bits`, `parity` (`none`, `even`, `odd`), `stop_bits`.
* **framing** : `encoding`, `terminator`, `send_terminator`, `fixed_length`, `idle_timeout_ms`, `max_frame`, `gap_ms` et `reply_timeout_ms`. `max_frame` vaut 4096 par défaut, et une ligne qui ne finit jamais est coupée là. `reply_timeout_ms` vaut 2000 par défaut. Un script `frame()` peut cadrer ce qu'ils ne peuvent pas.
* **checksum** : un nom, ou `{type, encode: raw|hex, lower}`. Il est ajouté à ce qui est envoyé (avant le terminateur), et sur ce qui est reçu il est vérifié et retiré. Une trame avec un mauvais contrôle est écartée et comptée, et ses états ne sont pas lus. `verify: false` garde le retrait et supprime le contrôle.
* **connect** : commandes envoyées chaque fois que la session s'ouvre. **chat** : paires `{match, send}` qui répondent à une invite que l'appareil laisse sans terminer la ligne (`login:`), une fois par session. **keepalive** : une interrogation envoyée seulement sur une ligne silencieuse.
* **polling** : `command` (texte littéral, avec le contrôle et le terminateur ajoutés) ou `action` (une action de la table), `every_s` et `reply`. `reply` est une expression que la réponse doit satisfaire.
* **map** : règles `action` (`format`, `param`, `sets`, `reply`) et règles `state` (`match`, `value`, `lookup`). Un nom d'état peut porter ce que la correspondance a trouvé : `state: "zone${1}_volume"`. Chaque règle d'état qui correspond à une trame fixe son état, donc une trame peut en fixer plusieurs.
* **ref** (dans une entrée d'interrogation ou une règle de mappage) : l'endroit où le document du fabricant montre la commande, sous la forme `p.<page>: <text>`. C'est de la documentation, et le constructeur par IA la remplit.
* **discovery** : ce que l'on sait pour trouver l'appareil (`method`, `name`) ; elle décrit, et l'adresse connecte.
* **tests** : vecteurs de test. Le vecteur `{in, state}` injecte des octets (`in_hex` pour le binaire) et vérifie les états qu'ils donnent. Le vecteur `{in, ignored: true}` dit qu'ils n'en donnent aucun. Le vecteur `{in, dropped: true}` dit que la trame est refusée (un mauvais contrôle). Le vecteur `{action, params, out}` vérifie les octets qu'envoie une action.
* **script** : Lua, ci-dessous.

Une clé qu'utilise une définition et que HotLoop ne connaît pas est une erreur. Il en va de même pour chaque expression régulière qui ne compile pas. De même pour un format avec un champ qu'il ne peut pas remplir. De même pour un contrôle qu'il n'a pas. De même pour une définition sans vecteurs de test. Tous les problèmes sont signalés, pas seulement le premier.

## La moitié Lua

Pour ce que YAML ne peut pas dire : un en-tête préfixé de sa longueur, un contrôle sur une partie d'une trame, une réponse binaire, du JSON. Le script est du Lua 5.3, exécuté par un Lua écrit en Go, sans cgo et sans bibliothèque C. Lua 5.3 a ce qu'il faut à un protocole : entiers 64 bits et opérateurs de bits. Il a `string.pack` et `string.unpack`. Chaque appel dans un script reçoit un budget de cycles CPU, de mémoire et de temps réel. La machine virtuelle l'arrête à l'instant où l'un est épuisé, où qu'il en soit. Cela couvre un `while true do end` et une recherche de motif qui ne finit jamais. Cela couvre une chaîne doublée jusqu'à ce que la machine manque de mémoire. L'erreur dit lequel. La trame est perdue, et le pilote et toutes les autres connexions restent actifs.

Un script voit `base`, `string`, `table`, `math` et `utf8`, et rien d'autre. Il n'a ni `io`, `os`, `package`, `debug` ni `coroutine`. Il n'a ni `load`, `dofile`, `loadfile`, `require` ni `print`. Il n'y a ni fichier, ni processus, ni réseau, ni moyen de charger plus de code. Sa seule sortie est `hl`. Elle offre `hl.sum8`, `hl.neg8` et `hl.xor8`. Elle offre `hl.crc16_modbus`, `hl.crc16_xmodem` et `hl.crc32`. Chacune renvoie les octets de contrôle bruts. Elle offre aussi `hl.md5`, `hl.sha256`, `hl.hex`, `hl.unhex`, `hl.json_decode`, `hl.json_encode` et `hl.log`. On lui parle de l'appareil comme `opts` (`opts.username`, `opts.password`, `opts.id`).

Les hooks, tous facultatifs, tous des fonctions globales :

| Hook | Appelé | Renvoie |
|---|---|---|
| `frame(buf)` | avec les octets reçus jusqu'ici | combien d'octets de `buf` forment une trame complète ; `0` s'il en faut plus ; un nombre négatif pour jeter autant d'octets |
| `parse(frame)` | avec chaque trame (le contrôle déjà vérifié et retiré) | une table de `state = value`, ou rien |
| `format(action, params)` | pour une action dont l'entrée de la table n'a pas de `format` | les octets à envoyer, exactement (le script possède le cadrage) |
| `on_connect()` | à l'ouverture de la session | une liste de chaînes d'octets à envoyer |
| `prepare(text)` | pour le texte qui part, avant son contrôle et son terminateur | le texte à envoyer : un préfixe de longueur, un jeton de connexion |

Limites par appel : 5 000 000 de cycles, 16 Mio et 250 ms.

## L'éditeur et la console en direct

**Build, Serial protocols** est la bibliothèque. Elle montre ce qui est fourni, ce que cette usine a écrit ou installé, ce que parle chacune, et qui l'utilise. Ouvrez-en une pour la modifier. La définition est vérifiée au fil de la saisie. Chaque problème s'affiche, et chaque vecteur de test s'exécute comme il le ferait dans le pilote. **Une définition ne peut pas être enregistrée tant que ses vecteurs de test ne passent pas**. Enregistrer fait toujours une nouvelle version, et la version du fichier doit être supérieure à la plus récente. Celles qui sont fournies sont en lecture seule ; copiez-en une pour la modifier.

La console est à droite de l'éditeur. Donnez-lui une adresse et elle se connecte avec le brouillon. Elle montre chaque octet envoyé et reçu (texte et hex), chaque état donné par les trames et chaque erreur. Elle envoie du texte (le terminateur et le contrôle sont ajoutés ; "exactement comme saisi" et hex existent aussi). Elle envoie une action avec ses paramètres. Elle attend une réponse qui correspond à une expression que vous donnez. Ou rattachez-vous à un appareil qui exécute déjà la définition, pour observer et envoyer par sa propre session. Un port série, ou un appareil qui n'accepte qu'un client, ne peut pas être ouvert deux fois. La console envoie des octets à des équipements, donc c'est `protocols.console`, réservé à l'administrateur.

## Le partage

Une définition voyage comme un **bundle**. `GET /api/protocols/defs/{id}/bundle` fabrique le fichier. `POST /api/protocols/defs/import` en installe un. Un bundle porte la signature d'un signataire. Les signataires auxquels un nœud fait confiance sont dans le fichier que nomme `HOTLOOP_PROTOCOL_SIGNERS`. Il contient un `name base64-ed25519-public-key` par ligne. Un bundle dont la signature se vérifie est installé comme **signed** et s'exécute avec la confiance de ceux qui sont fournis. Un bundle sans signature est installé comme **community**. Il s'exécute quand même, mais dans le bac à sable avec la moitié du budget et sans identifiants (`opts` ne contient que `id`). Il porte le badge jusqu'à ce qu'un relecteur le signe. Une signature présente et fausse est refusée. Un utilisateur peut toujours garder une définition privée : une définition enregistrée ici est celle de l'usine.

### La bibliothèque de l'App Store

L'App Store EmberNet publie un **catalogue** de définitions. C'est `https://hotloop.io/protocols/index.json` et un paquet par définition sous `bundles/`. La boutique signe chacun en **ML-DSA-87** (FIPS 204). La clé publique de la boutique est intégrée à chaque HotLoop, donc ce qu'elle a signé est de confiance sans rien configurer. Un signataire Ed25519 classique dans `HOTLOOP_PROTOCOL_SIGNERS` fonctionne encore en repli. Le type d'une signature se reconnaît à sa longueur. **Build, Serial protocols, App Store library** le liste. Elle dit pour chaque entrée si elle est incluse, installée, a une mise à jour ou est disponible. Un administrateur en installe une d'un clic. Le nœud vérifie la somme de contrôle du paquet par rapport à l'index, et sa signature, avant de rien stocker. Il exécute les mêmes vecteurs de test qu'à l'enregistrement. `HOTLOOP_PROTOCOL_CATALOGUE` oriente un nœud vers un miroir.

Le catalogue porte toutes les définitions livrées, pour qu'un nœud en retard voie ce que la boutique a. Il porte aussi celles qui ne vivent que dans le catalogue (`protocols/` dans le dépôt, comme `atlona-matrix`). Un id livré est en lecture seule, donc une mise à jour arrive avec la version suivante. Une définition propre au catalogue se met à jour toute seule. `protopublish publish` écrit le catalogue. Il exécute chaque vecteur de test de chaque définition et refuse celle qui échoue. Il signe et vérifie la signature qu'il vient de faire. Il écrit les fichiers, qui sont publiés avec le site de la boutique.

Partager dans l'autre sens : **Bundle** sur n'importe quelle définition écrit le fichier. La revue de la boutique est la signature. Une définition revue arrive dans le catalogue comme les autres.

### Le constructeur de définitions par IA

**Build, Serial protocols, Draft with AI** : choisissez le document de protocole du fabricant et dites à quoi il sert. Ce peut être un PDF ou un fichier texte. Le nœud lit les pages qui ressemblent le plus à une référence de commandes. Il demande à un modèle une définition et des vecteurs de test. Il soumet le brouillon aux mêmes contrôles que celui d'une personne. Le brouillon s'analyse, il tient ensemble et chaque vecteur passe. Le document l'emporte. Chaque commande, requête et entrée d'interrogation du brouillon cite la page d'où elle vient, comme `ref: "p.8: MV80"`. Toute définition peut porter cette clé, et elle ne change rien à ce que fait le driver. Un brouillon est vérifié contre le texte donné au modèle. Une commande sans citation retourne au modèle avec la commande nommée. Il en va de même d'une commande qui cite une page non montrée au modèle. Il en va de même d'un texte cité qui n'est pas sur cette page. Il en va de même d'une commande dont le texte propre n'est pas sur la page. Un terminateur que le document contredit retourne aussi. Par exemple, des commandes se terminant par CR, aucun saut de ligne nulle part, et un terminateur CR LF. Un brouillon qui échoue à un contrôle retourne au modèle avec ce qui a échoué, jusqu'à trois fois. Ce qui s'ouvre dans l'éditeur est le dernier brouillon, avec ses problèmes s'il en a encore. C'est un point de départ qui appartient à la personne. Essayez-le sur l'appareil dans la console en direct avant de l'enregistrer. Le modèle vient de trois réglages. Ce sont `HOTLOOP_AI_KEY` (ou `HOTLOOP_AI_KEY_FILE`), `HOTLOOP_AI_BASE_URL` et `HOTLOOP_AI_MODEL`. L'URL de base est toute API compatible OpenAI, celle de DeepInfra par défaut. Le document est envoyé à ce service, et seulement quand quelqu'un demande un brouillon.

## Ce qui est fourni

Chaque définition est fournie avec des vecteurs de test qui doivent passer. Environ vingt-cinq familles sont dans la boîte :

| Famille | Comment elle parle |
|---|---|
| Denon AVR (`denon-avr-telnet`) | ASCII, CR, TCP 23 |
| Marantz AVR (`marantz-avr-telnet`) | le même jeu de commandes que Denon |
| Onkyo, Integra, Pioneer (`onkyo-eiscp`) | eISCP, TCP 60128, un en-tête de 16 octets, un court script |
| Yamaha YNCA (`yamaha-ynca`) | `@SUBUNIT:FUNCTION=VALUE`, CRLF, TCP 50000 |
| PJLink (`pjlink`) | ASCII, TCP 4352, avec la poignée de main de mot de passe md5 |
| Epson ESC/VP21 (`epson-escvp21`) | ASCII, CR, RS-232 |
| Sony ADCP (`sony-adcp-projector`) | ASCII, TCP 53595 |
| BenQ (`benq-projector-rs232`) | `\r*pow=on#\r` |
| Sony Bravia (`sony-bravia-simple-ip`) | Simple IP, lignes de 24 octets, TCP 20060 |
| LG professionnel (`lg-commercial-display`) | `ka 00 01`, les réponses se terminent par `x` |
| Samsung MDC (`samsung-mdc`) | binaire, 0xAA, une somme, un script |
| Lutron Integration (`lutron-integration`) | `#OUTPUT,3,1,75`, connexion telnet |
| Global Cache iTach (`globalcache-itach`) | ASCII, TCP 4998 |
| Russound RIO (`russound-rio`) | `GET`/`SET`/`WATCH`, TCP 9621 |
| Nuvo Grand Concerto (`nuvo-grand-concerto`) | `*Z1VOL33`, `#Z1,ON,SRC4,VOL60`, 57600 |
| Pentair IntelliCenter (`pentair-intellicenter`) | JSON délimité par des sauts de ligne, TCP 6681, un script |
| Jandy AquaLink RS (`jandy-aqualink-rs`) | `#POOLTMP ?` et `!00 POOLTMP = 75 F` sur le RS Serial Adapter |
| CoolMasterNet (`coolmasternet`) | `ls2`, `on L1.100` |
| Elk M1 (`elk-m1`) | `06as0066`, une longueur et un contrôle à deux chiffres, un script |
| DSC IT-100 (`dsc-it100`) | commandes à trois chiffres, un contrôle à deux chiffres |
| Extron SIS (`extron-sis`) | `2!`, `In2 All` |
| Kramer Protocol 3000 (`kramer-protocol-3000`) | `#ROUTE 1,1,2`, `~01@ROUTE 1,1,2 OK` |
| Victron VE.Direct (`victron-vedirect`) | mode texte, un champ par ligne |
| Anthem MRX (`anthem-mrx`) | `Z1POW1;` |
| Rotel (`rotel-ascii`) | `power_on!`, `power=on$` |

Tout ce qui parle texte ou trames simples est une définition que vous écrivez dans l'éditeur, face à l'appareil. Les transports ont été exécutés face à un logiciel écrit par quelqu'un d'autre : voir [Protocoles texte et série](/fr/iot/protocols/).

## Trouver un adaptateur et partager sa ligne

**Le trouver.** Avec le sondage actif sur un réseau (voir [Découverte réseau](/fr/iot/network-discovery/)), HotLoop envoie la recherche propre aux serveurs série. Le réglage est `HOTLOOP_NETDISC_PROBE_NETWORKS`. La recherche part en UDP vers l'adresse de diffusion de ce réseau sur le port 48899. Ce qui répond est une trouvaille sur l'écran Discovered. L'une est un USR IoT USR-W610 (mot-clé `www.usr.cn`, tiré de son manuel). Une autre est un module Hi-Flying, dont la gamme Elfin est faite (`HF-A11ASSISTHREAD`). HotLoop ne scanne jamais, et n'interroge jamais un réseau qu'on ne lui a pas indiqué. Une trouvaille est une proposition. HotLoop ne peut pas savoir ce qui est sur la ligne série de l'adaptateur, donc l'accepter ne crée aucun appareil. La carte dit d'en ajouter un avec le protocole `serialdef`, l'adresse de l'adaptateur et la définition de l'équipement. Rien n'ouvre un port sur un routeur. Le nœud appelle l'adaptateur depuis l'intérieur du LAN, et le trafic de l'adaptateur y reste.

**Partager la ligne.** Le port TCP d'un serveur série et un port série n'acceptent qu'un programme à la fois. HotLoop est ce programme. Réglez `"virtualTty": "/run/hotloop/tty/avr"` dans les options de l'appareil. HotLoop crée un périphérique série à ce chemin. C'est un lien vers un pseudo-terminal, Linux seulement. Les autres programmes du nœud l'ouvrent comme `/dev/ttyUSB0`. Ce que l'appareil dit sur la ligne leur parvient comme à HotLoop. Ce qu'ils écrivent sort par la même ligne. La ligne est partagée et non possédée. Un programme qui y écrit parle à l'appareil au milieu de l'interrogation de HotLoop. Il entend aussi les réponses de HotLoop. Le périphérique est recréé, au même chemin, à chaque reconnexion de HotLoop, et supprimé quand l'appareil est fermé. Un chemin qui n'est pas un lien de ce type n'est jamais remplacé. Sous un conteneur, donnez à l'autre programme le même répertoire.
