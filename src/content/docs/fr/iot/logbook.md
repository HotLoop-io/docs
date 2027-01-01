---
title: "Journal d'activité"
description: "Changements d'état, écritures, alarmes, exécutions de règles et changements de configuration sur une chronologie, pour l'usine, une zone ou une entité."
---

Quand quelque chose tourne mal, la première question est « que s'est-il passé juste avant ? ». La réponse se trouvait autrefois à cinq endroits :

* L'audit des écritures.
* L'historique des alarmes.
* Les exécutions d'automatisation.
* Le journal système.
* La mémoire de personne sur ce qu'ont fait les équipements.

Le journal réunit ces cinq sources dans une seule liste : vous lisez une seule chronologie de l'usine, la plus récente d'abord :

* La pompe s'est mise en marche.
* Quelqu'un a écrit 180 dans la consigne de la zone 1.
* L'alarme de température haute a été levée puis acquittée.
* L'automatisation de refroidissement s'est exécutée.
* Un appareil a été reconfiguré.

Lisez-le pour toute l'usine, pour un endroit de l'arbre de l'usine avec tout ce qu'il contient, ou pour une seule entité. Vous l'obtenez de quatre façons :

* L'onglet Journal.
* Une section du tiroir de chaque entité.
* `GET /api/logbook` (voir [L'API HTTP](/fr/iot/api/#journal-de-bord)).
* L'outil MCP `get_logbook` (voir [Accès des agents](/fr/iot/mcp/)).

## Une seule liste remplace les cinq endroits que vous deviez consulter

| Genre | Provenance | Ce que dit une ligne |
|---|---|---|
| `state` | `entity_state_log` | l'état d'une entité a changé : `changed to on (was off)` |
| `write` | `write_audit` | une écriture sur un tag, réussie, refusée ou échouée, par qui et par quelle porte |
| `alarm` | `alarm_events` | une alarme déclenchée, acquittée, effacée, mise en attente, avec la note donnée |
| `automation` | `automation_runs` | une règle s'est exécutée, comment elle s'est terminée, ce qui l'a lancée |
| `event` | `events` | changements de configuration, résumés d'appels de service et motifs donnés pour les écritures, et ce qu'une console UniFi signale à l'instant où cela arrive, rangé sous le commutateur ou le point d'accès concerné (un commutateur qui perd le contact est un avertissement) |
| `script` | `script_runs` | un [script](/fr/iot/scripts/) s'est exécuté, comment il s'est terminé, qui l'a lancé et ce qui l'a appelé |
| `recipe` | `recipe_applications` | une [recette](/fr/iot/recipes/) a été appliquée ou refusée : quelle version, par qui, combien de cibles ont reçu la valeur et ont été relues |

Seul `state` est nouveau. Les autres types sont lus là où ils se trouvent déjà, au moment de la requête, et fusionnés. Rien n'est écrit deux fois : rien ne peut donc contredire la piste d'où cela vient. Chaque piste garde sa propre rétention (plus bas).

Le journal prend deux choses du journal système :

* La catégorie `config`.
* Les lignes propres à la catégorie `write`, c'est-à-dire le résumé d'un appel de service, d'un appel de service d'alarme et la raison donnée pour une écriture.

Il laisse de côté les lignes qui disent qu'une écriture sûre a été faite ou refusée : l'audit des écritures les contient déjà, si bien que chaque écriture apparaîtrait sinon deux fois.

### Ce qui reste dehors, pour que les lignes voulues soient faciles à trouver

**Les lectures numériques.** Un capteur, un nombre, une boucle ou un compteur d'automate change à chaque interrogation, et l'historien contient déjà chaque lecture. Les consigner de nouveau noierait les lignes que chacun veut sous un million par jour : tracez-les plutôt en tendance.

**Les boutons.** L'état d'un bouton est l'heure de son dernier appui, et chaque appui est déjà une écriture dans l'audit. Un bouton revient aussi à inconnu à chaque redémarrage, ce qui ferait une ligne par bouton et par redémarrage sans rien dire.

**Les états des entités d'alarme.** L'historique propre de l'alarme figure dans le journal sous forme de lignes `alarm`. Elles portent davantage : la valeur, la note et qui a acquitté.

Tout le reste est enregistré : capteurs binaires, interrupteurs, textes, sélections, moteurs, vannes, helpers et scripts, au fil de leur arrivée.

**Les helpers sont consignés par celui qui les a changés.** Le changement d'un helper est écrit dans le journal dans la même transaction que sa valeur. Le processus qui a fait le changement l'écrit, avec qui l'a fait, d'où et sous quel identifiant d'appel. Il n'est jamais limité en débit. L'enregistreur laisse les helpers tranquilles pour deux raisons :

* Il ne tourne que dans le Gateway : le changement d'un agent par `--mcp-stdio` lui échapperait.
* Chaque processus qui détient le helper voit le changement : chacun le consignerait donc.

Le planning fait exception, parce que personne ne le règle et que c'est l'horloge qui le fait bouger : l'enregistreur le consigne comme n'importe quelle autre entité.

## Un contact qui rebondit donne une ligne, pas trente-six mille par heure

Un contact qui rebondit à 10 Hz est un seul fait : il a vibré, tant de fois. Ce ne sont pas trente-six mille lignes par heure. Chaque entité obtient dix changements d'affilée, puis un toutes les deux secondes. Un changement au-delà n'est pas consigné, et il est compté sur la ligne suivante de l'entité :

```
changed to closed (was open); 14 changes before this not logged, it was changing faster than the logbook records
```

Le décompte est exact, car les lignes plus leurs décomptes sont chaque changement qu'a fait l'entité. Quand les vibrations s'arrêtent, l'état final de l'entité est toujours consigné dans les deux secondes : le journal ne se termine jamais sur un état que l'équipement a quitté. `/api/diagnostics` montre le nombre supprimé depuis le démarrage sous `suppressed`, dans `logbook`.

## Un redémarrage garde `last_changed` : rien ne semble avoir juste changé

L'état d'une entité est calculé à partir des tags en direct et jamais stocké. Avant le journal, chaque redémarrage faisait paraître chaque entité comme venant de changer. Le journal garde maintenant le dernier état de chaque entité suivie et le moment de son dernier changement (`entity_last_state`). Le moteur d'entités le lit au démarrage : une entité dont l'état revient identique garde son `last_changed`.

Un redémarrage ressemble à ceci vu de l'intérieur. Un appareil n'est pas encore connecté : ses entités passent à unavailable, puis à unknown, puis montrent leur lecture. Ces étapes sont ce processus qui rattrape son retard, pas l'usine qui change : le journal les attend donc. Un état qui a vraiment changé pendant que le Gateway était arrêté reçoit un nouveau `last_changed`, et une ligne disant ce qu'il était avant.

Pour la même raison, le journal retient un passage à unavailable ou unknown pendant la première minute après un démarrage. Un appareil toujours hors service ensuite est consigné alors, à l'heure où il a été vu pour la première fois en panne.

## Restreindre la liste par endroit, entité, personne, type ou heure

* **Où :** un nœud de l'arbre de l'usine et tout ce qui est dessous. HotLoop transforme un endroit en chaque nom sous lequel les pistes le connaissent :
  * Les entités qui s'y trouvent, par leur propre place, sinon celle de leur appareil, la même règle que celle de l'écran Entités.
  * Les appareils qui s'y trouvent et chaque tag qu'ils portent.
  * Les alarmes sur ces tags.
  * Les automatisations dont un déclencheur porte sur l'un d'eux.
  * Le nœud lui-même, pour ses changements de configuration.
  * Une exécution d'automatisation est aussi à un endroit si elle y a écrit pendant son déroulement, quel qu'en soit le déclencheur.
* **Événements UniFi :** les événements d'une console UniFi se retrouvent par le réseau, pas par quoi que ce soit qu'une personne ait placé dans l'arbre. Ils appartiennent au switch auquel est suspendu un appareil lié et à chaque switch entre lui et la passerelle. Un switch qui tombe apparaît donc sous chaque ligne qu'il alimente. Une console placée dans l'arbre retrouve les événements sur tout ce qu'elle a adopté. Voir [UniFi Network](/fr/iot/unifi/#événements).
* **Entité :** pareil, pour une seule entité. Il trouve :
  * Ses changements d'état.
  * Les écritures sur elle et sur ses tags.
  * Ses alarmes.
  * Les règles qu'elle déclenche ou qui ont écrit sur elle.
  * Les changements de configuration sur elle ou sur ses tags.
  * Une entité supprimée depuis reste retrouvable par le nom qu'elle avait.
* **Qui :** une partie de l'acteur, sans tenir compte de la casse. Exemples :
  * `alice`.
  * `automation:cooldown`, qui désigne les exécutions de la règle et chaque écriture qu'elle a faite.
  * `mcp:`, qui désigne tout ce qu'un agent a fait.
  * Un changement d'état que l'équipement a fait de lui-même n'a pas d'acteur.
* **Types :** n'importe lequel des types du tableau ci-dessus.
* **Quand :** `from` et `to`.

La pagination utilise un curseur : l'heure, le type et l'id de la dernière ligne. Une page n'est jamais décalée par les lignes ajoutées depuis la précédente.

L'écran se met à jour en direct. Tant que quelqu'un regarde, le flux en direct examine les pistes une fois par seconde. Il envoie un événement `logbook` qui nomme les types ayant du nouveau, et l'écran redemande alors sa page. Le flux surveille les tables et non ce processus : une écriture qu'un agent fait par `--mcp-stdio` apparaît donc tout de même, depuis un autre processus.

## Fixer la durée de conservation des lignes : 90 jours par défaut

`entity_state_log` est partitionnée par mois, dans les deux modes d'historique. C'est une table partitionnée PostgreSQL ordinaire, que `tag_history` soit ou non une hypertable. Un mois est supprimé en entier une fois que chaque ligne qu'il contient est plus ancienne que `HOTLOOP_LOGBOOK_RETENTION_DAYS`. La valeur par défaut est **90**. Supprimer un mois est instantané, alors que supprimer ses lignes une à une ne l'est pas : c'est pourquoi la table est partitionnée. Une ligne est donc conservée entre 90 jours et 90 jours plus un mois. `0` conserve tout, et le Gateway le dit au démarrage, parce que la table grossit alors jusqu'à remplir le volume.

La maintenance propre au journal s'en charge, une fois au démarrage puis chaque jour. Elle crée à l'avance la partition du mois dernier et celles des trois mois suivants : une ligne a donc toujours où atterrir. Une ligne d'un mois sans partition atterrit dans la partition par défaut. La maintenance déplace ces lignes dans leur mois quand elle crée cette partition, ce qui arrive après une restauration (voir [Sauvegarde et restauration](/fr/iot/backup/)), et les supprime une fois passée la rétention.

Les autres traces gardent ce qu'elles ont toujours gardé :

| Trace | Conservé |
|---|---|
| `write_audit` | tout, jusqu'à ce que quelqu'un le réduise |
| `alarm_events` | tout, jusqu'à ce que quelqu'un le réduise |
| `automation_runs` | les 500 dernières exécutions de chaque automatisation |
| `events` | les 100 000 dernières lignes |

Sur une usine chargée, les écritures et les alarmes remontent plus loin que les changements d'état, et les exécutions d'automatisation et les changements de configuration moins loin. Le journal montre ce que les pistes ont.

## Un seul processus enregistre : aucun changement n'est consigné deux fois

Le Gateway enregistre. L'assistant d'un agent peut tourner à côté comme second processus lancé avec `--mcp-stdio` : ce processus lit le journal et sa base de référence, si bien que ce qu'il dit de `last_changed` concorde avec le Gateway. Il n'écrit rien et ne maintient rien, car deux enregistreurs consigneraient chaque changement deux fois.

L'enregistreur est un crochet sur le moteur d'entités qui ne fait que mettre en file. Une fois par seconde, un travailleur prend ce qui est en file :

* Il transforme la file en lignes et applique la limite de débit.
* Il les écrit avec un seul `COPY` et un seul upsert des états les plus récents, dans une seule transaction.

La file contient 50 000 changements, et au-delà les plus anciens sont abandonnés et comptés. Une base de données qui est en panne garde les lignes en file jusqu'à la même limite, et elles entrent à son retour.

`/api/diagnostics` montre tout cela sous `logbook` :

```json
{"recording":true,"retentionDays":90,"queued":0,"dropped":0,"written":212,"suppressed":36,"writeErrors":0}
```

Lisez les chiffres ainsi :

* `dropped` au-dessus de zéro veut dire qu'il manque des changements dans le journal.
* Un `queued` qui ne cesse de grossir veut dire que la base ne suit pas.
* `lastError` dit pourquoi la dernière écriture a échoué.

## Les deux tables du journal vont dans chaque sauvegarde

`entity_last_state` vient après les tables d'entités, et `entity_state_log` juste avant `tag_history`. Voir [Sauvegarde et restauration](/fr/iot/backup/).
