---
title: "Réseau UniFi"
description: "Switchs, ports, PoE, bascule WAN et clients d'une console UniFi en tags ordinaires, avec écrans, événements et commandes inactives jusqu'à armement."
---

:::note[Couvre aussi ce qui arrive]
Cette page couvre aussi quelques éléments plus récents que HotLoop core 4.33.1, la dernière version. Certaines parties peuvent ne pas figurer dans ce que vous avez installé. Les [notes de version](/fr/releases/) disent ce qui a changé.
:::

Le réseau d'une usine fait partie de l'équipement. Quand un automate se tait, la première question est de savoir si la panne vient de l'automate ou de son port de switch. Jusqu'ici, la réponse vivait dans l'application UniFi sur le téléphone de quelqu'un. HotLoop lit donc la console UniFi elle-même : chaque switch, chaque port, la consommation PoE, les liaisons WAN et la santé du site arrivent en tags ordinaires. Les alarmes, les tendances, les entités, les automatisations, OPC UA et MCP fonctionnent ainsi directement dessus, sans savoir qu'UniFi existe.

Cette page couvre le pilote et la surveillance OT qui s'appuie dessus, ainsi que les écrans, le flux d'événements et les premières commandes (U1 à U5 dans la [feuille de route](/fr/roadmap/)). **Il lit le réseau, et ne le modifie que lorsqu'une personne a armé un tag pour cela.** Tous les tags sont en lecture seule. Les quelques points qui sont des commandes (plus bas, « Commandes ») passent par Safe writes comme n'importe quel tag : rien n'en envoie tant que quelqu'un n'a pas rendu ce tag inscriptible. La console refuse elle-même un compte en View Only. Pour tout le reste, hors commandes, le compte utilisé peut rester en View Only.

## Ajouter votre console UniFi

Un appareil HotLoop correspond à **un site sur une console**. Le Cloud Gateway et l'Express placé derrière lui sont deux consoles, donc deux appareils avec deux identifiants, puisque chaque console a ses propres comptes locaux.

1. **Créez un compte local sur la console.** Settings, Admins & Users, Add Admin, cochez **Restrict to Local Access Only**, rôle **View Only**. Un compte cloud Ubiquiti ne peut se connecter que depuis l'application : il exige le MFA, et la console répond 403 à un script. Le nôtre s'appelle `hotloop-ro`.
2. **Ajoutez l'appareil.** Choisissez le protocole `unifi` et mettez l'URL de la console comme adresse. Pour une console sous UniFi OS (Cloud Gateway, Dream Machine, UniFi OS Server), c'est `https://host`. Pour la Network Application auto-hébergée, c'est `https://host:8443`. Un intervalle d'interrogation de 15 s convient bien. Le pilote ne lit jamais une console plus d'une fois toutes les 10 s, quelle que soit la valeur de l'intervalle.
3. **Enregistrez sans empreinte.** La première connexion échoue et affiche l'empreinte du certificat présenté par la console. Vérifiez que c'est bien votre console : elle affiche son certificat, et vous pouvez aussi calculer l'empreinte à la main. Passez `openssl s_client -connect host:443` dans `openssl x509 -pubkey -noout`, puis `openssl pkey -pubin -outform der`, puis `sha256sum`. Collez le résultat dans `certFingerprint` et enregistrez.
4. Les tags se créent d'eux-mêmes à l'interrogation suivante. Voir plus bas.

HotLoop n'enregistre un appareil UniFi que s'il dispose d'une clé pour chiffrer le mot de passe. C'est `HOTLOOP_SECRET_KEY_FILE`, que le chart met en place tout seul. Voir [Sauvegarde et restauration](/fr/iot/backup/#identifiants-dappareils-et-clé-secrète).

| Option | Par défaut | Ce qu'elle fait |
|---|---|---|
| `site` | `default` | Le nom court du site, celui des URL de la console. `default` est le premier site de chaque console |
| `username`, `password` | obligatoires | Le compte local. Le mot de passe est en écriture seule par l'API et chiffré dans la base de données |
| `certFingerprint` | aucune | Le SHA-256 de la clé publique du certificat de la console, en hexadécimal. Deux-points, espaces et majuscules sont acceptés |
| `caFile` | aucun | Fait confiance à une CA au lieu d'une empreinte, pour les consoles dotées de vrais certificats |
| `insecureSkipVerify` | `false` | Fait confiance à n'importe quel certificat. Pour un banc d'essai, jamais pour une usine |
| `clientTimeoutSec` | `90` | Combien de temps après la dernière observation d'un client par la console il compte encore comme présent sur le réseau. Plancher : 30. Voir [clients](#clients-réseaux-ot-et-où-un-automate-est-branché) |

### Pourquoi le certificat est épinglé

Les consoles sont livrées avec des certificats auto-signés, et la solution paresseuse consiste à sauter la vérification. Cela passe pour lire un compteur, pas pour un compte qui voit tout le réseau de l'usine et qui, à partir des PR d'écriture, peut aussi redémarrer des ports. Une console épinglée qui présente un autre certificat est refusée dès la négociation TLS, **avant l'envoi du nom d'utilisateur ou du mot de passe**. L'erreur nomme les deux empreintes. L'épinglage porte sur la clé publique : une console qui réémet son certificat sur la même clé continue donc de fonctionner.

Il n'existe pas de « confiance à la première utilisation » silencieuse. Faire confiance à un certificat n'a de sens que lorsqu'une personne le regarde, et c'est à ce moment-là que cela se fait.

## Connexions : une fois, et pas davantage sauf nécessité

Se reconnecter à chaque vérification a fait répondre 429 à notre propre Cloud Gateway, qui a verrouillé le compte. Deux fois. D'où :

- **Une session par console et par processus.** Chaque interrogation, et chaque site de la console, passe par la même connexion. Deux appareils pour deux sites d'une même console avec le même compte forment une seule session.
- **Elle ne se reconnecte que lorsque la console indique que la session a disparu** (401). Un seul appelant s'en charge à la fois, et **jamais plus d'une fois par minute**. Une session qui meurt deux fois en moins d'une minute fait lire mauvais l'appareil jusqu'à la fin de la minute. C'est le compromis voulu.
- **Une connexion refusée n'est pas retentée.** Un mauvais mot de passe, un compte cloud ou un verrouillage 429 attend au moins cinq minutes, plus longtemps si le `Retry-After` de la console l'indique. L'erreur de l'appareil dit de quel cas il s'agit. Éteindre puis rallumer l'appareil n'offre pas d'autre essai : le processus s'en souvient.
- Elle se déconnecte quand le dernier appareil utilisant une console s'arrête, si bien que les redémarrages n'empilent jamais de sessions.
- **Un assistant `--mcp-stdio` ne se connecte jamais.** Il tourne à côté du Gateway, qui détient déjà la session. Une seconde connexion depuis la même machine est précisément ce qui déclenche le 429. Ses appareils UniFi y restent à l'arrêt tant qu'ils tournent dans le Gateway.

## Chaque switch, port et liaison WAN arrive sous forme de tag

Le pilote crée tous les tags, et ils restent en lecture seule jusqu'à ce qu'une personne les arme. Les tags sont nommés d'après les adresses MAC et les numéros de port, jamais d'après les noms affichés : renommer dans l'application UniFi ne casse donc rien. Ici `<mac>` est la MAC de l'appareil en minuscules et sans séparateurs, et `<nn>` le numéro de port sur deux chiffres.

| Tag | Type | Ce que c'est |
|---|---|---|
| `d.<mac>.state` | texte | `connected`, `disconnected`, `pending`, `upgrading`, `provisioning`, `heartbeat_missed`, `adopting`, ... |
| `d.<mac>.online` | bool, connectivity | Connecté à la console |
| `d.<mac>.uptime_s` | int, s | Disponibilité |
| `d.<mac>.cpu_pct`, `.mem_pct` | float, % | Processeur et mémoire |
| `d.<mac>.temp_c` | float, °C | Température, sur les appareils dotés d'une sonde |
| `d.<mac>.clients` | int | Clients connectés par son intermédiaire |
| `d.<mac>.fw` | texte | Version du micrologiciel |
| `d.<mac>.wan<N>.up` | bool, connectivity | Le WAN N est **vivant** selon les contrôles de santé de la passerelle elle-même (`last_wan_interfaces`, puis `last_wan_status`). Pas le `up` du bloc WAN, qui signifie configuré. Une console qui ne donne ni l'un ni l'autre lit mauvais, jamais actif |
| `d.<mac>.wan<N>.latency_ms` | float, ms | Sa latence, bonne uniquement tant que le WAN est vivant |
| `d.<mac>.wan<N>.rx_bps`, `.tx_bps` | float, bit/s | Ce que la WAN transporte maintenant, téléchargement et envoi, d'après `rx_bytes-r` et `tx_bytes-r` du gateway lui-même sur le bloc WAN. Valable seulement tant que la WAN est active. La vue d'ensemble dessine une trace pour chacune |
| `d.<mac>.wan<N>.availability_pct` | float, % | Disponibilité selon les moniteurs de la passerelle sur sa fenêtre (un jour), quand elle en fournit une |
| `d.<mac>.wan.active` | texte | Quel WAN porte le trafic : celui de la liaison montante s'il est vivant, sinon le premier vivant, `none` s'il n'y en a aucun |
| `d.<mac>.wan.failover` | bool, problem | Le trafic passe par autre chose que le premier WAN : l'usine est sur le secours |
| `p.<mac>.<nn>.up` | bool, connectivity | Liaison du port |
| `p.<mac>.<nn>.enabled` | bool | Le port est allumé. Inscriptible : `false` éteint le port (voir Commandes) |
| `p.<mac>.<nn>.speed_mbps` | int, Mbit/s | Vitesse de la liaison ; 0, valide, sur un port sans liaison |
| `p.<mac>.<nn>.rx_bps`, `.tx_bps` | float, bit/s | Trafic |
| `p.<mac>.<nn>.errors` | int | Erreurs de réception plus de transmission |
| `p.<mac>.<nn>.poe_w` | float, W, power | Consommation PoE, sur les ports pouvant fournir du PoE |
| `p.<mac>.<nn>.poe_mode` | texte | `auto`, `off`, `pasv24`, `passthrough` |
| `site.<subsystem>.status` | texte | La santé du site : `wan`, `www`, `lan`, `wlan`, `vpn` |
| `site.www.latency_ms` | float, ms | Latence Internet, quand elle est fournie |
| `site.network_version` | texte | La version de Network exécutée par la console |
| `site.events_live` | bool, connectivity | Le websocket d'événements de la console est connecté. 0 signifie que HotLoop interroge seulement, ce qui coûte de la vitesse et rien d'autre |
| `site.last_event` | texte | L'événement le plus récent signalé par la console sur le site, avec ses propres mots |
| `d.<mac>.last_event` | texte | L'événement le plus récent concernant cet appareil. Vide tant qu'il n'en a pas eu |

Les classes d'appareil se répercutent sur les entités : les liaisons deviennent des capteurs de connectivité et la consommation PoE des capteurs de puissance. Personne n'a rien à régler.

**Les tags s'ajoutent d'eux-mêmes et ne disparaissent jamais tout seuls.** Un switch adopté la semaine prochaine apparaît en tags à l'interrogation suivante, sur la même session, sans redémarrage. Un switch débranché lit `online` 0 et ses ports passent en mauvaise qualité. Une alarme posée dessus le signale au lieu de disparaître avec lui. Supprimer ses tags est une décision humaine. Un tag que quelqu'un a désactivé le reste : le pilote n'a pas voix au chapitre.

Seuls les appareils adoptés reçoivent des tags. Un switch que quelqu'un a branché sans l'adopter ne fait pas encore partie du réseau de l'usine. Un point que la console ne signale pas lit mauvais, jamais un zéro inventé. Un switch qui ne rapporte aucune consommation PoE voit ses tags `poe_w` lire mauvais.

Le Relay peut lui aussi interroger une console. Il lit les tags que déclare son fichier d'appareil et n'en ajoute aucun, faute d'endroit où les conserver.

## Armer une commande avant que HotLoop ne l'envoie

Huit types de points sont des commandes. Chacun est créé en lecture seule comme les autres tags et ne fait rien tant que quelqu'un ne l'a pas rendu inscriptible. Le compte avec lequel HotLoop se connecte doit être un administrateur local pour ces commandes. En View Only, la console répond HTTP 403 et HotLoop le dit. Rien ne change.

| Tag | Écriture | Ce que fait la console |
|---|---|---|
| `d.<mac>.locate` | `true` ou `false` | Fait clignoter la LED de l'appareil jusqu'à ce qu'on l'éteigne. Relit ce que dit la console. |
| `d.<mac>.restart` | `true` | Redémarre l'appareil à sa prochaine communication. `false` ne fait rien. Lit 0. |
| `p.<mac>.<nn>.power_cycle` | `true` | Coupe puis rétablit le PoE du port. `false` ne fait rien. Lit 0. |
| `p.<mac>.<nn>.poe_mode` | `auto`, `off`, `pasv24` ou `passthrough` | Fixe le mode PoE du port. Les autres réglages du port du switch sont lus d'abord et renvoyés avec le changement, si bien qu'aucun n'est perdu. `off` est refusé sur un port qui porte le réseau, comme l'est un cycle d'alimentation. |
| `p.<mac>.<nn>.enabled` | `false` ou `true` | Éteint le port, ou le rallume. Un port qui porte le réseau (une liaison montante, ou un port auquel un autre équipement est raccordé) n'est jamais éteint, comme pour un cycle d'alimentation. Le rallumer retire ce que la console avait ajouté, si bien qu'un port sans réglage en retrouve aucun, et un nom ou tout autre réglage donné au port reste. |
| `n.<network>.unknown_port_enabled` | `false` ou `true` | `false` éteint le port du switch du dernier appareil filaire inconnu d'un réseau OT, si bien qu'un intrus branché sur le switch SCADA en est coupé, pas seulement nommé. Refusé quand l'intrus n'est pas seul sur le port, quand il est sur un port qui porte le réseau, et quand l'appareil n'est pas filaire. `true` rallume chaque port éteint ainsi. Vaut 1 tant qu'aucun n'est éteint. |
| `w.<id>.enabled` | `true` ou `false` | Active ou désactive un réseau sans fil. Seul ce champ est envoyé : la phrase secrète et tous les autres réglages restent. `<id>` est l'identifiant du réseau côté console, qu'un renommage ne change pas. |
| `c.<mac>.blocked` | `true` ou `false` | Bloque un client surveillé sur le réseau, ou le laisse revenir. Le point existe pour un client que la console a déjà vu. |

Elle n'a ni localisation, ni mode PoE, ni désactivation de port, et ses actions sur les clients se limitent à l'autorisation des invités. Une mise à jour de Wifi Broadcast remplace tout le réseau, et l'API exige une clé, un second identifiant. HotLoop passe donc tout cela par les commandes propres de la console, avec une seule session et une seule connexion pour l'ensemble, comme le fait l'interface web.

**Comment un port est éteint.** L'état « Disabled » propre à la console est un override de port avec `port_security_enabled` activé. Sa liste d'adresses MAC autorisées est vide (`port_security_mac_address`) : aucun appareil ne passe. La console écrit ensuite elle-même `forward: "disabled"` et `tagged_vlan_mgmt: "block_all"`, et la table des ports lit `enabled` faux. Un override de port `forward: "disabled"` seul est enregistré de nouveau comme `all`. La console n'a aucun profil de port Disabled intégré vers lequel pointer un port, car `rest/portconf` est vide. C'est pourquoi la 10.6 semblait incapable de le faire. C'est la même forme que celle retenue par le fournisseur Terraform maintenu pour UniFi (<https://github.com/ubiquiti-community/terraform-provider-unifi/pull/470>). Retirer l'override rallume le port.

Un cycle d'alimentation peut faire du mal à une usine : une automatisation qui relance un automate toutes les deux minutes en grille l'alimentation. Deux règles valent donc, quel que soit celui qui le demande. Un port est relancé au plus une fois toutes les 15 minutes. L'heure du dernier cycle est conservée dans la base de données, si bien qu'un redémarrage ne l'oublie pas. HotLoop refuse un cycle dont il ne peut pas vérifier l'heure. Un port qui porte le réseau n'est jamais relancé : c'est une liaison montante, ainsi que tout port auquel un autre équipement est raccordé d'après la topologie de la console. Le port qui alimente un secours 5G en fait partie. Un refus dit quelle règle en est la cause. Une commande que la console refuse elle-même n'use pas le délai de repos.

## Clients, réseaux OT et où un automate est branché

Deux tâches, toutes deux en lecture seule.

**Où est-il branché.** Un automate se tait et la première question est de savoir si c'est l'automate ou le port du switch. Liez une fois l'appareil HotLoop à son client sur le réseau. Son tiroir dit alors « sur USW Lite 8 PoE port 5, liaison coupée » avant que quiconque n'ouvre l'application UniFi. Le lien donne aussi au client des tags sur l'appareil de la console. L'état du port s'affiche ainsi en tendance et en alarme à côté des valeurs Modbus qui se sont arrêtées.

**Ce qui est sur le réseau SCADA.** Marquez un réseau comme OT et acceptez ce qui lui appartient. Tout le reste qui y apparaît déclenche une alarme qui le nomme. Quelqu'un branche un portable sur le switch SCADA à 2 h du matin, vous le savez à 2 h du matin.

### Rien n'est identifié par l'IP

Donc :

- **Un client, c'est sa MAC.** La liaison propose un client par son IP, parce que c'est ce que vous connaissez de votre automate. Une personne la confirme une fois, et dès lors la MAC fait clé. Le tag IP indique que c'est l'avis de la console.
- **En ligne ne veut pas dire « dans la liste ».** Un client est en ligne quand la console l'a vu dans les `clientTimeoutSec` (90 s). Un client filaire a **aussi** besoin d'une liaison sur son port de switch. Le port en est la moitié rapide : débranchez le câble et le port lit « coupé » dès la lecture suivante, pendant que la liste rattrape encore son retard.

### Lier un appareil

Ouvrez le tiroir d'un appareil. Si une console UniFi lue par HotLoop liste un client à l'IP de l'appareil, la section Réseau le propose. Un administrateur clique sur **Lier**. Un appareil adressé par son nom n'a pas d'IP sur laquelle s'appuyer : liez-le par sa MAC. Vous pouvez aussi le lier par l'API, `PUT /api/devices/{id}/network`, voir [L'API HTTP](/fr/iot/api/#put-apidevicesidnetwork).

Le client d'un appareil lié reçoit des tags et une alarme, **« PLC-07 hors du réseau »**, en priorité 1. L'alarme a une temporisation de 120 s : un automate qui redémarre ne réveille donc personne.

### Réseaux OT et liste des connus

Marquez un réseau comme OT (`PUT /api/unifi/{id}/networks/{network}` avec `{"ot": true}`). Acceptez ensuite ce qui s'y trouve, d'un coup (`POST .../accept-all`) ou appareil par appareil. Le marquage crée l'alarme **« Appareil inconnu sur SCADA »**, priorité 1, sur `n.<network>.unknown`. `n.<network>.unknown_last` nomme le dernier intrus : sa MAC, son propre nom, son IP et le port de switch ou le SSID par lequel il est arrivé.

Vous pouvez **surveiller** un appareil connu (`"watch": true`). Il reçoit les mêmes tags et la même alarme de sortie du réseau qu'un appareil lié. Un appareil surveillé sur câble appartient au port de switch où il était branché à son acceptation. Une seconde alarme, **« PLC-07 sur un autre port »**, se déclenche quand il apparaît ailleurs : un autre port, un autre switch, ou les airs. Quelqu'un a déplacé le câble, ou quelqu'un est dans la baie. Déplacement voulu ? Acceptez-le de nouveau tel quel avec `{"watch": true, "rehome": true}`, et ce port devient son domicile. La console n'a pas localisé un appareil accepté dans ses premières secondes sur le réseau : il reçoit son domicile du premier port où la console le place. Un automate se surveille. Un portable de maintenance autorisé, mais qui va et vient, se garde connu et non surveillé. Sinon il réveille quelqu'un à chaque départ.

Les alarmes sont de simples définitions d'alarme. Mettez-les en sommeil, acquittez-les, envoyez-les sur Discord, modifiez leur temporisation. Retirez la surveillance, le lien ou la marque OT, et HotLoop retire l'alarme qu'il avait créée pour eux. Un tag que plus personne ne lit ne garde jamais une alarme ouverte. Une alarme écrite à la main par un administrateur n'est jamais touchée.

Le relevé appartient à HotLoop, dans sa propre base de données (`unifi_networks`, `unifi_known`, `unifi_links`, tous dans les sauvegardes), jamais à la console. Un changement atteint le pilote en marche à sa lecture suivante, sur la session qu'il a déjà. Il ne redémarre pas l'appareil : un redémarrage ferme la session, et le budget d'une connexion par minute le tiendrait dehors pendant une minute.

### Les tags

| Tag | Type | Ce que c'est |
|---|---|---|
| `n.<network>.clients` | int | Clients sur le réseau maintenant, en ligne selon le test ci-dessus. Chaque réseau LAN en reçoit un |
| `n.<network>.unknown` | int | Sur un réseau OT : clients en ligne qui ne figurent pas dans sa liste de connus |
| `n.<network>.unknown_last` | texte | Le plus récent d'entre eux, en toutes lettres. Vide quand il n'y en a pas |
| `n.<network>.unknown_port_enabled` | bool | Sur un réseau OT : 1 tant qu'aucun port n'a été éteint pour un appareil inconnu à travers lui. Inscriptible (voir Commandes) |
| `c.<mac>.online` | bool, connectivity | Client surveillé ou lié sur le réseau |
| `c.<mac>.ip` | texte | Son IP, telle que la console l'a vue en dernier |
| `c.<mac>.sw_mac`, `.sw_port` | texte, int | Le switch et le port d'un client filaire. Conservés après le débranchement : où il *était* est justement l'intérêt |
| `c.<mac>.port_up` | bool, connectivity | La liaison de ce port. Mauvaise quand le switch lui-même a quitté la console, car alors personne ne sait |
| `c.<mac>.last_seen_s` | int, s | Secondes depuis la dernière observation par la console |
| `c.<mac>.home` | text | Le switch et le port auxquels il appartient : où il était à son acceptation comme surveillé (ou accepté de nouveau avec `"rehome": true`) |
| `c.<mac>.moved` | bool, problem | Il est sur le réseau depuis un port autre que son domicile, ou par les airs alors qu'il appartient à un câble. Hors du réseau n'est pas déplacé : c'est l'alarme de déconnexion |

`<network>` est l'identifiant du réseau côté console : renommer SCADA dans l'application ne casse donc rien. Un réseau marqué OT que la console a depuis supprimé lit mauvais avec ce motif, jamais un zéro silencieux. Un client que la console n'a jamais vu lit `online` 0 et le reste mauvais, en le disant.

Seuls les clients surveillés et liés reçoivent des tags `c.*` : un réseau invités qui brasse 300 téléphones ne crée donc pas 300 jeux de tags.

### Lire sans interroger la console

`GET /api/unifi/{id}/networks`, `/clients` et `/known`, le tiroir et l'outil MCP `find_network_client` lisent tous la dernière lecture du pilote. Aucun ne fait de requête de son côté : ils ne touchent donc jamais la console. Un écran laissé ouvert, ou un agent qui interroge en boucle, ne coûte rien à la console et ne peut pas provoquer le 429. Revers de la médaille : un assistant `--mcp-stdio`, qui ne se connecte jamais, indique qu'il n'y a pas de lecture de console dans son processus.

## Les écrans du réseau

L'onglet UniFi propose six vues et un sélecteur de console. Tout ce qu'il affiche est la dernière lecture de la console par le pilote. Le laisser ouvert ne coûte rien à la console et ne peut pas provoquer de 429. Il redemande à HotLoop toutes les quelques secondes et ne redessine que si quelque chose a changé. Une carte que quelqu'un a fait défiler jusqu'au coin reste là où il l'a mise.

- **Vue d'ensemble.** Il y a une carte par console, et celle d'une passerelle s'ouvre sur la bande WAN, un segment par WAN. Un segment est vert quand le contrôle de santé de la passerelle dit que le WAN est vivant, rouge sinon. Celui qui porte le trafic est cerclé. Quand le site tourne sur un secours, toute la bande passe à l'ambre et dit lequel et depuis quand. Ce « depuis » est le moment où HotLoop l'a lu ainsi pour la première fois, pas celui où la passerelle a basculé. Un HotLoop démarré alors que le site était déjà sur la 5G le dit à partir de son propre démarrage : nous n'affichons pas une heure que nous n'avons pas. En dessous, vous voyez les appareils en ligne, les clients filaires et sans fil, et les clients par réseau, ainsi que les appareils que la console a perdus et les derniers événements. Un WAN dont la console ne dit rien est gris et indique « aucune vivacité rapportée », jamais vert. Chaque WAN qui rapporte une latence a une courbe à côté du chiffre : c'est la même ligne que dessinent les tuiles d'entités, tirée du tampon de HotLoop pour ce tag. Chaque WAN vivant a aussi un débit descendant et un débit montant, chacun avec sa courbe, issus des compteurs de la passerelle elle-même, en Mbit/s ou Gbit/s. Un administrateur trouve **Créer les alarmes habituelles** au bas de la carte, voir [les alarmes de départ](#les-alarmes-de-départ).
- **Carte.** Elle se déploie de gauche à droite à partir de la passerelle et se dessine toujours de la même façon. C'est un arbre net, sans physique : une lecture donne une image, et un écran mural reste immobile. Les câbles viennent du `downlink_table` de la console elle-même : un switch n'est branché sur un autre que parce que la console le dit. Un appareil que rien ne liste comme branché quelque part reste seul et indique « aucune liaison montante listée ». HotLoop ne l'accroche pas à la passerelle au jugé, car une supposition se tromperait sur le chemin du réseau de l'automate. Les clients filaires se placent sur le switch et le port où la console les a appris. Les clients sans fil se placent sur leur point d'accès et leur SSID, comptés dans une pastille de la carte. Cliquez sur un appareil et tout ce qui n'est pas en aval s'atténue. Le panneau latéral liste ce qui est en aval, ses clients et les lignes de l'arbre Plant qu'il alimente, c'est-à-dire les appareils HotLoop liés à un client situé plus bas, chacun avec le chemin d'équipement où il se trouve. La carte se zoome et se déplace : pincez avec deux doigts, faites glisser avec un seul, ou utilisez ctrl et la molette. Le pincement d'un pavé tactile zoome autour du pointeur, et les boutons plus, moins et Fit fonctionnent aussi. Le zoom va de la carte entière jusqu'à huit fois. C'est du SVG pur : elle reste nette à toute échelle. Là où vous la placez, elle reste pendant que l'écran se rafraîchit. Un glissement qui se termine sur un appareil ne le sélectionne pas. **Plant overlay** place les appareils HotLoop liés à un client dans un cadre en pointillés par ligne de l'arbre Plant. Le cadre se tient à droite du réseau et porte le chemin de la ligne. Chaque appareil a un câble vers le port de switch où il est branché. Il montre aussi ce que le réseau dit de lui (en ligne, coupé ou non vu) et ce que HotLoop en dit. Un appareil lié mais absent de toute ligne se trouve dans un cadre nommé « Hors de l'arbre Plant ». Il reste activé une fois que vous l'avez activé. Deux consoles forment une seule image : un boîtier d'une autre console que HotLoop lit est dessiné ici avec son propre sous-arbre, en pointillés et marqué « console séparée ». Cette console le liste comme client filaire. La carte s'exporte en SVG pour le classeur du site.
- **Appareils.** C'est un tableau, et un clic sur un appareil ouvre sa face avant. Elle dessine les ports comme le panneau frontal : un petit switch a une rangée, 24 et 48 ports en ont deux, les impairs au-dessus des pairs. Le vert signifie une liaison et le gris aucune. Le rouge désigne un port qui était actif et qui est tombé, HotLoop se souvenant qu'il était actif depuis qu'il a commencé à surveiller. Les pointillés signalent un port désactivé. Un éclair PoE marque le PoE, avec les watts dans l'infobulle et le détail du port, et une flèche marque la liaison montante. Cliquez sur un port pour voir qui s'y trouve et ce qui y est branché, ainsi que le mode PoE, les watts et le trafic, avec une courbe de ce qu'il reçoit et envoie. Un appareil que la console a perdu n'affiche ni chiffres ni liens de ports, car ce qu'il a dit en dernier n'est plus d'actualité.
- **Clients.** Cherchez par nom, MAC ou IP : chaque client montre où il se trouve et quand la console l'a vu pour la dernière fois. Sur un réseau OT, il indique connu ou inconnu, ainsi que l'appareil HotLoop qui lui est lié. Les administrateurs acceptent un inconnu depuis la ligne.
- **Réseaux.** Vous y trouvez l'interrupteur OT par réseau et « tout accepter tel quel », qui modifient le relevé de HotLoop, pas la console.
- **WiFi.** Les SSID, s'ils émettent, sur quel réseau ils sont et combien de clients s'y trouvent. Si la console ne montre pas au compte ses réseaux sans fil, l'écran le dit au lieu de prétendre qu'il n'y en a aucun.

Les routes derrière tout cela sont `GET /api/unifi/consoles`, `.../overview`, `.../topology`, `.../devices`, `.../wifi` et `.../events`, documentées dans [L'API HTTP](/fr/iot/api/).

### Les alarmes de départ

Ce sont les alarmes qu'une usine veut sur son réseau avant même d'avoir eu à y penser. HotLoop les crée à partir de ce que la console a maintenant. **Créer les alarmes habituelles** dans la Vue d'ensemble (ou `POST /api/unifi/{id}/starter-alarms`, voir [L'API HTTP](/fr/iot/api/)) crée :

| Alarme | Sur | Priorité | Temporisation |
|---|---|---|---|
| un appareil hors ligne | `d.<mac>.online`, pour chaque switch, AP et passerelle adoptés | 2 | 60 s, pour qu'un redémarrage de micrologiciel n'alerte personne |
| une liaison montante coupée | `p.<mac>.<nn>.up` sur le port par lequel chaque appareil est branché à son amont | 1 | 10 s |
| une passerelle sur un WAN de secours | `d.<mac>.wan.failover`, pour une passerelle avec deux WAN ou plus | 2 | 30 s |
| un port PoE au-dessus d'une limite | `p.<mac>.<nn>.poe_w`, seulement quand vous donnez une limite en watts | 3 | 30 s |

Ce sont de simples définitions d'alarme : vous pouvez les mettre en sommeil, les acquitter, les modifier ou les supprimer, et les envoyer sur Discord. Appuyer de nouveau après avoir adopté d'autres équipements n'ajoute que les nouveaux. Un tag qui porte déjà une alarme, faite à la main ou par un appui précédent, est laissé tel quel. L'alarme PoE prend une limite que vous donnez, pas une que HotLoop choisit : aucune console que nous lisons ne dit quel est le budget d'un port, et un chiffre deviné deviendrait un chiffre auquel on se fie. Le bouton ne crée ni « Appareil inconnu sur un réseau OT » ni « un client surveillé hors du réseau » : HotLoop crée ces tags dès qu'un réseau est OT ou qu'un appareil est surveillé ou lié.

## Événements

Le websocket d'événements de la console partage la session de tous les autres appels. Son chemin est `/proxy/network/wss/s/<site>/events` sur UniFi OS et `/wss/s/<site>/events` sur l'application auto-hébergée. Il ne se connecte jamais de lui-même. Une négociation refusée avec 401 passe par le même budget de connexion qu'une lecture, et HotLoop attend la fin d'une connexion refusée au lieu de réessayer.

**L'interrogation reste la référence.** Un événement n'écrit jamais un tag, et voici ce qu'il fait :

1. Il arrive dans le **journal** à l'instant même, avec la phrase du contrôleur (« Switch[...] was disconnected ») et sa clé. Un switch qui tombe apparaît sur la chronologie au moment où cela arrive, pas quand l'interrogation suivante le remarque. Il est classé sous le switch, le point d'accès ou la passerelle concernés, pas sous l'appareil de la console elle-même : la console est le boîtier où tourne le contrôleur, pas ce qui est tombé. Un événement qui ne nomme qu'un client est classé sous le switch ou le point d'accès où la dernière lecture l'a placé : la console dit qui s'est connecté, pas où. Si le client est nouveau, il attend jusqu'à trente secondes la lecture que l'événement vient de demander. Si cette lecture ne contient jamais le client, l'événement va sous la console. Le filtre Où du journal retrouve un événement depuis l'usine : partez d'un appareil HotLoop lié à son client, ou du switch où la console place ce client. Vous pouvez aussi partir de chaque switch entre celui-là et la passerelle, d'après le tableau de liaisons descendantes de la console elle-même. Un switch tombé figure sur la chronologie de chaque ligne qu'il alimente, et d'aucune autre. Interroger la console elle-même fonctionne comme toujours : le journal système filtré par `subject` égal à l'identifiant de la console renvoie tous ses événements, y compris ceux par switch, et le journal avec la console parmi les appareils du périmètre aussi.
2. Il entre dans le journal que montre la Vue d'ensemble et dans `site.last_event` et `d.<mac>.last_event`. Une automatisation peut se déclencher sur l'un ou l'autre.
3. Il demande la lecture suivante tout de suite. Le plancher de lecture est de dix secondes, et un événement le ramène à cinq : les tags et les entités rattrapent donc leur retard à la prochaine interrogation, pas jusqu'à dix secondes plus tard. Un réseau WiFi chargé envoie un événement pour chaque téléphone qui passe, et la console n'est pas lue pour chacun d'eux.

Le contrôleur signale les événements qui indiquent un problème (`is_negative`), et ce sont des avertissements dans le journal. Un switch qui perd le contact en est un, un client qui se déconnecte n'en est pas un. Tout le reste est de l'information, y compris les clés que HotLoop n'a jamais vues.

**Un websocket mort coûte de la vitesse, jamais de la justesse.** Il se reconnecte avec un délai croissant de deux secondes à une minute, et il envoie des pings. Un flux qui ne répond rien pendant 90 secondes est mort, quoi que dise le réseau : HotLoop le ferme et le rouvre. Tant qu'il est coupé, `site.events_live` lit 0 et la Vue d'ensemble indique « interrogation seule » avec la raison. L'interrogation continue exactement comme avant.
## Prises de PDU SmartPower

Une PDU SmartPower est adoptée dans la Network Application comme n'importe quel appareil. Son `outlet_table` crée les tags de ses prises, dans le même appareil. Une prise s'écrit `o.<mac>.<nn>.…` :

| Tag | Écriture | Ce que c'est |
|---|---|---|
| `o.<mac>.<nn>.on` | `true` ou `false` | Le relais de la prise. L'écrire commute la prise : le tableau `outlet_overrides` entier de la PDU est lu d'abord et renvoyé avec le seul changement (le PUT de la console remplace le tableau, si bien que le nom d'une prise serait perdu autrement). |
| `o.<mac>.<nn>.cycle` | `true` | Éteint la prise, attend cinq secondes, et la rallume. La prise est toujours rallumée, même si la requête est annulée en cours de route. Au plus une fois par 15 minutes, le même délai de repos que le cycle d'alimentation d'un port, tenu de la même façon. Lit 0. |
| `o.<mac>.<nn>.power_w`, `.current_a`, `.voltage_v`, `.pf` | | Ce que mesure la prise. |
| `d.<mac>.pdu_power_w` | | La consommation totale de la PDU, qui alimente le travail sur l'énergie. |

Une prise peut alimenter une machine. Rien ici n'en commute donc une tant qu'une personne n'a pas armé ce tag, et chaque écriture passe par la porte. Le cycle propre à la prise (la reprise automatique de la PDU, `cycle_enabled`) n'est pas touché. Les tests de la PDU s'exécutent contre une console qui garde son état et accepte le PUT. Une console n'apprend la table de prises d'une PDU que par l'inform de l'appareil lui-même, et les tests la lui donnent donc de cette façon.

## UniFi Protect

Un appareil distinct, de protocole `unifi-protect`, parce que Protect a sa propre API et sa propre clé. Voir [Pilotes natifs](/fr/iot/protocols/#unifi-protect) pour les tags, les événements et les écritures. L'Integration API est celle que documente la console (`/proxy/protect/integration/v1`, la clé dans l'en-tête `X-API-KEY`). Vous créez la clé dans la page Integrations de la console. Vous pouvez la révoquer seule, sans toucher à la connexion Network. Le certificat est épinglé comme pour l'appareil Network. Le mouvement des caméras a besoin du websocket d'événements : tant qu'il est coupé, le mouvement de la caméra lit mauvais et `site.events_live` lit 0. L'état propre des capteurs figure dans l'enregistrement REST et reste bon.

## UniFi Access

C'est un appareil distinct, de protocole `unifi-access`, avec son jeton d'API et le port 12445 (voir [Pilotes natifs](/fr/iot/protocols/#unifi-access)). Déverrouiller est une écriture comme une autre : une personne arme `door.<id>.unlock`, et Safe writes et l'audit s'appliquent, que ce soit depuis l'écran, une automatisation ou MCP.

## Ce contre quoi il a été exécuté

Le pilote UniFi et les écrans ont été exécutés contre de vraies Network Applications UniFi et de vraies consoles UniFi OS, en lecture seule avec un compte View Only, et sur du matériel réel le 2026-11-17 : la connexion et sa session unique, les tags d'appareil, de port, de PoE, de WAN et de client, le flux d'événements en direct et les écrans construits dessus.
