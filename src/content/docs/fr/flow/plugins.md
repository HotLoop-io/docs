---
title: "Plugins sans npm"
description: "Un plugin est un module WebAssembly signé avec plafond mémoire, délai et descripteur, et il n'obtient aucun accès à l'hôte sauf si vous le lui accordez."
---

Un nœud communautaire Node-RED est un paquet npm. Il a besoin de Node.js sur le boîtier et, une fois installé, il s'exécute dans le processus même du runtime, avec tout ce que ce processus peut atteindre. Flow exécute un autre type de plugin. Un plugin est un module WebAssembly dans un bac à sable, avec un plafond de mémoire et un délai maximal. Il est livré avec un descripteur dont l'éditeur tire sa boîte de dialogue, et il est signé. Il n'obtient l'accès à l'hôte que lorsqu'il le demande et que vous l'accordez.

Pour vous, cela fait trois choses. Vous lisez tout le contrat d'un plugin dans un seul fichier JSON avant qu'il s'exécute. Le boîtier refuse tout ce qui n'est pas signé par une clé que vous avez choisie. Au pire, un plugin défectueux fait échouer ses propres messages.

## Ce qu'est un plugin

Un répertoire sous `<data.dir>/plugins/` (ou `plugins.dir`), nommé d'après le plugin, avec trois fichiers :

```
plugins/
  moving-average/
    plugin.wasm     the module
    plugin.json     the descriptor: name, dialog, capabilities, limits
    plugin.sig      an ed25519 signature over both
```

Chaque plugin devient un type de nœud, `wasm-<name>`, dans la section Function de la palette. Les plugins sont lus au démarrage de Flow, donc en ajouter ou en modifier un demande un redémarrage. Rien n'est lu au moment du message.

### Le module

L'ABI est celle du [README](/fr/flow/sandboxes/). `hotloop_flow_process` et `hotloop_flow_alloc` sont obligatoires, `hotloop_flow_free` est facultative, et tout circule en JSON. Un guest reçoit `{"msg": {...}, "config": {...}}` et renvoie `{"send": [[msgs for output 0], [msgs for output 1]], "status": {...}, "error": "...", "logs": [...]}`. Le guest ne reçoit pas une propriété du message qui n'est pas du JSON simple, comme le gestionnaire de réponse qu'un nœud HTTP In attache ou un tampon binaire. Le nœud la conserve et la remet sur chaque message que le guest envoie, sauf si le guest a lui-même défini cette propriété. Un plugin peut donc se placer entre un HTTP In et un HTTP Response. `config` est ce que contient la boîte de dialogue du nœud. Une `error` fait échouer le message vers un nœud Catch, et ce qu'il avait envoyé avant est tout de même envoyé.

Le module peut importer WASI et, s'il a déclaré une capacité de contexte, les deux fonctions de contexte ci-dessous. Toute autre importation est refusée au chargement du plugin, et le refus nomme l'importation.

### Le descripteur

`plugin.json` est lu de façon stricte. Un champ que Flow ne connaît pas est refusé, si bien qu'un `"capabilites"` mal orthographié est repéré et ne devient jamais un plugin qui n'aurait rien demandé en silence.

| Champ | <span class="sr-only">Détails</span> |
|---|---|
| `format` | `1`. Obligatoire. |
| `name` | Lettres minuscules, chiffres et tirets, 40 au plus, en commençant par une lettre. Doit correspondre au nom du répertoire, car c'est ce qu'utilisent `plugins.grants` et le fichier de flux. |
| `version` | Obligatoire. Affichée dans l'aide du nœud et dans `GET /plugins`. |
| `label`, `description`, `help` | Le libellé de la palette, une ligne, et du Markdown pour le panneau d'informations. |
| `inputs`, `outputs` | Les entrées doivent être 1. Les sorties de 0 à 16, 1 par défaut. |
| `props` | La boîte de dialogue. Les mêmes déclarations de propriétés que celles des nœuds intégrés, avec les types `string`, `text`, `number`, `bool`, `select`, `json` et `list`. Les identifiants, les références à des nœuds de configuration et les types d'éditeur de code sont refusés : un plugin n'a rien à y faire. |
| `capabilities` | L'accès à l'hôte qu'il demande. |
| `limits` | `memoryMiB` et `timeoutMs` qu'il souhaite par défaut. |

L'éditeur dessine la boîte de dialogue à partir de `props` sans aucun code du plugin dans le navigateur. Chaque nœud de plugin reçoit aussi un champ de nom, de limite mémoire et de délai. Ces trois noms sont réservés.

## Limites, et à quoi ressemble un piège

Chaque nœud de plugin a son propre plafond de mémoire et son propre délai maximal. Le descripteur du plugin fixe les valeurs par défaut : 16 MiB et une seconde quand il ne dit rien. Un nœud peut les modifier dans sa boîte de dialogue. `plugins.maxMemoryMiB` (64) et `plugins.maxTimeout` (5s) sont ce que le boîtier autorise au maximum. Un nœud qui demande plus que le boîtier n'autorise fait échouer le déploiement et indique quel réglage relever.

Un guest qui dépasse son plafond est interrompu par un piège. Un guest encore en cours à l'expiration de son délai est arrêté. Dans les deux cas, le message va au Catch le plus proche. L'instance est jetée pour que le message suivant reparte proprement, et aucun autre nœud n'est touché. Ce que voit le Catch dans `msg.error.message` :

```
plugin hog: wasm guest exceeded its memory limit (calling hotloop_flow_process): wasm error: out of bounds memory access
plugin spin: wasm guest timed out while calling hotloop_flow_process
```

Le plafond est réservé d'emblée. Un nœud avec un plafond de 64 MiB comptabilise 64 MiB du tas Go tant que son instance existe, que le guest y touche ou non. Agrandir un tampon en le copiant laisserait l'hôte en détenir brièvement plusieurs fois le plafond. Le test qui le prouve mesure ce qu'un appel a alloué au total (256 MiB pour un plafond de 256 MiB). Il vérifie aussi que le tas est revenu à son niveau de départ après le piège. Fixez donc les plafonds à ce dont un plugin a besoin, pas au plus grand nombre que vous pouvez taper.

## Capacités

Pas de capacité, pas d'accès. Chacune est branchée quand le descripteur la demande et que `plugins.grants` l'accorde à ce plugin par son nom.

| Capacité | Ce qu'elle donne | Sans elle |
|---|---|---|
| `clock` | Les vraies horloges murale et monotone. | L'invité voit une horloge de substitution qui commence au 2022-01-01 et n'a rien à voir avec celle de l'usine. |
| `random` | Les octets aléatoires du système d'exploitation. | La même séquence fixe à chaque fois. |
| `context.flow` | Lire et écrire le contexte de flux du flux propre au nœud. | Les fonctions de contexte n'existent pas pour lui. |
| `context.global` | Lire et écrire le contexte global. | Pareil. |

```yaml
plugins:
  trustedKeys: ["ed25519:..."]
  grants:
    stamp: [clock]
    remember: [context.flow]
```

Demander quelque chose qui n'est pas accordé n'échoue pas au moment du message, mais au déploiement. Le flux est refusé avec un 422 avant que rien ne soit écrit, les flux en cours ne s'en aperçoivent pas, et le message nomme le nœud et la ligne à ajouter :

```
the deploy was refused because of its plugins: node stamp (n1) is a wasm-stamp: the plugin asks for host access the operator has not granted: clock. Add it to plugins.grants.stamp, or remove the capability from the plugin
```

Un retour en arrière est un déploiement, donc un retour vers des flux qui utilisent un plugin dont l'autorisation a été retirée depuis est refusé de la même façon. Un plugin installé mais non autorisé apparaît quand même dans la palette, avec ses capacités dans son aide.

### Les fonctions de contexte

Un guest qui déclare une capacité de contexte peut importer ces fonctions du module `hotloop_flow`. Les valeurs circulent en JSON.

```
context_get(scope i32, keyPtr i32, keyLen i32, outPtr i32, outCap i32) -> i32
context_set(scope i32, keyPtr i32, keyLen i32, valPtr i32, valLen i32) -> i32
```

La portée est `0` pour le flux et `1` pour le global. `context_get` renvoie la longueur du JSON et l'écrit quand il tient dans `outCap`. Un guest qui reçoit plus que ce qu'il a offert réessaie avec un tampon plus grand. Une clé absente donne `-1`, et `-2` signifie refusé. Refusé couvre une portée non accordée, une clé ou un JSON incorrect, et un magasin qui a dit non. Un guest ne peut pas lire une portée qui ne lui a pas été accordée en essayant.

## Signature, et faire confiance à un éditeur

Un plugin est signé avec une clé ed25519. La signature couvre les deux fichiers, pas seulement le module, car c'est dans le descripteur qu'un plugin demande l'accès. Si l'on ne signait que le module, quiconque a un accès en écriture au répertoire pourrait ajouter une capacité à un plugin signé. Le message signé est :

```
hotloop-flow-plugin-v1
module sha256 <hex of plugin.wasm>
descriptor sha256 <hex of plugin.json>
```

Rien n'est consulté au chargement d'un plugin : ni réseau, ni journal de transparence, ni chaîne de certificats. La vérification porte sur la signature, la clé qu'elle nomme et votre liste de clés. C'est un choix délibéré pour un boîtier sur un réseau d'usine qui peut n'avoir aucune sortie. Cela signifie aussi qu'il n'y a pas de service de révocation : révoquer une clé, c'est la retirer de `plugins.trustedKeys` et redémarrer.

### En tant qu'éditeur

```bash
hotloop-flow plugin keygen -out acme            # acme.key (private) and acme.pub
hotloop-flow plugin sign -key acme.key plugins/moving-average
hotloop-flow plugin verify -trust acme.pub plugins/moving-average
```

`keygen` écrit une clé privée PKCS #8 et une clé publique PKIX au format PEM, les mêmes fichiers que produisent `openssl genpkey -algorithm ed25519` et `openssl pkey -pubout`. Il refuse d'écraser l'un ou l'autre, et il affiche l'id de la clé et la forme sur une ligne de la clé publique. Gardez la clé privée hors de git. Aucune clé n'est versionnée.

### En tant qu'opérateur

Sur le chart Helm, ce sont `plugins.trustedKeys`, `plugins.grants` et `plugins.volume`, dans [Déployer Flow](/fr/flow/deploying/).

Vous faites confiance à un éditeur en plaçant sa clé publique dans `plugins.trustedKeys`, ou dans `HOTLOOP_FLOW_PLUGIN_TRUSTED_KEYS`, séparées par des virgules. Chaque entrée est la ligne `ed25519:<base64>`, une clé publique PEM ou le chemin d'un fichier qui en contient une. Le chemin est la façon dont un Secret ou un ConfigMap monté entre :

```yaml
plugins:
  trustedKeys:
    - ed25519:/iYdLE7lAGb2YFglPYjhoPItgdiQ9xEPVMqQNrD8Hqg=
    - /etc/hotloop-flow/keys/acme.pub
```

Sans clé de confiance, tout plugin est refusé. Une clé impossible à analyser est une erreur de démarrage. La confiance se donne par clé et non par plugin, donc faire confiance à un éditeur, c'est faire confiance à tout ce qu'il signe. Ce qu'un plugin peut ensuite utiliser est une décision distincte, prise par nom dans `plugins.grants`.

## Quand il refuse

Un plugin qui ne se charge pas est consigné au démarrage et listé avec son motif dans `GET /plugins`. Il est absent de la palette, et il est nommé dans le refus lorsqu'un flux qui l'utilise est déployé. Un mauvais plugin n'empêche jamais le reste de Flow de démarrer. `hotloop-flow plugin verify` exécute les mêmes vérifications, de sorte qu'un éditeur voit ce que verrait un opérateur.

| Ce qui ne va pas | Ce qu'il dit |
|---|---|
| Pas de `plugin.sig` | `unsigned: plugin.sig is missing` |
| Module ou descripteur modifié après la signature | `signature does not match: plugin.wasm or plugin.json was changed after it was signed with key <id>, or the signature is damaged` |
| Signé par une clé à laquelle vous ne faites pas confiance | `signing key is not trusted: it was signed with key <id>, which is not in plugins.trustedKeys` |
| Aucune clé configurée | `signing key is not trusted: no trusted keys are configured, so no plugin can load (plugins.trustedKeys)` |
| Fichier de signature endommagé | `signature file is malformed: ...` |
| Descripteur avec un champ inconnu, un mauvais type ou une mauvaise capacité | `plugin.json is not valid: ...` nommant le champ |
| Le module importe quelque chose que l'hôte ne fournit pas | `the module is not usable: guest imports env.reach_out, which the host does not provide` |
| Le module utilise les fonctions de contexte sans déclarer de capacité | `the module is not usable: guest imports hotloop_flow.context_set but was not given a context capability` |
| Le nom du répertoire et `name` diffèrent | `the directory is called "x" and plugin.json says the plugin is "y"; they have to match` |

La signature est vérifiée avant l'analyse du descripteur et avant la compilation du module, donc un code non signé n'est jamais compilé.

## Les deux exemples

* `moving-average` est en Rust. Il fait la moyenne d'une mesure sur les N derniers messages et garde sa fenêtre dans sa propre mémoire. Il ne demande rien. `cargo build --locked --release --target wasm32-wasip1`, puis `plugin.wasm` est le `moving_average.wasm` produit.
* `stamp` est en TinyGo. Il ajoute l'heure à chaque message, donc il demande `clock`. Il se construit avec le propre conteneur de TinyGo, à l'aide de Podman : `podman run --rm -v "$PWD/stamp:/src:ro" -v "$PWD/out:/out" -w /src docker.io/tinygo/tinygo:0.43.0 tinygo build -target=wasip1 -buildmode=c-shared -o /out/plugin.wasm .`

Il en altère un et vérifie qu'il est refusé, et il échoue si les tests qui les chargent ont été ignorés.

Flow est une maison Go. L'hôte, la signature, la CLI et chaque test sont en Go, et l'exemple TinyGo est du Go. L'exemple Rust est là parce qu'un format de plugin qui ne marcherait que pour un seul langage ne serait pas un format de plugin. Rust est aussi le langage dans lequel une bibliothèque de traitement du signal est le plus souvent déjà écrite. C'est la raison écrite de l'unique exemple qui n'est pas en Go. Les crates avec lesquels il se compile sont `serde` et `serde_json`, tous deux sous licence permissive. Ils se compilent dans le module d'exemple et non dans Flow.

## Les plugins en pratique

* Les plugins ont été exécutés sur du matériel réel (2026-11-17).
* Sur Kubernetes, les fichiers du plugin arrivent par `plugins.volume`, n'importe quelle source de volume. Un ConfigMap contient un plugin jusqu'à sa limite de 1 MiB, si bien qu'un plugin de la taille de l'exemple TinyGo a besoin d'un claim.
* Un plugin n'a aucune capacité réseau : il ne peut pas faire de requête.
* Les tests Flow exécutent les plugins pour de vrai, dans le même processus enfant que tous les autres nœuds. Les capacités d'un plugin sont celles que le déploiement lui donnerait.
* `hotloop-flow test` lancé à la main depuis un shell ne charge pas les plugins. La barrière de déploiement et les exécutions de tests de l'éditeur, si.
