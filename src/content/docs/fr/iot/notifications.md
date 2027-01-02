---
title: "Notifications d'alarme"
description: "Envoyez les alarmes vers ntfy, Gotify, Discord, webhooks et e-mail, et acquittez-les depuis votre téléphone avec un lien signé à usage unique."
---

Personne ne surveille un écran à 03:00, alors HotLoop appelle la personne qui peut agir. Quand une alarme est **déclenchée**, il envoie une notification par chaque canal actif dont le seuil de priorité est atteint par l'alarme. La notification d'alarme existe depuis la 4.10.0 et elle est activée dans le chart Helm depuis la 4.23.6 (`HOTLOOP_NOTIFY_ENABLED`). Rien ne part tant que vous n'avez pas donné une cible à un canal. Un déploiement sans personne à appeler n'a rien à configurer.

## Pourquoi seul le « déclenchement » appelle un téléphone

Le moteur d'alarmes réagit à chaque transition ISA-18.2 : déclenchée, retombée, acquittée, mise en sommeil et réveillée. Ce paquet les écoute toutes et n'agit que sur une seule. Un appel à chaque transition ferait vibrer le téléphone d'un opérateur au moment où il acquitte sa propre alarme, puis quand elle retombe, puis quand quelqu'un la met en sommeil. Cela apprend aux gens à balayer les appels sans les lire, comme une alarme qui bat apprend à les ignorer. Le déclenchement est le seul événement qui exige un humain loin d'un écran, alors c'est le seul qui appelle.

L'autre appel est une escalade. Personne n'a acquitté l'alarme et la politique dit de prévenir la personne suivante, si bien que la même alarme atteint quelqu'un d'autre. Voir « Escalade ».

Un cas qui ressemble à un réveil est en fait un déclenchement. Si la condition apparaît pendant qu'une alarme est en sommeil, personne n'a été prévenu. Quand le sommeil prend fin, par expiration ou à la main, le moteur enregistre le réveil puis un déclenchement, et le déclenchement appelle. Une alarme qui était active au moment de sa mise en sommeil, et qui l'est toujours, revient non acquittée sans second appel. Elle a déjà appelé la première fois.

## Six canaux qui appellent un téléphone, sans SDK d'éditeur et sans compte payant

Six canaux sont livrés, et c'est toute la liste. Voir « Notifications » dans la [feuille de route de HotLoop](/fr/roadmap/) pour ce que nous ne faisons pas et pourquoi. Aucun ne demande de SDK d'éditeur ni de compte payant. Les intégrations cloud sont des connexions sortantes facultatives qu'un opérateur configure, et l'application n'en a jamais besoin pour tourner.

- **ntfy** : une notification push sur un téléphone avec un bouton **Acquitter** qui acquitte l'alarme directement dans HotLoop. Il est gratuit, et le serveur peut tourner sur le réseau de l'usine sans aucun internet. Voir « Configurer les notifications ntfy avec un bouton Acquitter ».
- **Gotify** : un push gratuit, auto-hébergé, qui fonctionne sans internet. Il n'a ni boutons ni application iPhone, alors il appelle sans prendre de réponse. Voir « Configurer les notifications Gotify dans une usine sans internet ».
- **SMS** : un SMS par votre système téléphonique EmberNET (Rung). Chaque numéro de la liste reçoit un court texte avec la priorité, le nom, le message et la source de l'alarme. Il n'a pas de boutons, alors il appelle seulement. Voir « Envoyer des SMS d'alarme par le système téléphonique que vous utilisez déjà ».
- **Webhook Discord** : un embed dans un canal Discord, coloré selon la priorité, avec le tag, la valeur, la limite, la zone et la ligne. Collez une URL et ça marche, et les alarmes Critical peuvent mentionner un rôle. Il n'a pas de boutons. Voir « Discord appelle un canal et prend les appuis sur Acquitter et Mettre en sommeil ».
- **Bot Discord** : le même message avec des boutons **Acquitter** et **Mettre en sommeil** qui agissent sur l'alarme et notent qui les a pressés. Les appuis reviennent par une connexion que HotLoop ouvre vers Discord, si bien que l'usine n'a besoin d'aucune adresse publique. Voir « Discord appelle un canal et prend les appuis sur Acquitter et Mettre en sommeil ».
- **Webhook** : un POST du corps JSON propre à HotLoop vers une URL configurée. Les champs sont `alarmId`, `name`, `priority`, `priorityLabel`, `message`, `deviceId`, `tagName`, `raisedAt` et `event`. Le champ `event` vaut `raised`, ou `escalated` pour une escalade. Il marche avec tout ce qui accepte le JSON que vous lui envoyez, comme votre propre script derrière un petit écouteur HTTP, Node-RED, ou un déclencheur « n'importe quel webhook » dans un outil de workflow. Pointé vers un topic ntfy, il appelle avec le JSON brut comme texte, alors utilisez plutôt le canal ntfy. Un résumé (voir « Limites de débit et résumés ») porte `event` à `summary` et une liste `alarms` qui nomme chaque alarme qu'il contient.

Le webhook ne convient pas aux services qui veulent le corps dans leur propre forme. Discord répond 400 parce qu'il n'y a ni `content` ni `embeds`. Slack, Teams et Google Chat veulent leur propre champ de texte. Pushover veut ses champs `token`, `user` et `message`, et l'API Events de PagerDuty veut un `routing_key`, un `event_action` et un `payload`. Pour Discord, utilisez les canaux Discord, qui construisent le corps attendu par Discord.

- **E-mail par SMTP** : envoyé par le relais que vous faites déjà tourner, qu'il s'agisse d'un serveur de messagerie d'entreprise, du point d'accès SMTP d'un fournisseur ou d'un relais auto-hébergé. Il n'a besoin d'aucune clé d'API ni de bibliothèque d'éditeur, seulement d'un message en texte brut que HotLoop construit lui-même. De nombreux téléphones affichent l'e-mail en push d'eux-mêmes. De nombreux outils d'appel acceptent aussi une adresse de passerelle e-mail vers SMS comme moyen de contact, alors ce seul canal couvre la plupart des besoins « appeler un téléphone » sans rien acheter.

## Où vont les alarmes : Paramètres

Chaque canal est actif par défaut et reste au repos tant qu'il n'a nulle part où envoyer. Un canal actif sans destination n'empêche jamais HotLoop de démarrer : il attend et le dit. Un admin donne à chaque canal sa destination sous Paramètres, « Où vont les alarmes et les mesures » :

- l'URL du webhook - le relais e-mail et les destinataires - le serveur et le topic ntfy - le serveur et le jeton Gotify - l'URL du webhook Discord - le jeton et le canal du bot Discord - le broker et le groupe Sparkplug de l'éditeur edge

Chaque canal montre ce qu'il fait (envoi, attente d'une destination, désactivé) et ce qui lui manque.

- Les canaux d'alarme s'appliquent à l'instant où le réglage est enregistré : le répartiteur est reconstruit sur place, ce que retenaient les anciens canaux part en premier, et la connexion du bot Discord est fermée avant d'en ouvrir une nouvelle. **Envoyer un test** (`POST /api/notify/test`) atteint alors le canal qui vient d'être enregistré.
- Le publieur edge possède un fichier de file et un nœud Sparkplug, donc sa destination est lue au démarrage de HotLoop. L'écran dit "Saved, applies when HotLoop restarts".
- Ce qui y est enregistré l'emporte sur le chart ou l'environnement, qui ne font que l'initialiser. Une valeur laissée vide garde ce qui est stocké ; Effacer la retire. Un secret (une URL de webhook, un sujet ntfy, un jeton, un mot de passe) n'est plus jamais affiché, seulement s'il est défini, et il est scellé dans la base de données quand HotLoop a une clé secrète.
- Une destination est vérifiée comme l'environnement l'est au démarrage, avant que quoi que ce soit soit stocké, et une mauvaise est refusée en disant ce qui ne va pas (jamais la valeur).
- Un interrupteur par canal le coupe pour de bon : désactivé signifie pas de canal, pas d'envoi.
- `GET /api/destinations` et `PUT /api/destinations/{kind}` sont les routes ; le PUT demande `settings.write`. Voir [l'API HTTP](/fr/iot/api/).

## Gardez l'URL du webhook hors de tous les journaux

Pour beaucoup de récepteurs, l'URL tient lieu de mot de passe. Discord met le jeton dans le chemin (`/api/webhooks/{id}/{token}`), ntfy le prend en `?auth=`, et Google Chat en `?key=` et `?token=`. Quiconque détient l'URL peut poster dans votre canal. Quand un envoi échoue, l'erreur nomme donc le schéma et l'hôte, et rien d'autre :

```
webhook request to https://discord.com failed: context deadline exceeded
webhook https://ntfy.example.com returned 401 Unauthorized
```

Le même texte apparaît dans le journal, dans l'événement d'audit et dans la réponse de `POST /api/notify/test`. L'hôte suffit pour savoir quel récepteur est tombé, et le chemin et la requête ne quittent jamais le processus. Une URL qui échoue à la validation au démarrage n'est pas non plus répétée dans cette erreur. Pour voir l'URL, lisez `HOTLOOP_NOTIFY_WEBHOOK_URL` là où vous l'avez définie.

## Configurer les notifications ntfy avec un bouton Acquitter

[ntfy](https://ntfy.sh) est un serveur de push en publication/abonnement. HotLoop publie chaque alarme dans un topic, et l'application ntfy du téléphone s'y abonne.

1. Faites tourner un serveur, ou utilisez ntfy.sh. Sur un réseau d'usine, faites tourner le vôtre (`binwiederhier/ntfy`, un seul conteneur) et verrouillez-le. Réglez `auth-default-access: deny-all`, créez pour HotLoop un utilisateur qui peut écrire dans le topic, et un utilisateur par personne qui peut le lire. Sur ntfy.sh, ou tout serveur que n'importe qui peut atteindre, **le nom du topic tient lieu de mot de passe**, parce que quiconque le devine lit vos alarmes. Faites-le long et aléatoire. 2. Donnez à HotLoop un jeton d'accès (`ntfy token add hotloop`) ou un nom d'utilisateur et un mot de passe pour cet utilisateur. 3. Réglez `HOTLOOP_PUBLIC_URL` sur l'adresse à laquelle un téléphone atteint HotLoop, par exemple `https://hotloop.plant.example`. Sans elle, la notification arrive quand même, mais sans bouton Acquitter ni ouverture au toucher, parce que le téléphone n'a nulle part où envoyer ni l'un ni l'autre. 4. Configurez-le et redémarrez :

```
HOTLOOP_NOTIFY_ENABLED=true
HOTLOOP_NOTIFY_NTFY_ENABLED=true
HOTLOOP_NOTIFY_NTFY_URL=https://ntfy.plant.example
HOTLOOP_NOTIFY_NTFY_TOPIC=boiler-house-alarms
HOTLOOP_NOTIFY_NTFY_TOKEN=tk_...
HOTLOOP_PUBLIC_URL=https://hotloop.plant.example
```

5. `POST /api/notify/test` envoie une notification de test. Elle n'a pas de bouton Acquitter, parce qu'aucune alarme ne se tient derrière elle pour être acquittée.

L'URL est celle du serveur seul. Le topic va dans son propre réglage et jamais dans l'URL. HotLoop sait ainsi quelle partie est le secret, qui reste donc hors de toute erreur, ligne de journal et événement d'audit.

Ce qui arrive :

| <span class="sr-only">Détails</span> | <span class="sr-only">Détails</span> |
|---|---|
| Titre | Le nom de l'alarme |
| Corps | Le message de l'alarme, sa priorité, son origine (`device/tag`) et l'heure de son déclenchement |
| Priorité | Critique 5 (max : sur Android, elle peut passer outre Ne pas déranger, si vous l'autorisez), Élevée 4, Moyenne 3, Faible 2 |
| Étiquettes | Un émoji selon la gravité et la priorité en toutes lettres, pour que la liste sur le téléphone se parcoure d'un coup d'œil |
| Toucher | Ouvre la liste d'alarmes de HotLoop, quand `HOTLOOP_PUBLIC_URL` est définie |
| Bouton | **Acquitter**, quand `HOTLOOP_PUBLIC_URL` est définie. Voir « Liens d'acquittement » |

### iPhone et ntfy dans une usine sans internet

Android fonctionne sans aucun internet. L'application ntfy garde sa propre connexion à votre serveur et reçoit chaque message aussitôt par le Wi-Fi de l'usine.

Les iPhone demandent une étape de plus. Apple ne laisse passer un push que par ses propres serveurs (APNs), et seul ntfy.sh sait parler à APNs. Configurez un serveur auto-hébergé avec `upstream-base-url: https://ntfy.sh`. Il transmet alors à ntfy.sh une demande de consultation sans contenu de message, seulement « quelque chose est arrivé sur ce topic ». ntfy.sh réveille le téléphone. Le téléphone récupère le message sur votre serveur. Dans une usine sans internet, les iPhone voient les messages ntfy auto-hébergés à l'ouverture de l'application. Vos équipes portent des iPhone dans une usine isolée du réseau ? Appelez par e-mail via un relais, ou par Discord si l'usine peut l'atteindre. Gotify n'a aucune application iPhone.

Le bouton Acquitter est une requête du téléphone vers `HOTLOOP_PUBLIC_URL`. Le téléphone a besoin d'une route vers cette adresse, par le Wi-Fi de l'usine ou par votre VPN. Cela marche pareil sur les deux plateformes.

## Configurer les notifications Gotify dans une usine sans internet

[Gotify](https://gotify.net) est un petit serveur de push auto-hébergé avec une application Android. Il n'a besoin d'aucun internet ni d'aucun compte nulle part.

1. Lancez `gotify/server` et connectez-vous à son interface web.
2. Sous **Apps**, créez une application nommée HotLoop. Copiez son jeton.
3. Configurez-le et redémarrez :

```
HOTLOOP_NOTIFY_ENABLED=true
HOTLOOP_NOTIFY_GOTIFY_ENABLED=true
HOTLOOP_NOTIFY_GOTIFY_URL=https://gotify.plant.example
HOTLOOP_NOTIFY_GOTIFY_TOKEN=A...
HOTLOOP_PUBLIC_URL=https://hotloop.plant.example
```

Le jeton va dans l'en-tête `X-Gotify-Key`. Il ne va jamais dans l'URL sous la forme `?token=`, où il finirait dans le journal d'accès de chaque proxy.

Les priorités correspondent à ce que fait l'application Android. Critical 10 et High 8 sont d'importance élevée, avec son et fenêtre d'alerte. Medium 5 est une notification normale avec son, et Low 2 est silencieuse. Le message est en Markdown, avec le nom de l'alarme en gras et le détail en liste. Le texte de l'alarme est échappé, si bien qu'un nom contenant un astérisque se lit tel quel. Un toucher ouvre la liste des alarmes de HotLoop quand `HOTLOOP_PUBLIC_URL` est définie.

**Acquitter dans HotLoop.** Les notifications Gotify n'ont pas de boutons d'action, et nous n'en simulons pas un avec un lien qui acquitte sur un simple GET. Les aperçus de liens et les scanners de sécurité ouvrent les liens tout seuls. Un robot ne doit jamais acquitter une alarme. Gotify n'a d'ailleurs **aucune application iPhone**.

## Envoyer des SMS d'alarme par le système téléphonique que vous utilisez déjà

HotLoop envoie un SMS par Rung, le système téléphonique que vous utilisez déjà, et ne parle jamais à un opérateur lui-même. Sous **Paramètres > Où vont les alarmes et les mesures**, ouvrez **SMS** et saisissez trois choses :

- **Point d'accès du système téléphonique** : le point d'accès SMS de votre Rung. Sur EmberNET, un pod n'a pas de DNS pour les noms Flux, alors HotLoop fait tourner le tunnel Flux d'EmberNET à côté de l'application (le sidecar Flux du chart, activé par défaut, démarré une fois que le Store a créé l'identité Flux de la release). Une installation sans l'identité démarre et tourne comme toujours, sans tunnel et sans SMS.
- **Jeton** : le jeton que Rung a émis pour ce déploiement. C'est un secret et il n'est plus jamais affiché.
- **Numéros de téléphone** : séparés par des virgules, États-Unis ou Canada, écrits de n'importe quelle façon (`216-555-0100`, `+1 216 555 0100`).

Chaque alarme au niveau de priorité du canal ou au-dessus (High par défaut) devient un SMS pour chaque numéro. Par exemple : `Critical: Battery voltage very low, Battery at 41.20 V, below 42 V (shunt/battery_voltage)`. Un SMS est coupé à 450 caractères, et un résumé nomme les trois premières alarmes et compte les autres. Un numéro que Rung refuse ne retient pas les autres. L'erreur dit combien ont échoué et jamais quel numéro. Le chart prend les mêmes réglages sous `notify.sms` (`url`, `token` ou `existingSecret`, `to`, `minPriority`). L'environnement les prend sous `HOTLOOP_NOTIFY_SMS_URL`, `_TOKEN`, `_TO`, `_MIN_PRIORITY` et `_ENABLED`.

## Discord appelle un canal et prend les appuis sur Acquitter et Mettre en sommeil

Discord se présente de deux façons. Le webhook est un pager : vous collez une URL et les alarmes arrivent dans un canal. Le bot est un échange dans les deux sens qui envoie les mêmes messages, plus des boutons **Acquitter** et **Mettre en sommeil**, et la piste d'audit dit quelle personne les a pressés. Les deux exigent que l'usine atteigne Discord par internet, c'est-à-dire du HTTPS sortant vers `discord.com` et, pour le bot, un WebSocket vers `*.discord.gg`. Ni l'un ni l'autre n'a besoin que Discord atteigne l'usine.

### Ce qui arrive dans le canal Discord

| <span class="sr-only">Détails</span> | <span class="sr-only">Détails</span> |
|---|---|
| Texte | `[Critical] Boiler Trip`, ce qu'affiche la notification push d'un téléphone. Sur une alarme critique, une mention du rôle configuré placée devant |
| Titre du message intégré | Le même, avec un lien vers la liste d'alarmes de HotLoop quand `HOTLOOP_PUBLIC_URL` est définie |
| Couleur | Critique en rouge, élevée en orange, moyenne en jaune, faible en bleu |
| Description | Le message de l'alarme |
| Champs | Tag (`device/tag`), Valeur (la mesure qui l'a déclenchée), Limite (`hi 90`, tirée de la définition), Zone / Ligne (de l'appareil), Déclenchée (dans le fuseau horaire de chaque lecteur) |
| Pied de message | `HotLoop | <HOTLOOP_PLANT_NAME>`, pour qu'un serveur qui contient plusieurs usines puisse les distinguer (juste `HotLoop` quand le nom de l'usine n'est pas défini) |
| Boutons (bot seulement) | Acquitter, Mettre en attente 1 h, Ouvrir dans HotLoop |

Une rafale devient un résumé, comme sur tous les autres canaux. Les cinq premières partent. Un message liste ensuite le reste, avec le nombre des autres pour que le compte ne soit jamais tronqué.

Discord refuse un message trop long : 2000 caractères de texte, 256 de titre, 4096 de description, 25 champs et 6000 au total. Un message refusé est un appel qui n'est jamais parti. HotLoop coupe donc pour tenir, à une limite de caractère, et marque la coupure par `...`.

### Personne n'est mentionné par accident

Chaque message part avec `allowed_mentions: {"parse": []}`. Sans cela, Discord notifie tout ce que le texte mentionne, et une alarme que quelqu'un aurait nommée « @everyone tank overflow » réveillerait tout le serveur. Avec cela, rien dans le texte ne notifie personne. La seule exception est le rôle que vous configurez pour Critical (`..._CRITICAL_ROLE`). C'est la seule mention permise, et seulement sur une alarme Critical ou un résumé qui en contient une. Une notification de test ne notifie jamais. Le texte de l'alarme est aussi échappé en Markdown. Un nom contenant `*` se lit tel quel, et un `<@&role>` dans un nom est affiché et jamais utilisé.

Pour que la notification de rôle marche, le rôle doit être mentionnable. Dans les réglages de rôle du serveur, activez **Allow anyone to @mention this role**. Ou donnez au bot la permission **Mention @everyone, @here, and All Roles**.

### Limites de débit et bannissements de Discord

Discord répond « trop vite » par un 429 et dit combien de temps attendre. Il donne la durée dans le corps (`retry_after`, à la milliseconde) et dans `X-RateLimit-Reset-After`. HotLoop attend ce temps avant de réessayer, dans les trois tentatives et les 30 secondes habituelles (voir « Nouvelles tentatives »). Quand Discord dit que le budget est épuisé avant de refuser (`X-RateLimit-Remaining: 0`), l'envoi suivant attend la réinitialisation et ne tire jamais un 429.

Discord bannit l'adresse de tout ce qui cumule 10 000 requêtes refusées (401, 403, 429) en dix minutes. Le bannissement emporte avec lui toutes les intégrations Discord de cette adresse. Quand Discord répond **401, 403 ou 404**, HotLoop **désactive donc ce canal** après cette seule requête. Ces réponses signifient un webhook erroné ou supprimé, un mauvais jeton de bot ou un canal que le bot ne voit pas. HotLoop le journalise une fois. Chaque alarme suivante est refusée sans requête et auditée comme non envoyée, si bien que « quelqu'un a-t-il été prévenu » garde une réponse. Le canal apparaît dans `GET /api/diagnostics` sous `notify.channels`, avec la raison et l'heure :

```json
{"channel": "discord-webhook", "broken": true,
 "reason": "discord webhook https://discord.com returned 404 Not Found: Unknown Webhook (Discord error 10015)",
 "since": "2026-09-27T03:00:01Z"}
```

Corrigez le réglage et redémarrez HotLoop. Un 500 ou l'absence totale de réponse ne désactive rien, et HotLoop réessaie comme pour tout autre canal.

### Configurer le webhook Discord

1. Dans Discord, ouvrez les réglages du canal (l'engrenage), puis **Intégrations**, **Webhooks**, **Nouveau webhook**. Nommez-le HotLoop et choisissez **Copier l'URL du webhook**. 2. Facultatif : choisissez un rôle à mentionner sur Critical. Activez le **Mode développeur** (Paramètres utilisateur, Avancé), puis faites un clic droit sur le rôle dans Paramètres du serveur, Rôles, et choisissez **Copier l'identifiant du rôle**. C'est un nombre, pas un nom. 3. Configurez-le et redémarrez :

```
HOTLOOP_NOTIFY_ENABLED=true
HOTLOOP_NOTIFY_DISCORD_WEBHOOK_ENABLED=true
HOTLOOP_NOTIFY_DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/1234.../AbCd...
HOTLOOP_NOTIFY_DISCORD_WEBHOOK_CRITICAL_ROLE=123456789012345678
HOTLOOP_PUBLIC_URL=https://hotloop.plant.example
```

4. `POST /api/notify/test` envoie un message de test.

**L'URL entière tient lieu de mot de passe.** Quiconque la détient peut poster dans votre canal comme le webhook. HotLoop ne l'affiche jamais, si bien qu'elle reste hors du journal, de chaque erreur, de chaque événement d'audit et de chaque réponse d'API. Une URL qui échoue à la validation au démarrage n'est pas non plus répétée dans cette erreur. Dans le chart Helm, elle va dans un Secret. Si elle fuit, supprimez le webhook dans Discord et créez-en un nouveau.

Un webhook ne peut pas porter un bouton qui fait quelque chose, il n'a donc pas d'Acquitter. Le titre renvoie vers la liste des alarmes dans HotLoop. Pour les boutons, utilisez le bot.

### Configurer le bot Discord pour les boutons Acquitter et Mettre en sommeil

1. Allez sur le [portail développeur Discord](https://discord.com/developers/applications), choisissez **New Application** et nommez-la HotLoop. L'**Application ID** de la page General Information est ce dont le lien d'invitation a besoin. 2. Sur l'onglet **Bot**, choisissez **Reset Token** et copiez-le, car Discord ne le montre qu'une fois. C'est `HOTLOOP_NOTIFY_DISCORD_BOT_TOKEN`. Sur la même page, désactivez **Public Bot**, pour que vous seul puissiez l'ajouter à un serveur, et laissez désactivés les trois **Privileged Gateway Intents**. HotLoop ne demande aucun événement à Discord (intents 0), et les appuis sur les boutons arrivent quand même. 3. Invitez-le sur votre serveur avec le strict nécessaire : View Channels, Send Messages et Embed Links (permissions `19456`), et aucun scope autre que `bot` :

```
https://discord.com/oauth2/authorize?client_id=<APPLICATION ID>&scope=bot&permissions=19456
```

   Ajoutez **Mention @everyone, @here, and All Roles** (`permissions=150528`) quand le rôle Critical n'est pas mentionnable et que vous préférez le laisser ainsi. Modifier son propre message après un appui ne demande aucune permission, car cela passe par l'appui lui-même. 4. Copiez l'identifiant du canal. Avec le Mode développeur activé, faites un clic droit sur le canal et choisissez **Copy Channel ID**. Si le canal est privé, ajoutez-y le rôle du bot. 5. Nommez les rôles qui peuvent presser les boutons. Créez un rôle, disons « Alarm ack », donnez-le aux personnes qui peuvent acquitter depuis Discord, et copiez son identifiant. La mise en sommeil retire une alarme de la liste pendant une heure, elle a donc son propre réglage. Ce peut être le même rôle ou un rôle plus étroit. 6. Configurez-le et redémarrez :

```
HOTLOOP_NOTIFY_ENABLED=true
HOTLOOP_NOTIFY_DISCORD_BOT_ENABLED=true
HOTLOOP_NOTIFY_DISCORD_BOT_TOKEN=MTIz...
HOTLOOP_NOTIFY_DISCORD_BOT_CHANNEL=223456789012345678
HOTLOOP_NOTIFY_DISCORD_BOT_ACK_ROLES=323456789012345678
HOTLOOP_NOTIFY_DISCORD_BOT_SHELVE_ROLES=423456789012345678
HOTLOOP_NOTIFY_DISCORD_BOT_CRITICAL_ROLE=323456789012345678
HOTLOOP_PUBLIC_URL=https://hotloop.plant.example
```

7. Le journal affiche `connected to the Discord Gateway; Discord buttons work`, et `GET /api/diagnostics` montre `"gateway": {"connected": true}` sous le canal `discord`. `POST /api/notify/test` poste un message de test sans boutons, car aucune alarme ne se tient derrière.

**Tant que vous n'avez pas défini les rôles, personne ne peut rien presser.** Avec `HOTLOOP_NOTIFY_DISCORD_BOT_ACK_ROLES` ou `_SHELVE_ROLES` vide, chaque appui sur ce bouton est refusé. La personne qui appuie apprend quel réglage est vide, et HotLoop le dit au démarrage :

```
WARN NOBODY can acknowledge alarms from Discord, because HOTLOOP_NOTIFY_DISCORD_BOT_ACK_ROLES is empty...
```

Un bouton que n'importe qui sur le serveur peut presser n'est pas un défaut à livrer, parce que les serveurs accumulent les gens.

**Qui a pressé.** Un acquittement depuis Discord est enregistré sous `discord:<username>#<user id>`, avec la note « acknowledged from Discord by alice (1010...) ». Il utilise l'identifiant, car un nom d'utilisateur Discord peut changer et l'identifiant non. Pour l'enregistrer plutôt sous l'utilisateur HotLoop, associez-les : `HOTLOOP_NOTIFY_DISCORD_BOT_USERS=101010101010101010=alice,202020202020202020=bob`. L'association ne fait que nommer l'acteur. Elle ne vérifie pas les permissions de l'utilisateur HotLoop, car c'est le rôle Discord qui décide qui peut presser.

**Mettre en sommeil** met en sommeil pendant `HOTLOOP_NOTIFY_DISCORD_BOT_SHELVE`, une heure par défaut et 24 heures au plus, comme toute mise en sommeil. C'est une durée fixe et non un menu. À 03:00, un bouton qui fait une chose connue vaut mieux qu'une liste déroulante. Il refuse une alarme revenue à la normale, puisque la mettre en sommeil cacherait le déclenchement suivant. Il refuse aussi une alarme déjà en sommeil.

Après un appui, le message dit qui a fait quoi et quand, et les deux boutons passent au gris. La personne suivante qui ouvre le canal voit que c'est traité. Un appui refusé n'est répondu qu'à celui qui a pressé, avec la raison. HotLoop l'enregistre aussi dans le journal système.

### Comment un appui sur un bouton est autorisé

Un appui utilise la même mécanique que le lien Acquitter de ntfy (voir « Liens d'acquittement »), plus la parole de Discord sur qui a pressé :

- **Le bouton est signé.** Chaque bouton porte un jeton signé avec le même secret que les liens d'acquittement, pour cette action, sur cette alarme, déclenchée à ce moment. L'action (acquitter ou mettre en sommeil) est signée dedans, si bien que l'une ne peut pas être rejouée comme l'autre. Discord autorise 100 caractères de données par bouton et un identifiant d'alarme peut aller jusqu'à 64, c'est donc une forme compacte de la même revendication : 8 octets d'heure de déclenchement, 4 d'expiration et un HMAC de 96 bits. En forger un revient à deviner 96 bits, un appui Discord par essai, depuis l'intérieur du serveur avec le bon rôle.
- **La personne détient un rôle que vous avez nommé.** Discord indique au bot les rôles de celui qui presse avec l'appui, par la connexion authentifiée du bot. Quiconque peut distribuer des rôles sur votre serveur peut distribuer celui-ci, alors traitez ces rôles comme la permission qu'ils sont.
- **L'occurrence est encore actuelle.** Le moteur vérifie, sous son propre verrou, que le déclenchement courant de l'alarme est celui du bouton, si bien que le message d'hier ne peut pas acquitter le déclenchement d'aujourd'hui.
- **Une fois.** La première action sur une occurrence, depuis n'importe quelle notification, ntfy ou Discord, est enregistrée et toutes les suivantes sont refusées. Quand deux personnes pressent en même temps, l'une gagne et l'autre est prévenue.
- **Expirant.** Après `HOTLOOP_NOTIFY_ACK_TTL` (12 heures), les boutons cessent de fonctionner, vous agissez alors dans HotLoop.

Le jeton du bot est un identifiant pour tout le bot. HotLoop ne le journalise jamais et ne le met jamais dans une erreur ou une réponse d'API. Dans le chart Helm, il va dans un Secret. Il en va de même du jeton d'interaction propre à chaque appui, que Discord donne au bot pendant quinze minutes pour y répondre. Si le jeton du bot fuit, réinitialisez-le dans le portail développeur.

### La connexion Discord Gateway qui porte les appuis

Les appuis arrivent par la Discord Gateway, un WebSocket que HotLoop ouvre vers Discord et garde ouvert. Le client est celui de HotLoop, sur [gorilla/websocket](https://github.com/gorilla/websocket) (v1.5.3, épinglée). Elle figurait déjà dans le graphe de dépendances de ce module, elle est petite et c'est la bibliothèque WebSocket la plus utilisée en Go. Nous avons écarté une bibliothèque Discord comme discordgo, parce qu'un SDK Discord complet est bien plus que l'unique événement dont nous avons besoin. Ce projet ne porte aucun SDK d'éditeur. Le client fait ceci :

- Il s'identifie avec les intents 0, si bien que Discord ne lui envoie que des appuis.
- Il envoie son battement au rythme que donne Discord et répond aussitôt à une demande de battement. Un battement non acquitté compte comme une connexion morte.
- Il reprend la session après une coupure, un Reconnect (op 7) ou une Invalid Session reprenable (op 9). Un appui fait pendant la reconnexion est rejoué et jamais perdu. Une session qui ne peut pas être reprise attend une à cinq secondes et en démarre une nouvelle.
- Il ne s'identifie pas plus d'une fois toutes les cinq secondes. Quand Discord dit que les démarrages de session du jour sont épuisés, il attend la réinitialisation.
- Il se reconnecte avec un délai qui double d'une seconde à une minute.
- Il s'arrête pour de bon sur un jeton refusé ou des intents refusés, désactive le canal et l'affiche dans `/api/diagnostics`. Il ne se reconnecte jamais indéfiniment.

Discord donne trois secondes au bot pour répondre à un appui. HotLoop répond d'abord « reçu » (une mise à jour différée) puis fait le travail. Cette réponse empêche aussi deux réplicas HotLoop d'agir tous deux sur un même appui. Les deux le reçoivent, Discord prend la première réponse et refuse la seconde, et le réplica refusé s'arrête. Lancé comme assistant MCP (`--mcp-stdio`), HotLoop n'ouvre aucune connexion Gateway, et la vraie traite les appuis.

## Limites de débit et résumés : une rafale n'enterre pas l'alarme qui compte

Une baisse de tension ou un redémarrage d'automate déclenche quarante alarmes en une seconde. Un envoi par alarme fait bannir l'IP d'un webhook Discord et fait sauter la limite par IP de ntfy. Il enterre aussi l'unique alarme qui compte sous trente-neuf qui ne comptent pas. Chaque canal a donc un budget, un seau à jetons. Une rafale part d'un coup, puis un envoi de plus à chaque recharge.

| Canal | Rafale par défaut | Puis un toutes les |
|---|---|---|
| ntfy | 10 | 5 s (sous la limite propre de ntfy.sh de 60, puis un toutes les 5 s, par IP) |
| Gotify | 10 | 5 s |
| SMS | 5 | 30 s (un résumé remplace une rafale) |
| Webhook | 10 | 5 s |
| SMTP | 5 | 12 s |
| Webhook Discord | 5 | 2 s (Discord autorise à un webhook environ 5 requêtes toutes les 2 s, et à un canal 30 messages par minute) |
| Bot Discord | 5 | 2 s |

Changez-les par canal avec `HOTLOOP_NOTIFY_<CHANNEL>_BURST` et `HOTLOOP_NOTIFY_<CHANNEL>_REFILL` (`WEBHOOK`, `SMTP`, `NTFY`, `GOTIFY`, `DISCORD_WEBHOOK`, `DISCORD_BOT`).

Ce que le budget permet part tout seul, tout de suite. HotLoop retient le reste, et quand l'envoi suivant est dû, tout ce qui est retenu part en **un seul** résumé :

```
7 more alarms raised in the last 12 s:
- [High] Line 3 Stopped
- [Critical] Boiler Trip
...
```

Aucune alarme n'est perdue. Le résumé les nomme toutes, jusqu'à 25, et compte le reste (« ...et 13 de plus »). Il est aussi sévère que la pire alarme qu'il contient. L'événement d'audit qui lui correspond liste chaque identifiant d'alarme qu'il représentait. Il n'a pas de bouton Acquitter, car aucune alarme unique n'existe pour qu'il l'acquitte. Si une seule alarme a été retenue, elle part telle quelle, bouton compris. Une fois que des alarmes sont retenues, les nouvelles rejoignent le lot même quand le budget est revenu. Un résumé n'arrive jamais après une alarme déclenchée plus tard que tout ce qu'il contient. À l'arrêt, tout ce qui est encore retenu part d'un coup, au-delà du budget. Un envoi de trop vaut mieux que des alarmes dont personne n'entend parler.

Le budget est par canal, si bien qu'une rafale qui met le relais SMTP en file n'immobilise pas ntfy. Le seuil de chaque canal s'applique toujours. Une alarme Low ne finit jamais dans le résumé d'un canal réglé sur High et au-dessus.

## Les nouvelles tentatives se terminent en 30 secondes et signalent l'échec

Un envoi qui reçoit un 429, un 5xx ou aucune réponse (refusé, réinitialisé, expiré) est retenté. Il a jusqu'à trois tentatives, toutes dans les 30 secondes qui suivent la première. Le récepteur peut dire combien attendre (`Retry-After`, en secondes ou en date). HotLoop attend exactement ce temps. Sinon il attend une seconde, puis deux. HotLoop n'attend pas un récepteur qui demande plus que les 30 secondes restantes. Il signale l'échec aussitôt et dit pourquoi. Après 30 secondes, un appel qui n'est pas parti est signalé comme échoué dans le journal et la piste d'audit. C'est mieux que de réessayer en silence pendant des minutes alors que l'alarme reste là.

Tout autre 4xx (mauvais jeton, topic où l'utilisateur ne peut pas écrire, requête mal formée) n'est jamais retenté. Il donne la même réponse à chaque fois tant que personne ne corrige la configuration. Discord bannit aussi une IP qui continue d'envoyer des requêtes qu'il a déjà refusées.

`POST /api/notify/test` fait exactement une tentative par canal. Un test demande ce que le canal fait maintenant, et une nouvelle tentative ferait paraître sain un récepteur instable.

## Liens d'acquittement

Le bouton Acquitter d'une notification ntfy est une requête `POST /api/notify/ack/{token}` sur `HOTLOOP_PUBLIC_URL`. La personne qui appuie à 03:00 n'est connectée à rien, alors **le jeton est toute l'autorisation**. Cela marche parce que le jeton est infalsifiable, étroit, à usage unique et de courte durée, et HotLoop impose chacun de ces points :

- **Infalsifiable.** Le jeton est une revendication (quelle alarme, quand elle a été déclenchée, quel canal, quand le lien expire) plus un HMAC-SHA256 de celle-ci avec un secret serveur. Changez un octet, ou signez avec une autre clé, et il est refusé. Le secret est `HOTLOOP_NOTIFY_ACK_SECRET` si vous le définissez (32 caractères au moins ; `openssl rand -hex 32`). Sinon HotLoop génère 32 octets aléatoires la première fois qu'il en a besoin et les garde dans sa base (la table `settings`, clé `notify.ackSecret`). Les liens continuent de marcher après un redémarrage, et tous les réplicas sont d'accord. Il n'apparaît jamais sur l'écran des réglages ni dans aucune réponse d'API. Il est dans les sauvegardes de la base, comme tout le reste. Pour le garder hors de la base, définissez la variable depuis un Secret Kubernetes (`notify.ackSecret.existingSecret` dans le chart). Changer le secret invalide tous les liens déjà envoyés, ce qui est aussi la façon de tous les révoquer d'un coup.
- **Étroit.** La revendication nomme une alarme **et le moment où elle a été déclenchée**. Un bouton du déclenchement d'hier de la même alarme ne peut pas acquitter celui d'aujourd'hui, que personne n'a encore vu. Le moteur vérifie, sous le même verrou que l'acquittement, que le déclenchement courant de l'alarme est celui de la revendication (`alarm.Engine.AckOccurrence`). Le lien peut acquitter et rien d'autre. Il ne peut ni mettre en sommeil, ni effacer, ni écrire un tag, ni rien lire, si bien qu'un lien qui fuit ne peut faire que ce qu'aurait fait l'appui sur le bouton.
- **À usage unique.** Le premier usage d'un lien pour une occurrence est enregistré dans la base (`notify_ack_links`), et chaque usage suivant est refusé. Cela tient même quand l'alarme doit être acquittée de nouveau sans nouveau déclenchement. Cela arrive quand une alarme est mise en sommeil alors qu'elle est encore active, puis réveillée, et revient non acquittée. L'état de l'alarme ne suffit pas pour cela, alors c'est l'enregistrement qui décide.
- **De courte durée.** Il expire 12 heures après son envoi par défaut (`HOTLOOP_NOTIFY_ACK_TTL`, 168 h au plus). C'est assez long pour « je regarderai en arrivant » et assez court pour qu'une capture d'écran ne soit pas un identifiant permanent.

Un appui réussi est un acquittement ISA-18.2 ordinaire par le moteur d'alarmes. Il est audité exactement comme un acquittement depuis l'écran d'alarmes, avec un événement d'alarme et une entrée du journal système. L'acteur est `notify:ntfy` et la note dit « acknowledged from the ntfy notification ». ntfy ne dit pas quel téléphone a pressé le bouton. Quand plusieurs personnes partagent un topic, la piste d'audit nomme le téléphone et non la personne. Le bot Discord connaît l'utilisateur et enregistre la personne (voir « Discord appelle un canal et prend les appuis sur Acquitter et Mettre en sommeil »).

Chaque refus reçoit une réponse qui dit ce qui s'est passé. Il est aussi enregistré dans le journal système sous `notify:<channel>`, ou `notify:ack-link` pour un jeton trop abîmé pour dire quel canal l'a envoyé. Un bouton qui ne fait silencieusement rien ressemble à un bouton que personne n'a pressé, alors chaque refus dit pourquoi :

| Réponse | Pourquoi |
|---|---|
| 403 | Falsifié, altéré ou signé avec un autre secret |
| 410 | Authentique mais expiré |
| 409 | Déjà utilisé, ou l'alarme s'est redéclenchée depuis, ou il ne reste rien à acquitter |
| 404 | L'alarme n'existe plus, ou les liens d'acquittement sont désactivés |

Le jeton est un identifiant tant qu'il est valide. HotLoop ne le journalise jamais, ne le met jamais dans un événement d'audit et ne le renvoie jamais par une API. Il se trouve bien dans le message ntfy, par nécessité, si bien que quiconque peut lire votre topic ntfy peut presser le bouton. Verrouillez le topic.

Le point d'accès répond avec `Access-Control-Allow-Origin: *`. Le bouton marche ainsi aussi depuis l'application web ntfy, qui l'appuie depuis sa propre origine. Cela ne livre rien, car rien sur cette route ne lit de cookie ni de session.

## Escalade

Quand personne n'acquitte l'alarme en N minutes, la personne suivante la reçoit. Le premier appel part exactement comme toujours, vers chaque canal dont le seuil est atteint par l'alarme. L'escalade, c'est ce qui se passe ensuite, tant que l'alarme reste là sans acquittement. Un appel parti vers un téléphone que personne ne tenait est l'échec pour lequel elle existe. À 03:00, la personne d'astreinte dort, et l'alarme ne l'attend pas.

Vous la configurez dans **Paramètres, Escalade des alarmes**, ou par l'API (`GET` et `PUT /api/notify/escalation`). Elle est réservée à l'admin, car elle contient les topics ntfy des personnes et décide qui est réveillé. HotLoop lit les canaux dans l'environnement au démarrage. La politique est une donnée que vous modifiez, et elle prend effet quand vous l'enregistrez. Elle utilise les canaux que le déploiement a déjà configurés, soit les quatre canaux push plus le webhook et l'e-mail.

### La politique

| Champ | <span class="sr-only">Détails</span> |
|---|---|
| `enabled` | Désactivée jusqu'à ce que vous l'activiez. Une politique désactivée n'escalade rien |
| `minPriority` | L'alarme la moins grave qui escalade : `critical`, `high`, `medium` ou `low`. Par défaut `high`. Une alarme Moyenne qui traîne depuis une heure est un ordre de travail, pas un appel à 03:00 |
| `contacts` | Les personnes. Chacune a un `name`, et un `ntfyTopic`, des `emails`, ou les deux. Jusqu'à 50 |
| `steps` | Jusqu'à 10. Chacune a `afterMinutes` (de 1 à 1440) et qui prévenir : `contacts` par nom, `channels` par nom, ou les deux |
| `repeatEveryMinutes`, `repeatTimes` | Après la dernière étape, renvoyer à cette fréquence, autant de fois en plus (20 au plus). Les deux à zéro pour ne pas répéter |

Une **personne** reçoit une notification à elle. Son `ntfyTopic` est un topic du serveur ntfy sur lequel ce HotLoop publie déjà, avec le même identifiant. Son téléphone s'abonne à un topic qui n'est qu'à elle. Ses `emails` passent par le relais SMTP que HotLoop a déjà. Une personne avec un topic demande que ntfy soit configuré, et une personne avec une adresse demande que l'e-mail le soit. HotLoop refuse la politique et le dit quand l'un ou l'autre manque. Sur un serveur que tout le monde peut atteindre, un topic tient lieu de mot de passe, alors faites-le long et aléatoire. L'API montre les topics aux admins et à personne d'autre. Ils n'apparaissent jamais dans le journal, le journal système ou une erreur.

Un **canal** dans une étape est l'un de ceux du déploiement (`ntfy`, `gotify`, `smtp`, `webhook`, `discord-webhook`, `discord`). Il atteint quiconque s'y trouve. Exemples : le canal Discord partagé, une application Gotify qu'une équipe partage, ou un webhook vers quelque chose qui appelle. HotLoop refuse la politique quand une étape nomme un canal qu'il n'a pas configuré. La réponse liste ceux qu'il a.

### Quand chaque étape d'escalade part

Une étape est due `afterMinutes` après la précédente. La première étape est due `afterMinutes` après le déclenchement de l'alarme. C'est une somme à partir du déclenchement et non à partir de la fin du dernier envoi. Un relais lent ou un redémarrage n'allonge jamais le calendrier que vous avez écrit. Avec des étapes de 5 et 10 et une répétition de 15 minutes, deux fois :

```
 0 min  alarm raised: the first page, as always
 5 min  step 1
15 min  step 2
30 min  step 2 again (repeat 1)
45 min  step 2 again (repeat 2), and that is the last
```

### Ce qui arrête une escalade

La chaîne couvre une occurrence d'une alarme. Elle s'arrête, avec une ligne qui dit pourquoi, quand l'un de ces cas se produit :

- **Quelqu'un l'acquitte.** De n'importe où : l'écran d'alarmes, le bouton Acquitter sur ntfy ou Discord, l'API ou une automatisation. Tout finit dans le moteur d'alarmes, et avant chaque étape l'escaladeur demande au moteur si cette occurrence est encore non acquittée. Un hook qui arrive en retard ne peut pas appeler pour une alarme que quelqu'un a déjà prise.
- **Elle revient à la normale.** L'alarme reste dans la liste jusqu'à ce que quelqu'un l'acquitte, et personne n'est réveillé pour une chose qui s'est réglée seule. C'est notre choix, et vous changez le seuil ou les étapes pour en avoir un autre.
- **Elle est mise en sommeil.**
- **Elle se redéclenche.** C'est une nouvelle occurrence avec sa propre chaîne, comptée depuis son propre déclenchement, si bien que la chaîne d'hier n'appelle jamais pour l'alarme d'aujourd'hui.

Une alarme que quelqu'un prend avant que l'étape 1 soit due ne laisse aucune trace dans la piste d'escalade. Cela veut dire que le système fonctionne.

### À quoi ressemble une escalade sur le téléphone

Une escalade est la notification propre de l'alarme avec son titre changé et une ligne ajoutée :

```
NOT ACKNOWLEDGED 15 min: Boiler Trip
Nobody has acknowledged this alarm in 15 minutes (step 2 of 4). boiler/Pressure hi 90 (now 95)
```

Elle garde la priorité de l'alarme, si bien qu'une alarme Critical reste en priorité maximale sur Android. Sur ntfy et Discord, elle porte le même bouton Acquitter signé que le premier appel (voir « Liens d'acquittement »). La personne qu'elle réveille acquitte depuis l'endroit où on l'a prévenue. Gotify et l'e-mail n'ont pas de bouton. Un webhook reçoit le JSON habituel de HotLoop avec `event` réglé sur `escalated`.

Un canal partagé est cadencé comme les autres (voir « Limites de débit et résumés »). Une baisse de tension qui laisse quarante alarmes non acquittées escalade en un seul résumé, « 40 alarmes que personne n'a acquittées ». Elle ne devient jamais quarante appels et un bannissement. La notification propre à une personne est un envoi à part.

### La piste d'audit de chaque escalade

Chaque escalade est une ligne dans la piste propre de l'alarme, celle que lit le [journal](/fr/iot/logbook/). Elle y apparaît sans aucune configuration de plus, classée sous l'alarme avec l'acteur `escalation` :

```
alarm Boiler Trip escalated: boiler/Pressure hi 90 (now 95) (note: step 1 of 2: nobody acknowledged it in 5 min; notified Ana (email), Ana (ntfy))
alarm Boiler Trip escalation-ended: boiler/Pressure hi 90 (now 95) (note: escalation stopped after 1 sent: acknowledged by notify:ntfy)
```

`GET /api/alarms/events` et le type `alarm` du journal portent les mêmes lignes sous les types `escalated` et `escalation-ended`. Une étape qui n'a atteint personne le dit en capitales (`NOBODY WAS REACHED`) avec chaque échec derrière. La chaîne continue quand même à l'étape suivante. Un seul relais mort n'arrête jamais l'appel qui part par une autre voie. L'enregistrement de la politique figure dans le journal système sans les topics.

### L'escalade survit à un redémarrage

Les chaînes vivent en mémoire, et un redémarrage à 03:00 au milieu de l'une d'elles ne doit pas la perdre. Au démarrage, HotLoop regarde chaque alarme encore non acquittée. Il lit combien d'étapes les lignes d'audit disent être parties pour cette occurrence. Il reprend à partir de là, si bien qu'il n'envoie jamais l'étape 1 une seconde fois et ne saute jamais l'étape 2. Une étape devenue due pendant que HotLoop était arrêté part dans les premières secondes après son retour. Une étape en cours quand le processus a été tué peut partir deux fois. C'est le bon sens dans lequel se tromper pour une alarme.

Une politique enregistrée s'applique aux alarmes déclenchées après l'enregistrement. Un redémarrage reprend toute alarme encore non acquittée, quelle que soit l'heure de son déclenchement.

La Gateway exécute l'escalade. Un assistant `--mcp-stdio` ne le fait pas, si bien que deux processus n'escaladent jamais une même alarme.

## L'e-mail par SMTP passe en TLS tout seul

Le canal passe en TLS par STARTTLS automatiquement dès que le relais annonce l'extension, quels que soient les réglages ci-dessous. La bibliothèque de messagerie de Go refuse d'envoyer un nom d'utilisateur et un mot de passe sur une connexion qui n'est pas déjà en TLS. Elle refuse aussi un serveur qui s'appelle littéralement `localhost`. Pratiquement tous les vrais fournisseurs qui exigent une authentification exigent STARTTLS sur le port 587 ou du TLS implicite sur le 465 (voir plus bas). Cela comprend Gmail, SendGrid, Mailgun et le relais d'un fournisseur d'accès. Un relais sans authentification sur un réseau isolé peut se passer de STARTTLS, et ce canal ne l'exige pas là.

`HOTLOOP_NOTIFY_SMTP_TLS` n'active pas la montée en TLS. Il transforme l'*absence* de montée en échec dur. Avec lui défini et sans STARTTLS annoncé, `Send` refuse avant de tenter `AUTH`. HotLoop ne s'authentifie jamais en clair auprès d'un relais qui se trouve répondre sous le nom `localhost`. `HOTLOOP_NOTIFY_SMTP_TLS_SKIP_VERIFY` saute la vérification du certificat lors de la montée, pour un relais qui présente un certificat auto-signé. `HOTLOOP_EDGE_PUBLISH_TLS_SKIP_VERIFY` et `HOTLOOP_FLEET_TLS_SKIP_VERIFY` font de même pour leurs propres connexions MQTT.

### TLS implicite, port 465

Un relais sur le port 465 attend du TLS dès le premier octet (RFC 8314), sans salutation en clair ni montée. HotLoop ne faisait autrefois que la montée. Sur le 465, il parlait en clair à un relais qui attendait une poignée de main TLS, et l'envoi mourait. Désormais **le port 465 est en TLS implicite** et tous les autres ports sont en STARTTLS comme avant, sans rien à régler :

```
HOTLOOP_NOTIFY_SMTP_PORT=465
```

Un relais qui fait du TLS implicite sur un port à lui, ou qui parle STARTTLS sur le 465, prend `HOTLOOP_NOTIFY_SMTP_IMPLICIT_TLS`. Réglez `true` ou `false` et il l'emporte sur le port. Dans le chart Helm, réglez-le sous `extraEnv`. Tout le reste est identique des deux côtés. Le nom d'utilisateur et le mot de passe passent par la connexion chiffrée. `HOTLOOP_NOTIFY_SMTP_TLS` y est satisfait, donc il n'y a rien à exiger. `HOTLOOP_NOTIFY_SMTP_TLS_SKIP_VERIFY` saute la vérification du certificat lors de sa poignée de main, et le certificat du relais est vérifié sauf si vous le désactivez. Les rapports planifiés utilisent les mêmes réglages de relais et la même règle.

Si la poignée de main échoue, l'erreur le dit et nomme `HOTLOOP_NOTIFY_SMTP_IMPLICIT_TLS=false`. Un relais qui démarre en clair a besoin de ce réglage.

Prouvé contre une vraie bibliothèque de serveur SMTP avec un écouteur TLS seul. Prouvé aussi contre Mailpit lancé avec `--smtp-require-tls`, la version de labo épinglée v1.31.2. Non vérifié contre le point d'accès 465 d'un fournisseur commercial.

## L'e-mail d'alarme et les rapports planifiés partagent un seul chemin SMTP

Depuis la 4.14.0, le canal d'alarme envoie par une seule fonction de messagerie partagée. Elle envoie un message, avec des pièces jointes facultatives, à une liste de destinataires. Les rapports planifiés (voir [Rapports planifiés](/fr/gateway/reports/)) envoient leurs fichiers CSV et HTML par la même fonction. Ils utilisent les mêmes réglages de relais (`HOTLOOP_NOTIFY_SMTP_HOST`, `_PORT`, `_USERNAME`, `_PASSWORD`, `_FROM`, `_TLS`, `_TLS_SKIP_VERIFY`). Un seul endroit se connecte, monte en STARTTLS, s'authentifie et décide de ce qu'un en-tête peut contenir. Seul le relais est partagé. `HOTLOOP_NOTIFY_ENABLED`, `HOTLOOP_NOTIFY_SMTP_ENABLED` et `HOTLOOP_NOTIFY_SMTP_TO` concernent les alarmes, et un relais configuré pour les rapports n'active pas le canal d'alarme.

Deux comportements de l'e-mail d'alarme ont changé, tous deux vers plus de sûreté. HotLoop valide l'expéditeur et chaque destinataire comme adresses simples avant de se connecter à quoi que ce soit. Une adresse mal formée échouait autrefois au niveau du relais. Un sujet contenant des caractères non ASCII part comme un mot encodé RFC 2047 et non plus en UTF-8 brut. Un nom d'alarme contenant un caractère de contrôle est aplati en espaces et n'est jamais refusé. Un appel doit partir quel que soit le nom de l'alarme.

## Les seuils de priorité laissent chaque canal surveiller un ensemble d'alarmes différent

Chaque canal a son propre `MinPriority`. C'est la priorité la moins sévère pour laquelle le canal se déclenche encore. La priorité d'alarme va de 1 (Critical, la plus sévère) à 4 (Low), si bien que « High et au-dessus » s'écrit `MinPriority = 2`. Une alarme atteint le seuil d'un canal quand son propre numéro de priorité est inférieur ou égal au seuil. Un webhook réglé sur Critical seul et un relais SMTP réglé sur Medium et au-dessus surveillent le même moteur d'alarmes. Ils se déclenchent sur des ensembles d'alarmes différents, et rien ne les force à s'accorder.

## Ce que l'appel d'alarme vous laisse

**Les canaux enregistrés dans Paramètres s'appliquent aussitôt.** Un admin qui enregistre une destination sous Paramètres reconstruit les canaux d'alarme sur place. L'alarme suivante utilise la nouvelle cible sans redémarrage. `HOTLOOP_NOTIFY_*` alimente ces canaux au démarrage, et ce qui est enregistré dans Paramètres l'emporte. Changer une variable d'environnement demande toujours un redémarrage. Activer les notifications après un démarrage avec `HOTLOOP_NOTIFY_ENABLED` à false demande aussi un redémarrage. HotLoop ne construit le répartiteur que si les notifications étaient actives au démarrage. La destination de l'éditeur edge s'applique au redémarrage, car elle possède un fichier de file d'attente et un nœud Sparkplug. La politique d'escalade est une donnée que vous modifiez, et elle prend effet quand vous l'enregistrez (voir « Escalade »).

**Pas de table dédiée.** HotLoop écrit chaque tentative de notification, réussie ou non, comme un événement d'audit. C'est le même mécanisme par lequel passent déjà chaque alarme et chaque action de flotte. Une fonction de cette taille n'a pas besoin d'une table `notifications` à elle. Le journal système répond déjà à « une notification a-t-elle été envoyée, et a-t-elle marché ».

**Pas de file durable.** Les nouvelles tentatives sont bornées (trois tentatives, 30 secondes, voir « Nouvelles tentatives ») et les alarmes retenues vivent en mémoire jusqu'à l'envoi de leur résumé. Un appel qui échoue encore est journalisé et audité, et le répartiteur passe à la suite. Une alarme que personne n'a acquittée reste visible sur l'écran des alarmes et dans l'historique des événements d'alarme, qu'un appel soit arrivé ou non. La notification est un confort posé sur le système d'alarmes et n'en est jamais le remplacement.

## Configuration

| Variable | Par défaut | <span class="sr-only">Détails</span> |
|---|---|---|
| `HOTLOOP_NOTIFY_ENABLED` | `false` | La fonction est désactivée tant que ceci n'est pas défini |
| `HOTLOOP_NOTIFY_WEBHOOK_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_WEBHOOK_URL` | n/a | Obligatoire quand le canal webhook est activé. Doit être `http://` ou `https://` |
| `HOTLOOP_NOTIFY_WEBHOOK_MIN_PRIORITY` | `high` | `critical`, `high`, `medium`, `low`, ou `1`-`4` |
| `HOTLOOP_NOTIFY_SMTP_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_SMTP_HOST` | n/a | Obligatoire quand le canal SMTP est activé |
| `HOTLOOP_NOTIFY_SMTP_PORT` | `25` | |
| `HOTLOOP_NOTIFY_SMTP_USERNAME` / `_PASSWORD` | n/a | Facultatif. Omettez les deux pour un relais anonyme |
| `HOTLOOP_NOTIFY_SMTP_FROM` | n/a | Obligatoire quand le canal SMTP est activé |
| `HOTLOOP_NOTIFY_SMTP_TO` | n/a | Obligatoire quand le canal SMTP est activé. Adresses séparées par des virgules |
| `HOTLOOP_NOTIFY_SMTP_TLS` | `false` | Exiger que le relais offre STARTTLS ; voir «L'e-mail par SMTP passe en TLS tout seul» plus haut, STARTTLS est utilisé automatiquement dès qu'il est offert, quel que soit ce réglage |
| `HOTLOOP_NOTIFY_SMTP_TLS_SKIP_VERIFY` | `false` | Saute la vérification du certificat lors de la montée en STARTTLS, ou lors de la négociation du TLS implicite. Choix propre à chaque déploiement ; ne l'activez jamais par défaut |
| `HOTLOOP_NOTIFY_SMTP_IMPLICIT_TLS` | `true` sur le port 465, sinon `false` | TLS dès le premier octet au lieu de STARTTLS ; voir « TLS implicite, port 465 ». Définissez-le pour passer outre le port |
| `HOTLOOP_NOTIFY_SMTP_MIN_PRIORITY` | `high` | Mêmes valeurs que celles du webhook |
| `HOTLOOP_NOTIFY_SMS_ENABLED` | `true` | Le canal reste inactif tant qu'il n'a ni URL, ni jeton, ni numéro |
| `HOTLOOP_NOTIFY_SMS_URL` | aucun | Obligatoire. Le point de terminaison texto du système téléphonique, `http://` ou `https://` |
| `HOTLOOP_NOTIFY_SMS_TOKEN` | aucun | Obligatoire. Le jeton porteur que le système téléphonique a émis pour ce déploiement |
| `HOTLOOP_NOTIFY_SMS_TO` | aucun | Obligatoire. Numéros de téléphone séparés par des virgules |
| `HOTLOOP_NOTIFY_SMS_MIN_PRIORITY` | `high` | Les mêmes valeurs que celles du webhook |
| `HOTLOOP_NOTIFY_NTFY_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_NTFY_URL` | none | Obligatoire. Le serveur seul, `https://ntfy.example.com`, sans chemin |
| `HOTLOOP_NOTIFY_NTFY_TOPIC` | none | Obligatoire. De 1 à 64 lettres, chiffres, `-` et `_`. Sur un serveur public, c'est le mot de passe |
| `HOTLOOP_NOTIFY_NTFY_TOKEN` | none | Un jeton d'accès ntfy (`tk_...`), envoyé comme jeton bearer |
| `HOTLOOP_NOTIFY_NTFY_USERNAME` / `_PASSWORD` | none | Authentification basique à la place d'un jeton. Pas les deux |
| `HOTLOOP_NOTIFY_NTFY_ACK` | `true` | Met un bouton Acquitter sur chaque alarme (demande `HOTLOOP_PUBLIC_URL`) |
| `HOTLOOP_NOTIFY_NTFY_MIN_PRIORITY` | `high` | Mêmes valeurs que celles du webhook |
| `HOTLOOP_NOTIFY_GOTIFY_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_GOTIFY_URL` | none | Obligatoire. `https://gotify.example.com` |
| `HOTLOOP_NOTIFY_GOTIFY_TOKEN` | none | Obligatoire. Le jeton d'application que Gotify vous a donné pour HotLoop |
| `HOTLOOP_NOTIFY_GOTIFY_MIN_PRIORITY` | `high` | Mêmes valeurs que celles du webhook |
| `HOTLOOP_NOTIFY_DISCORD_WEBHOOK_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_DISCORD_WEBHOOK_URL` | none | Obligatoire. L'URL que donne Copier l'URL du webhook de Discord. Elle tout entière est le mot de passe |
| `HOTLOOP_NOTIFY_DISCORD_WEBHOOK_CRITICAL_ROLE` | none | Un identifiant de rôle à mentionner sur les alarmes critiques |
| `HOTLOOP_NOTIFY_DISCORD_WEBHOOK_MIN_PRIORITY` | `high` | Mêmes valeurs que celles du webhook |
| `HOTLOOP_NOTIFY_DISCORD_BOT_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_DISCORD_BOT_TOKEN` | none | Obligatoire. Le jeton du bot, seul, sans `Bot ` devant |
| `HOTLOOP_NOTIFY_DISCORD_BOT_CHANNEL` | none | Obligatoire. L'identifiant du canal où publier |
| `HOTLOOP_NOTIFY_DISCORD_BOT_ACK_ROLES` | none | Identifiants de rôle séparés par des virgules dont les membres peuvent presser Acquitter. **Vide veut dire personne** |
| `HOTLOOP_NOTIFY_DISCORD_BOT_SHELVE_ROLES` | none | Pareil pour Mettre en attente. **Vide veut dire personne** |
| `HOTLOOP_NOTIFY_DISCORD_BOT_USERS` | none | `discordUserId=hotloopUser`, séparés par des virgules : ceux dont les actions sont enregistrées sous leur nom HotLoop |
| `HOTLOOP_NOTIFY_DISCORD_BOT_SHELVE` | `1h` | La durée de la mise en attente. `24h` au plus |
| `HOTLOOP_NOTIFY_DISCORD_BOT_CRITICAL_ROLE` | none | Un identifiant de rôle à mentionner sur les alarmes critiques |
| `HOTLOOP_NOTIFY_DISCORD_BOT_MIN_PRIORITY` | `high` | Mêmes valeurs que celles du webhook |
| `HOTLOOP_NOTIFY_DISCORD_API_URL` | `https://discord.com/api/v10` | Seulement pour faire passer les requêtes du bot par un proxy |
| `HOTLOOP_NOTIFY_<CHANNEL>_BURST` / `_REFILL` | selon le canal | La limite de débit ; voir « Limites de débit et résumés ». `<CHANNEL>` est `WEBHOOK`, `SMTP`, `NTFY`, `GOTIFY`, `DISCORD_WEBHOOK` ou `DISCORD_BOT` |
| `HOTLOOP_PUBLIC_URL` | none | L'adresse par laquelle un téléphone joint HotLoop, chemin de base compris. Nécessaire pour toucher pour ouvrir et pour le bouton Acquitter |
| `HOTLOOP_NOTIFY_ACK_SECRET` | généré | Signe les liens d'acquittement. Au moins 32 caractères. Non défini : généré une fois et gardé dans la base de données |
| `HOTLOOP_NOTIFY_ACK_TTL` | `12h` | Combien de temps un lien d'acquittement fonctionne. `168h` au plus |

Dans le chart Helm, ils se trouvent sous `notify.ntfy`, `notify.gotify`, `notify.discordWebhook`, `notify.discordBot`, `notify.ackSecret`, `notify.ackTtl` et le `publicUrl` de premier niveau. Les jetons, les mots de passe et l'URL du webhook Discord vont dans un Secret que le chart gère, ou vous nommez le vôtre avec `existingSecret`.

## API

| Route | Permission | <span class="sr-only">Détails</span> |
|---|---|---|
| `POST /api/notify/test` | `notify.test` | Envoie tout de suite une notification de test synthétique par chaque canal configuré |
| `POST /api/notify/ack/{token}` | aucune ; le jeton est l'autorisation | Acquitte l'occurrence d'alarme pour laquelle le jeton a été émis. Voir « Liens d'acquittement » |
| `GET /api/notify/escalation` | `notify.escalation` | La politique d'escalade, les canaux qu'une étape peut nommer et les chaînes ouvertes en ce moment. Voir « Escalade » |
| `PUT /api/notify/escalation` | `notify.escalation` | Remplace toute la politique. Refusée avec la raison si une étape ne nomme personne ou nomme un canal non configuré |
| `GET /api/diagnostics` | `status.read` | Sous `notify.channels`, l'état de chaque canal : si Discord l'a refusé (et pourquoi, et depuis quand), et la connexion Gateway du bot Discord |

`notify.escalation` est réservé à l'admin de la même façon, et lire la politique l'exige aussi, car la politique contient les topics ntfy des personnes.

`notify.test` est réservé à l'admin. Le joker que le rôle admin porte déjà l'accorde, et il est volontairement absent de la liste de permissions du rôle opérateur. Envoyer un vrai message externe dépense le quota qu'un fournisseur d'appel ou un relais SMTP autorise. Cela le range plus près de `fleet.restart` et de `fleet.config` que d'une lecture. Ces deux-là sont aussi réservés à l'admin, et tous deux agissent sur le monde extérieur dès maintenant.

La réponse rapporte le résultat propre à chaque canal et non un simple succès ou échec de la requête :

```json
{
  "results": [
    {"channel": "webhook", "success": true},
    {"channel": "smtp", "success": false, "error": "dial smtp server mail.example.com:587: i/o timeout"}
  ]
}
```

## Ce contre quoi il a tourné

HotLoop a été exécuté contre de vrais équipements et de vrais serveurs, et sur machine nue le 2026-11-17.
