---
title: "Import Perspective"
description: "Donnez à HotLoop un projet Ignition Perspective. Chaque vue devient un écran Glass avec mise en page, liaisons, boutons, faceplates et contrôles de rôle."
---

Vos opérateurs conduisent déjà la ligne depuis un projet Ignition Perspective. Donnez le projet à HotLoop et chaque vue arrive comme un écran Glass qui garde sa mise en page, ses composants, ses couleurs et textes qui suivent l'usine, ses boutons qui écrivent, ses faceplates et ses fenêtres contextuelles, sa navigation entre pages et ses contrôles de rôle. La ligne tourne depuis HotLoop Edge, Gateway ou IoT, et les anciens écrans sont les données du client, importées et jamais une partie du produit.

## L'utiliser

Prenez une sauvegarde de la passerelle (le `.gwbk` qu'écrit Ignition) ou exportez le projet depuis le Designer (un `.zip`). L'import est un appel d'API et un outil MCP, pas un écran, parce qu'il crée des dizaines d'écrans à la fois.

```sh
curl -X POST -H "Authorization: Bearer $TOKEN" --data-binary @gateway.gwbk \
  'https://gateway/api/dashboards/import/perspective?provider=edge:plc-1&dryRun=true'
```

`provider` indique quel appareil HotLoop correspond à chaque fournisseur de tags Ignition (`[edge]Motor1/Sts_Run` est le tag `Motor1/Sts_Run` de l'appareil `plc-1`). Lancez-le d'abord avec `dryRun=true`. Le rapport dit tout et ne sauvegarde rien. Lancez-le ensuite sans. Il vérifie chaque écran et chaque tag avant d'enregistrer le premier, et un import qui a le moindre problème n'enregistre rien. La route est [`POST /api/dashboards/import/perspective`](/fr/iot/api/), et un agent dispose de `perspective_import` ([Accès des agents](/fr/iot/mcp/)), qui est un essai à blanc sauf indication contraire.

Ce dont l'import a besoin de l'installation : les tags que les écrans lisent et écrivent, importés d'abord sur l'appareil (les tags du projet arrivent avec l'import de tags de l'appareil), et un appareil pour chaque fournisseur. Un tag absent est listé, chacun, dans le rapport.

## Ce qui passe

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

Un faceplate qui sert tous les moteurs d'une ligne est un seul panneau ouvert avec les paramètres de chaque moteur, comme avant.

## Le rapport

Rien n'est abandonné en silence. Le rapport liste, avec la vue et l'élément :

* chaque composant sans équivalent (un `ia.display.gauge`, par exemple),
* chaque propriété et style qu'un panneau ne définit pas,
* chaque gestionnaire qui appelle quelque chose que Glass n'exécute pas (`system.net.httpGet`, `system.db.runQuery`, `system.perspective.login`), par son nom,
* chaque liaison ou transformation qui ne se lit pas,
* chaque image qui a été réduite pour tenir,
* chaque fournisseur de tags sans appareil, et chaque tag qui n'est pas là.

Il dit aussi ce qui est passé : éléments par type, liaisons, gestionnaires, niveaux de sécurité que le projet vérifie et en combien d'endroits chacun est vérifié, et quels tags les écrans écrivent.

## Les tags que les boutons écrivent

Les tags Ignition sont en lecture et écriture sauf mention contraire. HotLoop importe les tags d'un appareil en lecture seule, parce que quelques milliers de points ne doivent pas être autorisés d'un coup. L'import trouve les tags que les écrans écrivent, en exécutant chaque gestionnaire avec les paramètres que lui donne celui qui l'ouvre (un faceplate de moteur construit `devicePath/OCmd_Start` à partir du chemin avec lequel il a été ouvert, donc aucun gestionnaire ne le nomme directement), et marque exactement ces tags comme inscriptibles. La réponse les liste comme `armed`. Un point d'un appareil découvert que personne n'a accepté n'est pas autorisé ; acceptez d'abord l'appareil. Un tag qu'Ignition marque Read_Only reste en lecture seule.

Chaque écriture rencontre toujours la porte d'écriture, la plage du tag, le rôle et la piste d'audit. Un bouton n'est pas un moyen de les contourner.

## Niveaux de sécurité

Le `isAuthorized` d'Ignition vérifie les niveaux de sécurité d'une personne. HotLoop a la même chose ([Authentification et utilisateurs](/fr/iot/authentication/)) : des niveaux nommés qu'une personne détient, un chemin comme `Authenticated/Roles/Maintenance`, et une personne qui détient un niveau satisfait aussi les niveaux au-dessus sur son chemin.

L'import lit ce que demande la garde de chaque gestionnaire. Un tag qu'un gestionnaire n'écrit que pour une personne autorisée reçoit ces niveaux comme `writeLevels`, et le serveur refuse ensuite une écriture dessus de la part de quiconque n'en détient aucun, quel que soit l'écran ou le client d'où vient l'écriture. Un technicien de maintenance obtient exactement les écritures de maintenance, un opérateur obtient les écritures devant lesquelles aucune garde ne se tenait, et un administrateur détient tous les niveaux. Le rapport les liste comme `levelled`. Donnez à une personne ses niveaux dans Paramètres, Utilisateurs, ou par `securityLevels` via l'API ; les noms sont ceux que le projet utilise déjà.

## Ce que l'import laisse de côté

* Utilisateurs et rôles de la passerelle : le rapport compte les niveaux en usage, et les personnes sont créées dans HotLoop et Vord.
* Scripts de la passerelle (la bibliothèque du projet) : un gestionnaire qui en appelle un est listé.
* Fenêtres Vision et tags client.
* Pipelines d'alarmes et profils de notification : HotLoop a sa propre gestion des alarmes et des notifications, réglée sur leurs écrans.
* Historique des tags : l'historien de HotLoop démarre le jour où il tourne.

## Limites

Une sauvegarde de passerelle jusqu'à 64 Mo. Un écran qui contient un panneau fait au plus 4 Mio avec ses images dedans ; une image au plus 2 Mio, réduite pour tenir quand elle est plus grande. Un panneau a jusqu'à 6 000 éléments, imbriqués sur 12 niveaux au plus. Un gestionnaire exécute au plus 200 000 pas.
