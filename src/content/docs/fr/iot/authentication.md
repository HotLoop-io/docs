---
title: "Connexion, rôles et utilisateurs"
description: "Réglez comptes, rôles, jetons et l'écran des utilisateurs, et voyez ce que doit déclarer un déploiement derrière un proxy de confiance pour s'en passer."
sidebar:
  label: "Authentification et utilisateurs"
---

:::note[Couvre aussi ce qui arrive]
Cette page couvre aussi quelques éléments plus récents que HotLoop core 4.33.1, la dernière version. Certaines parties peuvent ne pas figurer dans ce que vous avez installé. Les [notes de version](/fr/releases/) disent ce qui a changé.
:::

Chaque écriture de votre usine devrait porter le nom d'une personne, et les comptes, rôles et jetons propres à HotLoop en donnent les moyens. Ils font partie de HotLoop depuis la 4.4.0, et chaque produit exige désormais une connexion par défaut. Avant la 4.4.0, le proxy inverse du tableau de bord EmberNET et une NetworkPolicy formaient tout le périmètre : l'acteur enregistré pour une écriture venait d'un en-tête posé par le proxy, et tout ce qui se trouvait sur le même segment et pouvait joindre le port pouvait le falsifier.

Un simple `helm install` ou une unité Podman Quadlet démarre désormais en exigeant une connexion. Fonctionner sans connexion reste possible, volontairement, pour un déploiement isolé derrière le tableau de bord : voir [Fonctionner sans connexion](#fonctionner-sans-connexion).

## En bref : qui peut se connecter et ce qu'il peut faire

- **Utilisateurs locaux, mots de passe bcrypt, sessions côté serveur.** Il n'y a pas encore de fournisseur d'identité externe. Voir [Accès des agents](/fr/iot/mcp/) pour le périmètre distinct à jeton porteur qui protège l'interface des agents, et que ceci ne remplace pas.
- **Trois rôles d'usine, admin, operator et viewer, et trois rôles de foyer, adult, kid et guest.** Admin peut tout faire, y compris gérer les utilisateurs. Operator peut tout lire, écrire des tags, acquitter des alarmes et déclencher des automatisations, alors que viewer peut tout lire et rien d'autre. Un utilisateur peut aussi recevoir une liste de permissions explicite à la place d'un rôle, pour tout ce qui est plus étroit. Les rôles de foyer sont décrits dans [Rôles du foyer](#rôles-du-foyer).
- **Une session est un cookie ou un jeton bearer**, selon ce qui est le plus simple pour le client. L'interface du navigateur utilise le cookie ; un script ou un autre service utilise `Authorization: Bearer <token>`.
- **Un panneau partagé connecte les personnes par un PIN ou un badge** et les déconnecte quand personne n'y touche. Chaque écriture porte le nom d'une personne. Voir [Panneaux kiosque](#panneaux-kiosque--pin-ou-badge-et-déconnexion-à-linactivité).
- **Les sessions expirent.** `HOTLOOP_AUTH_SESSION_TTL`, 12 heures par défaut. Il n'y a pas de « se souvenir de moi » : une session qui dépasse un poste de travail est une session que personne ne surveille.

## Créer le premier compte

Le chart en génère un à la première installation et ne l'affiche qu'une fois, dans la sortie NOTES de `helm install` :

```
helm install hotloop ./charts/hotloop \
  --namespace hotloop --create-namespace
```

Si vous lancez directement le binaire, générez un hash et définissez deux variables :

```sh
hotloop hash-password
# Password: ********
# Confirm password: ********
# $2a$10$....................................................

export HOTLOOP_AUTH_ENABLED=true
export HOTLOOP_ADMIN_USER=admin
export HOTLOOP_ADMIN_PASSWORD_HASH='$2a$10$....................................................'
```

`hash-password` accepte aussi `-password` directement, pour un script qui en a déjà un :

```sh
hotloop hash-password -password 'something-long'
```

Le compte admin ainsi créé est un **amorçage**, pas un interrupteur de réinitialisation. Une fois qu'il existe, changer `HOTLOOP_ADMIN_PASSWORD_HASH` et redémarrer ne fait rien. `EnsureAdminUser` ne crée le compte que si ce nom d'utilisateur n'existe pas : une valeur ici n'écrase donc jamais un mot de passe qu'un opérateur a changé dans l'interface. C'est surtout important lors d'une mise à niveau Helm : réappliquer le même `values.yaml` ne doit pas rétablir en silence le mot de passe de quelqu'un.

## Les rôles décident de ce que chacun peut faire

| Rôle | Ce qu'il peut faire |
|---|---|
| **admin** | Tout : `*`. Y compris créer, désactiver et supprimer des utilisateurs. |
| **operator** | Lire tous les écrans. Écrire des tags (`POST /api/write`) et commander des entités (`POST /api/services/...`), définir des helpers (`helpers.write`, voir [Helpers](/fr/iot/helpers/)), lancer et arrêter des scripts (`scripts.run`, voir [Scripts](/fr/iot/scripts/)), appliquer des recettes (`recipes.apply`, voir [Recettes de consignes](/fr/iot/recipes/)), créer une règle à partir d'un blueprint et la mettre à niveau (`blueprints.apply`, voir [Blueprints](/fr/iot/blueprints/)), voir les écrans Glass proposés au rôle (`dashboards.read`, voir [HotLoop Glass](/fr/iot/dashboards/)), lire l'énergie consommée et ce qu'elle a coûté (`energy.read`, voir [Énergie](/fr/iot/energy/) ; créer un compteur ou un tarif relève de `energy.write`, réservé à un admin), réorganiser le tableau, acquitter, mettre en attente et rétablir des alarmes, déclencher des automatisations. Ne peut pas modifier les *définitions* des appareils, tags, alarmes, automatisations, scripts, recettes, blueprints ou écrans Glass, et ne peut pas gérer les utilisateurs. |
| **viewer** | Lire tous les écrans. Rien d'autre. |
| **adult** | Ce que fait un operator, et où se trouve le foyer (`presence.read`, `presence.report`, voir [Présence et foyer](/fr/iot/presence/)). Ne peut pas gérer les utilisateurs. |
| **kid** | Lit les pièces, les entités et les tableaux de bord. Commande lumières, ventilateurs et interrupteurs et rien d'autre : ni serrure, volet, vanne, climat, nombre, scène ou script, ni écriture directe de tag, ni journal, ni utilisateurs. Rapporte la position de son propre téléphone. |
| **guest** | Lit les pièces et les tableaux de bord, et commande les lumières. Rien d'autre : ni journal, ni présence, ni utilisateurs. |

Un utilisateur peut recevoir une liste `permissions` explicite à la place d'un rôle. La liste **remplace** entièrement le rôle et ne s'y ajoute jamais : un utilisateur est soit « le rôle operator », soit « exactement ces permissions ». Un seul endroit montre ainsi ce que quelqu'un peut faire.

Les chaînes de permission sont `resource.action`, `tags.write`, `alarms.ack`, ou un joker de ressource, `tags.*`, ou le joker global `*`. Elles ne peuvent donc pas s'écarter de ce que vérifie le code.

## Rôles du foyer

Un foyer a trois sortes de personnes, et l'operator et le viewer de l'usine n'en sont aucune. La différence tient aux sortes d'entité qu'une personne peut commander, ce qui est une forme restreinte de `values.write` :

| Permission | Ce qu'elle permet de commander à une personne |
|---|---|
| `values.write` | Toute sorte d'entité et une écriture directe de tag. Tout compte qui existait avant les rôles de foyer la détient. |
| `values.write.<domain>` | Les entités de ce domaine seulement : `values.write.light`, `values.write.fan`, `values.write.switch`. |
| `values.write.*` | Tous les domaines, mais pas une écriture directe de tag. |

Un kid détient `light`, `fan` et `switch` ; un guest détient `light`. Un appel sur une serrure, un volet, une vanne ou un nombre de l'un ou de l'autre répond `403` en nommant la permission. Le refus figure dans l'enregistrement de l'entité comme tout autre.

### Appeler comme la personne qui a parlé

L'assistant vocal entend une personne et agit pour elle. Il se connecte comme un compte de service dont la liste de permissions est exactement `users.actas`, et envoie le nom de compte de la personne à chaque appel :

```
Authorization: Bearer <the assistant's token>
X-HotLoop-Act-As: ben
```

L'appel est alors celui de Ben. Ce sont ses permissions qui en décident. Son nom est l'acteur dans l'audit des écritures et dans le journal, et la source de l'écriture est `voice`. Le nom du compte de service n'est que la porte, et il est consigné. Rien dans ce compte n'élargit ce que Ben peut faire.

`users.actas` ne fait jamais partie d'un rôle, et un joker ne le détient pas. Une session admin ne peut donc pas être transformée en quelqu'un d'autre par un en-tête. Tout autre compte qui envoie `X-HotLoop-Act-As` est refusé avec `403`, de même qu'un nom qui n'est pas un compte actif. Un appel n'est jamais fait discrètement sous la mauvaise personne. Ne donnez aucune autre permission au compte de l'assistant.

## Choisir un niveau de sécurité

Un rôle dit ce qu'une personne peut faire dans HotLoop. Un **niveau de sécurité** dit quelles écritures sur l'équipement une personne peut faire, comme le fait Ignition. Un niveau se nomme par un chemin, `Authenticated/Roles/Maintenance`, et une personne en détient une liste à côté de son rôle. Réglez-les dans **Réglages, Utilisateurs** (Modifier, Niveaux de sécurité), ou avec `securityLevels` sur `POST /api/users` et `PUT /api/users/{username}`. Un `PUT` qui omet le champ conserve les niveaux de la personne ; une liste vide les retire.

Un tag peut exiger des niveaux (`writeLevels` sur le tag). Le serveur refuse une écriture dessus quand la personne n'en détient aucun, quel que soit l'écran, le client ou le jeton qui l'a produite. La réponse est `403`, avec les niveaux requis. Un niveau détenu satisfait un niveau exigé quand c'est ce niveau ou qu'il se trouve en dessous sur son chemin : une personne qui détient `Authenticated/Roles/Engineer` satisfait donc un contrôle sur `Authenticated/Roles`. Un compte avec la permission `*` (le rôle admin) satisfait tous les niveaux, si bien qu'aucun admin ne perd rien. Un technicien de maintenance obtient exactement les écritures de maintenance.

Un tag enregistré sans `writeLevels` garde ceux qu'il a ; une liste vide les efface. L'import Perspective les fixe d'après les gardes des anciens écrans ([Import Perspective](/fr/iot/perspective-import/#niveaux-de-sécurité)). Les niveaux figurent dans la réponse de connexion et dans `GET /api/auth/session`, si bien qu'un écran peut afficher ou masquer une commande. C'est le serveur qui refuse.

## Panneaux kiosque : PIN ou badge, et déconnexion à l'inactivité

Un panneau partagé ne devrait jamais écrire en son nom. Sur votre propre ordinateur, vous avez saisi votre mot de passe une fois : une écriture passe directement par Safe writes et vous consigne, comme toujours. Un panneau au mur n'est l'ordinateur de personne. Connecté comme `panel-3`, il fait dire à la piste d'audit « panel-3 a ouvert la vanne », ce qui n'apprend rien. Un panneau connecte donc une personne par un PIN ou un badge : chaque écriture est celle de cette personne, et le panneau la déconnecte quand personne n'y touche.

### Ce que voit l'opérateur

Un panneau est un écran physique : HotLoop ouvert sur `/?screen=<name>` (voir [HotLoop Glass](/fr/iot/dashboards/#rôles-et-écrans)). Quand personne n'est connecté, il montre un seul champ, « PIN ou badge », et rien de l'usine. Saisissez le PIN et appuyez sur Entrée, ou scannez le badge. Le panneau ouvre alors son écran Glass avec le nom de la personne connectée et un bouton **Se déconnecter** dans le coin. Un bouton d'écriture demande la confirmation et la raison comme partout ailleurs. L'écriture est enregistrée au nom de cette personne.

Un panneau n'a pas de clavier pour le PIN, parce que son navigateur (Firefox en mode kiosque sous Linux) n'en dessine aucun. La connexion affiche donc un **pavé PIN** en bas de l'écran dès que le panneau le demande. Le pavé montre le PIN sous forme de points et garde chaque chiffre : un PIN qui commence par un zéro n'est pas le même PIN sans lui. Sa touche Entrée connecte. Un lecteur de badge qui tape saisit toujours dans le champ. Une valeur de badge qui n'est pas faite de chiffres dispose d'une touche **abc** qui transforme le pavé en clavier. Un mauvais PIN vide le champ et remet le pavé. Le pavé peut être désactivé pour un panneau avec `keys=off` dans son adresse ; voir [Clavier à l'écran](/fr/iot/dashboards/#rôles-et-écrans).

Après la limite d'inactivité, le panneau déconnecte la personne et revient au champ PIN. Le serveur applique la limite, pas seulement la page : il supprime une session kiosque inactive aussi longtemps. Une écriture envoyée ensuite avec son cookie est refusée par un `401` : une page fermée ou bloquée ne laisse donc jamais quelqu'un connecté. Pour utiliser le panneau avec un mot de passe, choisissez « Utiliser un mot de passe » sous le champ. C'est la connexion ordinaire, avec les 12 heures ordinaires et sans limite d'inactivité, parce que c'est la connexion personnelle de quelqu'un.

Toucher, c'est un appui, un clic, une touche ou une écriture. L'écran Glass qui actualise ses chiffres et le flux en direct ne comptent pas, car ils tournent qu'il y ait quelqu'un ou non.

### Mise en place

Un admin donne à chaque personne un code dans **Paramètres, Utilisateurs** : **PIN ou badge** sur sa ligne, le code deux fois, **Enregistrer**. Ou par l'API, ce que ferait un script qui émet des badges :

```sh
curl -X PUT -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"code":"482913"}' https://gateway/api/users/olga/pin

# Take it away (also signs them out of every panel)
curl -X DELETE -H "Authorization: Bearer $TOKEN" https://gateway/api/users/olga/pin
```

- **Un PIN est un identifiant.** Il est stocké sous forme de hachage bcrypt au même coût qu'un mot de passe. Il n'apparaît jamais en clair, ni dans le journal système ni dans une réponse. La liste des utilisateurs dit seulement `hasPin`. Une sauvegarde contient les hachages exactement comme ceux des mots de passe ([Sauvegarde et restauration](/fr/iot/backup/)).
- **Un badge est une valeur que tape un lecteur émulant un clavier.** Il n'y a pas de pilote matériel. Un lecteur qui agit comme un clavier tape le numéro du badge dans l'unique champ du panneau et appuie sur Entrée. Un badge est donc un code comme un PIN : c'est ce que le lecteur tape, de 6 à 72 caractères sans espace, défini sur le compte.
- **Un code, un compte.** Le panneau retrouve la personne par le seul code, parce qu'un lecteur de badge ne tape pas de nom d'utilisateur. Définir un code qu'un autre compte possède est donc refusé.
- Le code est vérifié contre chaque compte qui en a un, avec le même bcrypt que coûte un mot de passe. Un hachage salé ne peut pas être cherché par sa valeur. Cela prend quelques secondes au pire avec des dizaines de comptes à code, et le même temps que le code soit bon ou faux.
- **Un code connecte avec le rôle du compte.** Donnez-le à quelqu'un dont le rôle est celui qu'il doit avoir sur un panneau. Une session kiosque a les permissions du compte, rien de plus étroit. Le code d'un viewer connecte un viewer, dont la porte refuse toujours les écritures.
- **Désactiver un compte** met fin à ses sessions de panneau comme aux autres, et le code d'un compte désactivé ne connecte plus. Retirer le code déconnecte le compte des panneaux. Son mot de passe et la session de son propre ordinateur restent.

### Le délai de déconnexion à l'inactivité

Quinze minutes par défaut : assez long pour mener un changement de série avec un porte-bloc, ou pour marcher jusqu'à la vanne et la regarder bouger ; assez court pour qu'un panneau laissé à la fin d'un travail ne soit pas encore le nom de quelqu'un pour la personne suivante. C'est mon jugement, pas un chiffre que le code ou une norme fixe. Changez-le dans **Réglages, Usine, Déconnexion kiosque après inactivité (secondes)**, de 10 secondes à 12 heures, sans redéploiement. Ou fixez une valeur par défaut avec `HOTLOOP_AUTH_KIOSK_IDLE` (une durée, `15m`). Ce qui est réglé dans Réglages l'emporte sur la variable. La session se termine aussi à `HOTLOOP_AUTH_SESSION_TTL`, comme toute session.

### Le verrouillage après des mots de passe et des PIN erronés

Un mauvais mot de passe ou PIN est compté contre le **compte** sur lequel il a été essayé. Dix erreurs de suite verrouillent ce compte pendant cinq minutes, et celui-là seulement. Un bon mot de passe ou PIN avant la dixième remet le compte à zéro. Un verrou arrivé à terme redonne dix essais. Un compte verrouillé refuse une connexion quoi qu'on tape, avec un `429` qui dit combien de temps attendre. Un verrou arrête les nouvelles connexions et rien d'autre : une session que le compte a déjà continue, requêtes et flux en direct compris. Dix essais ratés de quelqu'un d'autre ne peuvent donc pas éteindre l'écran d'un opérateur sur la ligne. Le verrou s'applique de la même façon aux connexions par mot de passe et par PIN. Chaque verrou figure dans le journal système (catégorie `auth`).

- **D'où viennent les chiffres.** NIST SP 800-63B dit qu'un vérificateur limite les tentatives échouées consécutives sur un même compte. La révision 3, section 5.2.2, et la révision 4, section 3.2.2, fixent toutes deux le maximum à 100. Toutes deux disent qu'un opérateur peut le fixer plus bas, et la révision 4 permet aussi de faire attendre le demandeur après des échecs. C'est cette attente, pas une désactivation permanente. Dix, c'est un dixième du plafond du NIST, et plus que ce que quiconque se trompe par accident. À dix essais par cinq minutes, le million de possibilités d'un PIN de six caractères demande environ 350 jours. C'est aussi assez court pour qu'un opérateur qui s'est trompé de doigt soit de retour après un café. Six caractères au minimum pour un PIN est le plancher de la révision 3, section 5.1.1.2, pour un secret attribué ; un administrateur qui remet un PIN en attribue un. Dix et cinq sont mon choix à l'intérieur de la limite du NIST, pas des chiffres du NIST.
- **Les deux sont des réglages.** **Réglages, Usine** : « Verrouiller un compte après ce nombre de mauvais mots de passe ou PIN » vaut 10 par défaut, de 1 à 100, et 0 le désactive. « Durée pendant laquelle un compte verrouillé le reste » vaut 5 minutes par défaut, de 10 secondes à un jour. Les variables sont `HOTLOOP_AUTH_LOCKOUT_ATTEMPTS` et `HOTLOOP_AUTH_LOCKOUT_DURATION` (une durée, `5m`). Réglages l'emporte sur la variable.
- **Un admin peut déverrouiller un compte.** **Paramètres, Utilisateurs** affiche un compte verrouillé comme `locked` avec un bouton **Déverrouiller**, ou `DELETE /api/users/{username}/lockout`. Le compte repart de zéro.
- **Jamais le panneau.** Un mauvais code tapé sur un panneau n'est jamais compté contre le panneau : les erreurs de l'un n'arrêtent donc jamais la personne suivante.
- **Un code seul ne peut pas être compté, le panneau est donc ralenti.** Un lecteur de badge ne tape que le badge, et un mauvais PIN tapé seul ne correspond à aucun compte : il n'y a donc aucun compte contre lequel le compter. Le compter contre le panneau verrouillerait l'ouvrier suivant pour les erreurs du précédent, ce qui est la raison pour laquelle un panneau n'est jamais verrouillé. À la place, chaque erreur consécutive fait attendre ce panneau une demi-seconde de plus avant de vérifier la suivante : l'attente est de 0,5 seconde après la première erreur et de 1 après la deuxième, jusqu'au plafond par défaut de 3 secondes. Un bon code remet le compteur à zéro. L'ouvrier suivant entre donc après le plafond au plus. Quelqu'un qui devine obtient un essai par plafond et par panneau : un million de PIN à six chiffres prendrait plus d'un mois. Les essais envoyés ensemble font la queue et chacun attend son tour. Un PIN tapé avec son nom d'utilisateur n'est pas ralenti : il appartient au compte, et il verrouille le compte comme un mauvais mot de passe. Réglez l'attente maximale dans **Réglages, Usine, Attente maximale d'un panneau après de mauvais PIN (secondes)**, de 0 à 30. `HOTLOOP_AUTH_PANEL_DELAY_CAP` fixe la valeur par défaut (une durée, `3s`), et 0 le désactive. Trois secondes est une pause que supporte un ouvrier qui s'est trompé, et assez lente pour compter pour quelqu'un qui essaie tous les codes. Le pas d'une demi-seconde est fixe.
- **Quel panneau est lequel.** C'est l'adresse du client : le premier saut de `X-Forwarded-For` quand un proxy en a posé un, sinon l'adresse propre de la connexion. La liste des sessions enregistre la même adresse. On ne sait rien de mieux avant la connexion : il n'y a pas encore de session, et un client peut jeter un cookie pour recommencer l'attente. Derrière un proxy qui pose `X-Forwarded-For`, chaque panneau attend donc pour son compte. Derrière un qui ne le pose pas, tous les panneaux partagent l'adresse du proxy et se ralentissent les uns les autres, du plafond au plus. Et un client qui atteint directement le port peut envoyer son propre `X-Forwarded-For` et esquiver l'attente. C'est pourquoi ceci est un ralentissement et que le verrouillage du compte est le vrai contrôle. Là où deviner compte, utilisez la forme avec nom d'utilisateur, ou de longues valeurs de badge aléatoires.
- **Il révèle que le compte existe.** Le `429` s'adresse à un compte qui existe, il indique donc à quelqu'un qui essaie des noms lesquels existent. C'est ce qu'est un verrouillage.

### Ce que fait le panneau

- **Le blocage suit le compte.** Un mot de passe, ou un PIN avec son nom d'utilisateur, se bloque comme le décrit [Le blocage](#le-verrouillage-après-des-mots-de-passe-et-des-pin-erronés).
- **Il déconnecte quand le temps est écoulé.** Le panneau revient au champ du PIN.
- **Un panneau connecté avec un mot de passe** (comme il fallait l'exploiter avant) continue de fonctionner comme avant et écrit toujours sous ce compte. Pour un panneau partagé, donnez des PIN aux personnes qui l'utilisent et aucune connexion d'opérateur permanente.
- **Un lecteur de type clavier est le lecteur de badge.** Les droits sont ceux de la personne connectée.

## Gérer les utilisateurs depuis l'écran des utilisateurs

Réservé à l'admin. Dans l'interface, c'est **Réglages, Utilisateurs**. Il liste chaque compte avec son rôle, s'il est actif et quand il s'est connecté pour la dernière fois. Il propose Ajouter un utilisateur, Modifier (le rôle, et la désactivation), Nouveau mot de passe et Supprimer. Rien n'est dessiné pour qui n'a pas `users.manage`, ni quand l'authentification est désactivée. Un compte dont les permissions ont été listées une à une s'affiche comme `custom` avec leur nombre. Modifier conserve la liste sauf si vous choisissez un rôle, qui la remplace. Les mêmes actions par l'API REST :

Un mot de passe fait de 8 à 72 octets : 72 est la limite propre de bcrypt, et un mot de passe plus long est refusé avec cette explication. Il fonctionne de la même façon par OPC UA (voir [Serveur OPC UA](/fr/edge/opc-ua-server/#qui-peut-se-connecter)). Dans les versions précédentes, un mot de passe de plus de 64 octets pouvait se connecter ici et pas là.

```sh
# List
curl -H "Authorization: Bearer $TOKEN" https://gateway/api/users

# Create
curl -X POST -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"username":"j.smith","password":"something-long","role":"operator"}' \
  https://gateway/api/users

# Disable (does not delete; also revokes every session that account holds)
curl -X PUT -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"role":"operator","disabled":true}' \
  https://gateway/api/users/j.smith

# Reset a password an operator forgot
curl -X POST -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"password":"a-new-one"}' \
  https://gateway/api/users/j.smith/password
```

Deux refus méritent d'être connus avant de surprendre quelqu'un :

- **Vous ne pouvez pas supprimer votre propre compte tant que vous êtes connecté avec.** Passez d'abord à un autre compte admin.
- **Vous ne pouvez pas désactiver ni supprimer le dernier compte admin actif.** Promouvez un deuxième compte en admin, ou laissez-en un tranquille, avant de retirer le premier. Sans cette vérification, une seule erreur dans une synchronisation d'utilisateurs par script verrouille tout le monde, sans session admin pour la défaire.

Tout utilisateur connecté peut changer son propre mot de passe sans aucune de ces deux restrictions :

```sh
curl -X POST -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"currentPassword":"old","newPassword":"new"}' \
  https://gateway/api/auth/password
```

Un changement de mot de passe révoque toutes les sessions que ce compte détient, y compris celle qui a fait la requête. Le client est censé se reconnecter.

## Les identifiants d'appareil sont en écriture seule

Ajouté en 4.15.1. Avant cela, `GET /api/devices` et `GET /api/devices/{id}` renvoyaient le `config` et l'`address` d'un appareil tels que stockés : n'importe quel utilisateur connecté, viewers compris, pouvait donc lire le mot de passe du broker MQTT, les identifiants HTTP et MTConnect, et tout autre secret enregistré dans un appareil. La 4.15.0 ne masquait que le mot de passe OPC UA. À partir de la 4.15.1, les identifiants d'un appareil ne peuvent être relus par l'API par aucun rôle, **admin compris**. Pour en changer un, vous envoyez une nouvelle valeur.

### Ce qui compte comme identifiant

| Protocole | Masqué dans la configuration | Aussi masqué |
|---|---|---|
| MQTT | `password` | les informations d'utilisateur et les valeurs secrètes de la requête dans l'adresse (`mqtt://user:pass@broker`) |
| HTTP | `password` ; chaque valeur de `headers` sauf quelques-unes ordinaires (`Accept`, `Accept-Encoding`, `Accept-Language`, `Cache-Control`, `Content-Type`, `User-Agent`) ; `body` et `writeBody` quand ils mentionnent un identifiant (`password`, `token`, `apiKey`, et semblables) ; une valeur de requête d'allure secrète dans `writeUrl` | les informations d'utilisateur et les valeurs secrètes de la requête dans l'adresse et dans `writeUrl` |
| MTConnect | `password` ; chaque valeur de `headers`, avec les mêmes exceptions | les informations d'utilisateur et les valeurs secrètes de la requête dans l'adresse |
| OPC UA | `password` | les informations d'utilisateur dans l'adresse sont aussi masquées, et le pilote les ignore, puisqu'une URL de point de terminaison OPC UA ne porte pas d'identifiants |
| Modbus, S7comm, EtherNet/IP | aucune de leurs options n'est un identifiant | les informations d'utilisateur dans l'adresse sont masquées et ignorées par le pilote, pour la même raison |

Un chemin vers un fichier de clé (`keyFile`) n'est pas du matériel de clé et s'affiche. Un indicateur comme `allowInsecureCredentials` non plus.

Les listes ci-dessus sont vérifiées dans le code. Un test lit la structure d'options de chaque driver. Il échoue quand une option ne figure ni sur la liste des identifiants ni sur celle des options reconnues comme n'en étant pas (`plainConfigKeys`). Il échoue aussi quand une table d'entrées libres ou un champ de texte libre n'est pas sur la liste des identifiants, et quand l'une ou l'autre liste nomme quelque chose qu'aucun driver ne lit. Une nouvelle option ne peut donc pas sortir avant que quelqu'un décide de quelle sorte elle est.

En filet sous les listes, toute clé à n'importe quelle profondeur de la configuration d'un appareil est masquée par son nom, dans tout protocole. Une clé est masquée quand elle contient `password`, `passwd`, `passphrase`, `pwd`, `secret`, `token`, `apikey`, `authorization`, `credential`, `private`, `bearer`, `cookie`, `basicauth`, `signature`, `jwt`, `oauth`, `sessionid` ou `connectionstring`, ou se termine par `key`, ou a comme mot entier l'un de `pass`, `pw`, `pwd`, `passwd`, `auth`, `cred`, `creds`, `sig`, `signature`, `sas`, `jwt`, `otp`, `pin` ou `psk`. Les mots sont coupés à la ponctuation et au passage de minuscule à majuscule : `db_pass`, `smtp_pw`, `apiAuth` et `sasToken` comptent, `bypass`, `compass`, `passive`, `authority` et `pinned` non. La casse et la ponctuation sont ignorées, de même que les graphies qu'`encoding/json` lirait encore comme la même clé (un s long pour s, le signe Kelvin pour k). La règle des mots courts est brutale : une clé que personne n'a examinée, comme `authMode`, est masquée jusqu'à ce qu'elle soit ajoutée à `plainConfigKeys`.

Une valeur masquée par son nom, et tout ce qui se trouve sous une telle clé, est remplacée quel que soit son type (un nombre est masqué comme une chaîne), sauf un booléen, qui ne peut pas être un identifiant. Une chaîne qui porte un identifiant dans son texte est masquée entièrement où qu'elle soit : une ligne de commande avec `--password hunter2`, une paire `password=...` ou une chaîne de connexion, `Authorization: Bearer ...`. Un appareil sans identifiant défini n'en montre aucun, de sorte qu'on distingue « pas de mot de passe » de « un mot de passe que je ne peux pas voir ». Une configuration qui ne peut pas être lue comme du JSON s'affiche comme `{}` plutôt que telle quelle.

Une valeur masquée s'affiche comme `[redacted]`. Dans une adresse, elle remplace le mot de passe et garde le nom d'utilisateur (`http://svc:[redacted]@meter/api`), ou toutes les informations d'utilisateur quand il n'y a pas de deux-points, ainsi que la valeur de chaque paramètre d'allure secrète de la requête et du fragment (`?fmt=json&token=[redacted]`, `#access_token=[redacted]`). Les paramètres sont séparés par `&` ou `;`, ou par leurs formes encodées `%26` et `%3B`, et chacun est jugé seul, donc `?fmt=json` reste lisible. Un paramètre nommé `code` compte comme un secret dans une adresse, pour la clé Azure Functions dans `?code=`, et nulle part ailleurs. Une requête qui ne peut pas être lue proprement (un échappement de pourcentage invalide, un caractère de contrôle) est masquée entièrement plutôt que devinée.

### Enregistrer un appareil

`POST /api/devices` crée un appareil quand l'id est nouveau et le remplace quand l'id existe. Il n'y a pas de `PUT` séparé. Pour chaque identifiant dans l'adresse et la configuration :

| Ce qu'envoie la requête | Résultat |
|---|---|
| Un nouvel appareil avec une vraie valeur | La valeur est stockée telle quelle. |
| Un nouvel appareil avec `[redacted]` | Refusé avec un 400. Le marqueur n'est jamais stocké comme identifiant. |
| Un appareil existant, `[redacted]` | La valeur stockée est conservée. |
| Un appareil existant, la clé omise | La valeur stockée est conservée. Un client qui ignore les secrets ne peut pas en effacer un par accident. |
| Un appareil existant, une nouvelle chaîne ou un nouveau nombre | Il remplace la valeur stockée. |
| Un appareil existant, une chaîne vide ou `null` | Il efface la valeur stockée. C'est le seul moyen de retirer un identifiant. |
| `[redacted]`, sans rien de stocké à conserver | Refusé avec un 400. |

Le marqueur n'est jamais stocké, où qu'il apparaisse dans une configuration ou une adresse : il est remplacé par la valeur stockée au même endroit, ou refusé quand il n'y en a pas.

Deux précisions. Dans `headers` (une table dont les entrées ont été choisies par la personne), la table est l'unité : une entrée omise est supprimée, `{}` les efface toutes, et omettre toute la clé `headers` les conserve. Une clé est comparée sans tenir compte de la casse, comme la comparent les pilotes. Et tout ce qui n'est pas un identifiant est remplacé comme toujours : un appareil enregistré sans aucun `config` conserve ses identifiants et rien d'autre.

L'éditeur d'appareils de l'interface web montre la configuration d'un appareil telle que l'API la renvoie, marqueurs compris, et enregistre ce qu'il montre. Modifier un appareil sans toucher à un identifiant le conserve donc. **Pour changer un secret dans l'interface, remplacez le `[redacted]` dans la configuration (ou dans l'adresse) par la nouvelle valeur.** Rien n'est prérempli avec l'ancienne, donc la personne qui modifie un appareil doit connaître l'identifiant pour le changer.

### Déplacer un appareil n'emporte pas ses secrets

Les identifiants conservés sont envoyés à ce que l'appareil désigne. Si on les conservait quand un appareil est déplacé, quiconque avait le droit d'enregistrer un appareil pouvait lire un identifiant stocké en le pointant vers un écouteur à lui et en laissant la passerelle le présenter. Quand un enregistrement change donc l'hôte ou le port de l'adresse, ou de `writeUrl`, et conserverait un identifiant stocké (par le marqueur ou en l'omettant), il est refusé par un 400 qui nomme les identifiants. Saisissez-les de nouveau, ou envoyez une chaîne vide pour les effacer. Changer le chemin, le schéma ou toute autre chose de l'appareil ne compte pas comme un déplacement, et un appareil sans identifiant stocké peut être déplacé librement.

### Où un identifiant n'apparaît pas

Pour un appareil de chaque protocole, avec un identifiant à chaque endroit où il peut se trouver, les tests le cherchent dans ces endroits : chaque endpoint d'appareil (réponses de liste, de lecture, de création et de mise à jour) pour un viewer, un operator et un admin ; chaque autre endpoint de lecture ; `/api/diagnostics` et `/api/status` ; `/api/sites` et les serveurs MCP sortants qu'il liste ; le flux d'événements en direct ; le journal système et l'audit des écritures ; les réponses d'erreur ; chaque outil et ressource MCP ; et le journal du processus au niveau debug, depuis le runtime et depuis les drivers. Le texte d'erreur d'un driver ainsi que les événements et journaux du runtime sont nettoyés des identifiants d'un appareil, par valeur et par forme, parce qu'une erreur peut répéter une adresse ou la réponse d'un serveur. Un identifiant d'un ou deux caractères n'est remplacé que là où il figure comme mot à part, car le remplacer partout ruinerait le message.

### Où les identifiants restent en clair

L'écriture seule concerne l'API. La passerelle a besoin des vraies valeurs pour se connecter, et ces endroits les conservent telles qu'elles sont stockées :

- **La base de données.** Les identifiants d'appareil sont dans les colonnes `config` et `address`. Avec `HOTLOOP_SECRET_KEY_FILE` défini, ceux à clé dans `config` (chaque `password`, les valeurs d'en-têtes) sont chiffrés avec une clé conservée hors de la base, ainsi qu'une adresse ou une option dont le texte contient un identifiant (`mqtt://user:pass@host`, `?token=`), scellées entières. Voir [Sauvegardes et restauration](/fr/iot/backup/#identifiants-dappareils-et-clé-secrète).
- **Sauvegardes.** `devices.copy` dans une sauvegarde les contient, chiffrés ou non exactement comme la base de données (voir [Sauvegarde et restauration](/fr/iot/backup/#protégez-les-fichiers-de-sauvegarde)).
- **Fichiers d'appareils du Relay.** Le Relay lit un fichier JSON qui porte les identifiants de ses appareils, décrit dans [Référence du Relay](/fr/relay/reference/#identifiants-dans-le-fichier-dappareils-4150).
- **Le push de configuration de la flotte.** Un fichier d'appareils poussé vers un relais est publié tel quel sur un topic MQTT, retenu. Voir [Gestion de flotte](/fr/gateway/fleet/).

Protégez en conséquence la base de données, le volume de sauvegarde, le fichier d'appareils du relais et le broker. Masquer l'API ne change rien à tout cela.

### Si des utilisateurs non fiables pouvaient atteindre l'API

Avant la 4.15.1, n'importe quel utilisateur connecté pouvait lire les identifiants d'appareil stockés par l'API. Un opérateur dont la passerelle était accessible à des utilisateurs qui n'auraient pas dû les avoir (un compte viewer remis à un sous-traitant, par exemple) devrait renouveler les identifiants des appareils qu'elle contient : le broker MQTT, les endpoints HTTP et MTConnect, et les comptes OPC UA. Il n'y a eu aucune version publique depuis la 4.3.1, si bien que l'exposition se limite aux déploiements de versions non publiées.

## Ce que consigne la piste d'audit

Chaque écriture passait déjà par `write_audit` avec une colonne `actor`, voir Safe writes dans le README principal. Cette colonne vient maintenant de la session, pas d'un en-tête, et sur un panneau kiosque la session est la personne qui s'est connectée avec son code PIN ou son badge :

```
> write_tag tag=press-01/Zone1_Temp value=99 reason="testing"
```

enregistre `j.smith`, le nom d'utilisateur de la session qui a fait l'appel, pas ce que `X-Forwarded-User` disait. Le journal système (`GET /api/events`, catégorie `auth`) consigne les connexions, les connexions kiosque, les déconnexions, les changements de mot de passe et chaque action de gestion des utilisateurs, y compris la définition ou l'effacement d'un PIN (jamais le PIN lui-même). Il existe pour la même raison que l'audit des écritures : un changement d'il y a six mois doit pouvoir s'expliquer, pas seulement se voir.

## Fonctionner sans connexion

Définissez `HOTLOOP_AUTH_INSECURE=true` (ou `auth.insecure: true` dans le chart) pour fonctionner exactement comme toutes les versions avant la 4.4.0 : aucune session exigée, l'acteur enregistré pour une écriture vient de `X-EmberNET-User` ou d'en-têtes de proxy semblables, et retombe sur `"operator"` si aucun n'est défini.

C'est un choix réel et défendable pour un déploiement où la NetworkPolicy propre au tableau de bord EmberNET est le vrai périmètre et où rien d'autre ne peut atteindre le pod. Ce n'est plus la valeur par défaut. Cette condition est facile à croire et difficile à vérifier depuis l'intérieur du pod. Tout l'objet de la 4.4.0 est qu'une erreur dans une NetworkPolicy, ou un déploiement qui se révèle finalement ne pas être derrière le tableau de bord, ne fasse jamais renvoyer par `actor(r)` quelque chose qu'un attaquant a choisi.

`config.Validate` refuse de démarrer quand l'authentification n'est ni activée ni reconnue de cette façon, précisément pour que « pas d'authentification » soit toujours une décision que quelqu'un a prise écrite dans la configuration même du déploiement, et non une valeur par défaut que personne n'a choisie.

## Se connecter depuis le dashboard EmberNET

Un tenant qui installe HotLoop depuis l'App Store EmberNET entre avec LAUNCH dans l'application déjà connecté sous son propre nom, sans qu'aucun mot de passe ne soit distribué. L'hôte d'applications du dashboard ajoute `X-Embernet-Assertion` à chaque requête qu'il achemine vers ce pod : un jeton ES256, valable environ une minute, signé avec une clé privée que seul le dashboard détient. Il nomme la personne (`email`), le tenant, la seule application pour laquelle il a été fait (`aud`, `<tenant>/<Service name>`) et le rôle HotLoop auquel le tenant fait correspondre le rôle de dashboard de cette personne (`role` : `admin`, `operator` ou `viewer`).

Il est désactivé tant qu'aucune clé publique n'est configurée, et alors tout le reste fonctionne comme avant : comptes locaux, le cookie, le jeton bearer, le panneau kiosque.

| Variable | Valeur du chart | Fonction |
|---|---|---|
| `HOTLOOP_AUTH_ASSERTION_PUBLIC_KEY` | `embernetSignin.publicKey` | la clé PUBLIQUE du dashboard, PEM PKIX, ECDSA P-256. Le store la renseigne lors d'un déploiement. |
| `HOTLOOP_AUTH_ASSERTION_AUDIENCE` | déduit du namespace et du nom de la release | `<tenant>/<Service name>`. Obligatoire avec la clé ; un jeton fait pour une autre application ou un autre tenant est refusé. |
| `HOTLOOP_AUTH_ASSERTION_ISSUER` | `embernetSignin.issuer` | `embernet-dashboard` |
| `HOTLOOP_AUTH_ASSERTION_HEADER` | `embernetSignin.header` | `X-Embernet-Assertion` |

Ce que fait une bonne assertion : la personne obtient un utilisateur ici la première fois que le dashboard se porte garant d'elle (nommé d'après son adresse, sans mot de passe, donc rien à deviner), le rôle de l'utilisateur suit ce que le dashboard a envoyé à chaque requête, et l'audit la nomme. Ce que fait une mauvaise : 401, et elle n'est pas écartée discrètement au profit d'un cookie de session qui se trouverait là. Sont refusés une mauvaise signature, tout algorithme autre qu'ES256, un jeton expiré ou pas encore valide, un jeton qui vit plus de dix minutes, un mauvais émetteur, l'audience d'une autre application ou d'un autre tenant, une déclaration de tenant en désaccord avec l'audience, un rôle qui n'est pas l'un des nôtres et un nom sans adresse.

Un admin local garde le dernier mot sur quelqu'un que le dashboard a laissé entrer : désactivez l'utilisateur et il reste dehors, donnez-lui une liste de permissions explicite et il la garde. Les écritures ont toujours besoin des propres interrupteurs d'écriture du pod ; une assertion ne les élargit jamais. Se déconnecter d'une session créée par le dashboard n'y met pas fin : l'accès cesse à la prochaine requête que le dashboard cesse de signer.
