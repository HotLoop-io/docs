---
title: "Identité et accès"
description: "Rôles personnalisés, connexion par LDAP, Active Directory et SAML, et provisionnement SCIM, le tout inclus dans chaque Cascade sans aucune offre payante."
---

Qui entre, et ce qu'il peut faire une fois dedans. Cascade livre tout cela à tout le monde. Rien ici n'est payant et aucune vérification de licence ne se cache derrière.

Chaque endpoint ci-dessous figure dans le document OpenAPI à `/api/v1/openapi.json`, et chacun a un test qui l'appelle.

## Rôles personnalisés

Dans l'éditeur : Paramètres, Rôles. Tout le monde peut lire les rôles. Un propriétaire ou un administrateur crée, modifie et supprime les rôles personnalisés, et les attribue aux personnes d'un projet depuis le même écran.

Un projet a quatre rôles intégrés : admin, editor, operator et viewer. Ils vivent dans le code et ne changent jamais. Quand aucun n'a la bonne taille, créez un rôle personnalisé : un nom et une liste d'autorisations de projet.

La raison habituelle est un chef de ligne qui peut lancer les workflows de sa ligne et lire leurs exécutions, mais ne modifie rien :

```sh
curl -X POST $CASCADE/api/v1/roles -H "Authorization: Bearer $KEY" \
  -d '{"name":"line-lead","description":"runs the line","permissions":["project.read","workflow.read","workflow.execute","execution.read"]}'
```

Placez ensuite quelqu'un dans un projet avec ce rôle, par le même appel que pour un rôle intégré :

```sh
curl -X PUT $CASCADE/api/v1/projects/$PROJECT/members/$USER -d '{"role":"line-lead"}'
```

À savoir :

- `GET /api/v1/permissions` liste toutes les permissions qu'un rôle peut porter. `GET /api/v1/roles` liste les quatre rôles intégrés et les rôles personnalisés avec ce que chacun permet. Toute personne connectée peut lire les deux, car un administrateur de projet en a besoin pour choisir un rôle.
- Créer, modifier et supprimer un rôle personnalisé revient à un propriétaire ou un administrateur de l'instance, avec la permission `role.manage`. Un administrateur de projet peut attribuer un rôle aux personnes de son projet mais ne peut pas en écrire un nouveau, de sorte que personne ne s'accorde plus que ce qu'on lui a donné.
- Un rôle ne porte que des autorisations de projet. Il ne peut porter ni `user.manage`, ni `audit.read`, ni aucune autre autorisation d'instance, et en demander une renvoie un 400.
- Un nom compte de 2 à 40 lettres minuscules, chiffres et tirets, et commence par une lettre. Il ne peut pas être changé ensuite, car les membres et les comptes de service détiennent un rôle par son nom. Les quatre noms intégrés sont pris.
- Modifier les autorisations d'un rôle atteint tous ceux qui le détiennent à leur requête suivante. Rien n'est mis en cache, il n'y a donc aucune fenêtre où une autorisation retirée fonctionnerait encore.
- Une clé de compte de service peut porter un rôle personnalisé comme rôle de projet. Les portées d'une clé d'API continuent de le restreindre.
- Supprimer un rôle que quelqu'un détient est refusé avec un 409, qui indique combien de membres et de clés de compte de service le détiennent. Déplacez-les d'abord.
- Les changements de rôle figurent dans le journal d'audit sous `role.created`, `role.updated` (avec les autorisations avant et après) et `role.deleted`.

## LDAP et Active Directory

Vos utilisateurs se connectent avec le nom et le mot de passe qu'ils ont déjà à l'usine, depuis OpenLDAP, 389 Directory Server, FreeIPA ou Active Directory. Cela cohabite avec les comptes locaux et avec OIDC, et reste désactivé tant que vous n'avez pas défini `HOTLOOP_CASCADE_LDAP_URL`.

Voici comment se déroule une connexion :

1. Un compte de service (ou une recherche anonyme, si votre annuaire l'autorise) trouve la personne avec le filtre d'utilisateur.
2. Il cherche les groupes auxquels elle appartient.
3. L'annuaire lui-même vérifie le mot de passe, en se liant au nom de la personne. Cascade ne stocke jamais ce mot de passe et n'en voit jamais d'empreinte. Le compte créé ici n'a pas de mot de passe propre, donc `/login` n'accepte jamais le mot de passe de l'annuaire comme un mot de passe local.
4. Le compte est créé à la première connexion, sauf si vous désactivez cela. Son rôle suit ensuite ses groupes à chaque connexion.

Quand il est activé, la page de connexion affiche un second formulaire. La même chose tient en un seul appel, `POST /auth/ldap/login` avec `{"username": "...", "password": "..."}`. Un mauvais nom et un mauvais mot de passe reçoivent la même réponse. Un mot de passe vide n'atteint jamais l'annuaire, car la plupart des annuaires répondent à une liaison avec mot de passe vide par un succès.

### Paramètres

Ce sont tous des variables d'environnement. Avec le chart Helm, mettez-les dans `env`, et le mot de passe du bind dans `extraEnv` à partir d'un secret.

| Variable | Ce qu'elle fait |
|---|---|
| `HOTLOOP_CASCADE_LDAP_URL` | `ldap://host:389` ou `ldaps://host:636`. L'active. |
| `HOTLOOP_CASCADE_LDAP_FLAVOR` | `ldap` (par défaut) ou `ad`. Elle ne fait que choisir les valeurs par défaut ci-dessous. |
| `HOTLOOP_CASCADE_LDAP_START_TLS` | `true` fait passer une connexion `ldap://` en chiffré avant tout envoi. |
| `HOTLOOP_CASCADE_LDAP_CA_FILE` | Fichier PEM des autorités à approuver pour le certificat de l'annuaire. Vide signifie celles du système. |
| `HOTLOOP_CASCADE_LDAP_TLS_SERVER_NAME` | Le nom pour lequel le certificat doit être émis, quand ce n'est pas l'hôte de l'URL. |
| `HOTLOOP_CASCADE_LDAP_BIND_DN` | Le compte de service qui recherche les personnes. Vide, c'est une recherche anonyme. |
| `HOTLOOP_CASCADE_LDAP_BIND_PASSWORD` ou `_FILE` | Son mot de passe, ou un fichier qui le contient. Pas les deux. Un DN sans mot de passe est refusé, car ce serait un bind anonyme. |
| `HOTLOOP_CASCADE_LDAP_USER_BASE` | Obligatoire. Le DN sous lequel on cherche les personnes. |
| `HOTLOOP_CASCADE_LDAP_USER_FILTER` | Trouve une personne. `{username}` est ce qu'elle a saisi, échappé. |
| `HOTLOOP_CASCADE_LDAP_GROUP_BASE` | Le DN sous lequel on cherche les groupes. Vide, il n'y a aucune recherche de groupes. |
| `HOTLOOP_CASCADE_LDAP_GROUP_FILTER` | Trouve les groupes d'une personne. `{dn}` est son DN, `{username}` ce qu'elle a saisi. |
| `HOTLOOP_CASCADE_LDAP_ID_ATTR`, `_EMAIL_ATTR`, `_NAME_ATTR` | Les attributs de l'identifiant stable, de l'e-mail et du nom affiché. |
| `HOTLOOP_CASCADE_LDAP_ROLES` | Des paires `group=role`, séparées par des virgules : `supervisors=admin, operators=member`. Un groupe se désigne par son `cn` ou par son DN complet. Le rôle le plus puissant parmi les groupes d'une personne l'emporte. |
| `HOTLOOP_CASCADE_LDAP_DEFAULT_ROLE` | `member`, `admin` ou `none`. Avec une correspondance de rôles, la valeur par défaut est `none` : quelqu'un qui n'est dans aucun groupe associé est refusé. |
| `HOTLOOP_CASCADE_LDAP_JIT` | `false` ne crée les comptes qu'à la main. Par défaut `true`. |
| `HOTLOOP_CASCADE_LDAP_NAME` | Le nom que le bouton de connexion lui donne. |

Les valeurs par défaut de `ldap` sont le filtre d'utilisateur `(&(objectClass=inetOrgPerson)(uid={username}))`, le filtre de groupe `(&(|(objectClass=groupOfNames)(objectClass=groupOfUniqueNames)(objectClass=group))(member={dn}))`, l'identifiant `entryUUID`, l'e-mail `mail` et le nom `cn`.

Les valeurs par défaut de `ad` trouvent un utilisateur par `sAMAccountName` ou par nom d'utilisateur principal, si bien que `helpdesk` et `helpdesk@plant.example` fonctionnent tous les deux. Un compte désactivé est écarté de la recherche. Les groupes utilisent la règle d'appartenance imbriquée (`member:1.2.840.113556.1.4.1941:={dn}`). Une personne membre d'un groupe qui se trouve dans un groupe associé reçoit aussi le rôle. L'identifiant est `objectGUID`, écrit comme un GUID, l'e-mail `mail` et le nom `displayName`.

### Bon à savoir

- **Active Directory exige le chiffrement.** Il refuse une liaison simple sur une connexion en clair : utilisez donc `ldaps://`, ou `ldap://` avec `START_TLS=true`. Cascade vérifie le certificat par rapport au fichier d'AC (ou aux racines du système) et au nom du serveur, et aucun réglage ne désactive cette vérification. Un annuaire qui signe son propre certificat a besoin de son AC dans `CA_FILE`.
- **Le compte est lié à l'identifiant de l'annuaire, pas au nom.** Renommez quelqu'un dans l'annuaire, ou déplacez-le vers une autre unité d'organisation, et il reste le même compte ici. Quelqu'un sans `mail` ne peut pas recevoir de compte (la connexion l'indique).
- **L'annuaire fait autorité pour l'adresse.** Un compte qui existe déjà ici avec le même e-mail est lié à l'entrée de l'annuaire la première fois que cette personne se connecte. Aucune vérification supplémentaire n'est nécessaire, comme pour une adresse OIDC vérifiée. Ne le pointez pas vers un annuaire que vous n'administrez pas.
- **Le premier compte d'une instance en est le propriétaire**, quelle que soit la manière dont il est créé. Créez d'abord le propriétaire avec la configuration initiale.
- **Un second facteur configuré ici compte toujours.** Un mot de passe d'annuaire est un seul facteur. Une personne qui a une application d'authentification ou une passkey sur son compte doit la présenter après la connexion. L'obligation de MFA à l'échelle de l'instance s'applique comme pour tout le monde.
- **Les mauvais mots de passe verrouillent aussi le compte ici.** Cinq de suite sur un compte lié à l'annuaire le verrouillent une minute, durée qui double, comme pour un compte local. Cela se produit avant que le verrouillage propre à l'annuaire n'ait à agir. Une personne inconnue de l'annuaire, un mauvais mot de passe et un compte verrouillé figurent tous dans le journal d'audit sous `auth.login_failed` ou `auth.login_refused`. Une personne que l'annuaire a laissée passer et que Cascade a refusée (pas de groupe, pas d'e-mail, JIT désactivé) figure sous `auth.sso_refused`.
- **Un annuaire en panne est une erreur serveur, pas un mauvais mot de passe.** La connexion indique que l'annuaire n'a pas répondu, et le journal contient le détail.
- Chaque appel à l'annuaire est limité à quinze secondes. Une seule personne peut correspondre au filtre d'utilisateur, et deux correspondances donnent un refus qui nomme le problème, pas le choix de la première.

## SAML

Authentification unique par n'importe quel fournisseur d'identité SAML 2.0. Cascade est le fournisseur de service. Cela cohabite avec les comptes locaux, OIDC et LDAP, et reste désactivé tant que vous n'indiquez pas les métadonnées du fournisseur.

Les étapes :

1. Cascade publie ses propres métadonnées à `/auth/saml/metadata`. Donnez-les au fournisseur, ou saisissez les deux valeurs qu'elles contiennent : l'identifiant d'entité et l'assertion consumer service, `<public url>/auth/saml/acs`, binding HTTP-POST.
2. Définissez `HOTLOOP_CASCADE_SAML_IDP_METADATA_URL` avec l'adresse des métadonnées du fournisseur (quelque chose comme `https://sso.plant.example/saml/metadata`), ou `HOTLOOP_CASCADE_SAML_IDP_METADATA_FILE` avec le même document enregistré sur disque.
3. La page de connexion affiche un bouton « Se connecter avec ». Il mène à `/auth/saml/start`.

Il vérifie cinq choses au retour : la signature de la réponse par rapport au certificat du fournisseur dans ses métadonnées, l'audience, la fenêtre de temps, qu'elle répond à une demande lancée depuis ce navigateur et que la connexion a bien été lancée dans ce navigateur. Une réponse que personne n'a demandée (une connexion lancée chez le fournisseur) est refusée. L'état de chaque connexion ne sert qu'une fois, donc une réponse capturée ne peut pas être rejouée.

| Variable | Ce qu'elle fait |
|---|---|
| `HOTLOOP_CASCADE_SAML_IDP_METADATA_URL` ou `_FILE` | Les métadonnées du fournisseur. L'une des deux active SAML ; pas les deux. |
| `HOTLOOP_CASCADE_SAML_ENTITY_ID` | Comment cette instance se désigne auprès du fournisseur. Par défaut : son URL de métadonnées. |
| `HOTLOOP_CASCADE_SAML_KEY_FILE` et `_CERT_FILE` | La paire de clés de cette instance, PEM, RSA ou EC. Les deux ou aucune. Par défaut : une paire créée au premier démarrage sous les noms `saml-sp.key` et `saml-sp.crt` dans le répertoire de données, et conservée. |
| `HOTLOOP_CASCADE_SAML_SIGN_REQUESTS` | `true` signe chaque requête que Cascade envoie. Le fournisseur doit connaître le certificat. Par défaut `false`. |
| `HOTLOOP_CASCADE_SAML_NAMEID_FORMAT` | Par quoi Cascade demande au fournisseur d'identifier les personnes : `persistent` (par défaut), `email` ou `unspecified`. |
| `HOTLOOP_CASCADE_SAML_SUBJECT_ATTR` | Un attribut qui identifie la personne à la place du NameID. |
| `HOTLOOP_CASCADE_SAML_EMAIL_ATTR`, `_NAME_ATTR`, `_GROUPS_ATTR` | Les attributs qui contiennent l'e-mail, le nom affiché et les groupes. |
| `HOTLOOP_CASCADE_SAML_ROLES`, `_DEFAULT_ROLE`, `_JIT`, `_NAME` | Comme pour LDAP : les paires groupe-rôle, le rôle de quiconque n'est dans aucun, la création ou non d'un compte à la première connexion, et le nom du bouton. |

Sans réglages d'attributs, Cascade cherche les noms courants. L'e-mail est `email`, `mail`, `emailAddress`, l'identifiant d'objet LDAP `urn:oid:0.9.2342.19200300.100.1.3` ou l'URI de claim `.../claims/emailaddress`. Il se rabat sur le NameID quand c'est une adresse. Le nom est `displayName`, `name`, ou le prénom et le nom de famille. Les groupes sont `groups`, `group`, `memberOf`, l'URI `.../claims/Group` et le claim de groupes de Microsoft.

À savoir :

- **Demandez un identifiant persistant.** Un compte est lié au NameID, et un identifiant transitoire change à chaque connexion. Cascade en demande un persistant. Il refuse un identifiant transitoire avec un message qui l'explique, si bien qu'il ne crée jamais un nouveau compte à chaque connexion. Si votre fournisseur ne peut envoyer qu'un identifiant transitoire, désignez dans `SUBJECT_ATTR` un attribut stable.
- **Le fournisseur fait autorité pour l'adresse.** Comme avec LDAP, la première connexion SAML lie un compte existant portant le même e-mail.
- **Derrière un proxy, définissez `HOTLOOP_CASCADE_PUBLIC_URL` sur l'adresse que les gens utilisent.** Le fournisseur envoie son POST à l'URL du consommateur d'assertions construite à partir de cette adresse.
- **Utilisez HTTPS.** Le fournisseur répond par un POST venu d'un autre site, donc le cookie qui lie une connexion à son navigateur circule entre sites. Les navigateurs ne l'autorisent que sur une connexion sécurisée.
- **Avec plus d'un pod**, la même paire de clés est nécessaire sur tous. Placez-la dans un secret et désignez-la avec `KEY_FILE` et `CERT_FILE`, sinon chaque pod crée la sienne.
- Un second facteur configuré ici compte toujours après une connexion SAML. L'authentification multifacteur du fournisseur ne s'y substitue jamais.
- La déconnexion unique n'est pas prise en charge. Se déconnecter met fin à la session ici.

## Le tableau de bord EmberNET

Ouvrez Cascade depuis le tableau de bord EmberNET et vous êtes déjà connecté. Le tableau de bord se porte garant de vous à chaque requête, et Cascade vérifie la preuve. Cela cohabite avec les comptes locaux, OIDC, LDAP et SAML. Reste désactivé tant que vous ne donnez pas à Cascade la clé publique du tableau de bord.

Le tableau de bord signe un jeton de courte durée avec une clé qu'il est seul à détenir et l'envoie dans l'en-tête `X-Embernet-Assertion`. Cascade vérifie la signature avec la moitié publique, donc aucun autre pod du cluster ne peut le falsifier. Le jeton désigne la personne, son tenant, l'unique app pour laquelle il a été créé et son rôle dans le tableau de bord. Cascade refuse un jeton destiné à une autre app ou un autre tenant, un jeton expiré et un jeton signé par une autre clé. HotLoop Gateway et Flow font la même vérification avec le même code.

| Variable | Ce qu'elle fait |
|---|---|
| `HOTLOOP_CASCADE_DASHBOARD_PUBLIC_KEY_FILE` | La clé publique du tableau de bord, PEM, ECDSA P-256. La définir active la connexion depuis le tableau de bord. |
| `HOTLOOP_CASCADE_DASHBOARD_AUDIENCE` | `<tenant>/<release>`, l'app pour laquelle le tableau de bord signe le jeton. Obligatoire. |
| `HOTLOOP_CASCADE_DASHBOARD_ISSUER`, `_HEADER` | L'émetteur et l'en-tête qu'utilise le tableau de bord. Les valeurs par défaut sont `embernet-dashboard` et `X-Embernet-Assertion`. |
| `HOTLOOP_CASCADE_DASHBOARD_ROLES`, `_DEFAULT_ROLE`, `_JIT`, `_NAME` | Comme pour LDAP : les paires rôle du tableau de bord vers rôle Cascade, le rôle pour quiconque n'est dans aucune, la création ou non d'un compte à la première connexion, et le nom. |
| `HOTLOOP_CASCADE_DASHBOARD_TRUST_MFA` | `true` compte la connexion du tableau de bord comme second facteur, puisque le tableau de bord en a déjà demandé un. Par défaut `true`. |

À savoir :

- **Votre rôle du tableau de bord vous suit.** Changez un rôle dans le tableau de bord et votre rôle Cascade change à votre requête suivante. Un compte est créé la première fois que vous ouvrez Cascade. Le premier compte d'une instance vide est le propriétaire.
- **La page s'ouvre dans le cadre du tableau de bord.** Quand la connexion depuis le tableau de bord est activée, les pages de Cascade acceptent un cadre, et le reste de la politique de contenu reste inchangé.
- **Tout le reste demeure ici.** SAML, LDAP, SCIM et le journal d'audit fonctionnent de la même façon. Chaque connexion depuis le tableau de bord figure au journal d'audit sous `auth.login` avec la méthode `sso`.

## SCIM

Dans l'éditeur, Paramètres, Connexion et SCIM indique si SCIM est activé, l'URL de base à donner au fournisseur et les jetons. Un bouton en crée un (affiché une seule fois) et un autre en révoque un. LDAP, SAML et OpenID Connect se définissent dans l'environnement de l'instance au démarrage. Le même écran montre lesquels sont actifs et où pointe un fournisseur (les URL de métadonnées et d'ACS de SAML), et laisse à l'environnement le soin de les modifier.

SCIM est le moyen par lequel un fournisseur d'identité garde les comptes synchronisés avec son annuaire. Il crée une personne à son arrivée, la modifie quand elle change de poste, la désactive quand elle part et tient à jour les groupes. Cascade est le serveur SCIM (RFC 7643 et 7644, version 2.0) et le fournisseur est le client. Il est construit selon ce que disent les RFC et ce qu'envoient les fournisseurs d'identité courants. Chaque version est éprouvée avec scim2-tester, un client SCIM d'une autre équipe qui exécute tous les contrôles dont il dispose. Il est désactivé tant que vous n'avez pas défini `HOTLOOP_CASCADE_SCIM=true`.

Pour le mettre en place :

1. Activez-le avec `HOTLOOP_CASCADE_SCIM=true` et redémarrez.
2. Créez un jeton pour le fournisseur, en tant que propriétaire ou administrateur de l'instance : `POST /api/v1/scim-tokens` avec `{"name": "plant directory"}`. Le `secret` de la réponse (il commence par `hlcs_`) n'est affiché qu'une fois, alors saisissez-le tout de suite chez le fournisseur. `GET /api/v1/scim-tokens` les liste avec la date de dernière utilisation de chacun, et `DELETE /api/v1/scim-tokens/{token}` en révoque un. Une personne doit être connectée pour créer un jeton. Une clé d'API ne peut pas en créer, si bien qu'une clé divulguée ne peut pas en produire d'autres.
3. Donnez au fournisseur l'URL de base, `<public url>/scim/v2`, et le jeton comme bearer token.

Chaque appel exige le jeton, et chaque réponse est en `application/scim+json`. Les appels figurent au journal d'audit avec le nom du jeton comme acteur, si bien que `user.created`, `user.disabled` et les autres indiquent quel fournisseur les a faits. Les événements SCIM sont `scim.user_deleted`, `scim.group_created`, `scim.group_updated` et `scim.group_deleted`.

### Ce qu'il propose

`/ServiceProviderConfig`, `/ResourceTypes` et `/Schemas` indiquent ce qui est pris en charge, et seulement ce qui est vrai. Il s'agit du filtrage et de PATCH, sans opérations en masse, sans tri, sans ETags et sans changement de mot de passe.

| Ressource | Appels |
|---|---|
| `/Users` | `GET` (liste, avec `filter`, `startIndex`, `count`, `attributes`, `excludedAttributes`), `POST`, `GET /{id}`, `PUT /{id}`, `PATCH /{id}`, `DELETE /{id}` |
| `/Groups` | la même chose |
| `/.search`, `/Users/.search`, `/Groups/.search` | `POST` avec la requête dans le corps |

- **Un utilisateur** se compose de `userName`, `externalId`, `name` (`formatted`, `givenName`, `familyName`), `displayName`, `emails` et `active`. L'e-mail du compte est le principal, sinon le professionnel, sinon le premier, sinon `userName` quand c'est une adresse. Tout ce qui n'a pas d'adresse donne un 400. Ce que le fournisseur envoie est renvoyé tel qu'il l'a envoyé : un nom qu'il n'a pas envoyé n'est pas inventé. `groups` revient en lecture seule.
- **Un groupe** se compose de `displayName`, `externalId` et `members`, chaque membre étant l'identifiant d'un utilisateur. Un membre qui n'est pas un utilisateur donne un 400.
- **Les filtres** utilisent la syntaxe complète, à savoir `eq ne co sw ew gt ge lt le pr`, `and`, `or`, `not`, les parenthèses et `attr[filter]`. La comparaison ignore la casse, sauf pour `id` et `externalId`. Un filtre erroné donne un 400 avec `scimType: invalidFilter`.
- **PATCH** accepte `add`, `replace` et `remove`, avec ou sans chemin, quelle que soit la casse. Il lit les chemins de valeur comme `emails[type eq "work"].value` et `members[value eq "id"]`, et un booléen sous la forme `true` ou de la chaîne `"False"` qu'envoient certains fournisseurs. Il change exactement ce que change un PUT.
- **Les listes** suivent l'ordre de création des comptes, 100 par page sauf si `count` dit autre chose, 200 au maximum.

### Ce qu'il ne fera pas

- **Il laisse le propriétaire tranquille.** Le propriétaire de l'instance n'est pas dans la liste et ne peut être ni lu, ni modifié par PATCH, ni supprimé, ni placé dans un groupe. Un e-mail qui appartient au propriétaire est un conflit.
- **Il conserve tous les comptes.** `DELETE` désactive la personne, ce qui met fin à ses sessions, la retire de ses groupes et la masque à SCIM. Tout ce qu'elle a créé et chaque ligne d'audit restent. Si le fournisseur la recrée avec la même adresse, le même compte revient, activé. `active: false` désactive sans masquer.
- **Un compte SCIM n'a pas de mot de passe.** Il se connecte par OIDC, SAML ou LDAP, qui s'y lient par l'adresse.
- **Il ne touche pas aux projets.** SCIM travaille avec les comptes et les rôles d'instance. Qui est dans quel projet se décide toujours ici.

### Des rôles à partir des groupes

Par défaut, un nouveau compte est membre et SCIM ne change jamais le rôle de personne. Pour que les groupes décident, associez des noms de groupe à des rôles :

```
HOTLOOP_CASCADE_SCIM_ROLES="Plant Admins=admin, Plant Members=member"
HOTLOOP_CASCADE_SCIM_DEFAULT_ROLE=member
```

Le rôle d'une personne suit ensuite ses groupes à chaque changement d'appartenance. Le rôle associé le plus puissant l'emporte, et quiconque n'est dans aucun reçoit le rôle par défaut. Seuls `admin` et `member` peuvent être associés, car un fournisseur ne crée jamais de propriétaire. Utilisez une seule source de rôles. Si OIDC ou SAML associe aussi des groupes à des rôles, c'est le dernier à avoir changé le rôle d'une personne qui l'emporte, donc les deux se font concurrence.

Le fournisseur a besoin des mêmes noms de groupe et doit pousser les groupes avec leurs membres, comme le fait tout fournisseur qui gère les groupes SCIM.
