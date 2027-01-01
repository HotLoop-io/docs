---
title: "Deux bacs à sable dans HotLoop Flow"
description: "Comment le nœud Function et le bac à sable WebAssembly sont cloisonnés, ce que chacun peut toucher, et comment un plugin tourne dans le second."
---

Le nœud Function s'exécute sur l'interpréteur JavaScript (voir [Posture de sécurité](/fr/flow/security/)). Un appel coûte de 11.6 à 13.7 µs, mais ce n'est pas une frontière face à la mémoire. Une fonction qui alloue dans une boucle fait grossir le tas de Go jusqu'à la mort du pod, et tout ce que l'interpréteur JavaScript peut faire est un délai d'expiration à l'horloge.

Sa mémoire linéaire a un plafond strict, et un invité qui alloue au-delà reçoit un piège tandis que l'hôte poursuit sans broncher. Cela coûte de 184 à 196 µs par appel, soit quinze à seize fois un appel de l'interpréteur JavaScript. Cela vaut le coup exactement quand vous exécutez du code auquel vous ne faites pas entièrement confiance, et pas autrement.

Un flux exécute un invité WASM par un plugin. Un plugin est un module signé avec un descripteur à partir duquel l'éditeur dessine sa boîte de dialogue, et il n'obtient l'accès à l'hôte que s'il le demande et que vous dites oui. La mémoire est plafonnée par nœud et un message a un délai d'expiration. Un invité qui dépasse l'un ou l'autre déclenche un piège et arrive à un nœud Catch avec la raison, sans rien faire tomber d'autre. Tout est dans [Des plugins sans npm](/fr/flow/plugins/), y compris la façon de faire confiance à la clé d'un éditeur et ce que disent les refus. Node-RED a besoin de npm et d'une installation complète de Node.js pour ce travail. Flow l'exécute comme un fichier isolé que vous pouvez vérifier avant son chargement.

Un plugin peut être écrit en Rust, TinyGo, Zig ou AssemblyScript au lieu de JavaScript. Le traitement du signal dont un flux OT a réellement besoin s'exécute alors compilé, avec un plafond de mémoire qu'il ne peut pas contester.

L'ABI de l'invité tient en trois exports, dont deux crochets d'allocateur, et elle est aussi petite. Chaque export est une surface d'attaque, et une chose de plus que chaque auteur d'invité doit réussir.

| Export | Signature | Requis |
|---|---|---|
| `hotloop_flow_process` | `(ptr i32, len i32) -> i64` | oui |
| `hotloop_flow_alloc` | `(size i32) -> i32` | oui |
| `hotloop_flow_free` | `(ptr i32, size i32)` | non |

Le résultat `i64` regroupe un décalage dans les 32 bits de poids fort et une longueur dans les 32 bits de poids faible. Il pointe vers une réponse JSON dans la mémoire propre de l'invité. Tout traverse en JSON, si bien qu'un invité dans n'importe quel langage peut la produire sans compilateur de schéma partagé.

Les limites sont petites. Cela tourne sur du matériel en périphérie à côté des flux qui comptent vraiment, donc un nœud qui a besoin de plus doit le dire :

| Limite | l'interpréteur JavaScript | WASM |
|---|---|---|
| Délai par appel | 5 s | 5 s |
| Plafond de mémoire | aucun applicable | 16 MiB par nœud sauf indication du plugin, 64 MiB au maximum sauf si vous relevez `plugins.maxMemoryMiB`, ferme |
| Sortie maximale | 16 MiB | 8 MiB |

Les deux environnements d'exécution sont en Go pur, sans cgo. Intégrez une seule dépendance cgo et le binaire statique et l'image distroless partent avec elle.
