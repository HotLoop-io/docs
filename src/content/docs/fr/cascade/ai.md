---
title: "Étapes d'IA"
description: "Interrogez un modèle à vous ou à votre clé, ou laissez un agent utiliser vos workflows comme outils, sans rien envoyer hors de ce que l'identifiant nomme."
---

:::note[Couvre aussi ce qui arrive]
Une partie de cette page est plus récente que HotLoop Cascade 1.9.5 : les [notes de version](/fr/releases/) disent ce que contient votre installation.
:::

Deux étapes interrogent un modèle de langage. **AI: ask a model** (`ai.chat`) obtient une réponse, tandis que **AI: run an agent** (`ai.agent`) travaille vers un objectif. Les outils d'un agent sont vos autres workflows et les outils de serveurs MCP extérieurs.

Le modèle est le vôtre. Un identifiant de type **AI model** dit où il s'exécute et lequel utiliser. Rien dans Cascade n'envoie un prompt ailleurs. Il n'y a ni service hébergé, ni compte chez nous, ni rien à activer. Vous exécutez un modèle sur une machine qui vous appartient, ou vous utilisez un service hébergé avec votre propre clé. Chaque appel passe par la politique de sortie comme tout autre appel sortant. Un modèle de votre réseau d'usine est autorisé, par nom d'hôte ou CIDR, dans `HOTLOOP_CASCADE_EGRESS_ALLOW`.

## L'identifiant

| Champ | <span class="sr-only">Détails</span> |
|---|---|
| Protocole | `openai` (par défaut) parle le protocole chat completions d'OpenAI, que servent aussi Ollama, vLLM, llama.cpp et LM Studio. `anthropic` parle le protocole de messages d'Anthropic. |
| URL du serveur | Vide, elle utilise celle du fournisseur (`https://api.openai.com/v1`, `https://api.anthropic.com`). Pour un modèle local, son adresse avec le chemin de version, comme `http://ollama.plant.lan:11434/v1`. |
| Clé d'API | Un secret, scellé dans le coffre. Vide pour un modèle local. |
| Nom du modèle | Le modèle à interroger, comme `qwen2.5:1.5b` ou `gpt-4.1`. Une étape peut le remplacer. |

## Interroger un modèle

```yaml
- name: Summarize
  type: ai.chat
  version: 1
  params:
    system: You write one plain sentence for a shift handover.
    prompt: "Alarm on {{ item.json.line }}: {{ item.json.message }}"
    temperature: 0
  credentials:
    model: my-model
```

La réponse va sous `ai` sur l'élément, et `into` change l'endroit. Elle contient `ai.text`, `ai.model`, `ai.finishReason` et `ai.usage.inputTokens` et `outputTokens`. Avec `output: json`, on demande un objet JSON au modèle. Un `schema` fait tenir cette forme aux serveurs qui en imposent une, si bien que `ai.json` contient l'objet analysé. Une réponse qui n'est pas du JSON arrête l'étape avec ce que le modèle a écrit.

### Se souvenir d'une conversation

`ai.chat` et `ai.agent` acceptent `conversation`, une expression pour l'id du chat ou du ticket (`{{ item.json.chat }}`). Avec elle, l'étape charge ce qui a été dit sous cette clé avant le premier tour. Elle enregistre la conversation après le dernier. La réponse à un deuxième message connaît donc le premier. Sans elle, rien ne change.

`memoryTurns` (20 par défaut) est le nombre de tours gardés mot pour mot. Au-delà, le même modèle replie les tours les plus anciens en un court résumé. Le résumé va ensuite dans les instructions. Un tour est le message d'une personne et tout ce qui suit, donc aucun appel d'outil n'est conservé sans sa réponse.

Les exécutions sur une même clé passent à tour de rôle. Une exécution tient la conversation pendant qu'elle travaille et la suivante attend. Un chat ou un agent en attente est suspendu dans la base de données et ne retient aucun worker. Il reprend quelques secondes après la fin du verrou. Une exécution qui échoue le relâche aussitôt, et un verrou perdu expire au bout de cinq minutes.

Une conversation est conservée dans la base de données, compressée, par projet. Les politiques de masquage du projet et les secrets que l'exécution a ouverts en sont retirés avant l'écriture. `conversationKeep` dit combien de temps après son dernier tour elle est oubliée. Vide, il suit le paramètre de conservation de l'instance, et s'il n'y en a pas elle est gardée.

`GET /api/v1/projects/{project}/conversations` (`list_conversations`) liste les clés. Il montre leurs tours, leur taille et leur expiration, et jamais ce qui a été dit. `DELETE .../conversations?key=` (`delete_conversation`, avec un motif) en efface une, si bien qu'un client peut faire supprimer l'historique d'une personne. C'est une action `execution.delete` et une ligne `conversation.deleted` dans le journal d'audit.

### Envoyer des images et des fichiers au modèle

`ai.chat` et `ai.agent` acceptent `attachments`. Ils nomment les pièces jointes binaires de l'élément à envoyer avec le prompt, comme `[photo]`, ou une expression :

```yaml
    prompt: What does the label on this part say?
    attachments: [photo]
```

Une image (PNG, JPEG, GIF ou WebP) part comme partie image. C'est une URL de données sur le protocole OpenAI et un bloc image sur celui d'Anthropic. Un PDF part comme bloc document sur le protocole d'Anthropic. Sur le protocole OpenAI, il part sous forme de texte, lu comme le lit `file.pdfText`. Un fichier texte, JSON ou XML part comme texte. Tout le reste arrête l'étape, et le message dit ce qu'on envoie à un modèle. `maxAttachmentMB` (20 par défaut) plafonne les fichiers d'une requête. Au-delà, l'étape s'arrête avant que rien ne soit envoyé.

Un message garde une référence à chaque fichier et jamais ses octets. Cela vaut dans une conversation et dans les tours enregistrés d'un agent. Les octets sont lus dans le magasin de blobs quand un tour est fait. Une conversation qui survit au blob d'un fichier reçoit une ligne disant que le fichier n'est plus conservé. Un serveur peut refuser une image parce que le modèle ne voit pas (un 400 qui nomme les images ou la vision). L'étape s'arrête alors et le dit, au lieu d'afficher les mots du serveur. Cela a été essayé avec un vrai Ollama et un petit modèle de vision. Les formes de requêtes ont été essayées avec des serveurs écrits d'après la documentation d'OpenAI et d'Anthropic.

### Un GPU qui démarre quand il le faut

`gpu.ensure` démarre, arrête, lit ou attend un déploiement GPU que vous louez. Il fonctionne avec DeepInfra (identifiant **DeepInfra**, un id de déploiement) et RunPod (identifiant **RunPod**, un id de pod). Un modèle éteint quand personne n'en a besoin est allumé quand un workflow en a besoin.

```yaml
- name: Wake the GPU
  type: gpu.ensure
  version: 1
  params: {operation: ensureWarm, deployment: fkj843kjh8, waitFor: 15m}
  credentials: {gpu: deepinfra-key, model: my-vllm}     # the model slot is the AI model credential that points at it
```

* **ensureWarm** (par défaut) prend un bail sur le déploiement et regarde `/models` à l'adresse de l'identifiant du modèle. Quand elle ne répond pas, l'étape démarre le déploiement. DeepInfra utilise `POST /deploy/{id}/start`, et RunPod utilise `POST /v2/pods/{id}/action` avec `start`. Puis elle attend toutes les 15 secondes que le modèle réponde ou que `waitFor` (20 minutes) soit écoulé. L'attente est une suspension, donc un démarrage à froid de cinq minutes ne retient aucun worker. Une exécution qui abandonne relâche son bail.
* **start**, **stop** et **status** font exactement cela. `status` dit `running`, `starting`, `stopping` ou `stopped`, le mot du fournisseur, et combien de baux sont ouverts.
* **release** rend le bail de l'exécution. Un bail jamais relâché expire après `leaseFor` (une heure).
* **stop** n'aboutit que si aucune exécution ne tient de bail sur le déploiement. Le déploiement doit aussi être inutilisé depuis `idleFor` (10 minutes). Sinon l'étape réussit avec `stopped: false` et le motif, si bien qu'un workflow n'arrête jamais un GPU qu'un autre utilise. `start` et `stop` écrivent chacun une ligne d'audit (`gpu.start`, `gpu.stop`).

`docs/examples/gpu-idle-stop.yaml` est un workflow planifié. Il appelle stop toutes les dix minutes, ce que les baux rendent sûr. Les modèles de repli et les budgets fonctionnent avec lui. Mettez un second modèle dans `fallbacks`, et un workflow qui tient un bail couvre les minutes où un GPU chauffe.

### Ce que coûtent les modèles

Chaque appel à un modèle (un chat, un tour d'agent, un embedding, un rerank) est une ligne de `ai_usage`. La ligne contient le projet, le workflow, l'exécution et l'étape. Elle contient aussi l'identifiant et le modèle qui ont répondu, et les jetons que le serveur a indiqués. Prometheus reçoit `cascade_ai_tokens_total{project,model,direction}`. Mettez un prix sur l'identifiant **AI model**, en dollars par million de jetons d'entrée et de sortie. L'usage est alors aussi montré en dollars, et un identifiant sans prix compte 0. Les chiffres sont dans Insights, sous Model use. Ils sont aussi dans `GET /api/v1/ai-usage` (`get_ai_usage`), regroupés par `model`, `project`, `workflow`, `credential` ou `day`.

Un projet peut avoir des budgets. Définissez-les avec `PUT /api/v1/projects/{project}/ai-budgets` (`set_ai_budgets`). Lisez-les avec `GET` (`list_ai_budgets`), qui montre aussi ce que la période a consommé et quand elle se réinitialise. Chacun est quotidien ou mensuel (UTC), en jetons ou en dollars, pour tout le projet ou un identifiant :

* Une limite **soft** écrit une ligne d'audit `ai.budget.soft` une fois par période. Elle lance aussi le `alertWorkflow` du budget. C'est un workflow du projet qui commence par **When another workflow runs this one**. Il reçoit le budget et la consommation comme élément.
* Une limite **hard** est vérifiée avant chaque appel. `hardAction: stop` fait échouer l'étape avec le motif. `park` fait attendre dans la base de données une étape de chat, d'agent, de récupération ou d'embedding. Elle continue quand la période se réinitialise. Un appel déjà parti n'est jamais coupé, et il est compté quand il se termine.

### Quand le modèle est en panne

`ai.chat` et `ai.agent` acceptent `fallbacks` : d'autres identifiants AI model, dans l'ordre.

```yaml
    fallbacks: [backup_gpu, hosted]
  credentials:
    model: my-model
    "fallback:backup_gpu": second-vllm
    "fallback:hosted": hosted-key
```

Le premier modèle peut être injoignable, trop lent, répondre 429 ou échouer avec un 5xx. On demande alors la même chose au suivant. Un refus qu'un autre modèle ne ferait que répéter arrête l'étape, si bien qu'un repli ne cache jamais une erreur. Cela couvre un 400, un prompt que le modèle refuse et une adresse que la politique de sortie ferme. `ai.model` sur l'élément nomme le modèle qui a répondu. Un agent peut passer à un autre modèle entre deux tours, parce que ses messages enregistrés n'appartiennent à aucun protocole. Les embeddings n'ont pas de repli, car les vecteurs de deux modèles n'ont pas leur place dans une même table.

## Exécuter un agent

```yaml
- name: Find out
  type: ai.agent
  version: 1
  params:
    prompt: "What is oven {{ item.json.oven }} at? Use the tool, then answer in degrees C."
    tools:
      - name: read_oven
        description: Reads the current temperature of an oven, in degrees C.
        workflow: 0197b2a4-....
        parameters:
          type: object
          properties: {oven: {type: integer}}
          required: [oven]
    maxTurns: 6
  credentials:
    model: my-model
```

Chaque outil est un workflow du même projet qui commence par **When another workflow runs this one**. Quand le modèle demande un outil, Cascade exécute ce workflow avec les arguments donnés par le modèle comme un seul élément. Il attend l'exécution et renvoie au modèle la dernière sortie comme résultat de l'outil. Un outil qui échoue revient comme une erreur que le modèle peut lire et à laquelle il peut réagir. Un nom que l'étape n'a jamais proposé revient de la même façon. Cela se répète jusqu'à ce que le modèle réponde sans demander d'autre outil. Cela s'arrête aussi quand `maxTurns` (de 1 à 50, 10 par défaut) est atteint.

Entre les tours, l'exécution attend dans la base de données, pas dans un worker. Un outil qui prend une heure ne coûte rien, et un redémarrage ne perd que le tour en cours. Chaque élément est sa propre conversation. Le résultat est sur l'élément sous `ai` : `text`, `turns`, `toolCalls` (les noms, dans l'ordre), `model` et `usage`.

Comme un outil est un workflow, il a les permissions de son propre projet et ses propres identifiants. Il apparaît aussi dans la liste des exécutions comme n'importe quelle autre exécution. Ne donnez à un agent que les outils que vous donneriez à une personne sur ce poste.

### Un outil de workflow qui attend une personne

Un outil qui envoie, paie ou écrit peut porter `approve: true` :

```yaml
    tools:
      - name: send_quote
        description: Emails the quote to the customer.
        workflow: 0197b2a4-....
        approve: true
```

L'appel met l'exécution en attente dans la base de données, et une personne est sollicitée. La question nomme l'outil, le workflow et les arguments exacts donnés par le modèle. Un oui lance le workflow, tandis qu'un non dit au modèle qu'une personne a refusé, avec le commentaire. Elle utilise l'`approvalIdentity`, les `approvers` et l'`approvalTimeout` de l'étape. La page d'approbation et les lignes d'audit sont les mêmes que pour un outil MCP qui attend. Elle ajoute une ligne `agent.tool` qui dit ce qui a été décidé et par qui. La ligne nomme les arguments et n'en montre jamais les valeurs. Les outils qui n'exigent aucune approbation s'exécutent en premier dans un tour. Chaque appel retenu est soumis à une personne à la fois. Un redémarrage pendant qu'une question attend ne perd rien.

### Répondre à une personne pendant que le modèle écrit encore

Une personne qui attend devant une bulle de chat ou une réponse vocale ne peut pas attendre une réponse entière. Activez **Stream** sur l'agent et lancez le workflow depuis un déclencheur webhook dont **Answer** est `stream`. La requête reste ouverte, et l'appelant reçoit des événements envoyés par le serveur au fil de l'exécution.

| Événement | Ce qu'il porte |
|---|---|
| `start` | L'id de l'exécution. |
| `turn` | Un tour de l'agent commence (`item`, `turn`). Jetez le texte que vous gardez pour ce tour, car un redémarrage ou un repli le renvoie. |
| `text` | Un morceau de ce que le modèle écrit (`text`). |
| `tool_start`, `tool_end` | Un outil démarre puis se termine, qu'il s'agisse d'un autre workflow ou d'un outil MCP. Il porte ses arguments et ce qui est revenu (`name`, `id`, `ok`, `result`). |
| `approval` | Un appel attend une personne, avec la page où répondre (`url`). Le flux reste ouvert pendant que l'exécution attend, jusqu'au délai du webhook. |
| `done` | L'exécution est terminée et son résultat est dans `result`, comme `whenDone` le répondrait. |
| `error` | L'exécution a échoué, avec la raison. |
| `timeout` | Le délai du webhook est écoulé et l'exécution continue. Elle se termine quand même. |

Le modèle est lu comme un flux d'événements. Cela fonctionne avec le protocole OpenAI, qu'Ollama, vLLM et llama.cpp envoient aussi, et avec celui d'Anthropic. Les premiers mots arrivent donc chez l'appelant pendant que le modèle écrit encore. L'exécution est enregistrée après chaque tour terminé, comme toujours, et rien n'est enregistré mot par mot. Un redémarrage au milieu d'un tour reprend au dernier tour terminé. Un outil déjà terminé n'est pas relancé. Les appels d'outils restent des sous-workflows, donc durables, et une approbation met toujours l'exécution en attente.

L'étape écrit les événements dans la base de données et le webhook les y lit, si bien qu'ils traversent les pods. Dans une version scindée, les pods du webhook tiennent les requêtes des appelants. Les workers exécutent les tours, si bien qu'un chat en direct n'attend jamais derrière des exécutions en masse en file. Un appelant qui raccroche ne change rien à l'exécution, qui se termine avec son enregistrement complet. Un proxy placé devant doit laisser passer les événements au fur et à mesure. La réponse porte `X-Accel-Buffering: no`, que nginx respecte. Les événements d'une exécution disparaissent avec elle.

Sans ce réglage, un agent travaille comme il l'a toujours fait.

### Outils d'un serveur MCP

Le réglage `mcp` de l'agent ajoute les outils de serveurs MCP qu'exploite quelqu'un d'autre, à côté des outils de workflow :

```yaml
    mcp:
      - name: plant
        tools: [read_tag, write_setpoint]
        approve: [write_setpoint]
  credentials:
    model: my-model
    "mcp:plant": my-plant-server
```

Un serveur est un identifiant de type **MCP server**, de sorte que le coffre d'identifiants scelle son adresse et son jeton. Vous choisissez ceux de ses outils que l'agent peut utiliser. Vous choisissez aussi ceux qui attendent l'approbation d'une personne avant d'être appelés. Ces approbations sont les mêmes que celles d'une étape **Ask for approval**. Elles utilisent la même page et le même enregistrement, et chaque appel est une ligne du journal d'audit. La page MCP contient tout cela sous « Cascade as an MCP client ».

## Recherchez dans vos propres documents

Quatre étapes et une table forment une recherche privée sur des documents, avec le modèle et la base de données qui vous appartiennent. Rien ici n'envoie de texte ailleurs que là où les identifiants le nomment.

```
trigger -> doc.convert (Office files, scans) or file.pdfText (PDFs with text)
        -> doc.chunk -> ai.embed -> ai.index          (put a document in)
trigger -> ai.retrieve -> ai.chat / ai.agent           (ask a question)
```

**La table.** Chaque passage porte les groupes qui peuvent le lire. Voici le schéma attendu par les étapes, avec les noms de colonnes qu'elles prennent par défaut :

```sql
CREATE EXTENSION IF NOT EXISTS vector;
CREATE TABLE chunks (
  id            bigserial PRIMARY KEY,
  source_id     text   NOT NULL,       -- which document
  chunk_index   int    NOT NULL,       -- its place in it
  content       text   NOT NULL,
  title_path    text,                  -- "Manual > Reset"
  embedding     vector(384) NOT NULL,  -- the length your embedding model makes
  access_groups text[] NOT NULL,       -- who may read it
  UNIQUE (source_id, chunk_index)
);
CREATE INDEX ON chunks USING hnsw (embedding vector_cosine_ops);
CREATE INDEX ON chunks USING gin (access_groups);
CREATE INDEX ON chunks USING gin (to_tsvector('simple', content));  -- for hybrid search
```

**Embed (`ai.embed`).** Envoie l'`input` de chaque item à `/embeddings` sur le serveur de l'identifiant du modèle. Ollama, vLLM et llama.cpp le servent à la même URL de base que le endpoint de chat. L'étape envoie des lots de `batchSize` (64 par défaut). Elle place le vecteur sur l'item sous `into` (`embedding` par défaut) sous la forme `{embedding, model, dimensions, usage}`. Anthropic n'a pas de endpoint d'embeddings : l'étape s'arrête et le dit. Un texte que le modèle refuse arrête l'étape avec le numéro de son item. Une longue exécution dépose ses vecteurs en base toutes les quelques secondes. Un nouvel essai après un échec au 300e passage repart donc de la dernière requête qui a réussi.

**Chunk (`doc.chunk`).** Découpe un texte ou du Markdown en passages par `heading`, `paragraph` ou `size` (avec `overlap`), et jamais au milieu d'un mot. Une coupure tombe d'abord sur une ligne vide. Puis elle essaie la fin d'une phrase, une ligne et une espace, dans cet ordre. Les points finaux japonais et chinois comptent comme fin de phrase. Une suite sans aucune coupure sur `maxChars` caractères, comme une longue URL, est coupée au caractère. Chaque item a `sourceId`, `chunkIndex`, `text`, `titlePath` et `groups`. `groups` est obligatoire, car un passage qu'aucun groupe ne peut lire ne pourrait jamais être trouvé.

**Convert (`doc.convert`).** Envoie une pièce jointe à un serveur docling-serve et met le Markdown sur l'item. L'identifiant **Document conversion server** contient l'URL du serveur, et une clé d'API s'il en a une. Il sert pour Word, Excel, PowerPoint, les images et les scans. Un PDF avec du texte peut continuer à utiliser `file.pdfText`.

**Index (`ai.index`).** Fait un upsert des passages par document et par emplacement, dans une seule transaction. Il supprime aussi les passages de ces documents que la nouvelle version n'a plus. Lire un document modifié remplace donc ses propres passages et ceux de personne d'autre. Tous les passages d'un document doivent arriver dans la même exécution. Chaque exécution écrit une ligne d'audit `ai.index` (table et comptes, jamais de texte).

**Retrieve (`ai.retrieve`).** Calcule l'embedding de la question avec l'identifiant du modèle, ou prend un vecteur. Il trouve les `k` passages les plus proches dans la table par distance `cosine`, `l2` ou `inner`. Il renvoie un item par passage, ou un item avec une liste. Chacun porte `text`, `score` (plus haut, c'est plus proche), `source` et `metadata`.

`groups` est obligatoire, et une étape sans lui ne s'enregistre pas. L'étape filtre toujours sur la colonne des groupes d'accès des passages, dans chaque requête qu'elle fait. Une personne ne reçoit donc jamais le passage d'un autre groupe, même avec la recherche plein texte activée. Une valeur de `groups` absente à l'exécution arrête l'étape au lieu de chercher sans filtre. Une liste vide ne renvoie rien. Avec `permission: session`, l'étape définit plutôt une variable de session (`groupsSetting`) dans la même transaction en lecture seule. La politique de sécurité au niveau des lignes de la table la lit. Cela demande un login qui n'est pas superutilisateur, car PostgreSQL n'applique pas les politiques à ces derniers.

`hybrid: true` classe aussi selon les mots de la question, grâce à la recherche plein texte de PostgreSQL (`searchConfig`, `simple` par défaut). Il fusionne les deux listes par rang réciproque, si bien qu'on trouve aussi bien une référence de pièce qu'une idée voisine. Un identifiant **reranker** réordonne les `candidates` passages les plus proches et ajoute son propre `rerankScore`. C'est un identifiant de modèle d'IA dont le serveur répond à `/rerank`, comme vLLM le fait pour un modèle cross-encoder. Il change l'ordre et rien d'autre.

Un workflow de recherche (trigger, `ai.retrieve`, return) est un outil d'agent comme un autre. Un agent cherche donc dans vos documents sans aucun nouveau code.

## Testez un workflow avant qu'un changement passe en production

Un workflow qui répond avec un modèle change quand son prompt, son modèle ou ses outils changent. Pour savoir qu'il fait toujours le travail, on l'exécute sur des cas dont la réponse est connue. C'est ce que fait une évaluation. Elle exécute le workflow une fois pour chaque cas d'un jeu de données et note chaque réponse.

### Le jeu de données

Un jeu de données est un fichier JSON Lines conservé avec le workflow, un cas par ligne :

```
{"name": "small refund", "input": {"amount": 10}, "checks": [{"type": "contains", "path": "ai.text", "value": "approved"}]}
{"name": "large refund", "input": {"amount": 900}, "expected": {"route": "manager"}}
```

`input` est l'item avec lequel le workflow est exécuté. `expected`, quand il est présent, doit être égal à tout l'item de réponse. `checks` contient ce que la réponse doit satisfaire d'autre. Chacun reçoit un réussi ou un échec et un score de 0 à 1 :

| Vérification | Ce qu'elle demande |
|---|---|
| `exact` | La valeur à `path` est égale à `value`. |
| `contains` | Le texte à `path` contient `value`, ou la liste le contient. |
| `regex` | Le texte à `path` correspond à `pattern`. |
| `schema` | La valeur à `path` respecte le JSON Schema de `schema`. |
| `toolCalls` | Les `toolCalls` d'un agent contiennent les noms de `tools` dans cet ordre, avec d'autres appels permis entre eux. Avec `"strict": true`, ils contiennent exactement ceux-là. Sans `path`, il trouve la liste de l'agent. |
| `judge` | Un modèle note la réponse à `path` de 0 à 10 selon `rubric`, et la vérification réussit à `min` (0 à 1, 0.7 par défaut) ou plus. |

`path` est un chemin pointé dans l'item de réponse, comme `ai.text` ou `rows.0.name`. Vide, c'est tout l'item. Le score d'un cas est la moyenne de ses vérifications et il réussit quand elles réussissent toutes. Le score d'une exécution est la moyenne de ses cas. Un cas dont le workflow échoue compte comme échoué, avec la raison.

Conservez un jeu de données avec `PUT /api/v1/workflows/{workflow}/eval-dataset` (`set_eval_dataset`). Lisez-le avec `GET` (`get_eval_dataset`) et supprimez-le avec `DELETE` (`delete_eval_dataset`). Un jeu de données qui ne s'analyse pas, ou qui a un cas sans rien à vérifier, est refusé avec son numéro de ligne. Jusqu'à 1,000 cas.

### Lancez-le

**Evals: test a workflow** (`eval.run`) exécute un autre workflow du projet, une fois par cas. Ce workflow commence par **When another workflow runs this one**. Les cas s'exécutent comme des sous-workflows, `parallel` à la fois (4 par défaut, jusqu'à 32). Ils attendent dans la base de données comme les outils d'un agent. Ainsi une longue évaluation ne retient aucun worker et un redémarrage ne perd rien. Il prend un élément. Sa réponse porte le score de l'exécution, `score`, `passed`, `failed` et `pass`, plus les vérifications de chaque cas. `pass` signifie que le score a atteint `minScore` (0,8 par défaut). `failBelow` arrête l'étape quand le score est insuffisant. L'étape prend le jeu de données du workflow lui-même, ou ses propres `cases`.

Une vérification `judge` a besoin d'un identifiant de modèle d'IA dans l'emplacement **judge** de l'étape. Ses appels sont mesurés et budgétés comme tout autre appel de modèle.

`definition` exécute une version qui n'est pas enregistrée. Les cas l'exécutent et le workflow enregistré reste tel quel. L'exécution est conservée comme candidate pour la version qu'elle deviendrait. Quand cette définition est enregistrée, son score s'affiche face à la version enregistrée.

`POST /api/v1/workflows/{workflow}/evals` (`run_eval`) fait la même chose sans workflow pour porter l'étape. Il exécute le jeu de données, attend le résultat et le renvoie. Il accepte `dataset` pour des cas propres et `definition` pour un changement à noter avant l'enregistrement. Il accepte aussi `judge` pour l'identifiant, `parallel` et `timeoutSeconds`.

### Ce qu'a obtenu chaque version

Chaque exécution est conservée avec la version qu'elle a testée, avec les vérifications de ses cas et l'exécution qui a produit chaque réponse. Listez-les de la plus récente à la plus ancienne avec `GET /api/v1/workflows/{workflow}/evals` (`list_eval_runs`). Ouvrez-en une avec `GET /api/v1/evals/{run}` (`get_eval_run`).

La liste des versions (`GET .../versions`) porte le score le plus récent de chaque version. L'éditeur l'affiche à côté de la version tant que rien n'est sélectionné. Les exécutions d'une évaluation sont marquées `eval` et conservées aussi longtemps que les exécutions.

### La barrière sur une instance protégée

`PUT /api/v1/projects/{project}/eval-gate` (`set_eval_gate`) fixe un score minimal pour le projet. `requireDataset` refuse un changement sur un workflow qui n'a pas de jeu de données. Sur une instance protégée, un Git pull exécute alors le jeu de données de chaque workflow qu'il changerait. Il l'exécute sur la version que le pull enregistrerait, avant que le pull ne l'enregistre. Un score sous la barrière refuse ce workflow et indique le score et les cas réussis. Le workflow reste tel qu'il était. Un score à la barrière ou au-dessus le met en production, tandis que le jeu de données voyage avec le workflow. Un pull prend d'abord un `.eval.jsonl` modifié, de sorte que les cas arrivés avec un changement le jugent. Une instance protégée ne modifie pas les jeux de données à la main, pour la même raison qu'elle ne modifie pas les workflows.

Les jeux de données voyagent dans Git à côté de leurs workflows, sous la forme `name--id.eval.jsonl` dans le même dossier. Un push les écrit et un pull les prend, selon les mêmes règles que les workflows. Un changement d'un côté est reporté. Un changement des deux côtés est signalé et laissé tel quel, sauf si `force` dit quel côté l'emporte. Un jeu de données supprimé dans le dépôt est supprimé ici avec `prune`.
