---
title: "Découverte réseau"
description: "HotLoop écoute en mDNS, SSDP et DHCP et montre ce qui est sur le réseau de l'usine, et n'envoie rien tant que vous n'indiquez pas un réseau à sonder."
---

Un appareil que quelqu'un a branché et oublié est celui qui vous mord à trois heures du matin. HotLoop écoute le réseau de l'usine et vous dit ce qui s'y trouve :

* Le nœud ESPHome dans la cour.
* Le Shelly sur le compresseur.
* Le serveur OPC UA de la ligne 3.
* Le boîtier UPnP dont personne ne se souvient.
* Le truc qui vient de demander une adresse.

Chacun apparaît dans Appareils, Discovered, sous les appareils qui se sont annoncés par MQTT ([Découverte MQTT](/fr/iot/mqtt-discovery/)), avec ce qu'il est et comment HotLoop lui parle.

Puis une personne décide. Rien de ce qui est entendu sur le réseau n'est jamais ajouté de lui-même, et rien n'est jamais armé.

## Écouter, pas scanner : HotLoop n'envoie rien tant que vous n'avez pas listé un réseau

Sur un réseau OT, on lit : on ne scanne pas. Un balayage de ports a déjà mis à terre plus d'un automate qui a répondu à un paquet qu'il n'attendait pas. « Ce n'est que de la découverte » ne console personne à trois heures du matin. Par défaut, HotLoop n'envoie donc rien du tout :

* **mDNS** (activé) : les appareils annoncent leurs services au démarrage. Chaque réponse à la question de quelqu'un est diffusée en multicast sur tout le segment. Un téléphone qui ouvre une application ou un portable qui cherche une imprimante pose la question, et HotLoop entend au passage.
* **SSDP** (activé) : les appareils UPnP diffusent `NOTIFY ssdp:alive` quand ils arrivent et toutes les quelques minutes ensuite. HotLoop les entend aussi au passage.
* **DHCP** (désactivé, voir plus bas) : un appareil qui rejoint le réseau diffuse une demande d'adresse. La demande porte sa MAC et en général son nom.

Demander, c'est **sonder**. Le déploiement l'active réseau par réseau, et un bouton ne le fait jamais :

| Variable | Par défaut | <span class="sr-only">Détails</span> |
|---|---|---|
| `HOTLOOP_NETDISC_MDNS` | `true` | écouter le mDNS |
| `HOTLOOP_NETDISC_SSDP` | `true` | écouter le SSDP |
| `HOTLOOP_NETDISC_DHCP` | `false` | écouter les demandes DHCP sur l'UDP 67 |
| `HOTLOOP_NETDISC_PROBE_NETWORKS` | vide | les réseaux sur lesquels le sondage est activé, en CIDR : `10.20.0.0/24,192.168.7.0/24` |
| `HOTLOOP_NETDISC_PROBE_INTERVAL` | `15m` | la fréquence d'un sondage à cet endroit |

Sur un réseau listé, un sondage fait quatre choses :

* Il envoie une question mDNS pour chaque type de service, y compris les types que HotLoop sait nommer.
* Il repose la question pour chaque type qui est apparu.
* Il envoie un seul `M-SEARCH` SSDP.
* Il lit depuis chaque appareil UPnP sa description (nom, fabricant et modèle).

Sur tout autre réseau, il n'envoie rien, et le bouton Sonder maintenant est refusé là où rien n'est listé. Listez les réseaux que vous visez. Un /8 fait 16 millions d'adresses, et HotLoop y posera ses questions si vous le lui dites.

## Ce qu'il sait contacter

| Entendu | C'est | En l'acceptant |
|---|---|---|
| mDNS `_opcua-tcp._tcp` | un serveur OPC UA (OPC 10000-12 Annexe C : l'endpoint est l'adresse et le port du SRV plus le `path` du TXT) | crée un appareil OPC UA à cet endpoint, anonyme et non sécurisé au départ, sans tags. Parcourez-le avec Discover tags et réglez sa sécurité avant qu'il porte quoi que ce soit d'important |
| mDNS `_shelly._tcp`, ou `_http._tcp` avec `gen` | un Shelly, Gen2 ou plus récent (son TXT `gen`, `app` et `ver`) | crée un appareil HTTP qui lit `http://<it>/rpc/Shelly.GetStatus`, l'appel d'état propre à Shelly, en lecture seule, sans tags. Discover tags liste toutes les valeurs. Un Shelly dont la connexion est activée veut une authentification digest, que le pilote HTTP ne fait pas |
| mDNS `_esphomelib._tcp` | un nœud ESPHome (son TXT : `friendly_name`, `version`, `mac`, `platform`, `board`, `network`) | l'enregistre comme connu et ne crée rien. HotLoop lit ESPHome en MQTT : donnez au nœud un bloc `mqtt:` pointant vers le broker de HotLoop et il s'annonce, et la carte le dit (rapprochement par MAC) |
| mDNS `_mqtt._tcp` | un broker MQTT | l'enregistre. Ajoutez-le dans Settings, MQTT pour entendre ce qui s'annonce dessus |
| mDNS `_http._tcp`, tout le reste | une page web, ou un service dont HotLoop ne connaît pas le nom | l'enregistre |
| SSDP | un appareil UPnP, par son uuid : types d'appareil, `SERVER` et, avec le sondage activé, sa description | l'enregistre |
| DHCP | un appareil qui demande une adresse : MAC, nom d'hôte, classe de fournisseur | l'enregistre |
| une recherche UDP sur le 48899 (sondage activé) | un serveur série : un USR IoT USR-W610 (mot-clé `www.usr.cn`, qui répond avec IP, MAC, MID et version, d'après Search in LAN du manuel du USR-W610) ou un module Hi-Flying comme l'Elfin EW11 (`HF-A11ASSISTHREAD`, qui répond `ip,mac,model`, comme le fait la découverte d'autres projets) | l'enregistre et ne crée aucun appareil : HotLoop ne peut pas savoir ce qui est raccordé à la ligne série de l'adaptateur. La carte dit comment ajouter l'appareil (protocole `serialdef`, adresse `tcp://` ou `rfc2217://`, et définition de l'équipement, voir [Appareils série et protocoles texte](/fr/iot/serial-protocols/)) |

« L'enregistrer » mérite tout de même un clic. Sur un réseau d'usine, chaque boîtier devrait être connu de quelqu'un. Une trouvaille acceptée est une décision avec un nom et une heure dessus, et la prochaine chose inconnue se remarque.

Une carte dit quand deux trouvailles sont le même boîtier : par exemple la MAC mDNS d'un nœud ESPHome et son annonce MQTT, ou une demande DHCP et un hôte mDNS à la même adresse.

Accepter n'arme rien. Un appareil créé par l'acceptation n'a aucun tag tant que quelqu'un ne les a pas choisis. Chaque point qu'il porte est en lecture seule jusqu'à ce que quelqu'un l'arme dans l'éditeur de tags, et l'armement passe par les mêmes Safe writes que tout le reste. L'adresse de la proposition vient de l'annonce de l'appareil lui-même : la boîte de dialogue d'acceptation la montre, pour que vous vérifiiez que c'est bien le boîtier que vous croyez.

**Ignorer** masque une trouvaille et la garde masquée quand elle est entendue de nouveau. **Ne plus ignorer** la ramène.

## Chaque paquet est suspect, donc chaque chaîne est nettoyée

Quiconque peut poser un paquet sur le segment peut prétendre être n'importe quoi. HotLoop traite donc tout comme suspect :

* Chaque chaîne est coupée et dépouillée de ses caractères de contrôle. L'écran la met sur la page comme du texte, jamais comme du HTML.
* Une description UPnP n'est lue qu'à l'adresse d'où est venue l'annonce, uniquement sur un réseau de sondage, jamais à travers une redirection, et jamais plus de 64 KiB. Un `NOTIFY` falsifié dont le `LOCATION` pointe vers la page web d'un automate, ou vers HotLoop lui-même, ne déclenche aucune récupération.
* Chaque écouteur prend 500 datagrammes par seconde et abandonne et compte le reste.
* Le relevé contient 1 024 trouvailles. Les nouvelles au-delà sont abandonnées et comptées jusqu'à ce que quelqu'un en traite, et l'écran le dit.
* Une question sur le fil est la question de quelqu'un, pas une annonce. Les réponses connues qu'elle porte sont les croyances de celui qui demande, et on n'en fait rien.

## HotLoop doit se trouver sur le segment de l'usine pour entendre quoi que ce soit

Le multicast et le broadcast ne traversent ni un routeur, ni un NAT, ni un réseau de conteneurs. HotLoop entend le segment où il se trouve, et rien d'autre :

* **Un boîtier sur le réseau de l'usine** (le binaire, ou Podman avec `--network host`) entend tout.
* **Kubernetes avec un réseau de pods** n'entend rien de l'usine. L'écran Discovered montre les interfaces sur lesquelles il écoute, et c'est ainsi que vous le découvrez. Donnez au pod `hostNetwork: true`, ou une seconde interface sur le segment de l'usine, et il entend l'usine. La seconde interface passe par Multus avec macvlan. Le chart ne fait ni l'un ni l'autre pour vous : mettre un pod sur le réseau de l'hôte est une décision qui concerne le nœud, pas une valeur par défaut.

mDNS (5353) et SSDP (1900) sont des ports ordinaires au-dessus de 1024 : ils n'exigent aucun privilège. HotLoop les partage avec ce qui les détient déjà, un avahi-daemon de l'hôte compris.

## Le DHCP exige deux choses qu'un conteneur n'a pas par défaut

L'écoute DHCP est faisable, et elle est désactivée par défaut parce qu'elle exige deux choses :

1. **Les diffusions de l'usine.** Une demande DHCP va à 255.255.255.255 : HotLoop doit donc être sur le segment. Cela veut dire réseau hôte ou une interface dessus, comme plus haut.
2. **Le port UDP 67**, qui est sous 1024. L'image de HotLoop tourne sous l'uid 65532. Donnez au binaire `CAP_NET_BIND_SERVICE` avec `setcap cap_net_bind_service=+ep /hotloop`, ou réglez `net.ipv4.ip_unprivileged_port_start` de l'hôte à 67 ou moins. Dans Kubernetes, ajouter `NET_BIND_SERVICE` aux capacités d'un conteneur non root ne le rend pas effectif à lui seul : c'est la capacité de fichier ou le sysctl qui le fait.

HotLoop n'a jamais besoin d'un socket brut ni d'un conteneur privilégié. Un socket UDP ordinaire sur le port 67 reçoit les diffusions. Il ne répond jamais, n'offre jamais d'adresse et n'envoie jamais un octet. Il partage le port : un serveur DHCP du même hôte qui le partage aussi continue de fonctionner. Un serveur qui garde le port pour lui seul fait échouer l'écouteur de HotLoop ; l'écran dit pourquoi, et le serveur n'est pas touché.

L'écoute DHCP ne voit pas les renouvellements, qui vont en unicast au serveur. HotLoop entend un appareil quand il rejoint le réseau, pas toutes les heures ensuite.

## Plusieurs réplicas partagent un seul écouteur

Seul le réplica qui détient le verrou de découverte réseau écoute et sonde. Les autres réessaient toutes les 30 secondes : l'un prend donc le relais si le titulaire disparaît. Deux qui sondent poseraient chaque question deux fois à chaque appareil.

## Les sauvegardes gardent qui a accepté ou ignoré quoi

`net_finds` et `net_finds_adapters` figurent dans chaque sauvegarde, et les serveurs série ont une table à eux. Les deux contiennent ce qui a été entendu, et qui a accepté ou ignoré quoi. Les décisions sont la part que le réseau ne redit jamais.

## La découverte a tourné sur de vrais réseaux contre de vrais annonceurs

La découverte a tourné sur de vrais réseaux contre de vrais annonceurs : des nœuds ESPHome, Shelly et OPC UA, un serveur multimédia UPnP et des clients DHCP. Elle a aussi tourné sur du métal nu, le 2026-11-17.
