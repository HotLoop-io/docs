---
title: "Découverte MQTT"
description: "Pointez ESPHome, Zigbee2MQTT, Tasmota ou un Shelly vers le broker et il apparaît, en lecture seule jusqu'à ce qu'un admin l'accepte et arme chaque point."
---

:::note[Couvre aussi ce qui arrive]
Cette page couvre aussi quelques éléments plus récents que HotLoop core 4.33.1, la dernière version. Certaines parties peuvent ne pas figurer dans ce que vous avez installé. Les [notes de version](/fr/releases/) disent ce qui a changé.
:::

Pointez un appareil vers le broker de HotLoop et il apparaît. Ses capteurs lisent, ses interrupteurs montrent leur état, ses entités portent les noms, unités et classes qu'il a annoncés. Personne ne saisit de liste de tags.

La découverte ne commande jamais rien d'elle-même. Chaque point qu'elle crée est en lecture seule, et le reste jusqu'à ce qu'un administrateur accepte l'appareil. L'administrateur arme alors chaque point à la main, en regardant le topic exact vers lequel la commande ira. Un appareil qui s'annonce est un appareil qui vous dit ce qu'il est. C'est utile. Cela ne lui donne pas le droit d'actionner un relais de votre usine.

C'est la règle pour une usine, et c'est la valeur par défaut. Une maison est le seul endroit où elle est inversée : voir [Le profil domestique](#le-profil-domestique).

## Le profil domestique

Une installation domestique (`profile: home` dans le chart, `HOTLOOP_PROFILE=home`) ne suit pas la règle ci-dessus. Elle accepte tous les équipements qu'elle découvre et arme tous les points qui acceptent une commande, serrures et portes comprises, et elle active les écritures (`HOTLOOP_ALLOW_WRITES` vaut true par défaut dans ce cas ; un déploiement qui dit false garde false).

Pourquoi. La règle est juste là où quelqu'un, dans une usine, sait lequel des points d'un équipement déplace de l'acier. Dans une maison, la personne qui branche la lumière est celle qui aurait cliqué sur accepter et armer, pour chaque point de chaque équipement, et un propriétaire qui doit chercher un écran avant que « éteindre la lumière » fonctionne n'a pas reçu une maison. Une installation domestique commande donc tous les équipements qu'elle découvre.

Ce qu'il fait, exactement :

- Tout équipement découvert qui est devenu un équipement (une source avec `autoCreate`, ce qu'est le broker embarqué) est accepté, sous l'acteur `home profile`, quelques secondes après sa première annonce.
- Tout point d'un composant qui a un topic de commande est armé, par le même appel au magasin que fait l'éditeur de tags, et son entité de contrôle apparaît. Un capteur sans topic de commande n'a rien à armer et reste en lecture seule.
- Chaque tag est armé une seule fois. Un point qu'une personne désactive reste désactivé, et un équipement qu'une personne a accepté elle-même lui est laissé.
- Chacune de ces actions est une ligne d'audit sur l'équipement, « home profile armed N point(s) », et les écritures elles-mêmes passent par la même porte d'écriture, avec les mêmes contrôles de plage et le même audit que toute autre.

Ce qui ne change pas : une usine, un boîtier Edge et toute installation sans le profil gardent la règle ci-dessus. Elles gardent aussi `safety.allowWrites: false`. Ce qu'une personne a le droit de commander reste l'affaire des rôles de HotLoop. Un enfant ne peut toujours pas déverrouiller la porte, car le rôle ne contient que `light`, `fan` et `switch` ([Authentification et utilisateurs](/fr/iot/authentication/)). Le profil arme les points, et le rôle de la personne décide qui peut s'en servir.

## Quels appareils s'annoncent eux-mêmes

Le format est celui des topics comme `homeassistant/sensor/kitchen/power/config`. Il porte le nom du projet qui l'a défini. HotLoop le parle parce que les éditeurs le publient, et c'est toute la relation.

| Éditeur | Comment il arrive ici | Contre quoi nous le testons |
|---|---|---|
| **ESPHome** (son composant `mqtt:`) | par composant, activé par défaut, retenu | sortie enregistrée de vrais nœuds (voir plus bas) |
| **Zigbee2MQTT** | par composant, avec des modèles sur presque tout | sortie enregistrée de vraies installations |
| **Tasmota** | son propre format, plus bas | sortie enregistrée de neuf vrais appareils |
| **Shelly** (Gen2, Gen3, Gen4) | aucune annonce ; appris à partir des états qu'il publie, plus bas | sortie enregistrée de quinze séries de vrais messages et la documentation du fabricant |
| Tout autre éditeur du format | pareil | les règles du format lui-même |

ESPHome est tenu aux enregistrements de vrais nœuds, comme Zigbee2MQTT.

Les enregistrements sont des messages qu'une vraie installation a publiés. La personne qui l'exploitait les a capturés, avec l'éditeur, la version et l'appareil notés, sans rien changer d'autre que les espaces du JSON.

## Tasmota

Le Tasmota actuel ne publie pas le format `homeassistant/`, car sa documentation dit qu'il a été retiré de toutes les versions. Ce qu'il publie, en retained, lui est propre :

- `tasmota/discovery/<MAC>/config` : l'appareil (son topic, son modèle de full topic, ses relais et lumières, ses mots d'allumage et d'extinction, ses mots de dernière volonté) ;
- `tasmota/discovery/<MAC>/sensors` : ce que ses capteurs lisent à cet instant.

Les deux sont écrits par `TasDiscovery` dans `xdrv_12_discovery.ino` de Tasmota (lu sur arendst/Tasmota `development` 5c295fb, 2026-10-12). HotLoop transforme les deux en mêmes composants que tout autre éditeur. Tout ce qui suit est un seul chemin de code : l'écran Discovered, l'acceptation, l'armement, Safe writes et la lecture. L'adresse MAC est l'identité de l'appareil. Un appareil qui s'annonce aussi au format `homeassistant/` (un ancien firmware avec SetOption19) est le même appareil.

| Tasmota dit | HotLoop crée |
|---|---|
| un relais (`rl` 1) | un interrupteur : lit `stat/<topic>/POWER` (`POWER1`, `POWER2` et ainsi de suite quand il y en a plusieurs), avec les mots d'allumage et d'extinction de l'appareil ; commande `cmnd/<topic>/POWER[n]` avec ON ou OFF |
| une lumière (`rl` 2) | une lumière : allumée et éteinte de la même façon. Avec un variateur, son niveau est la clé `Dimmer` de `tele/<topic>/STATE`, de 0 à 100, et se règle avec `cmnd/<topic>/Dimmer` |
| chaque nombre du message des capteurs | un capteur chacun, lu depuis `tele/<topic>/SENSOR` par son chemin (`ENERGY` `Power`, `SCD40` `CarbonDioxide`), avec l'unité et la classe que Tasmota donne à ce nom. Le tableau d'un compteur triphasé donne un capteur par phase |
| sa dernière volonté | disponibilité : `tele/<topic>/LWT`, avec les mots Online et Offline de l'appareil |

Les topics sont construits comme Tasmota les construit : son full topic avec `%prefix%` et `%topic%` remplis. Un appareil dont le propriétaire a changé le full topic lit et commande sur les topics qu'il utilise réellement. Par exemple `tasmota/35D7A0/%prefix%/` et `bi/test/%topic%/%prefix%`.

HotLoop dit ce qu'il ne lit pas, dans les problèmes de la source, et ne reste jamais silencieux à ce sujet. Cela couvre les volets, une entrée d'interrupteur, un bouton, un iFan et une caméra, ainsi que les couleurs d'une lumière colorée et la luminosité d'un appareil qui a plus d'une lumière. Rien dans les enregistrements ne montre que l'un d'eux fonctionne : rien ici ne prétend donc les lire.

**Demander.** Tasmota signale un relais quand il change et tout le reste toutes les cinq minutes. Quand un appareil commence à être lu, HotLoop envoie donc un message vide à `cmnd/<topic>/POWER`. Tasmota répond avec l'état de chaque relais et ne déplace rien. Sans cela, un appareil qui n'a pas changé lit inconnu jusqu'à cinq minutes après le démarrage de HotLoop. Le message est vide et va vers un topic qui se termine par `POWER`. Une source en écoute seule n'envoie rien du tout.

**La luminosité d'une lumière** arrive avec la télémétrie de Tasmota, toutes les cinq minutes sauf si le `TelePeriod` de l'appareil est plus court. Elle n'arrive pas à l'instant où elle change. L'allumage et l'extinction arrivent aussitôt.

**Sur chaque broker**, le format est un interrupteur (`tasmota` sur le broker, dans Réglages, MQTT). Un broker ajouté maintenant l'a activé, et le broker embarqué l'a toujours. Un broker qui existait déjà continue d'écouter exactement comme avant : il reste donc désactivé jusqu'à ce que quelqu'un l'active. Désactivé veut dire que HotLoop ne s'abonne même pas à `tasmota/discovery/#` à cet endroit.

Une configuration n'est pas digne de confiance, comme toutes les autres. HotLoop refuse chacun de ces cas en donnant la raison, et ne crée rien :

- un message publié sous une MAC qui n'est pas celle qu'il nomme ;
- un full topic sans `%topic%`, ou avec un joker ;
- un topic contenant une barre oblique ;
- un mot d'allumage contenant un guillemet ;
- une version qu'il ne connaît pas.

 Un nom de capteur contenant un guillemet n'atteint jamais un modèle.

**Contre quoi cela a été testé.** Les vrais messages de neuf appareils, capturés depuis la console même de Tasmota :

| Enregistrement | Appareil | Source |
|---|---|---|
| esp32-8relay-13.4.0 | carte ESP32, 8 relais, Tasmota 13.4.0 | github.com/arendst/Tasmota/issues/20953 |
| esp32-zigbee-gateway-reboots-15.3.0.1 | ESP32 sans relais, trois démarrages | github.com/arendst/Tasmota/issues/24487 |
| esp8266-sps30-scd40-airsensor-14.1.0 | capteur de CO2 et de particules, 14.1.0 | github.com/arendst/Tasmota/issues/24780 |
| esp8266-sps30-scd40-airsensor-15.4.0-invalid-json | le même boîtier en 15.4.0, dont le firmware publiait du JSON avec une virgule finale | le même ticket |
| nous-a1t-energy-plug-14.5.0 | prise NOUS A1T avec mesure d'énergie | github.com/arendst/Tasmota/issues/23094 |
| olimex-esp32-poe-counter-custom-fulltopic-14.5.0 | compteurs et compteur triphasé, full topic modifié | github.com/arendst/Tasmota/issues/23775 |
| shelly-dimmer2-15.3.0.3 | Shelly Dimmer 2 sous Tasmota | github.com/arendst/Tasmota/issues/24560 |
| tuyamcu-energy-meter-custom-fulltopic-14.5.0 | compteur d'énergie TuyaMCU, full topic modifié | github.com/arendst/Tasmota/issues/23165 |
| wemos-2relay-15.1.0.1 | deux relais, d'après le journal de la propre console de l'auteur de Tasmota | github.com/arendst/Tasmota/issues/24006 |

Aujourd'hui, cela est vérifié contre la sortie enregistrée de vrais appareils. Les enregistrements laissent de côté deux choses. La première est la luminosité, parce que la ligne `tele/STATE` du variateur était illisible dans son journal d'origine : sa clé `Dimmer` figure dans le `STATUS11` du même enregistrement, que Tasmota construit avec la même fonction. La seconde est la réponse à la demande d'état. Les enregistrements montrent la question et la réponse depuis la console de Tasmota, mais pas HotLoop qui pose la question : cette étape n'est donc pas prouvée ici.

## Shelly

Un Shelly Gen2, Gen3 ou Gen4 n'annonce rien. Il n'y a pas de topic de configuration à attendre. Avec MQTT activé et les notifications d'état activées, l'appareil publie l'état complet de chaque composant sur `<prefix>/status/<component>` à chaque changement. Les composants sont `switch:0`, `cover:0`, `light:0`, `input:0` et un `boolean:200` virtuel. Sa dernière volonté va sur `<prefix>/online`. HotLoop apprend donc l'appareil d'après ce qu'il dit : les composants qu'il a publiés, les champs que chacun a portés, et la MAC tirée de son état `sys`. Le préfixe est par défaut l'identifiant de l'appareil (`shellyplus2pm-485519968144`), c'est-à-dire son modèle et sa MAC. Un appareil sur son préfixe par défaut n'attend pas `sys`. Un appareil sur un préfixe saisi par quelqu'un (`ShellyLichtGarten`) doit publier `sys` d'abord. Jusque-là, HotLoop ne peut pas le distinguer d'un autre : les problèmes de la source le nomment et HotLoop ne crée rien.

Ce qui a été appris est conservé, par préfixe, et ne fait que grandir. Un composant qui se tait n'a pas été retiré. Un état qui contient moins que le précédent n'enlève rien. Un redémarrage ne fait donc pas perdre de parties à un appareil. Tout ce qui suit emprunte le chemin que prend tout autre éditeur : l'écran Discovered, l'acceptation, l'armement de chaque point, Safe writes et la lecture.

| Shelly dit | HotLoop crée |
|---|---|
| `switch:n` avec un `output` | un interrupteur : lit `output` depuis `<prefix>/status/switch:n` ; commande `<prefix>/command/switch:n` avec `on` ou `off` |
| `light:n` | une lumière de la même façon, avec `set,true` et `set,false` ; avec `brightness` dans son état, un niveau de 0 à 100, envoyé sous la forme `set,true,<level>` |
| `cover:n` | un volet : lit `state` (open, closed, opening, closing, stopped) et envoie `open`, `close` et `stop`. Un volet qui dit `pos_control` est calibré, donc il lit aussi `current_pos` et reçoit `pos,<n>` ; un qui ne l'est pas ne fait qu'ouvrir et fermer |
| `apower`, `voltage`, `current`, `freq`, `pf`, `aenergy.total`, `temperature.tC` sur un switch, light ou cover | un capteur chacun, en W, V, A, Hz, Wh et degrés C, avec la classe que leur donne la documentation de Shelly |
| `input:n` | un capteur binaire de son `state` |
| `devicepower:n`, `voltmeter:n`, `illuminance:n`, `presencezone:n` | capteurs et capteurs binaires de batterie, d'alimentation externe, de tension, de niveau de lumière, de présence et de nombre d'objets |
| `boolean:n`, `number:n`, `enum:n` (composants virtuels) | capteurs en lecture seule. Régler un composant virtuel est un appel RPC, que ceci ne fait pas, et chacun est signalé dans les problèmes de la source |
| sa dernière volonté `online` | disponibilité, avec les `true` et `false` propres à Shelly |

La page MQTT du fabricant liste ces commandes sous MQTT Control, et les tests tiennent HotLoop à cette liste. Un interrupteur accepte `on`, `off` et `toggle`. Une lumière accepte `set,<bool>,<brightness>`, et un volet accepte `open`, `close`, `stop` et `pos,<n>`. Chacune est une écriture qui passe par la porte, armée par une personne.

**Demander.** Un Shelly publie un composant quand il change : un appareil inchangé lirait donc inconnu jusque-là. Quand un appareil commence à être lu, HotLoop envoie `status_update` à `<prefix>/command`. La même page dit que cela fait publier à l'appareil l'état de ses composants et ne déplace rien. C'est ce seul mot, envoyé à un topic qui se termine par `/command`, tandis qu'une source en écoute seule n'envoie rien. Cela se produit chaque fois que la lecture de l'appareil démarre : armer plusieurs points à la suite pose donc la question plusieurs fois.

**Ce qu'il faut activer sur l'appareil.** Activez MQTT, avec l'adresse du broker, et les notifications d'état (`status_ntf`), et pour les commandes activez le contrôle (`enable_control`). Le broker de HotLoop a un profil de connexion `shelly`, nommé d'après le préfixe de l'appareil. Il laisse l'appareil publier ses états et entendre `<prefix>/command`, et rien d'autre.

**Ce qu'il ne lit pas.** Les problèmes de la source le disent, et HotLoop ne reste jamais silencieux. Cela couvre un composant d'un genre qu'on ne lui a pas montré, comme `lora:100` sur un Gen4 avec l'extension LoRa, un `pm1` et un `em`. Cela couvre un interrupteur ou un volet dont le champ de lecture est absent, ainsi que le réglage d'un composant virtuel. Les événements d'entrée (un double appui, un appui long) arrivent sur le topic de notification RPC, `<prefix>/events/rpc`. HotLoop ne les lit pas et ne lit que le `state` d'une entrée. Un préfixe de plus de deux niveaux (`home/garage/boiler`) n'est pas entendu ; un ou deux, oui. Rien n'est envoyé par RPC.

**Sur chaque broker**, c'est un interrupteur (`shelly` sur le broker, dans Réglages, MQTT). Un broker ajouté maintenant l'a activé, et le broker embarqué l'a toujours. Un broker qui existait déjà continue d'écouter exactement comme avant : il reste donc désactivé jusqu'à ce que quelqu'un l'active. C'est un interrupteur parce que les topics sur lesquels il écoute, `+/status/+`, sont larges. Un broker qui transporte autre chose sous `*/status/*` le veut désactivé. Désactivé veut dire que HotLoop ne s'abonne pas à ces topics à cet endroit.

Il n'est pas digne de confiance, comme tout autre topic. HotLoop ignore chacun de ces cas :

- un préfixe qui n'est pas fait de lettres, de chiffres et de `_.-` ;
- un composant qui n'est pas de la forme `kind:number` ;
- un contenu qui n'est pas un objet, ou qui dépasse 64 KiB ;
- un appareil qui annonce plus de 64 composants ;
- plus de 512 appareils en cours d'apprentissage à la fois.

Il refuse une structure conservée sous un préfixe qui prétend être un autre.

**Contre quoi cela a été testé.** Quinze séries de vrais messages et la documentation du fabricant lui-même.

| Enregistrement | Appareil | Source |
|---|---|---|
| plus-1-fw1.4.2-switch-rpc | Plus 1, firmware 1.4.2 | github.com/iobroker-community-adapters/ioBroker.shelly/issues/1055 |
| plus-2pm-cover-mode | Plus 2PM en volet roulant, calibré | le même dépôt, issues/1088 |
| 1pm-mini-gen3-fw2.0.0-switch | 1PM Mini Gen3, 2.0.0 | le même, issues/1592 |
| 2pm-gen3-fw2.0.1-beta3-switch | 2PM Gen3, 2.0.1-beta3, deux voies | le même, issues/1627 |
| 2pm-gen4-lora-addon | 2PM Gen4 avec le complément LoRa | le même, issues/1349 |
| plug-s-gen3-fw2.0.1-beta1-switch | Plug S Gen3 | le même, issues/1594 |
| pro4pm-gen2-fw2.0.1-switch-set | Pro 4PM, 2.0.1, avec la MAC de l'auteur masquée | le même, issues/1640 |
| pro-dimmer-2pm-fw1.3.0-light | Pro Dimmer 2PM | le même, issues/974 |
| dimmer-gen3-light-sys | Dimmer Gen3 | github.com/enesbcs/shellyteacher4domo/issues/65 |
| pill-gen3-fw1.8.99 | Pill, 1.8.99, avec un voltmètre | le dépôt ioBroker, issues/1232 |
| presence-gen4-fw2.1.99-dev | Presence Gen4, trois zones | le même, issues/1228 |
| frankever-sprinkler-virtual-components | un contrôleur d'arrosage sur un préfixe propre, composants virtuels | le même, issues/1207 |
| official-docs-component-status | les exemples de composants du fabricant : Plus 1PM, Plus 2PM, H&T, Pro 1, WDUS | shelly-api-docs.shelly.cloud |
| official-docs-mqtt-control | les commandes MQTT Control du fabricant | le même |
| official-docs-mqtt-page, official-docs-notifications | la page MQTT du fabricant et ses exemples de notifications | le même |

Deux d'entre eux ne peuvent pas devenir un appareil, et les tests le disent. Le préfixe du Pro 4PM porte le masquage de l'auteur du message (`xxxx`) et n'a pas de `sys`. Celui de la lumière de jardin est un préfixe à lui, lui aussi sans `sys`. Les deux attendent leur MAC, comme le ferait un vrai appareil.

**Cela est vérifié contre des enregistrements et la documentation, pas contre un Shelly sur l'établi.** Il n'y en a pas encore ici : les états sont donc ceux que de vrais appareils ont publiés. Les topics que HotLoop lit sont des topics que ces appareils ont utilisés. Les commandes sont dans les formes que le fabricant documente. Les enregistrements ne montrent ni une commande qui déplace un relais, ni un volet qui va à une position, ni la réponse à `status_update`. Quand un Shelly sera sur l'établi, ce sont les trois choses à essayer en premier.

## Ce qui se passe quand quelque chose s'annonce

1. **Il apparaît.** Sur le broker embarqué, un appareil qui s'annonce est aussitôt un appareil HotLoop. Il a le protocole `mqtt` et n'est pas placé dans l'arbre. Il porte le nom qu'il s'est donné (`kitchen-plug`, puis `-2` en cas de collision). Il lit. Ses tags portent les noms qu'il a annoncés (`power`, `relay`). Ses entités reçoivent le nom, la classe d'appareil, la classe d'état, l'unité, la catégorie et l'icône que la configuration leur a donnés. Une entité que la configuration désactive par défaut démarre désactivée.
2. **Rien n'est armé.** Chaque tag est créé en lecture seule. Un interrupteur, un nombre ou un texte reçoit aussitôt son entité de contrôle, non armée (`armed: false`). Un écran ou une automatisation peut nommer `switch.kitchen_plug_relay` dès le premier jour. Elle se met à fonctionner à l'instant où une personne arme le point, et pas avant.
3. **Un administrateur décide.** Appareils, Discovered. La page montre qui l'a annoncé (sur le broker embarqué, l'identifiant de connexion et l'identifiant client qui ont publié sa configuration). Elle liste chaque composant que l'appareil créerait et chaque topic qu'il lit. Elle donne chaque topic de commande en entier, et ce qu'il faut regarder :

   - un topic de commande en dehors des topics que le composant lit (une « lampe » dont les commandes vont à `cmnd/boiler/POWER`) ;
   - un topic de commande à l'intérieur du préfixe de découverte, ou un topic qu'un autre appareil revendique aussi ;
   - une configuration qui demande des commandes retenues, parce qu'une commande retenue est rejouée à chaque reconnexion de l'appareil ;
   - des modèles que HotLoop ne sait pas évaluer, et des clés de configuration que le format ne définit pas.

   **Accepter** le laisse en lecture et rend ses points armables, un par un, dans l'éditeur de tags. Cela n'arme rien. Si l'appareil a suggéré une zone et qu'un nœud de l'arbre porte exactement ce nom, la boîte de dialogue d'acceptation la préremplit. Un éditeur ne peut pas se ranger lui-même sous Salle des chaudières : une personne clique sur accepter. **Ignorer** supprime l'appareil, ses tags et ses entités (l'historique reste, comme pour tout appareil) et le maintient supprimé quand il s'annonce de nouveau. Supprimer un appareil découvert revient à l'ignorer, car un appareil qui continue de s'annoncer reviendrait aussitôt.

## Ce qui se passe quand un appareil change son annonce

**Une connexion différente est mise en attente de validation, quoi qu'elle dise.** Sur le broker embarqué, un appareil retient la connexion avec laquelle il a été accepté. Une autre connexion qui annonce le même appareil est mise en attente de validation, les deux connexions côte à côte. Cela vaut même quand la configuration est mot pour mot la même, et le journal reçoit un avertissement. Soit quelqu'un a déplacé l'appareil vers une nouvelle connexion, soit une connexion annonce un appareil qui n'est pas le sien. Appliquez, et la nouvelle connexion devient celle dont il est accepté. Rejetez, et cette connexion qui annonce la même chose reste rejetée.

**Une configuration qui change sous un appareil accepté est mise en attente de validation.** La configuration acceptée continue de tourner. L'écran Discovered montre le changement champ par champ, en cours contre annoncé, et un administrateur l'applique ou la rejette. Une unité qui passe de °C à °F, c'est ainsi qu'un mauvais chiffre prend un visage de confiance. Un topic d'état pointé ailleurs fait de même. Appliquer un changement ne modifie jamais l'état armé d'un point : c'était la décision d'une personne et cela le reste.

Une mise à jour de firmware, un nouveau nom d'appareil, un nouveau modèle ou une autre icône s'appliquent d'eux-mêmes. Personne ne devrait avoir à cliquer pour un changement de version.

Avant que quiconque accepte un appareil, l'annonce la plus récente s'applique toujours : personne n'a encore rien bâti dessus.

**Une configuration vide retire un composant.** Ses points lisent mauvais, avec le message « retiré par l'éditeur à 14:02 », et rien n'est supprimé. Une alarme sur ce point garde sa cible et dit pourquoi il est mauvais. Si le même composant revient, il est rétabli. Tant qu'il n'a pas envoyé de nouvelle valeur, il lit « annoncé de nouveau après un retrait ; en attente de sa prochaine valeur ». Il ne fait jamais passer pour actuelle la valeur d'avant son départ. Un appareil que personne n'a accepté et qui retire tous ses composants disparaît, car personne n'a rien construit dessus.

**Quand Zigbee2MQTT renomme un appareil**, il efface ses anciens topics de configuration et en annonce de nouveaux avec les mêmes identifiants uniques. HotLoop identifie les composants par l'identifiant unique : c'est donc un retrait et un rétablissement à une seconde d'écart, et rien n'est perdu.

## Comment lit un appareil découvert

Un état passe par le modèle de valeur du composant, s'il en a un, puis par la correspondance propre au composant : un capteur binaire utilise `payload_on`/`payload_off` (`ON`/`OFF` par défaut). Un interrupteur utilise `state_on`/`state_off`. Un nombre se lit comme un nombre, et une sélection comme l'une de ses options. **Tout ce qui ne correspond pas est une mauvaise lecture avec sa raison**, affichée sur la tuile :

- `"CLOSE" is neither payload_on "CLOSED" nor payload_off "OPEN"`
- `value_json has no key 'temperature'`
- `"unavailable" is not a number`
- `the publisher sent no value` (il a envoyé `None`, `null`, rien, ou `unknown`)
- `no update for 300 s (expire_after)`

Le premier cas est réel : Zigbee2MQTT 1.41.0 annonce ainsi le capteur de fenêtre d'un Avatto TRV07. La personne qui l'a capturé a ouvert un ticket parce que la fenêtre ne s'affichait jamais. HotLoop l'affiche en mauvais et dit pourquoi, au lieu de deviner.

**La disponibilité** est la liaison de l'appareil, pas une lecture. Tant que l'appareil se dit hors ligne sur son topic de disponibilité, il s'affiche déconnecté, et le dit avec ses propres mots : « the device says it is offline (plug/status = offline) ». Ses entités sont indisponibles. Tant que le premier message de disponibilité n'est pas arrivé, un appareil dont la disponibilité est configurée n'est pas disponible. C'est la règle du format, et c'est la bonne. La session du broker n'est pas coupée pour cela : elle est partagée avec tous les autres appareils de ce broker.

`expire_after` rend une valeur mauvaise après ce nombre de secondes sans mise à jour. `off_delay` éteint un capteur binaire après ce nombre de secondes : la configuration dit que l'appareil n'envoie jamais l'extinction. Les attributs JSON arrivent sur l'entité, jusqu'à 64 clés et 8 KiB. Les attributs propres à HotLoop (`friendly_name`, `source`, `armed` et les autres) l'emportent toujours.

Un composant sans topic d'état lit mauvais pour toujours. HotLoop ne suppose jamais un état à partir d'une commande.

## Armer une commande, point par point

Rien n'est commandé tant que trois conditions ne sont pas réunies, dans cet ordre :

1. **Une personne a accepté l'appareil.** Jusque-là, l'éditeur de tags n'arme aucun point dessus et affiche « acceptez d'abord l'appareil ». Safe writes refuse aussi ses commandes : une ligne modifiée à la main ou une vieille sauvegarde armée n'aboutit donc à rien.
2. **Une personne a armé le point**, dans l'éditeur de tags, un à la fois. Avant la case, l'éditeur dit où vont les commandes et ce qu'elles envoient : « Commands go to `plug/relay/set`, sending ON or OFF. »
3. **Safe writes laisse passer la commande**, comme toute autre écriture. Il faut pour cela que les écritures soient activées, plus l'interrupteur MCP pour un agent, ainsi que la plage du tag, les contrôles propres à l'entité et une session active. L'appel est audité avec son identifiant d'appel, refusé ou non, et la simulation pose exactement les mêmes questions.

Ce qui part est ce que dit la configuration. Un interrupteur envoie `payload_on` et `payload_off`, un bouton envoie `payload_press`, et une sélection envoie l'option. Un nombre ou un texte envoie la valeur. Un entier part comme un entier (`5` et non `5.0`), et le modèle de commande de la configuration s'applique quand elle en a un. Un bouton appuie une fois. Son « relâchement » serait une seconde commande que l'appareil n'a jamais demandée : un bouton découvert est donc à action unique.

Une lumière reçoit `payload_on`/`payload_off`, et une lumière à schéma JSON reçoit `{"state":"ON"}`. La luminosité part sur son topic de commande de luminosité, en pourcentage, mise à l'échelle du `brightness_scale` de la lumière et arrondie. Une lumière à schéma JSON reçoit `{"state":"ON", "brightness":128}`. Un volet reçoit `payload_open`, `payload_close` ou `payload_stop`, ainsi qu'une position, ramenée du pourcentage à son propre `position_closed`..`position_open` par `set_position_template`. Une vanne reçoit ses charges d'ouverture et de fermeture. Celle qui rapporte une position reçoit aussi `position_open` et `position_closed`, une position sur son topic de commande, et `payload_stop` une fois. L'arrêt d'une vanne découverte est à action unique, comme un bouton. Une charge que la configuration désactive avec `null` est une commande que la porte refuse, avec la raison. Un volet sans arrêt en est un.

La porte refuse une commande, en disant pourquoi, quand :

- personne n'a accepté l'appareil ;
- le broker sur lequel il se trouve est en écoute seule ;
- l'éditeur a retiré le composant ;
- son modèle de commande sort du sous-ensemble (« command template not supported: filter `regex_replace` is not supported at column 12 »). Ce n'est jamais « envoyer la valeur brute » ;
- sa configuration n'a pas de topic de commande ;
- sa configuration n'a pas de charge pour ce qui a été demandé : par exemple un arrêt sur un volet dont la configuration dit `payload_stop: null`, une option qu'une sélection n'a pas, ou une luminosité au-dessus de 100 %. La charge est produite dans le contrôle : la simulation dit donc non, elle aussi.

**Les commandes retenues suivent la configuration.** Si une configuration demande `retain: true`, HotLoop publie les commandes de ce composant en retained. Il le dit partout où une personne décide à son sujet : l'écran Discovered le signale et l'éditeur de tags le dit en toutes lettres. Comprenez ce que cela signifie avant d'en armer une. Le broker garde la dernière commande et la remet à l'appareil à chaque reconnexion, ce qui peut arriver à trois heures du matin, sans que personne ait la main sur rien. La commande est bien passée par la porte et figure toujours dans la piste d'audit avec un nom en face. Elle se produit simplement de nouveau.

Il n'existe nulle part de « publier ceci sur ce topic » : ni dans les automatisations, ni dans les scripts, ni dans MCP. Ce serait une porte dérobée autour de la porte, avec un nom plus aimable. Dans le code, deux choses seulement publient dans la découverte : l'écriture du pilote, que seule la porte atteint, et la naissance. Un test de garde vérifie les types du paquet du pilote et fait échouer la compilation si autre chose appelle l'une ou l'autre, et un contournement planté prouve que le test mord.

## Modèles

Pas de Python, pas de moteur Jinja. Il couvre les recherches, une condition, un dictionnaire utilisé comme table de correspondance et quelques filtres. Pas de boucles : un modèle coûte donc ce que coûte sa longueur.

`{% set name = value %}` est pris en charge, et seulement sous cette forme. Zigbee2MQTT écrit le mode de chaque thermostat sous la forme `{% set values = {'manual':'heat', ...} %}` puis le consulte. On ne peut pas se fier à un thermostat dont le mode ne se lit pas. Il n'y a ni espace de noms, ni déballage, ni forme en bloc. `.keys()` est pris en charge, mais seulement à droite de `in`, parce que c'est là que ces modèles l'utilisent.

| <span class="sr-only">Détails</span> | <span class="sr-only">Détails</span> |
|---|---|
| Structure | texte, `{{ expr }}`, `{% if %}` / `{% elif %}` / `{% else %}`, `{% set name = value %}`, `{# comments #}`, contrôle des espaces par `-` |
| Variables | modèles de valeur : `value`, `value_json` (seulement quand la charge est du JSON), `entity_id`, `name` ; modèles de commande : `value`, `entity_id`, `name` |
| Expressions | littéraux, `.attr`, `['key']`, `[0]`, tranches, `+ - * / // % **`, `~`, comparaisons, `and or not`, `in`, `x if c else y`, `.get(key, default)` sur une table, `in mapping.keys()` |
| Tests | `defined`, `undefined`, `none`, `number`, `integer`, `float`, `boolean`, `string`, `mapping`, `sequence`, `true`, `false`, `eq`, `ne`, `lt`, `le`, `gt`, `ge`, `in`, `odd`, `even`, `divisibleby` |
| Filtres | `float`, `int`, `round`, `bool`, `default`/`d`, `string`, `lower`, `upper`, `capitalize`, `title`, `trim`, `replace`, `truncate`, `abs`, `length`/`count`, `min`, `max`, `tojson`, `to_json`, `from_json`, `is_defined`, `iif` |
| Fonctions | `float()`, `int()`, `bool()`, `iif()`, `min()`, `max()` |

Là où le format documente un filtre différemment du Jinja standard, HotLoop suit le format. Le cas qui compte : **`float` et `int` sans valeur par défaut échouent** sur ce qui n'est pas un nombre. Le Jinja standard renvoie discrètement `0`, ce zéro qui dit que le réservoir est vide alors que le capteur a cessé de répondre.

Les valeurs sont rendues comme le `str()` de Python les rend, parce que c'est contre cela que les configurations de chaque éditeur ont été écrites : `True`, `None`, `21.0` reste `21.0`. Ce n'est pas cosmétique. Le capteur de contact de Zigbee2MQTT annonce `payload_on: false` et correspond au `False` rendu.

**Une clé manquante est une erreur, sauf si vous l'avez gérée.** Sans `temperature` dans le contenu, `{{ value_json.temperature }}` est une mauvaise lecture qui le dit. Ce n'est jamais une chaîne vide. Utilisez `default`, `is defined` ou un simple `{% if value_json.x %}` pour la gérer.

**Hors du sous-ensemble, refusé à l'arrivée de la configuration**, avec l'endroit : « value template not supported: filter `regex_findall_index` is not supported at column 12 ». Le composant est quand même créé pour que vous voyiez qu'il existe, et il lit mauvais avec cette raison. Il n'y a ni rendu partiel au mieux, ni « utiliser plutôt le contenu brut ». Deux vrais modèles sont refusés. `now()` en est un, parce que sa valeur dépend du moment où HotLoop l'a évalué, pas de l'appareil. L'autre est un modèle d'événement Zigbee2MQTT qui construit des motifs regex avec des espaces de noms et `regex_findall`.

Limites : 4 KiB de modèle, 32 niveaux d'imbrication, 64 KiB de sortie et des entiers 64 bits. Un dépassement est une erreur, jamais un débordement silencieux.

Les filtres propres au format, qui ne sont pas du Jinja standard, ont des cas écrits à la main qui citent le comportement documenté auquel chacun nous tient. Chaque modèle des enregistrements doit être analysé.

## Ce que HotLoop construit à partir de quoi

| Composant | Tag | Entités |
|---|---|---|
| `sensor` | `float` quand il a une unité, une classe d'état ou une classe d'appareil numérique, sinon `string` | sensor |
| `binary_sensor` | `bool` | binary_sensor |
| `switch` | `bool` | binary_sensor, et une entité de commande switch, non armée |
| `number` | `float`, avec le `min`/`max` de la configuration comme plage du tag | sensor, et une entité de commande number, non armée, avec min, max et pas |
| `text` | `string` | sensor, et une entité de commande text, non armée |
| `select` | `string`, ne lisant qu'une de ses options | sensor, et un select avec les options de la configuration, non armé |
| `button` | `string`, acceptant une pression et ne lisant rien | un bouton à tir unique, non armé (l'entité de lecture du tag lui-même est créée masquée) |
| `light` | `bool` allumé/éteint ; `float` luminosité de 0 à 100 % quand elle en a une | une lumière, non armée |
| `cover` | `string` d'état, qui accepte aussi `open`, `close` et `stop` ; `float` de position de 0 à 100 % quand il en a une | un volet, non armé |
| `valve` | `string` d'état ; `float` de position de 0 à 100 % s'il en signale une ; `bool` de commande (ouvrir ou fermer) et `bool` d'arrêt, commandés et jamais lus | une vanne, non armée, son arrêt à tir unique |
| `event` | `string`, le type d'événement | un événement |
| `device_automation` (un déclencheur) | `string`, `<type>_<subtype>` quand sa charge arrive | un événement, un par déclencheur |
| `lock` | `string`, lu avec ses propres mots et acceptant `lock`, `unlock`, `open` | une serrure, non armée |
| `fan` | `bool` allumé/éteint ; `float` vitesse de 0 à 100 % ; `string` préréglage et direction ; `bool` oscillation, chacun quand il en a un | un ventilateur, non armé |
| `siren` | `bool` | une sirène, non armée |
| `scene` | `bool`, une pression | un bouton à tir unique, non armé |
| `notify` | `string`, un message, commandé et jamais lu | un notificateur, non armé |
| `update` | `string` des versions installée et la plus récente | une mise à jour : active quand elles diffèrent. Sa commande d'installation n'est jamais envoyée |
| `device_tracker` | `string`, `home`, `not_home` ou une zone | un traceur |
| `tag` | `string`, l'id du tag quand on en scanne un | un événement |
| `climate` | `string` de mode ; `float` de consigne, consignes basse et haute et consigne d'humidité, chacune avec le `min_temp`/`max_temp` de la configuration (ou `min_humidity`/`max_humidity`) comme plage ; `float` de température et d'humidité de la pièce ; `string` de modes de ventilateur, d'oscillation et de préréglage et d'action ; `bool` d'alimentation, commandé et jamais lu ; chacun quand il en a un | un thermostat, non armé |
| `humidifier` | `bool` allumé/éteint ; `float` de consigne d'humidité dans sa plage ; `string` de mode et d'action ; `float` d'humidité de la pièce | un humidificateur, non armé |
| `water_heater` | `string` de mode ; `float` de consigne dans sa plage et de température actuelle ; `bool` d'alimentation, commandé et jamais lu | un chauffe-eau, non armé |
| `alarm_control_panel` | `string` d'état, lu avec les mots du format et acceptant les actions que liste son `supported_features`, chacune avec sa propre charge | un panneau d'alarme, non armé |
| `vacuum` | `string` d'état, acceptant les actions que liste son `supported_features` ; `float` de batterie ; `string` de vitesse du ventilateur, chacun tiré de son état JSON | un aspirateur, non armé |
| `lawn_mower` | `string` d'activité ; `bool` de démarrage de la tonte, de pause et de retour à la base, chacun une pression sur son propre topic, commandé et jamais lu | une tondeuse, non armée |
| `camera` | `string`, un hachage court de la dernière image ; l'image elle-même est conservée en mémoire | une caméra |
| `image` | pareil, pour une image sur `image_topic` ; ou `string`, l'URL de `url_topic` | une image |

Une lumière, un volet, une vanne, un événement, un déclencheur et les lignes qui suivent masquent les entités propres des tags : la chose n'est qu'une entité sur les écrans. Chaque tag reste armé séparément. Un volet dont vous faites confiance à la position, mais pas à l'ouverture et à la fermeture, peut donc être exactement cela. Une chose qui gagne une valeur après son acceptation est un changement à valider, par exemple un firmware qui se met à rapporter une luminosité. Quand une personne applique le changement, l'entité reçoit le rôle avec le tag.

Les messages d'état d'une lumière à schéma JSON sont fusionnés, car le schéma envoie ce qui a changé. Un message qui ne contient qu'une luminosité, ou le seul `last_seen` de Zigbee2MQTT, laisse la lumière allumée. Sa couleur, sa température de couleur et son effet sont affichés comme attributs et ne sont pas commandés. L'allumage, l'extinction et la luminosité sont commandés. L'écran Discovered le dit pour une lumière qui a de la couleur. Les topics de couleur d'une lumière à schéma par défaut suivent la même règle : ni lus, ni commandés, mais listés. Le schéma de modèle n'est pas pris en charge et le dit. L'inclinaison d'un volet n'est ni lue ni commandée, et le dit.

Un déclencheur d'appareil ne se déclenche que sur son propre `payload` : Zigbee2MQTT met chaque action d'un bouton sur un seul topic, et chaque déclencheur en est une. Un déclencheur sans `payload` se déclenche sur n'importe quoi sur son topic.

La vitesse d'un ventilateur se lit sur le `speed_range_min`..`speed_range_max` propre à la configuration, comme le fait le format. Le premier cran au-dessus de l'arrêt est le premier pour cent. Un niveau que la configuration dit impossible est une mauvaise lecture qui le dit : un ventilateur ESPHome qui annonce quatre crans et rapporte 25 en est une, et ne lit jamais 625 pour cent.

L'écran Discovered liste chaque topic vers lequel peuvent aller les commandes d'un composant, y compris le topic de luminosité d'une lumière et le topic de vitesse d'un ventilateur, en plus du principal. Il signale chaque topic qui sort de ce que le composant lit, qui tombe dans le préfixe ou qu'un autre appareil revendique.

La plage de consigne d'un thermostat ou d'un chauffe-eau est celle de la configuration. Quand la configuration n'en donne pas, la valeur par défaut du format s'applique : de 7 à 35 °C pour un thermostat et de 43,3 à 60 °C pour un chauffe-eau, en °F quand la configuration dit `temperature_unit: F`. C'est la plage du tag : la porte refuse donc 31 °C à une vanne de radiateur plafonnée à 30, avant que rien ne soit envoyé. Ses modes sont la liste de la configuration, et un mode qu'elle ne liste pas est refusé de la même façon. Les écrans proposent exactement ceux-là, et quand un changement appliqué apporte un nouveau mode, les écrans l'obtiennent aussi.

Le `code` d'un panneau d'alarme est ce que l'écran d'un particulier demande avant d'envoyer quoi que ce soit. Dans HotLoop, c'est la porte qui décide qui peut armer ou désarmer. Une personne arme le tag et chaque commande est auditée : l'action part donc comme le dit la configuration. Un panneau dont le modèle de commande réclame le code lui-même (`{{ code }}`) ne peut pas être commandé : HotLoop n'a aucun code à y mettre, et l'écran Discovered le dit. Le `send_command_topic` d'un aspirateur n'est pas utilisé : une commande arbitraire est exactement ce que HotLoop ne peut pas vérifier par rapport à la configuration.

L'image d'une caméra ou d'un composant image est gardée en mémoire, la dernière par composant, jusqu'à 4 MiB. Elle est servie par `GET /api/entities/{entity_id}/image`. HotLoop ne la garde que si les octets sont un JPEG, un PNG, un GIF ou un WebP, quoi que prétende le `content_type` de la configuration. Un SVG exécute du script, et une « image » qui exécute du script chez quiconque ouvre l'écran Glass est une faille. Son tag contient un court hachage : l'historique dit ainsi quand l'image a changé, sans une base de données pleine de JPEG. Une image annoncée par URL est un lien, que HotLoop n'affiche que s'il est en http ou https et qu'il ne télécharge jamais : un serveur qui va chercher n'importe quelle adresse nommée par un appareil peut être dirigé vers n'importe quoi sur le réseau. Ni l'une ni l'autre n'entre dans le journal : une caméra change chaque seconde, et tag_history garde déjà chaque changement.

Chaque composant que définit le format devient quelque chose. Un composant qu'il ne définit pas (un `kettle`) est stocké avec ce qu'il a annoncé et listé comme ne créant rien. Le format n'a pas de composant date, heure ou datetime, donc cette liste non plus.

Les identifiants d'entité sont ceux de HotLoop, formés de l'appareil et du tag. HotLoop ignore `object_id` et `default_entity_id` d'une configuration, parce qu'une configuration ne choisit pas son propre nom : une configuration hostile choisirait `switch.boiler_main` dans l'espace de noms de HotLoop.

## Chaque annonce est suspecte jusqu'à ce qu'une personne l'accepte

Tout ce que dit une configuration vient de qui peut publier sur le préfixe. Donc :

- les noms et les textes sont plafonnés et dépouillés de leurs caractères de contrôle, et l'écran les affiche comme du texte, jamais comme du HTML ;
- HotLoop refuse un topic contenant un joker, un topic `$`, et un `~` sans base à y mettre. Il en donne la raison ;
- HotLoop refuse une configuration de plus de 64 KiB. Un appareil a au plus 512 composants, et au plus 256 appareils attendent une décision sur un broker. Les messages de configuration au-delà de 200 par seconde sont abandonnés et comptés. Chaque refus est compté et affiché sur l'écran Discovered, jamais abandonné sans un mot ;
- HotLoop s'abonne à `<prefix>/+/+/config` et `<prefix>/+/+/+/config`, jamais à `#` sous le préfixe : un topic profond égaré ne peut pas lui faire analyser quoi que ce soit ;
- une charge d'état de plus de 256 KiB, ou qui n'est pas en UTF-8, est une mauvaise lecture.

Avec des connexions anonymes sur le broker embarqué, n'importe qui sur le réseau peut annoncer des appareils et publier sur n'importe quel topic de commande. L'écran Discovered le dit en rouge. Donnez à chaque appareil son propre identifiant créé dans HotLoop, depuis son profil, nommé d'après son topic ([Le broker MQTT embarqué](/fr/iot/broker/)). Il peut alors s'annoncer et rien d'autre, et il ne peut pas toucher au topic de commande d'un autre appareil.

## Configurer le côté broker

La découverte tourne sur le broker embarqué (voir [Le broker MQTT embarqué](/fr/iot/broker/)), activée par défaut dès que le broker l'est. Le client propre de HotLoop se connecte avec un identifiant créé à chaque démarrage et gardé uniquement en mémoire : il n'y a rien à configurer et rien à faire fuir dans une sauvegarde. Il publie une seule chose qui lui est propre, la naissance (`<prefix>/status` = `online`). Les éditeurs qui l'écoutent s'annoncent de nouveau.

| Variable | Par défaut | <span class="sr-only">Détails</span> |
|---|---|---|
| `HOTLOOP_BROKER_DISCOVERY` | `true` | Écouter les annonces sur le broker intégré |
| `HOTLOOP_BROKER_DISCOVERY_PREFIX` | `homeassistant` | Le préfixe de topic sous lequel elles arrivent |

Un client par broker, `hotloop-disc-embedded`, partagé par l'écouteur et par le pilote de chaque appareil découvert. Un assistant `--mcp-stdio` n'en ouvre aucun. Un second client avec le même identifiant éjecterait celui du Gateway du broker toutes les quelques secondes. Avec plusieurs réplicas sur une même base, seul celui qui détient le verrou de découverte écoute.

## Utiliser un autre broker que celui de HotLoop

Beaucoup d'usines font déjà tourner un broker : un Mosquitto qui sert d'UNS, celui qu'un boîtier Zigbee2MQTT a apporté avec lui, et HotLoop les écoute eux aussi. Allez dans Réglages, MQTT, et ajoutez un broker. Il demande un identifiant, qui nomme le broker dans chaque appareil qui en vient, ainsi que l'adresse du broker, un identifiant de connexion et le préfixe sous lequel ses éditeurs s'annoncent. Le broker embarqué n'a pas besoin d'être activé : HotLoop n'en a pas besoin pour cela.

Trois choses diffèrent du broker propre à HotLoop:

- **Les appareils attendent dans la boîte de réception.** Le broker d'une usine très active peut afficher trois cents nouveaux appareils avant midi. Un appareil annoncé est donc listé sur l'écran Discovered, sans rien créer ni rien lire, jusqu'à ce que quelqu'un l'accepte. Il est alors créé, il lit, et ses points peuvent être armés comme n'importe quels autres. Un broker en qui vous avez confiance pour tout vous déverser peut être réglé sur « les appareils apparaissent d'eux-mêmes ».
- **Pas de dernière volonté.** HotLoop se connecte sans en avoir. Une volonté `offline` sur un broker partagé dirait à chaque autre éditeur qu'un élément a disparu, alors que ce ne serait que HotLoop. Les tests vérifient le paquet CONNECT lui-même et coupent la connexion pour prouver que rien n'est dit.
- **Ses ACL lui appartiennent.** HotLoop ne voit pas qui a publié quoi sur le broker de quelqu'un d'autre : il n'y a donc pas de « annoncé par tel identifiant » là-bas. Ce que chaque identifiant a le droit de toucher relève de ce broker. Donnez à HotLoop un identifiant qui lit le préfixe et les topics des appareils que vous acceptez. Il écrit la naissance et les topics de commande, rien d'autre. Pour Mosquitto :

  ```
  user hotloop
  topic read homeassistant/+/+/config
  topic read homeassistant/+/+/+/config
  topic write homeassistant/status
  # the devices you accept, for example a Zigbee2MQTT bridge:
  topic read zigbee2mqtt/#
  topic write zigbee2mqtt/+/set
  ```

**Écoute seule** sert pour un broker sur lequel HotLoop ne doit pas parler : l'UNS de production, l'usine de quelqu'un d'autre. HotLoop n'y publie jamais rien, ni naissance ni commande. C'est la règle de la session, pas celle de l'écran, parce que sa publication refuse. Safe writes refuse chaque commande vers ses appareils avec « the broker plant-uns is listen-only ». Cela inclut une simulation, et vaut même pour un appareil que quelqu'un a accepté et un point que quelqu'un a armé. Son identifiant n'a besoin que de lignes `topic read`.

Le mot de passe est scellé avec la clé d'identifiants d'appareil (`HOTLOOP_SECRET_KEY_FILE`), comme celui d'une console UniFi. Il ne ressort jamais de l'API. Sans clé, un broker avec un mot de passe est refusé, pas stocké en clair. Une sauvegarde le porte scellé et se restaure selon la même règle que les identifiants d'un appareil ([Sauvegarde et restauration](/fr/iot/backup/)). Un broker dont le mot de passe ne peut pas être ouvert est listé, pas connecté, et dit pourquoi.

Modifiez un broker et l'écouteur et chaque appareil qui en vient se reconnectent avec les nouveaux paramètres. Désactivez-en un et ses appareils restent, lisant mauvais et disant que leur broker ne tourne pas ici. En supprimer un emporte la boîte de réception, et c'est refusé, en les nommant, tant que des appareils que quelqu'un a acceptés depuis lui existent.

## Faire tourner la découverte sur un Relay

Un Relay découvre aussi, avec le même code. Il n'a pas de base de données où garder une décision ni d'écran où la prendre : il prend donc tout ce qu'il entend, le lit et le transmet par Sparkplug. Rien de ce qu'il trouve ne peut être armé, car ses tags sont en lecture seule et ses appareils ne sont jamais acceptés. Le Relay n'a aucun chemin d'écriture. Nommez les brokers dans son fichier d'appareil ; voir [Référence du Relay](/fr/relay/reference/#discovery-41810). Un appareil que vous voulez commander prend l'autre route : vous l'acceptez et l'armez sur un Gateway, dans un fichier que le Gateway pousse. Il oublie ce qu'il a entendu quand il s'arrête, et l'entend de nouveau depuis le broker.

## Redémarrages et rejeux

Les appareils acceptés tournent à partir de leurs lignes d'appareil. HotLoop n'a pas besoin d'un seul message retenu pour redémarrer avec son usine.

Le broker embarqué ne garde rien d'un redémarrage à l'autre : chaque configuration est donc « absente » ensuite. **Une configuration absente n'est pas un retrait** : seule une configuration explicitement vide l'est. Sinon, toute l'usine serait retirée à chaque redémarrage du boîtier. Tant qu'un appareil n'a pas envoyé son état suivant, ses entités lisent inconnu. Elles n'affichent jamais la valeur d'avant le redémarrage déguisée en valeur actuelle.

Un broker qui rejoue des centaines de configurations retained d'un coup forme un seul lot. HotLoop attend deux secondes de calme, puis fait un seul passage et un seul rechargement. Le rejeu de ce qui est déjà enregistré ne change rien et ne recharge rien.

## Sauvegardes

Chaque sauvegarde contient trois tables :

- `mqtt_devices` enregistre qui a accepté et ignoré quoi.
- `mqtt_configs` contient chaque configuration telle qu'elle est arrivée, octet pour octet.
- `mqtt_discovered` contient chaque composant, normalisé.

Les décisions sont la part qu'aucun appareil ne peut annoncer de nouveau.

## L'API

Sous `/api/discovery`. Voir [l'API HTTP](/fr/iot/api/#découverte-mqtt).

## Trouvé sur le réseau

Le même écran liste les appareils que HotLoop a entendus sur le réseau de l'usine par mDNS, SSDP et DHCP. Vous décidez à leur sujet de la même façon. Voir [Découverte réseau](/fr/iot/network-discovery/).
