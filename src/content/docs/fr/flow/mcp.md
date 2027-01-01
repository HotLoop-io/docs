---
title: "MCP, dans les deux sens"
description: "Un agent peut appeler un flux comme un outil, et un flux peut appeler un outil de n'importe quel serveur MCP, avec trois nœuds et un nœud de configuration."
---

Un agent qui parle le Model Context Protocol peut appeler un flux comme un outil. Un flux peut aussi appeler un outil sur n'importe quel serveur MCP, y compris celui de HotLoop. Trois nœuds et un nœud de configuration s'en chargent. `mcp tool` et `mcp result` servent un flux, et `mcp client` sur une connexion `hotloop-flow-mcp-server` appelle vers l'extérieur. Si vous ne reliez que des capteurs à des tableaux de bord, vous pouvez tout sauter. Un flux qui n'utilise aucun de ces nœuds ne fait jamais d'appel MCP, et les seuls outils que Flow sert de lui-même sont ceux qui lisent et modifient ses flux ([plus bas](#les-outils-propres-à-flow)).

Le protocole est celui du SDK Go (`github.com/modelcontextprotocol/go-sdk` v1.8.0, sous licence permissive, certains fichiers restant sous MIT le temps que le projet termine son changement de licence). Le projet MCP le maintient. Il parle la révision actuelle de la spécification, 2026-07-28, qui n'a pas de poignée de main et porte la version dans chaque requête. Les révisions avec poignée de main jusqu'à 2025-11-25 fonctionnent sur le même point d'accès. Un client obtient celle avec laquelle il ouvre, donc rien n'est à configurer.

## Des flux comme outils

Un nœud `mcp tool` déclare un outil avec un nom, une description pour le modèle qui la lit et un schéma d'entrée. Tant que le flux est déployé, Flow le sert sur `/mcp` (sous la racine d'administration, si vous l'avez déplacée). Un appel devient un message sortant du nœud. `msg.payload` contient les arguments de l'appel et `msg.topic` le nom de l'outil. `msg.mcp` contient `tool`, `caller` et `callId`. Un nœud `mcp result` en aval renvoie la réponse, comme `http response` répond à `http in`. Tout ce qui se trouve entre les deux est un flux comme un autre.

```json
[
  {"id": "t1", "type": "tab", "label": "Line"},
  {"id": "tool", "type": "mcp tool", "z": "t1", "toolName": "line_status",
   "description": "Status of a production line: its state and speed.",
   "schema": "{\"type\":\"object\",\"properties\":{\"line\":{\"type\":\"string\",\"enum\":[\"L1\",\"L2\",\"L3\"]}},\"required\":[\"line\"],\"additionalProperties\":false}",
   "x": 100, "y": 100, "wires": [["status"]]},
  {"id": "status", "type": "function", "z": "t1", "name": "status", "outputs": 1,
   "func": "msg.payload = {line: msg.payload.line, state: 'running', askedBy: msg.mcp.caller};\nreturn msg;",
   "x": 300, "y": 100, "wires": [["answer"]]},
  {"id": "answer", "type": "mcp result", "z": "t1", "x": 500, "y": 100, "wires": []}
]
```

**Le schéma est vérifié avant l'exécution du flux.** C'est du JSON Schema, lu comme le nœud `json` le lit. Le brouillon est 2020-12 sauf si le schéma en nomme un autre, et un `$ref` vers une autre URL est une erreur. Un schéma invalide, une racine qui n'est pas un objet, un nom d'outil que MCP n'accepte pas ou deux nœuds qui servent le même nom font échouer le déploiement de ce nœud. Le déploiement donne la raison. Un appel dont les arguments ne conviennent pas reçoit une erreur d'outil qui nomme le champ fautif, `arguments.line: value must be one of "L1", "L2", "L3"`. Le modèle peut corriger et réessayer, et le flux ne voit jamais l'appel erroné. Une charge utile objet revient comme objet et comme texte JSON, et un texte revient comme texte. Un `mcp result` alimenté par un nœud Catch, ou avec « The work failed » coché, répond par une erreur d'outil avec les mots de l'erreur elle-même. Un appel auquel rien ne répond en est informé après le délai de réponse, 30 secondes sauf réglage contraire. L'erreur part vers un nœud Catch. Un redéploiement attend les appels en cours.

**Un agent est un appelant comme un autre.** `/mcp` accepte les mêmes jetons que l'API d'administration, un jeton de session ou un jeton d'API. Chaque appel a un appelant. Pas de jeton, c'est un 401, un jeton que Flow ne connaît pas, c'est un 401, et un jeton sans la permission `mcp.call`, c'est un 403, le tout avant que le protocole voie la requête. Une instance lancée avec `HOTLOOP_FLOW_INSECURE` répond 403 à toute requête `/mcp`, parce qu'un appel d'outil a besoin d'un appelant à inscrire dans la piste d'audit. Un jeton pour un agent est un jeton comme un autre :

```yaml
auth:
  tokens:
    - name: agent
      hash: sha256:...          # from: hotloop-flow token -name agent
      permissions: ["mcp.call"]
      rateLimit: {calls: 60, per: 1m}   # optional; no rateLimit, no limit
```

L'appel s'exécute avec les droits de cette identité, donc tout appelant a besoin de `mcp.call` (ou `mcp.*`, ou `*`). Mettez une autre permission dans la case « Extra permission » d'un outil, par exemple `mcp.line3`. L'appelant a alors besoin de celle-là aussi et ne voit pas l'outil dans la liste sans elle. Deux agents peuvent partager un Flow et voir des outils différents.

**Un jeton peut être limité à un nombre fixe d'appels.** `rateLimit` sur un jeton d'API dans `auth.tokens` est `calls` dans une fenêtre, `per`, et la fenêtre dure une minute si vous l'omettez. La fenêtre démarre au premier appel du jeton. Un appel au-delà du nombre est refusé jusqu'à la fin de la fenêtre, puis le compte repart. Un appel refusé n'atteint jamais le flux. Il reçoit une erreur d'outil qui dit combien de secondes attendre, si bien qu'un agent en boucle est invité à ralentir avec des mots qu'il lit. La spécification ne nomme aucune erreur pour cela, donc Flow utilise l'erreur d'outil qu'elle définit déjà pour un appel impossible à faire. Un jeton sans `rateLimit` n'est jamais limité, et un jeton de session non plus, car il appartient à une personne. Chaque jeton compte pour lui-même et le compte vit en mémoire, donc un redémarrage le remet à zéro. Un refus est une ligne `mcp.refused` avec la raison `rate limit exceeded`, si bien qu'un déluge apparaît aussi dans la piste d'audit.

**Chaque appel est dans la piste d'audit, au nom de l'appelant.** `mcp.call` est écrit avant l'exécution du flux, avec l'outil, le nœud et un identifiant d'appel. `mcp.result` le suit, avec le résultat et les millisecondes. `mcp.refused` consigne un mauvais jeton, un jeton qui n'a pas la permission, un outil qu'il ne peut pas appeler ou des arguments qui ne convenaient pas. Les arguments eux-mêmes ne sont jamais écrits. Une requête sans aucun jeton n'est pas écrite non plus, car personne n'est là à nommer. `GET /audit?event=mcp.` lit tout, et `?user=token:agent` restreint à un agent.

Essayez avec l'inspecteur du projet MCP lui-même, qui n'a besoin de rien de Flow :

```bash
npx @modelcontextprotocol/inspector@2.12.0 --cli http://localhost:1880/mcp \
  --transport http --header "Authorization: Bearer $TOKEN" \
  --method tools/call --tool-name line_status --tool-arg line=L3
```

Un test de flux place le message qu'un appel aurait produit à l'endroit où se trouve le nœud `mcp tool`. `mcp result` remet au test ce qu'il aurait répondu sous la forme `{isError, text, structuredContent}`, si bien que le flux se teste sans serveur.

## Les outils propres à Flow

Un agent a aussi besoin de voir et de modifier les flux, donc Flow sert 45 outils à lui sur le même `/mcp`, à côté des outils des flux. Ils lisent et ils écrivent. Sept concernent les flux, dans le tableau ci-dessous, et les autres sont les autres routes de l'API d'administration. Ils couvrent les réglages, la palette, la piste d'audit, le détail des déploiements et leurs différences, l'export, les tests de flux, les traces de messages, les chiffres du runtime et la réinitialisation d'un second facteur. Ils couvrent aussi les diagrammes et les instruments : lister et lire un diagramme, le lancer et l'arrêter, piloter son débogueur, régler une commande de son panneau et activer ou couper les écritures d'un instrument. La page MCP donne chaque outil, sa route et sa permission, ainsi que les quelques routes qui ne sont pas des outils et pourquoi.

| Outil | Fonction | Permission |
|---|---|---|
| `list_flows` | chaque onglet et sous-flux : id, libellé, désactivé, nombre de nœuds et la révision | `flows.read` |
| `get_flows` | tout l'ensemble déployé tel que l'éditeur le lit, avec la révision | `flows.read` |
| `get_flow` | un onglet ou un sous-flux avec ses nœuds, par id | `flows.read` |
| `deploy_flows` | **deploy** : remplace tout l'ensemble, avec la révision que vous avez lue et une note | `flows.write` |
| `list_deployments` | l'historique des déploiements, du plus récent au plus ancien | `flows.read` |
| `rollback_deployment` | **roll back** vers un déploiement antérieur, en tant que nouveau déploiement | `flows.write` |
| `inject_node` | **press** sur un nœud inject, avec un message de votre choix | `inject.write` |

Aucun n'est une seconde implémentation. Chacun exécute le gestionnaire propre de l'API d'administration pour la même tâche, sous l'identité de l'appelant que le point d'accès a authentifié. Un déploiement rencontre donc tout ce que rencontre un déploiement depuis l'éditeur. Le document doit s'analyser et la révision doit être la courante (une révision vide écrase). Les fils qui ne s'accordent pas sur ce qui y circule sont refusés, les plugins non autorisés sont refusés et les tests de flux qui échouent refusent le déploiement, chacun avec les mots de la route. L'historique des déploiements consigne l'appelant et la note. La piste d'audit contient la ligne `deploy` ou `inject` au nom de l'appelant, à côté des lignes `mcp.call` et `mcp.result` que laisse chaque appel d'outil. Un appelant a besoin de `mcp.call` et de la permission propre à l'outil, et un outil qu'il ne peut pas appeler n'est pas dans sa liste. Les outils restent après un déploiement, qui ne retire que les outils des flux. Un flux ne peut pas servir l'un de leurs noms.

`deploy_flows` remplace l'ensemble, donc un agent lit d'abord `get_flows`. Il renvoie l'ensemble modifié, avec la `rev` qu'on lui a donnée.

## Appeler des outils sur d'autres serveurs

Un nœud `mcp client` appelle un outil quand un message arrive, sur une connexion `hotloop-flow-mcp-server`. La connexion contient l'adresse MCP du serveur, un jeton bearer s'il en demande un, et un délai d'expiration. L'outil et ses arguments sont des entrées typées, si bien que l'un et l'autre peuvent venir du message. `msg.payload` est la réponse structurée de l'outil quand il en a une, le texte quand tout ce qu'il a dit était du texte, et le contenu tel qu'il est venu dans les autres cas. `msg.mcp` contient le serveur, l'outil et la réponse entière. L'autre opération, « List the tools », place dans `msg.payload` chaque outil du serveur avec sa description et son schéma d'entrée.

Un outil qui signale une erreur en lève une avec les mots du serveur, si bien qu'un nœud Catch voit ce que le modèle aurait vu. **Un appel n'est jamais envoyé deux fois.** Un outil peut déplacer un équipement, et une connexion coupée ne dit pas si le serveur l'a exécuté. L'erreur dit que la connexion a échoué, et le message suivant se reconnecte. Le jeton va à l'adresse que vous avez donnée et nulle part ailleurs, donc une redirection n'est pas suivie et une erreur ne répète jamais le jeton. La connexion fait confiance aux racines de certificats du système et à rien d'autre.

Pour HotLoop, c'est l'adresse de son `/mcp` et le `mcp-token` du Secret de sa release. Tous les outils de la documentation MCP de HotLoop y sont :

```json
{"id": "plant", "type": "mcp client", "z": "t1", "server": "hotloop",
 "tool": "get_plant_status", "toolType": "str", "arguments": "{}", "argumentsType": "json",
 "x": 300, "y": 100, "wires": [["use"]]}
```

HotLoop voit l'appel comme celui d'un client MCP, selon ses propres règles. MCP lit et écrit par la même barrière que tout le monde. Un `write_tag` vers un tag armé dans la plage passe dès que les écritures propres de HotLoop sont activées. Un que HotLoop refuse, un tag que personne n'a marqué comme inscriptible par exemple, revient comme l'erreur du nœud dans les mots de HotLoop. Pour écrire par la barrière de HotLoop depuis un flux sans MCP, utilisez les nœuds HotLoop ci-dessus.

## Ce contre quoi il a été testé

**Le serveur** est testé avec le propre client du SDK Go sur du vrai HTTP, dans les deux ères. Les tests couvrent la liste, l'appel, des arguments refusés, une permission refusée, un jeton refusé, les lignes d'audit et un outil qui disparaît quand son nœud s'arrête. Ils font aussi tourner tout le serveur d'administration devant lui, avec de vrais jetons d'API et de session et la piste d'audit sur disque. Le CLI Inspector 2.12.0 du projet MCP a listé les outils d'un Flow en marche et les a appelés. Flow l'a refusé sans jeton et avec un jeton inventé. Le nœud `mcp client` a tourné contre un vrai HotLoop 4.18.10 (l'image IoT publiée). Il a listé ses 27 outils, appelé `get_plant_status`, `list_devices` et `get_states`, et utilisé les réponses. HotLoop l'a refusé avec un mauvais jeton et sans jeton, et a donné sa propre erreur pour un outil qui n'existe pas et pour une écriture que MCP n'a pas le droit de faire. Un outil Flow appelé par l'Inspector a exécuté un flux qui a appelé le MCP de HotLoop et répondu avec ce qu'il avait dit.

Un jeton bearer est la voie d'entrée, dans les deux sens. HotLoop 4.18.10 parle les révisions avec poignée de main, et le nœud le rencontre ainsi. Un serveur à poignée de main qui oublie une session, comme après un redémarrage, fait échouer le premier appel qui suit, une fois. Le suivant se reconnecte. La limitation de débit se fait par jeton d'API et commence quand vous la réglez. Un jeton sans `rateLimit` est borné par les files, qui ont déjà un plafond, et par la taille de la requête, 4 Mio.
