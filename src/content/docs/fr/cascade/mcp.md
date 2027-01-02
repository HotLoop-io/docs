---
title: "Le serveur MCP"
description: "Cascade a un serveur MCP qui lit et écrit : 106 outils, chacun une route de l'API avec son gestionnaire, sa permission, un motif et une ligne d'audit."
---

MCP fonctionne dans les deux sens dans Cascade, et cette page en présente les deux moitiés. Le [serveur](#le-serveur) est l'endroit où un agent se connecte à Cascade. Le [client](#cascade-comme-client-mcp) est l'endroit où une étape d'agent, dans un workflow, appelle les outils de serveurs MCP qu'un tiers fait tourner.

## Le serveur

Cascade a un serveur MCP, qui lit et qui écrit. Il est livré activé, sur `/mcp`, à la même adresse que l'API et l'éditeur. Un agent qui s'y connecte peut faire ce que peut faire la personne derrière sa clé, et rien de plus. Il n'a pas de mode lecture seule à contourner. Un serveur qu'un agent peut regarder sans toucher est une page d'état, et vous en avez déjà une.

106 outils, et chacun d'eux est une route de l'API REST. Un appel passe par la route, jamais à côté. Le gestionnaire propre à la route vérifie la permission, valide le corps, fait la modification et écrit la ligne d'audit. Rien n'a été copié dans le serveur MCP pour dériver, et rien n'y a été laissé de côté pour être contourné.

Un agent qui détient votre clé peut changer tout ce que vous changez depuis l'éditeur : un workflow, un identifiant, un projet ou une personne. Il travaille dans les limites de votre rôle, et le journal d'audit dit que c'était un agent et lequel.

### Connexion

Créez une clé. Dans l'éditeur, elle se trouve sous votre compte, ou avec l'API :

```sh
curl -s -X POST https://cascade.plant.example/api/v1/api-keys \
  -H "X-CSRF-Token: $CSRF" -b cookies.txt -H 'Content-Type: application/json' \
  -d '{"name":"line 4 agent","scopes":["*"],"days":30}'
```

Le jeton n'est renvoyé qu'une fois, et commence par `hlc_`. Une clé fait ce que peut faire son titulaire, réduit à ses portées. Donnez à un agent `["workflow.read","execution.read"]` et il pourra regarder sans toucher. Une clé de compte de service fonctionne de la même façon, avec un projet, un rôle et un administrateur de projet qui l'a créée. C'est la bonne clé pour une intégration permanente.

Pointez ensuite le client vers `/mcp` et envoyez la clé comme jeton bearer. Le transport qu'il parle est le HTTP en streaming :

```json
{
  "mcpServers": {
    "cascade": {
      "type": "http",
      "url": "https://cascade.plant.example/mcp",
      "headers": { "Authorization": "Bearer hlc_..." }
    }
  }
}
```

Une requête reçoit un 401 avant d'atteindre un outil quand elle n'a pas de clé, une mauvaise clé, ou une clé révoquée ou expirée. Elle reçoit le même 401 quand la personne à qui appartient la clé a été désactivée. Une clé révoquée au milieu d'une session cesse de fonctionner à son appel suivant.

### Les règles

**Les permissions sont celles de la route.** `whoami` dit quels projets la clé peut voir et son rôle dans chacun. Un outil que la clé ne peut pas utiliser est refusé avec la raison propre à la route : 403 pour une permission qui lui manque et 404 pour ce qu'elle ne peut pas voir. L'API REST donne les mêmes réponses. Ce sont des décisions, pas des pannes à contourner.

**Une écriture demande un motif.** Tout outil qui modifie quelque chose prend un `reason` et refuse sans lui. Il est écrit dans le journal d'audit avec votre clé et le nom que votre client s'est donné.

**Les secrets restent en place.** Aucun outil ne renvoie le champ secret d'un identifiant, à aucune clé. Un identifiant créé par MCP voit ses secrets scellés dans le coffre dès leur arrivée, et `get_credential` est la même vue sans secret que celle du formulaire de modification.

**Les interrupteurs appartiennent au déploiement.** Deux paramètres se trouvent dans l'environnement où le serveur démarre, hors de portée de tout appel d'API ou de tout agent :

| Réglage | Par défaut | Ce qu'il fait |
|---|---|---|
| `HOTLOOP_CASCADE_MCP` | `true` | Avec `false`, `/mcp` n'existe plus. |
| `HOTLOOP_CASCADE_MCP_WRITES` | `true` | Avec `false`, tout outil qui modifie quoi que ce soit refuse, et ceux qui lisent continuent de fonctionner. |

`PATCH /settings` ne connaît ni l'un ni l'autre. Un agent qui peut modifier les paramètres ne peut toujours pas rétablir les écritures.

**Il n'écrit jamais sur un équipement.** `run_workflow` lance une vraie exécution. Ce que ses étapes font aux systèmes qu'elles appellent dépend des étapes. Tout ce qui actionne une vanne ou change une consigne passe par les Safe writes de HotLoop. L'audit de cette porte le voit, quel que soit celui qui a lancé le workflow.

### Ce que dit le journal d'audit

Une écriture laisse deux lignes. La ligne propre à la route a l'agent pour acteur. Elle porte le type `mcp`, la clé, à qui elle est, et le client :

```
actor:  mcp, "line 4 agent (service@plant.example) via claude-desktop"
action: workflow.created
```

Et une ligne de l'outil, avec le motif, écrite que la route ait dit oui ou refusé :

```
action: mcp.write   target: create_workflow
detail: {"reason": "the line 4 oven needs a setpoint workflow", "method": "POST", "path": "/api/v1/workflows", "status": 201}
```

`list_audit` avec `action=mcp.write` donne chaque changement fait par un agent et pourquoi.

### Les outils

Chaque ligne est une vraie route avec la permission que cette route demande. Un test tient le tableau à ces deux points. Une permission est soit une permission de projet, vérifiée dans le projet où se trouve la chose, soit une permission d'instance, détenue par les propriétaires et les admins. Toute clé connectée peut demander celles qui sont ainsi marquées.

Les outils à corps prennent un `body`, le même JSON que prend l'API REST. `describe_tool_body` donne le schéma de n'importe quel outil. Le premier appel est alors le bon.

| Outil | Route | Permission | Type |
|---|---|---|---|
| `get_version` | `GET /api/v1/version` | toute clé connectée | lecture |
| `whoami` | `GET /api/v1/me` | toute clé connectée | lecture |
| `list_permissions` | `GET /api/v1/permissions` | toute clé connectée | lecture |
| `list_roles` | `GET /api/v1/roles` | toute clé connectée | lecture |
| `get_role` | `GET /api/v1/roles/{role}` | toute clé connectée | lecture |
| `list_projects` | `GET /api/v1/projects` | `project.read` | lecture |
| `get_project` | `GET /api/v1/projects/{project}` | `project.read` | lecture |
| `create_project` | `POST /api/v1/projects` | `project.create` | écriture |
| `rename_project` | `PATCH /api/v1/projects/{project}` | `project.update` | écriture |
| `delete_project` | `DELETE /api/v1/projects/{project}` | `project.delete` | écriture |
| `list_members` | `GET /api/v1/projects/{project}/members` | `project.read` | lecture |
| `set_member` | `PUT /api/v1/projects/{project}/members/{user}` | `project.members` | écriture |
| `remove_member` | `DELETE /api/v1/projects/{project}/members/{user}` | `project.members` | écriture |
| `list_service_accounts` | `GET /api/v1/projects/{project}/service-accounts` | `project.members` | lecture |
| `list_workflows` | `GET /api/v1/workflows` | `workflow.read` | lecture |
| `get_workflow` | `GET /api/v1/workflows/{workflow}` | `workflow.read` | lecture |
| `create_workflow` | `POST /api/v1/workflows` | `workflow.create` | écriture |
| `save_workflow` | `PUT /api/v1/workflows/{workflow}` | `workflow.update` | écriture |
| `delete_workflow` | `DELETE /api/v1/workflows/{workflow}` | `workflow.delete` | écriture |
| `listen_workflow` | `POST /api/v1/workflows/{workflow}/listen` | `workflow.execute` | écriture |
| `activate_workflow` | `POST /api/v1/workflows/{workflow}/activate` | `workflow.activate` | écriture |
| `deactivate_workflow` | `POST /api/v1/workflows/{workflow}/deactivate` | `workflow.activate` | écriture |
| `run_workflow` | `POST /api/v1/workflows/{workflow}/run` | `workflow.execute` | écriture |
| `move_workflow` | `PUT /api/v1/workflows/{workflow}/folder` | `workflow.update` | écriture |
| `list_workflow_versions` | `GET /api/v1/workflows/{workflow}/versions` | `workflow.read` | lecture |
| `get_workflow_version` | `GET /api/v1/workflows/{workflow}/versions/{version}` | `workflow.read` | lecture |
| `diff_workflow_versions` | `GET /api/v1/workflows/{workflow}/diff` | `workflow.read` | lecture |
| `restore_workflow_version` | `POST /api/v1/workflows/{workflow}/versions/{version}/restore` | `workflow.update` | écriture |
| `label_workflow_version` | `PUT /api/v1/workflows/{workflow}/versions/{version}/label` | `workflow.update` | écriture |
| `preview_expression` | `POST /api/v1/workflows/{workflow}/preview` | `workflow.read` | lecture |
| `list_expression_functions` | `GET /api/v1/expression/functions` | toute clé connectée | lecture |
| `list_step_types` | `GET /api/v1/step-types` | toute clé connectée | lecture |
| `shape_step` | `POST /api/v1/step-types/{type}/{version}/shape` | toute clé connectée | lecture |
| `list_folders` | `GET /api/v1/folders` | `folder.read` | lecture |
| `create_folder` | `POST /api/v1/folders` | `folder.create` | écriture |
| `update_folder` | `PATCH /api/v1/folders/{folder}` | `folder.update` | écriture |
| `delete_folder` | `DELETE /api/v1/folders/{folder}` | `folder.delete` | écriture |
| `list_variables` | `GET /api/v1/variables` | `variable.read` | lecture |
| `create_variable` | `POST /api/v1/variables` | `variable.create` | écriture |
| `update_variable` | `PUT /api/v1/variables/{variable}` | `variable.update` | écriture |
| `delete_variable` | `DELETE /api/v1/variables/{variable}` | `variable.delete` | écriture |
| `list_executions` | `GET /api/v1/executions` | `execution.read` | lecture |
| `get_execution` | `GET /api/v1/executions/{execution}` | `execution.read` | lecture |
| `get_step_output` | `GET /api/v1/executions/{execution}/steps/{step}/output` | `execution.read` | lecture |
| `get_insights` | `GET /api/v1/insights` | `execution.read` | lecture |
| `list_approvals` | `GET /api/v1/approvals` | `execution.read` | read |
| `get_ai_usage` | `GET /api/v1/ai-usage` | `execution.read` | lecture |
| `list_ai_budgets` | `GET /api/v1/projects/{project}/ai-budgets` | `execution.read` | lecture |
| `set_ai_budgets` | `PUT /api/v1/projects/{project}/ai-budgets` | `project.update` | écriture |
| `list_conversations` | `GET /api/v1/projects/{project}/conversations` | `execution.read` | lecture |
| `delete_conversation` | `DELETE /api/v1/projects/{project}/conversations` | `execution.delete` | écriture |
| `get_eval_dataset` | `GET /api/v1/workflows/{workflow}/eval-dataset` | `workflow.read` | lecture |
| `set_eval_dataset` | `PUT /api/v1/workflows/{workflow}/eval-dataset` | `workflow.update` | écriture |
| `delete_eval_dataset` | `DELETE /api/v1/workflows/{workflow}/eval-dataset` | `workflow.update` | écriture |
| `list_eval_runs` | `GET /api/v1/workflows/{workflow}/evals` | `workflow.read` | lecture |
| `run_eval` | `POST /api/v1/workflows/{workflow}/evals` | `workflow.execute` | écriture |
| `get_eval_run` | `GET /api/v1/evals/{run}` | `workflow.read` | lecture |
| `get_eval_gate` | `GET /api/v1/projects/{project}/eval-gate` | `project.read` | lecture |
| `set_eval_gate` | `PUT /api/v1/projects/{project}/eval-gate` | `project.update` | écriture |
| `delete_eval_gate` | `DELETE /api/v1/projects/{project}/eval-gate` | `project.update` | écriture |
| `get_git` | `GET /api/v1/projects/{project}/git` | `workflow.read` | read |
| `connect_git` | `PUT /api/v1/projects/{project}/git` | `project.update` | write |
| `disconnect_git` | `DELETE /api/v1/projects/{project}/git` | `project.update` | write |
| `git_status` | `GET /api/v1/projects/{project}/git/status` | `workflow.read` | read |
| `git_push` | `POST /api/v1/projects/{project}/git/push` | `workflow.update` | write |
| `git_pull` | `POST /api/v1/projects/{project}/git/pull` | `workflow.create` | write |
| `stop_execution` | `POST /api/v1/executions/{execution}/stop` | `execution.stop` | écriture |
| `retry_execution` | `POST /api/v1/executions/{execution}/retry` | `execution.retry` | écriture |
| `replay_execution` | `POST /api/v1/executions/{execution}/replay` | `execution.retry` | écriture |
| `delete_execution` | `DELETE /api/v1/executions/{execution}` | `execution.delete` | écriture |
| `annotate_execution` | `PUT /api/v1/executions/{execution}/annotation` | `execution.annotate` | écriture |
| `clear_annotation` | `DELETE /api/v1/executions/{execution}/annotation` | `execution.annotate` | écriture |
| `list_credential_types` | `GET /api/v1/credential-types` | toute clé connectée | lecture |
| `list_credentials` | `GET /api/v1/credentials` | `credential.list` | lecture |
| `get_credential` | `GET /api/v1/credentials/{credential}` | `credential.read` | lecture |
| `start_oauth` | `POST /api/v1/credentials/{credential}/oauth/start` | `credential.update` | écriture |
| `list_mcp_tools` | `POST /api/v1/credentials/{credential}/mcp-tools` | `credential.use` | écriture |
| `create_credential` | `POST /api/v1/credentials` | `credential.create` | écriture |
| `update_credential` | `PATCH /api/v1/credentials/{credential}` | `credential.update` | écriture |
| `delete_credential` | `DELETE /api/v1/credentials/{credential}` | `credential.delete` | écriture |
| `share_credential` | `PUT /api/v1/credentials/{credential}/shares/{project}` | `credential.share` | écriture |
| `unshare_credential` | `DELETE /api/v1/credentials/{credential}/shares/{project}` | `credential.share` | écriture |
| `create_role` | `POST /api/v1/roles` | `role.manage` | écriture |
| `update_role` | `PUT /api/v1/roles/{role}` | `role.manage` | écriture |
| `delete_role` | `DELETE /api/v1/roles/{role}` | `role.manage` | écriture |
| `list_redaction_policies` | `GET /api/v1/redaction-policies` | toute clé connectée | lecture |
| `create_redaction_policy` | `POST /api/v1/redaction-policies` | `redaction.manage` | écriture |
| `update_redaction_policy` | `PUT /api/v1/redaction-policies/{policy}` | `redaction.manage` | écriture |
| `delete_redaction_policy` | `DELETE /api/v1/redaction-policies/{policy}` | `redaction.manage` | écriture |
| `list_secret_providers` | `GET /api/v1/secret-providers` | toute clé connectée | lecture |
| `test_secret_provider` | `POST /api/v1/secret-providers/{provider}/test` | `secrets.manage` | écriture |
| `list_log_destinations` | `GET /api/v1/log-destinations` | `logstream.manage` | lecture |
| `test_log_destination` | `POST /api/v1/log-destinations/{destination}/test` | `logstream.manage` | écriture |
| `list_keys` | `GET /api/v1/api-keys` | toute clé connectée | lecture |
| `revoke_key` | `DELETE /api/v1/api-keys/{key}` | toute clé connectée | écriture |
| `list_scim_tokens` | `GET /api/v1/scim-tokens` | `scim.manage` | lecture |
| `revoke_scim_token` | `DELETE /api/v1/scim-tokens/{token}` | `scim.manage` | écriture |
| `list_users` | `GET /api/v1/users` | `user.manage` | lecture |
| `create_user` | `POST /api/v1/users` | `user.manage` | écriture |
| `change_user` | `PATCH /api/v1/users/{user}` | `user.manage` | écriture |
| `delete_user` | `DELETE /api/v1/users/{user}` | `user.manage` | écriture, propriétaire seulement |
| `list_audit` | `GET /api/v1/audit` | `audit.read` | lecture |
| `verify_audit` | `GET /api/v1/audit/verify` | `audit.read` | lecture |
| `get_settings` | `GET /api/v1/settings` | `instance.settings` | lecture |
| `change_settings` | `PATCH /api/v1/settings` | `instance.settings` | écriture |
| `describe_tool_body` | pas une route : le schéma JSON que prend le corps d'un outil | toute clé connectée | lecture |

### Routes qui demandent une personne connectée

Dix routes refusent elles-mêmes une clé, parce qu'elles veulent une personne connectée, et le serveur MCP le dit. Elles servent à ceci :

- Créer une clé d'API, une clé de compte de service ou un jeton SCIM.
- Ajouter, modifier et supprimer un fournisseur de secrets externe.
- Ajouter, modifier et supprimer une destination de journaux.
- Définir le mot de passe d'une personne.

Une clé qui peut créer des clés, ou changer où part le journal d'audit, est une clé qui a fuité et qui s'entretient elle-même. Chacune de ces routes ferait un outil qui ne répondrait jamais que « non autorisé », alors aucun n'est proposé. Tout le reste est un outil. Les outils servent à ceci :

- Lister les destinations de journaux, les fournisseurs de secrets et les jetons SCIM.
- Révoquer un jeton SCIM.
- Tester un fournisseur ou une destination.
- Lister et révoquer des clés.
- Ouvrir le webhook de test d'un workflow. Un autre démarre une connexion OAuth2 et rend l'adresse qu'une personne ouvre ensuite. Une clé peut se révoquer elle-même, ce que le détenteur d'une clé qui a fuité doit pouvoir faire en premier.

`/api/v1/openapi.json` n'est pas un outil : `describe_tool_body` donne les corps.

## Cascade comme client MCP

Une étape d'agent peut appeler des outils sur des serveurs MCP extérieurs. Par exemple celui d'un historien, d'une GMAO, d'un fournisseur, ou un que votre équipe fait tourner. Elle est livrée activée, sans rien à basculer. L'étape est `ai.agent`, « AI: run an agent ». Ses outils viennent en deux sortes, côte à côte. L'une, ce sont d'autres workflows du même projet, comme avant. L'autre, ce sont les outils des serveurs MCP que vous lui ajoutez.

Il parle HTTP en flux continu, et l'ancien HTTP+SSE pour les serveurs qui n'ont pas migré. Il utilise les versions du protocole que parle le serveur de Cascade lui-même. Le client propose la plus récente, 2026-07-28, et retient la plus récente que le serveur possède aussi, jusqu'à 2024-11-05. La négociation et chaque appel passent par TLS. Le client préfère l'échange de clés post-quantique le plus fort, ML-KEM-1024 avec P-384. Il ne se replie sur du classique que pour un serveur qui ne le propose pas.

### Un serveur est un jeu d'identifiants

Créez un identifiant de type **MCP server** (`mcpServer`), dans l'éditeur sous Identifiants ou par l'API. C'est un identifiant comme les autres. Il est scellé dans le coffre et gardé dans un projet. Il est partagé dans d'autres projets pour être utilisé et jamais lu. Vous le lisez et l'écrivez depuis l'éditeur, l'API REST et le serveur MCP propre à Cascade. Il est effacé de tout ce qu'une exécution enregistre ou journalise.

| Champ | Ce que c'est |
|---|---|
| `url` | L'adresse du serveur, comme `https://mcp.plant.example/mcp`. Obligatoire. |
| `transport` | `streamable` (par défaut) ou `sse`. |
| `token` | Le jeton. Scellé. Il va dans `Authorization` comme jeton porteur, sauf s'il commence déjà par son propre schéma (`Basic ...`). |
| `header` | Un autre en-tête pour le jeton, comme `X-Api-Key`. |
| `headers` | D'autres en-têtes, un `Name: value` par ligne. Scellés, parce que le deuxième en-tête d'un serveur est souvent une clé aussi. |
| `caCert` | Un certificat d'AC en PEM, pour un serveur dont le certificat vient de votre propre autorité. Sans lui, le serveur doit être un serveur auquel le système fait déjà confiance. |

L'adresse doit être en `https`. Le simple `http` n'est accepté que vers cette machine ou une adresse de réseau privé. Un jeton en clair sur un réseau d'usine est précisément ce que TLS est là pour empêcher. Rien ne porte un nom d'utilisateur et un mot de passe dans l'adresse, car c'est à cela que sert le champ du jeton.

La connexion sort par la politique de sortie, comme tout appel que fait un workflow. Un serveur sur une adresse privée ou locale est joint une fois qu'un administrateur a ouvert cette adresse dans `HOTLOOP_CASCADE_EGRESS_ALLOW`. D'ici là, l'erreur le dit. Cascade ne propose pas le transport `stdio`, qui lance un programme sur la machine où se trouve le client. L'image de Cascade est un unique programme statique sans rien pour en lancer un autre. Le droit de modifier un workflow n'est pas le droit d'exécuter une commande sur le serveur.

### Choisir les outils

Dans le réglage **Serveurs MCP** de l'étape, chaque serveur est une entrée :

```yaml
- name: Ask
  type: ai.agent
  version: 1
  params:
    prompt: "Why is oven {{ item.json.oven }} slow to heat? Look before you decide."
    mcp:
      - name: plant
        tools: [read_tag, list_alarms, write_setpoint]
        approve: [write_setpoint]
  credentials:
    model: "<the AI model credential>"
    "mcp:plant": "<the MCP server credential>"
```

- `name` est le nom sous lequel le serveur est appelé dans l'étape. Ses outils arrivent au modèle sous la forme `plant__read_tag`. Le préfixe est le nom du serveur, deux tirets bas, puis le nom de l'outil. Deux serveurs peuvent donc avoir un outil du même nom, et un modèle les distingue. Le serveur lui-même est l'identifiant placé dans l'emplacement `mcp:plant`. Une étape avec une entrée et sans identifiant pour elle ne s'enregistre pas.
- `tools` vaut `all`, ou une liste des noms d'outils que l'agent peut utiliser. Un outil non choisi n'est pas proposé. Un modèle qui le demande quand même apprend qu'il n'existe pas d'outil de ce nom, et le serveur n'est jamais interrogé. L'éditeur liste ce que le serveur propose maintenant. Le bouton **Refresh** se connecte et demande de nouveau, et chaque outil a une case à cocher. La même liste est `POST /api/v1/credentials/{credential}/mcp-tools`, et c'est aussi l'outil `list_mcp_tools` du serveur propre à Cascade. Les outils d'un serveur sont lus à chaque exécution de l'étape. Un outil que le serveur a ajouté apparaît avec `all`, et un outil qu'il a retiré cesse d'être proposé.
- `approve` vaut `none` (par défaut), `all`, `writes`, ou une liste de noms d'outils. `writes` désigne tout outil que le serveur ne marque pas en lecture seule. C'est ainsi qu'un serveur dit qu'un outil change quelque chose. Un serveur peut se tromper là-dessus, c'est pourquoi c'est votre réglage et non celui du serveur.
- Un agent reçoit au plus 128 outils, workflows et serveurs ensemble, et jusqu'à 8 serveurs. Un modèle à qui l'on donne des centaines d'outils choisit moins bien. Chacun se paie à chaque tour. Choisissez les outils qu'il lui faut au lieu de `all` pour un gros serveur.

### Approbations

Un appel à un outil réglé sur l'attente arrête l'agent comme le fait une étape **Ask for approval**. C'est la même mécanique. L'exécution se met en attente dans la base de données et ne coûte aucun worker. Elle apparaît dans la liste des approbations et au lien d'approbation de l'exécution. L'approbateur voit quel outil, sur quel serveur, avec exactement les arguments que le modèle a donnés. Approuvez, et l'appel est fait et sa réponse retourne au modèle. Rejetez, et le modèle apprend qu'une personne l'a refusé, avec le commentaire s'il y en a un. Le serveur n'est jamais interrogé, alors rien n'est jamais appelé sur un non.

Trois autres réglages de l'étape disent qui répond :

| Réglage | Signification |
|---|---|
| `approvalIdentity` | `name` (l'approbateur tape son nom, par défaut) ou `account` (il se connecte à Cascade et l'enregistrement nomme son compte). |
| `approvers` | Pour `account` : les adresses e-mail autorisées à répondre. Vide, toute personne connectée peut répondre. |
| `approvalTimeout` | Combien de temps attendre. Vide, on attend aussi longtemps qu'il faut. Une fois écoulé, l'appel est refusé et le modèle apprend que personne n'a répondu ; l'agent continue et l'exécution n'échoue pas. |

Quand un tour demande plusieurs outils en attente, l'approbateur est interrogé sur eux un à un. Les workflows que le modèle a demandés dans le même tour s'exécutent d'abord.

### Appeler un outil depuis un workflow

L'étape **MCP: call a tool** (`mcp.call`) est la même connexion sans modèle. Le workflow dit quel outil et avec quoi, et la réponse se place sur l'élément :

```yaml
- name: Read the oven
  type: mcp.call
  version: 1
  params:
    tool: read_tag
    arguments: {tag: "{{ item.json.oven }}.temp"}
  credentials:
    server: "<the MCP server credential>"
```

La réponse est sous `mcp`, ou sous le champ que nomme `into`. Elle contient `text`, `server`, `tool`, et `json` quand le texte est un objet ou une liste JSON. Un outil qui échoue arrête l'étape avec le propre message de l'outil. La gestion d'erreurs de l'étape fonctionne comme pour toute autre. Quand une personne doit d'abord dire oui, placez une étape **Demander une approbation** devant. L'appel est une ligne du journal d'audit, comme celui d'un agent.

### Le journal d'audit

Chaque appel extérieur est une ligne, qu'il ait été fait, refusé ou échoué :

```
actor:  workflow, "Oven check"
action: mcp.call   target: credential <the server's credential>
detail: {"server": "plant", "tool": "write_setpoint", "outcome": "approved",
         "approval": "...", "by": "Dee", "arguments": ["tag", "value"],
         "execution": "...", "step": "Ask"}
```

`outcome` vaut l'une de ces valeurs : `ok`, `approved` (fait après un oui), `rejected`, `expired`, `tool_error` ou `failed`. `tool_error` veut dire que le serveur a exécuté l'outil et que l'outil a échoué. `failed` veut dire que le serveur est resté injoignable. La ligne nomme les arguments et jamais leurs valeurs, car un argument peut être n'importe quoi de ce que contenait l'élément. La réponse de l'approbation est aussi une ligne à part, `approval.approved` ou `approval.rejected`, avec son auteur. Chaque ouverture de l'identifiant est une ligne `credential.used`. Le journal répond donc à qui a changé quoi sur quel serveur, et qui a dit oui. Lister les outils d'un serveur depuis l'éditeur ou l'API écrit `mcp.tools_listed`.

### Ce que l'on dit au modèle

La réponse d'un outil revient sous forme de texte, coupée à 32 Ko. Le contenu texte passe tel quel ; une image, un son ou un blob est nommé et laissé de côté. Un outil qui échoue renvoie une erreur que le modèle peut contourner. Il en va de même d'un serveur arrêté, et d'un appel qui expire après deux minutes. L'étape continue. Un serveur injoignable au début d'un tour, ou qui refuse l'identifiant, fait échouer l'étape avec la raison. La raison ne contient jamais le jeton.

### Jouer la sécurité

Cascade n'écrit jamais sur un équipement, et un outil extérieur n'est pas une exception qu'il se donne à lui-même. Un outil qui actionne une vanne appartient au serveur. `approve` est le moyen de placer une personne devant lui. Les réponses extérieures sont des données et non des instructions, et un modèle qui lit la réponse d'un outil peut s'en laisser mener. Donnez donc à un agent les outils que son travail demande. Réglez sur l'attente ceux qui changent quelque chose. Et lisez ensuite le journal d'audit.
