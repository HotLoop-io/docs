---
title: "Appareils série et protocoles texte"
description: "Mettez en ligne récepteurs AV, projecteurs, écrans, matrices, éclairage et piscines avec un seul pilote. Écrivez, testez et partagez vos définitions."
---

Chaque récepteur AV, projecteur et contrôleur de piscine parle son propre protocole texte : un pilote par marque n'en finirait jamais. HotLoop a un seul pilote pour tous, `serialdef`, et le protocole vit hors du pilote. C'est une **définition** écrite dans HotLoop. Un petit fichier YAML contient le cadrage, et un script Lua en bac à sable, facultatif, contient ce qu'un modèle ne peut pas dire. Des vecteurs de test doivent passer avant l'enregistrement de la définition. Environ vingt-cinq familles sont livrées, et chacun peut en écrire une, l'ajouter et la partager.

Le pilote couvre les équipements qui parlent par lignes de texte ou par trames simples sur un socket ou un port série : récepteurs AV, projecteurs, écrans, matrices de commutation, processeurs d'éclairage, contrôleurs de piscine et d'alarme.

## Mettre en ligne un appareil à protocole texte en quatre étapes

1. Ajoutez un appareil avec le protocole `serialdef`.
2. L'adresse dit où et comment, comme le montre ce tableau :

| Adresse | Ce qu'elle fait |
|---|---|
| `192.168.1.40` ou `192.168.1.40:23` | un protocole texte sur un socket, sur le port de la définition quand aucun n'est donné |
| `tcp://host:4999` | la même chose, dite à voix haute ; aussi un adaptateur série en mode socket simple |
| `rfc2217://host:4001` | un port série sur un adaptateur réseau qui parle RFC 2217. La vitesse, les bits de données, la parité et les bits d'arrêt sont envoyés à l'adaptateur, donc les réglages de la définition atteignent la ligne |
| `serial:/dev/ttyUSB0`, `/dev/ttyUSB0`, `COM3` | un port série de cette machine, comme un adaptateur USB |

3. Choisissez les options, par exemple `{"definition":"denon-avr-telnet"}`. Voici toutes les options de l'étape 3.

* `definition` est l'id.
* `version` fixe une version, et vide veut dire la plus récente.
* `transport` (`type`, `port`, `baud`, `dataBits`, `parity`, `stopBits`) remplace les réglages de ligne propres à la définition.
* `username`, `password` et `setId` vont au script de la définition, qui les lit comme `opts.username`, `opts.password` et `opts.id`.
* `staleSeconds` fait lire mauvais un état plus ancien que cela.

4. Ajoutez des tags. L'adresse d'un tag est un **état** que la définition lit (`power`, `volume`). Ce peut aussi être une **action** que la définition envoie, par exemple `action:power_on` et `action:output_set?id=3` avec des paramètres fixes. Un état est en lecture seule, sauf si une action de la définition dit qu'elle le `sets`. Écrire le tag envoie alors cette action avec la valeur écrite. Parcourir liste chaque état et chaque action de la définition.

La même définition tourne telle quelle sur un socket, un adaptateur série réseau et un port série USB : seuls l'adresse et les réglages de ligne changent. Un appareil peut se taire alors que sa ligne reste active. HotLoop déclare la ligne tombée quand l'appareil n'a rien dit depuis trois fois son interrogation la plus lente, et le runtime se reconnecte alors, comme pour tout pilote.

Modbus n'est pas un protocole texte. Le pilote Modbus de HotLoop parle déjà Modbus TCP, RTU et RTU encapsulé sur TCP : un adaptateur dans son mode Modbus (un USR-W610, une passerelle Waveshare, un Elfin EW11) est donc un appareil Modbus. Utilisez le pilote texte pour les modes brut et RFC 2217 de l'adaptateur.

## Une définition est un fichier YAML avec sa propre preuve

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

* **transport** : `type`, `port`, `baud`, `data_bits`, `parity` (`none`, `even`, `odd`) et `stop_bits`.
* **framing** : `encoding`, `terminator`, `send_terminator`, `fixed_length`, `idle_timeout_ms`, `max_frame`, `gap_ms` et `reply_timeout_ms`. `max_frame` vaut 4096 par défaut, et une ligne qui ne finit jamais est coupée là. `reply_timeout_ms` vaut 2000 par défaut, et un `frame()` de script cadre ce que ces clés ne peuvent pas cadrer.
* **checksum** : un nom, ou `{type, encode: raw|hex, lower}`. La somme de contrôle est ajoutée à ce qui est envoyé, avant le terminateur. Sur ce qui est reçu, elle est vérifiée et retirée. Une trame à mauvaise somme est abandonnée et comptée, et ses états ne sont pas lus. `verify: false` garde le retrait et supprime la vérification.
* **connect** : des commandes envoyées chaque fois que la session s'ouvre.
* **chat** : des paires `{match, send}` qui répondent à une invite que l'appareil laisse sans finir la ligne (`login:`), une fois par session.
* **keepalive** : une interrogation envoyée seulement sur une ligne silencieuse.
* **polling** : `command` (texte littéral, avec le contrôle et le terminateur ajoutés) ou `action` (une action de la table), `every_s` et `reply`. `reply` est une expression que la réponse doit satisfaire.
* **map** : des règles `action` (`format`, `param`, `sets`, `reply`) et des règles `state` (`match`, `value`, `lookup`). Un nom d'état porte ce que la correspondance a trouvé, comme dans `state: "zone${1}_volume"`. Chaque règle d'état qui correspond à une trame règle son état : une trame en règle donc plusieurs.
* **ref** (dans une entrée d'interrogation ou une règle de mappage) : l'endroit où le document du fabricant montre la commande, sous la forme `p.<page>: <text>`. C'est de la documentation, et le constructeur par IA la remplit.
* **discovery** : ce que l'on sait pour trouver l'appareil (`method`, `name`). Elle décrit l'appareil, et l'adresse connecte.
* **tests** : vecteurs de test. Le vecteur `{in, state}` injecte des octets (`in_hex` pour le binaire) et vérifie les états qu'ils donnent. Le vecteur `{in, ignored: true}` dit qu'ils n'en donnent aucun. Le vecteur `{in, dropped: true}` dit que la trame est refusée (un mauvais contrôle). Le vecteur `{action, params, out}` vérifie les octets qu'envoie une action.
* **script** : Lua, ci-dessous.

HotLoop signale chaque problème d'un coup, pas seulement le premier. Ces cas sont des erreurs :

* Une clé inconnue.
* Une expression régulière qui ne compile pas.
* Un format avec un champ qu'il ne peut pas remplir.
* Une somme de contrôle que HotLoop n'a pas.
* Une définition sans vecteurs de test.

## Ajouter un script Lua pour ce que le YAML ne peut pas dire

Un en-tête préfixé par sa longueur, une somme de contrôle sur une partie d'une trame, une réponse binaire et du JSON exigent tous un script. Le script est du Lua 5.3, exécuté par un Lua écrit en Go, sans cgo ni bibliothèque C. Le Lua 5.3 a ce qu'il faut à un protocole : des entiers 64 bits et des opérateurs de bits. Il a aussi `string.pack` et `string.unpack`.

Chaque appel dans un script reçoit un budget de ticks de processeur, de mémoire et de temps réel. La VM arrête le script à l'instant où l'un est épuisé, où qu'il en soit. Cela arrête un `while true do end`, une recherche de motif sans fin et une chaîne doublée jusqu'à ce que la machine manque de mémoire. L'erreur dit lequel. La trame est perdue, et le pilote et toutes les autres connexions restent actifs.

Un script voit `base`, `string`, `table`, `math` et `utf8`, et rien d'autre. Il n'a ni `io`, ni `os`, ni `package`, ni `debug`, ni `coroutine`. Il n'a ni `load`, ni `dofile`, ni `loadfile`, ni `require`, ni `print`. Il n'a ni fichier, ni processus, ni réseau, et ne peut pas charger davantage de code. Sa seule sortie est `hl`, qui offre `hl.sum8`, `hl.neg8` et `hl.xor8`. Il offre `hl.crc16_modbus`, `hl.crc16_xmodem` et `hl.crc32`, et chacun renvoie les octets de contrôle bruts. Il offre aussi `hl.md5`, `hl.sha256`, `hl.hex`, `hl.unhex`, `hl.json_decode`, `hl.json_encode` et `hl.log`. L'appareil atteint le script sous le nom `opts` (`opts.username`, `opts.password`, `opts.id`).

Les hooks sont tous facultatifs, et tous sont des fonctions globales :

| Hook | Appelé | Renvoie |
|---|---|---|
| `frame(buf)` | avec les octets reçus jusqu'ici | combien d'octets de `buf` forment une trame complète ; `0` s'il en faut plus ; un nombre négatif pour jeter autant d'octets |
| `parse(frame)` | avec chaque trame (le contrôle déjà vérifié et retiré) | une table de `state = value`, ou rien |
| `format(action, params)` | pour une action dont l'entrée de la table n'a pas de `format` | les octets à envoyer, exactement (le script possède le cadrage) |
| `on_connect()` | à l'ouverture de la session | une liste de chaînes d'octets à envoyer |
| `prepare(text)` | pour le texte qui part, avant son contrôle et son terminateur | le texte à envoyer : un préfixe de longueur, un jeton de connexion |

Limites par appel : 5 000 000 de cycles, 16 Mio et 250 ms.

## Écrire la définition et la regarder tourner contre l'appareil réel

**Build, Protocoles série** est la bibliothèque. Elle montre ce qui est livré, ce que cette usine a écrit ou installé, ce que chacun parle, et qui l'utilise. Ouvrez-en une pour la modifier. La définition est vérifiée pendant la frappe : chaque problème s'affiche, et chaque vecteur de test tourne comme il tournerait dans le pilote. **Une définition ne peut pas être enregistrée tant que ses vecteurs de test ne passent pas**. Enregistrer crée toujours une nouvelle version, et la version du fichier doit être supérieure à la plus récente. Celles qui sont livrées sont en lecture seule : copiez-en une pour la modifier.

La console est à droite de l'éditeur. Donnez-lui une adresse et elle se connecte avec le brouillon. Elle montre chaque octet envoyé et reçu (texte et hexadécimal), chaque état que les trames ont donné et chaque erreur. Elle envoie du texte, avec le terminateur et la somme de contrôle ajoutés, ou exactement tel que tapé, ou en hexadécimal. Elle envoie une action avec ses paramètres. Elle attend une réponse qui correspond à une expression que vous donnez. Vous pouvez aussi vous attacher à un appareil qui exécute déjà la définition, pour regarder et envoyer par sa propre session. Un port série, ou un appareil qui n'admet qu'un client, ne peut pas être ouvert deux fois. La console envoie des octets à un équipement : c'est donc `protocols.console`, admin.

## Partager une définition sous forme de bundle signé

Une définition voyage sous forme de **bundle**, et un bundle porte la signature d'un signataire. `GET /api/protocols/defs/{id}/bundle` crée le fichier, et `POST /api/protocols/defs/import` en installe un. Les signataires auxquels un nœud fait confiance sont dans le fichier que nomme `HOTLOOP_PROTOCOL_SIGNERS`. Il contient une ligne `name base64-ed25519-public-key` par signataire.

Un bundle dont la signature est valide est installé comme **signed**, et il tourne avec la confiance de ceux qui sont livrés. Un bundle sans signature est installé comme **community** : il tourne quand même, dans le bac à sable, avec la moitié du budget et sans identifiants (`opts` ne contient que `id`). Il porte ce badge jusqu'à ce qu'un relecteur le signe. Une signature présente et fausse est refusée. Un utilisateur peut toujours garder une définition privée, car une définition enregistrée ici est celle de l'usine.

### Installer une définition relue depuis la bibliothèque du Store

Le Store EmberNET publie un **catalogue** de définitions. L'index est `https://hotloop.io/protocols/index.json`, et chaque définition a un bundle sous `bundles/`. Le Store signe chacun avec **ML-DSA-87** (FIPS 204). La clé publique du Store est intégrée à chaque HotLoop : ce qu'il a signé est donc fiable sans aucune configuration. Un signataire Ed25519 classique dans `HOTLOOP_PROTOCOL_SIGNERS` fonctionne toujours en repli. Le type d'une signature se reconnaît à sa longueur.

**Build, Protocoles série, Bibliothèque du Store** liste le catalogue. Elle dit pour chaque entrée si elle est incluse, installée, a une mise à jour ou est disponible. Un admin en installe une d'un clic. Le nœud vérifie la somme de contrôle du bundle contre l'index, et sa signature, avant que quoi que ce soit soit stocké. Il exécute les mêmes vecteurs de test qu'à l'enregistrement. `HOTLOOP_PROTOCOL_CATALOGUE` oriente un nœud vers un miroir.

Le catalogue porte chaque définition livrée : un nœud en retard peut donc voir ce que le Store a. Il porte aussi celles qui ne vivent que dans le catalogue (`protocols/` dans le dépôt, comme `atlona-matrix`). Un id livré est en lecture seule : sa mise à jour arrive donc avec la version suivante. Une définition propre au catalogue se met à jour toute seule.

`protopublish publish` écrit le catalogue. Il exécute chaque vecteur de test de chaque définition et en refuse une qui échoue. Il signe, vérifie la signature qu'il vient de faire et écrit les fichiers, qui sont publiés avec le site du Store.

Le partage marche aussi dans l'autre sens : **Bundle** sur une définition écrit le fichier. La relecture du Store est l'étape de signature : une définition relue arrive donc dans le catalogue comme les autres.

### Rédiger une définition à partir du document de protocole du fabricant

Dans **Build, Protocoles série**, choisissez **Rédiger avec l'IA** et dites à quoi sert la définition. Choisissez le document de protocole du fabricant, un PDF ou un fichier texte. Le nœud lit les pages qui ressemblent le plus à une référence de commandes. Il demande à un modèle une définition et des vecteurs de test, puis fait passer le brouillon par les mêmes contrôles qu'un brouillon humain : le brouillon s'analyse, il tient ensemble, et chaque vecteur passe.

Le document l'emporte. Chaque entrée de commande, de requête et d'interrogation du brouillon cite la page dont elle vient, comme `ref: "p.8: MV80"`. N'importe quelle définition peut porter cette clé, et elle ne change rien à ce que fait le pilote. Un brouillon est vérifié contre le texte qu'on a donné au modèle. Il retourne au modèle avec la commande nommée quand l'un de ces cas se présente :

* Une commande n'a pas de citation.
* Une commande cite une page que le modèle n'a pas vue.
* Un texte cité ne figure pas sur cette page.
* Le texte propre d'une commande ne figure pas sur la page.
* Un terminateur contredit le document : par exemple des commandes terminées par CR sans aucun saut de ligne nulle part et un terminateur CR LF.

Un brouillon qui échoue à un contrôle retourne au modèle avec ce qui a échoué, jusqu'à trois fois. Ce qui s'ouvre dans l'éditeur est le dernier brouillon, avec ses problèmes s'il en a encore. C'est un point de départ que la personne possède : essayez-le contre l'appareil dans la console en direct avant de l'enregistrer.

Trois réglages choisissent le modèle :

* `HOTLOOP_AI_KEY` (ou `HOTLOOP_AI_KEY_FILE`) est la clé.
* `HOTLOOP_AI_BASE_URL` est n'importe quelle API compatible OpenAI, celle de DeepInfra par défaut.
* `HOTLOOP_AI_MODEL` est le modèle. Le document est envoyé à ce service, et seulement quand quelqu'un demande un brouillon.

## Partir de l'une des quelque vingt-cinq familles livrées avec leurs vecteurs de test

Chaque définition est fournie avec des vecteurs de test qui doivent passer. Environ vingt-cinq familles sont dans la boîte :

| Famille | Comment elle parle |
|---|---|
| Denon AVR (`denon-avr-telnet`) | ASCII, CR, TCP 23, avec `PW`, `MV` et son demi-pas, `MU`, `SI`, `ZM` et `MS` |
| Marantz AVR (`marantz-avr-telnet`) | le même jeu de commandes que Denon |
| Onkyo, Integra, Pioneer (`onkyo-eiscp`) | eISCP, TCP 60128, un en-tête de 16 octets, un court script |
| Yamaha YNCA (`yamaha-ynca`) | `@SUBUNIT:FUNCTION=VALUE`, CRLF, TCP 50000 |
| PJLink (`pjlink`) | ASCII, TCP 4352, avec la poignée de main par mot de passe md5, `POWR`, `AVMT` et la réponse d'erreur `ERRA` |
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

**Le trouver.** Activez le sondage actif pour un réseau et HotLoop envoie la recherche propre aux serveurs série. Le réglage est `HOTLOOP_NETDISC_PROBE_NETWORKS`, et [Découverte réseau](/fr/iot/network-discovery/) le détaille. La recherche part en UDP vers l'adresse de diffusion de ce réseau, sur le port 48899. Ce qui répond est une trouvaille sur l'écran Discovered : par exemple un USR IoT USR-W610 (mot-clé `www.usr.cn`, d'après son manuel), ou un module Hi-Flying, dont est faite la gamme Elfin (`HF-A11ASSISTHREAD`). HotLoop ne scanne jamais et n'interroge jamais un réseau qu'on ne lui a pas indiqué.

Une trouvaille est une proposition. HotLoop ne peut pas savoir ce qui se trouve sur la ligne série de l'adaptateur : accepter une trouvaille ne crée donc aucun appareil. La carte dit d'en ajouter un avec le protocole `serialdef`, l'adresse de l'adaptateur et la définition de l'équipement. Rien n'ouvre un port sur un routeur : le nœud appelle l'adaptateur depuis l'intérieur du LAN, si bien que le trafic de l'adaptateur y reste.

**Partager la ligne.** Le port TCP d'un serveur série et un port série n'acceptent qu'un programme à la fois, et ce programme est HotLoop. Mettez `"virtualTty": "/run/hotloop/tty/avr"` dans les options de l'appareil et HotLoop crée un périphérique série à ce chemin :

* C'est un lien vers un pseudo-terminal, sous Linux seulement.
* D'autres programmes du nœud l'ouvrent comme `/dev/ttyUSB0`.
* Ce que l'appareil dit sur la ligne leur parvient aussi bien qu'à HotLoop.
* Ce qu'ils écrivent part par la même ligne.

La ligne est partagée et non possédée :

* Un programme qui y écrit parle à l'appareil au beau milieu de l'interrogation de HotLoop.
* Il entend aussi les réponses de HotLoop.
* Le périphérique est recréé, au même chemin, chaque fois que HotLoop se reconnecte.
* Il est supprimé quand l'appareil est fermé.
* Un chemin qui n'est pas un lien de ce genre n'est jamais remplacé.
* Sous un conteneur, donnez à l'autre programme le même répertoire.
