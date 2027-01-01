---
title: "SDK de connecteurs"
description: "Décrivez une API web dans un fichier et chaque appel devient une étape : la spécification publiée, les outils pour l'essayer et un index pour la partager."
---

Un connecteur est un fichier qui dit comment appeler une API web. Il dit où se trouve l'API, comment s'y connecter, ce que prend chaque appel et ce qu'il répond. Cascade transforme chaque opération en étape, sans code à écrire ni à exécuter. Le format est publié (`connector schema` affiche son JSON Schema) et versionné. Un connecteur écrit par n'importe qui s'exécute donc de la même façon sur tout Cascade qui lit la même version, et le binaire contient les outils pour en écrire, essayer, publier et installer un.

Un connecteur peut faire ce que fait une étape HTTP : appeler une API avec une connexion. Ce qu'il ajoute, c'est un appel nommé, des entrées qui forment un formulaire dans l'éditeur, une connexion qui est un type d'identifiant à part entière, et le partage sous forme de fichier.

## Où ils se trouvent

Les fichiers de connecteur sont lus une fois, au démarrage, depuis `HOTLOOP_CASCADE_CONNECTORS_DIR` (le dossier `connectors` du répertoire de données par défaut). Un fichier illisible est ignoré avec un avertissement dans le journal qui dit ce qui ne va pas, pendant que les autres se chargent. Redémarrez pour prendre en compte une modification. `hotloop-cascade connector list` dit ce qui se trouve dans le dossier. Chaque opération est un type d'étape nommé `<connector>.<operation>`. L'identifiant du connecteur, s'il en a un, est un type d'identifiant à part entière dans l'écran Credentials.

Chaque appel passe par la politique de sortie, donc une API de votre réseau d'usine doit être autorisée (`HOTLOOP_CASCADE_EGRESS_ALLOW`). Un connecteur ne peut atteindre que l'unique adresse de base qu'il nomme, et un chemin ne peut pas en sortir.

## Le fichier

```yaml
connector: 1                 # the spec version; a build refuses one it doesn't read
name: acme-erp               # lowercase letters, digits, dashes; the steps are acme-erp.<operation>
title: Acme ERP
version: 1.2.0
description: Orders and parts from the Acme ERP.
credential:                  # optional: the login the steps use
  title: Acme ERP login
  fields:
    - {name: baseUrl, title: Base URL, required: true}
    - {name: token, title: API token, secret: true, required: true}
base: credential.baseUrl     # an https:// address, or credential.<field>
auth: {type: bearer, field: token}
headers: {X-Client: cascade} # sent on every call
operations:
  - name: getOrder
    title: Get an order
    method: GET              # GET, POST, PUT, PATCH or DELETE
    path: /orders/{id}
    params:
      - {name: id, title: Order id, in: path, required: true}
      - {name: expand, in: query, kind: boolean}
  - name: listOrders
    title: List orders
    method: GET
    path: /orders
    result: {path: data, each: true}
    paginate: {type: cursor, param: cursor, next: meta.next}
  - name: createOrder
    title: Create an order
    method: POST
    path: /orders
    params:
      - {name: customer, in: body, required: true}
      - {name: quantity, in: body, kind: integer}
      - {name: Idempotency-Key, in: header}
```

**auth** vaut `none`, `bearer` (`field` contient le jeton), `header` (`name` et `field`), `query` (`name` et `field`) ou `basic`. Pour le dernier, `username` et `password` nomment les champs de l'identifiant. Les secrets restent dans l'identifiant ; le fichier n'en contient jamais.

**params** sont les entrées d'une opération et deviennent le formulaire de l'étape. `in` dit où va chacune. `path` remplit `{name}` dans le chemin, échappé, et doit être obligatoire. Les autres emplacements sont `query`, `header` et `body`, qui est un champ de l'objet JSON envoyé. `kind` vaut `string` (par défaut), `text`, `number`, `integer`, `boolean`, `object`, `list` ou `options` (avec `options: [a, b]`). Un objet ou une liste va dans le corps. Une valeur qui ne correspond pas à son type, ou une valeur obligatoire vide, arrête l'étape avant que rien ne soit envoyé. Comme toute entrée d'étape, un paramètre peut être une expression.

**result** dit où sont les éléments. Sans `result`, la réponse est l'élément. Une valeur seule est `{"value": ...}`, un texte est `{"body": ...}` et une réponse vide est `{"status": 204}`. `path` est un chemin pointé dans la réponse. Avec `each: true`, la liste qui s'y trouve devient un élément par entrée, c'est ainsi qu'une étape produit de nombreux éléments. Une réponse `null` là où une liste est attendue est une liste vide.

**paginate** parcourt une liste pour vous, pour un GET avec `result.each`. `type: cursor` envoie le curseur dans le paramètre de requête `param` et lit le suivant dans la réponse à `next`. Il s'arrête quand il est vide ou absent. `type: page` compte à partir de `start` (1) et s'arrête sur une page sans éléments. L'un comme l'autre s'arrête à `maxPages` (100).

Un appel échoué est une étape échouée avec ce que l'API a dit, classée comme le font les connecteurs intégrés. La politique de reprise de l'étape réessaie un 429 ou un 5xx, laisse un 4xx et respecte un `Retry-After`. L'URL n'est jamais mise dans un message, car elle peut porter une clé.

## En écrire un

```bash
hotloop-cascade connector init acme -o acme.yaml     # a starting point
hotloop-cascade connector validate acme.yaml         # everything wrong with it, in one list
hotloop-cascade connector call acme.yaml getOrder \
    --param id=7 --credential baseUrl=https://erp.plant.lan --credential token=... \
    --allow erp.plant.lan                            # try one operation against the real API
hotloop-cascade connector schema > connector.schema.json   # for your editor
```

`call` exécute l'opération comme le ferait une étape, avec le même code, et affiche une ligne JSON par élément.

## Publier et installer

Un index est un fichier statique que n'importe qui peut héberger à côté des fichiers de connecteur, sans rien qui tourne derrière :

```bash
hotloop-cascade connector index ./published -o ./published/index.yaml
```

`index` lit chaque fichier de connecteur du dossier, vérifie chacun et les liste avec un SHA-256 chacun. Mettez le dossier sur n'importe quel serveur web. Sur un hôte Cascade :

```bash
hotloop-cascade connector install acme --index https://plant.example/connectors/index.yaml
hotloop-cascade connector install acme --index ... --version 1.1.0
```

`install` récupère l'index, choisit la version (la plus récente par défaut) et récupère le fichier à côté de l'index. Il refuse le fichier si son empreinte n'est pas celle de l'index ou si son nom et sa version ne sont pas ceux demandés. Il vérifie ensuite le fichier par rapport à la spécification, et seulement alors l'écrit dans le répertoire des connecteurs. Redémarrez Cascade pour le charger. Vous nommez l'index une seule fois, quand vous lancez `install`, et Cascade n'en récupère jamais un de lui-même.
