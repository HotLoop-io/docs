---
title: "Envoi vers les stations d'un tenant"
description: "Un fichier de flux et ses diagrammes FlowLab sur chaque Flow d'un tenant, une à une, vérifiée à chaque fois, avec retour arrière si échec."
---

Un tenant EmberNET peut exécuter plusieurs installations de HotLoop Flow, une par usine ou par ligne. Nous appelons chacune une station. Cette page déploie un même fichier de flux, donc un même jeu de diagrammes FlowLab, sur toutes, vérifie chacune et remet en l'état la station qui échoue.

En bref, `hotloop-flow stations push -tenant acme -file flows.json` pousse vers les stations qu'EmberNET affiche en fonctionnement pour `acme`, une par une. Si une station n'est pas correcte ensuite, elle revient à ce qu'elle avait et le push s'arrête. Si le fichier redémarrait un enregistreur en marche, rien ne se passe tant que vous n'avez pas confirmé le redémarrage.

## D'où viennent les stations

Personne ne saisit une station à la main. La liste est celle que le tableau de bord EmberNET affiche en fonctionnement pour le tenant, la même que sa page Running Apps. Elle contient chaque app étiquetée `hotloop-flow` qui tourne et appartient au tenant. On joint une station à son adresse Flux quand le tableau de bord en indique une, et à son adresse de cluster sinon. Lancez le push depuis un endroit où cette adresse se résout.

Le tenant est toujours nommé, et un push ne concerne jamais que ce tenant. Le tableau de bord est interrogé avec votre jeton de tableau de bord et vous limite aux tenants que vous pouvez voir. La réponse est revérifiée : une ligne qui arrive pour un autre tenant est écartée et comptée, jamais utilisée. Un tenant sans Flow en fonctionnement répond par une erreur.

## La commande

```bash
hotloop-flow stations list -tenant acme
hotloop-flow stations push -tenant acme -file flows.json -note "new line 3 logger"
```

L'adresse du tableau de bord vient de `-dashboard` ou de `HOTLOOP_FLOW_DASHBOARD_URL`, et son jeton de `-dashboard-token-file` ou de `HOTLOOP_FLOW_DASHBOARD_TOKEN`. Le jeton que les stations acceptent vient de `-token-file` ou de `HOTLOOP_FLOW_TOKEN`, comme pour `hotloop-flow deploy`. Créez-le avec `hotloop-flow token` et donnez à chaque station ce jeton comme jeton d'API avec `flows.read`, `flows.write` et `status.read`. Un simple jeton de déploiement n'a que les deux premiers, et la vérification a besoin du troisième pour lire les diagrammes de chaque station. Les stations d'un même tenant utilisent le même jeton.

| Option | Ce qu'elle fait |
|---|---|
| `-dry-run` | Planifie chaque station sans en modifier aucune. Montre ce qui est en production, ce que chacune redémarrerait et celles qui n'ont pas pu être planifiées. |
| `-confirm-restart` | Vous acceptez que cet envoi redémarre des enregistreurs en marche. |
| `-window 02:00-04:00` | Les heures où un redémarrage est accepté d'avance, dans `-window-zone` (un nom IANA, UTC si omis). Un envoi dans la fenêtre se poursuit. Elle peut passer minuit, `22:00-02:00`. |
| `-settle 5s` | Le temps dont disposent les diagrammes d'une station pour démarrer avant que la vérification les déclare à l'arrêt. |
| `-json` | Le rapport en JSON. |

Le code de sortie 0 signifie que toutes les stations sont faites. Le 3 signifie qu'une station a échoué et que le push s'est arrêté, et le 4 que le push attend votre accord pour les redémarrages. Le 5 signifie que des stations ont été ignorées parce qu'elles n'ont pas répondu ou ne peuvent pas être planifiées.

## Ce que fait un envoi

Il planifie d'abord toutes les stations sans en modifier aucune. Pour chacune, il lit le fichier de flux et la révision en cours, trouve l'enregistrement de déploiement auquel revenir et liste ses diagrammes. Il détermine ensuite quels enregistreurs en marche le fichier redémarrerait. Puis, si rien n'exige de oui, il passe station par station, par ordre de nom.

1. **Déployer** le fichier avec la révision vue par le plan, de sorte qu'un déploiement fait entre-temps par quelqu'un d'autre est refusé et jamais écrasé. Seul ce qui a changé redémarre. Les identifiants ne voyagent jamais. Chaque station garde ses propres mots de passe, et les écritures vers un instrument restent désactivées tant que personne sur cette station ne les active.
2. **Vérifier.** La station doit répondre avec la révision que toutes les stations doivent avoir. La révision vient du contenu du fichier : le même fichier est donc la même révision partout. Le push indique laquelle avant de commencer. Tout diagramme du fichier qui démarre seul doit être présent sur la station, sans problème, et en marche ou terminé dans le délai de stabilisation. Un nœud qui n'a pas démarré fait aussi échouer la vérification.
3. **Une station qui échoue à la vérification revient en arrière.** Elle est ramenée au déploiement sur lequel elle était, sous forme de déploiement à part entière, puis on vérifie qu'elle est bien sur son ancienne révision. Le push s'arrête là.

Le rapport indique ce qui est arrivé à chaque station :

| État | Signification |
|---|---|
| `done` | Déployée et ayant passé la vérification. |
| `unchanged` | Déjà sur cette révision, et ses diagrammes sont comme il faut. |
| `failed` | Non déployée (la station l'a refusé, ou quelqu'un a déployé entre-temps), ou déjà sur cette révision et pas correcte. Rien n'a été modifié. |
| `reverted` | A échoué à la vérification et est revenue sur la révision qu'elle avait. |
| `revert-failed` | A échoué à la vérification et n'a pas pu être remise en l'état. Celle-ci demande une intervention humaine. |
| `skipped` | Non touchée. Elle n'a pas répondu, ou elle n'a pas d'enregistrement de déploiement de sa révision en production, si bien qu'un envoi raté n'aurait pas pu y être annulé. Déployez-y une fois à la main, ou réparez la liaison, puis renvoyez. |
| `not-started` | L'envoi s'est arrêté avant cette station. Elle est comme avant. |
| `planned` | La réponse d'une simulation. |

Les stations ignorées n'arrêtent pas le push. Un push est répétable : une station déjà sur la révision est `unchanged`, donc un second push termine seulement ce que le premier n'a pas fait.

## Redémarrages

Un diagramme qui démarre seul est un enregistreur. Déployer un diagramme modifié le redémarre, et un diagramme retiré s'arrête. Un push qui ferait cela à un enregistreur en marche s'arrête avant de toucher à quoi que ce soit. Le rapport nomme chaque station et chaque enregistreur. Ensuite, l'une de ces trois choses le laisse continuer :

- vous répondez oui à l'invite, quand la commande est lancée dans un terminal ;
- vous passez `-confirm-restart` ;
- l'heure se situe dans la fenêtre que vous avez donnée avec `-window`.

Rien ne redémarre sans l'une d'elles. Un diagramme qui n'a pas changé conserve son exécution, et un nouveau démarre simplement.

## Depuis une instance, et pour un agent

Une instance peut pousser vers les stations de son propre tenant par son API d'administration, et les outils MCP `list_stations` et `push_to_stations` empruntent cette route. Définissez ces quatre valeurs, dans le fichier de configuration sous `stations:` ou par variables d'environnement. Les routes `GET /stations` et `POST /stations/push` apparaissent alors. Sans elles, elles n'existent pas.

| Réglage | Environnement | De quoi il s'agit |
|---|---|---|
| `stations.dashboardUrl` | `HOTLOOP_FLOW_STATIONS_DASHBOARD_URL` | Le tableau de bord EmberNET qui connaît les installations du tenant. |
| `stations.tenant` | `HOTLOOP_FLOW_STATIONS_TENANT` | Le seul tenant pour lequel cette instance envoie. Une requête ne peut pas en nommer un autre. |
| `stations.dashboardTokenFile` | `HOTLOOP_FLOW_STATIONS_DASHBOARD_TOKEN_FILE` | Un fichier contenant le jeton du tableau de bord. |
| `stations.deployTokenFile` | `HOTLOOP_FLOW_STATIONS_DEPLOY_TOKEN_FILE` | Un fichier contenant le jeton de déploiement qu'acceptent les stations. |

Dans le chart, ce sont `stations.dashboardUrl`, `stations.tenant`, `stations.dashboardTokenSecret` et `stations.deployTokenSecret`, chaque Secret contenant un seul jeton et monté comme fichier. Avec Podman et Quadlet, ce sont les quatre variables d'environnement et les deux secrets montés de [Déployer Flow](/fr/flow/deploying/). Définissez les quatre ou aucune : un rendu du chart avec seulement certaines est refusé, et un démarrage aussi.

`POST /stations/push` exige `flows.write` et accepte `{flows, note, confirmRestart, window, windowZone, dryRun}`. Sans `flows`, il pousse ce que cette instance exécute. Il répond par le même rapport, plus `ok`, et un push figure dans le journal d'audit sous `stations.push`. `GET /stations` exige `flows.read`. Un push qui attend un oui répond `needsConfirm` à true et n'a rien changé. Renvoyez-le avec `confirmRestart` ou une fenêtre.

## Ce contre quoi il a tourné

Un substitut a servi la réponse du tableau de bord, car celui-ci a besoin d'une personne connectée et d'un cluster. La forme de la liste du tableau de bord a été relevée sur le vrai tableau de bord pour un vrai tenant. Vérifiez avec `stations list` et `-dry-run` que l'adresse donnée par le tableau de bord est joignable depuis l'endroit où vous lancez le push.
