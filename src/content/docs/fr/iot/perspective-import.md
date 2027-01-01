---
title: "Import Perspective"
description: "Donnez à HotLoop un projet Ignition Perspective. Chaque vue devient un écran Glass avec mise en page, liaisons, boutons, faceplates et contrôles de rôle."
---

:::note[Couvre aussi ce qui arrive]
Cette page couvre aussi quelques éléments plus récents que HotLoop core 4.33.1, la dernière version. Certaines parties peuvent ne pas figurer dans ce que vous avez installé. Les [notes de version](/fr/releases/) disent ce qui a changé.
:::

Vos opérateurs conduisent déjà la ligne depuis un projet Ignition Perspective, et personne ne veut reconstruire chaque vue à la main. Remettez le projet à HotLoop et chaque vue arrive sous forme d'écran Glass. Chacun garde sa mise en page et ses composants, et ses couleurs et ses textes suivent toujours l'usine. Ses boutons écrivent, et ses faces avant, fenêtres contextuelles, navigation entre pages et contrôles de rôle restent tous. La ligne tourne depuis HotLoop Edge, Gateway ou IoT. Les anciens écrans sont des données du client, importées et jamais une partie du produit.

## Remettez le projet à HotLoop : un essai à blanc d'abord, puis l'import

Prenez une sauvegarde de la passerelle (le `.gwbk` qu'écrit Ignition) ou exportez le projet depuis le Designer (un `.zip`). L'import est un appel d'API et un outil MCP, pas un écran. Il crée des dizaines d'écrans à la fois.

```sh
curl -X POST -H "Authorization: Bearer $TOKEN" --data-binary @gateway.gwbk \
  'https://gateway/api/dashboards/import/perspective?provider=edge:plc-1&dryRun=true'
```

`provider` dit quel appareil HotLoop correspond à chaque fournisseur de tags Ignition. Par exemple, `[edge]Motor1/Sts_Run` est le tag `Motor1/Sts_Run` de l'appareil `plc-1`. Lancez-le d'abord avec `dryRun=true`, parce que le rapport dit tout et n'enregistre rien. Lancez-le ensuite sans. Il vérifie chaque écran et chaque tag avant d'enregistrer le premier : un import qui a un problème n'enregistre donc rien. La route est [`POST /api/dashboards/import/perspective`](/fr/iot/api/), et un agent dispose de `perspective_import` ([Accès des agents](/fr/iot/mcp/)), qui est un essai à blanc sauf indication contraire.

L'import exige deux choses de l'installation. La première, ce sont les tags que les écrans lisent et écrivent, importés d'abord sur l'appareil : ceux du projet arrivent avec l'import de tags de l'appareil. La seconde, c'est un appareil pour chaque fournisseur. Chaque tag absent figure dans le rapport.

## Vues, liaisons, gestionnaires et fenêtres contextuelles passent telles qu'elles étaient

| Perspective | Dans HotLoop |
|---|---|
| Une vue | Un écran Glass avec une carte **panneau** ([HotLoop Glass](/fr/iot/dashboards/)) |
| Une page et son adresse | La `route` du panneau ; la navigation trouve la page par elle |
| Docks haut et bas partagés (en-tête, barre de navigation) | `docks`, dessinés sur chaque page |
| Conteneurs à coordonnées, en pourcentage et fixes | Des boîtes qui placent leurs enfants par fraction ou par pixel |
| Libellés, boutons, interrupteurs, champs de texte, saisie numérique, images, barres de progression | Les mêmes éléments, stylés comme ils l'étaient |
| État des alarmes et tableaux de journal | La liste d'alarmes en direct et l'historique des alarmes |
| Une vue intégrée | Un panneau dessiné dans le panneau, avec ses paramètres |
| Liaisons d'expression et de propriété | Le langage d'expressions que le panneau évalue en direct : `tag()`, `if()`, `isGood()`, `getBit()`, `numberFormat()`, `isAuthorized()` et le reste |
| Transformations de script sur une liaison | Le même script, exécuté sur la valeur liée |
| Gestionnaires d'événements (appui, relâchement, changement, démarrage) | Le même Python, exécuté dans le navigateur |
| `system.tag.readBlocking`, `writeBlocking`, `writeAsync` | Lectures et écritures du tag par `POST /api/write`, avec le nom de la personne |
| `system.perspective.openPopup`, `closePopup`, `navigate` | Un faceplate s'ouvre avec ses paramètres, se ferme, et la page change |
| `system.perspective.isAuthorized` | Un contrôle des niveaux de sécurité que détient la personne |
| `system.alarm.queryStatus`, `system.date.*`, `time.sleep`, `invokeAsynchronous` | Pareil |
| Une image dans le dossier d'images de la passerelle | Dans le panneau (une image trop grande pour un écran est réduite, et le rapport le dit) |

Un faceplate qui sert tous les moteurs d'une ligne est un seul panneau. Il s'ouvre avec les paramètres de chaque moteur, comme avant.

## Le rapport nomme chaque vue et chaque élément qui n'est pas passé

Rien n'est abandonné en silence. Le rapport liste, avec la vue et l'élément :

* chaque composant sans équivalent (un `ia.display.gauge`, par exemple),
* chaque propriété et style qu'un panneau ne définit pas,
* chaque gestionnaire qui appelle quelque chose que Glass n'exécute pas (`system.net.httpGet`, `system.db.runQuery`, `system.perspective.login`), par son nom,
* chaque liaison ou transformation qui ne se lit pas,
* chaque image qui a été réduite pour tenir,
* chaque fournisseur de tags sans appareil, et chaque tag qui n'est pas là.

Il dit aussi ce qui est passé : vous voyez les éléments par type, les liaisons, les gestionnaires et les tags que les écrans écrivent. Il liste les niveaux de sécurité que vérifie le projet et combien d'endroits vérifient chacun.

## L'import arme exactement les tags que vos boutons écrivent

Les tags Ignition sont en lecture et écriture sauf indication contraire. HotLoop importe les tags d'un appareil en lecture seule et n'arme jamais quelques milliers de points d'un coup. L'import trouve les tags que les écrans écrivent en exécutant chaque gestionnaire avec les paramètres que lui donne son ouvreur : une face avant de moteur qui construit `devicePath/OCmd_Start` à partir du chemin avec lequel elle a été ouverte est donc trouvée, bien qu'aucun gestionnaire ne nomme le tag en toutes lettres. Il marque exactement ces tags comme inscriptibles, et la réponse les liste sous `armed`. Un point d'un appareil découvert que personne n'a accepté n'est pas armé : acceptez donc l'appareil d'abord. Un tag qu'Ignition marque Read_Only reste en lecture seule.

Chaque écriture rencontre toujours la porte d'écriture, la plage du tag, le rôle et la piste d'audit. Un bouton n'est jamais un moyen de les contourner.

## Niveaux de sécurité

L'`isAuthorized` d'Ignition vérifie les niveaux de sécurité d'une personne. HotLoop a les mêmes ([Authentification et utilisateurs](/fr/iot/authentication/)) : les niveaux sont nommés, une personne les détient, et un niveau est un chemin comme `Authenticated/Roles/Maintenance`. Une personne qui détient un niveau satisfait aussi les niveaux au-dessus sur son chemin.

L'import lit ce que demande la garde de chaque gestionnaire. Un tag qu'un gestionnaire n'écrit que pour une personne autorisée reçoit ces niveaux comme `writeLevels`. Le serveur refuse alors une écriture de quiconque n'en détient aucun, quels que soient l'écran ou le client qui l'a envoyée. Un technicien de maintenance obtient exactement les écritures de maintenance, un opérateur obtient les écritures devant lesquelles aucune garde ne se tenait, et un admin détient tous les niveaux. Le rapport les liste sous `levelled`. Donnez à une personne ses niveaux dans Réglages, Utilisateurs, ou par `securityLevels` dans l'API. Les noms sont ceux que le projet utilise déjà.

## Ce que l'import laisse de côté

* Utilisateurs et rôles de la passerelle : le rapport compte les niveaux en usage. Les personnes sont créées dans HotLoop et Vord.
* Scripts de la passerelle (la bibliothèque du projet) : un gestionnaire qui en appelle un est listé.
* Fenêtres Vision et tags client.
* Les pipelines d'alarmes et les profils de notification : HotLoop a sa propre gestion des alarmes et ses propres notifications, réglées sur leurs écrans.
* Historique des tags : reprenez-le avec [l'import d'historique](/fr/iot/api/), depuis l'historien SQL d'Ignition ou un export de celui-ci.

## Limites : la taille d'une sauvegarde, d'un écran et d'un panneau

Une sauvegarde de gateway peut peser jusqu'à 64 Mo. Un écran qui contient un panneau fait au plus 4 MiB avec ses images dedans. Une image fait au plus 2 MiB, réduite pour tenir quand elle est plus grande. Un panneau a jusqu'à 6 000 éléments, imbriqués sur 12 niveaux au plus. Un gestionnaire exécute au plus 200 000 étapes.
