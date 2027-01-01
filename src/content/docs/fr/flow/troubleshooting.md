---
title: "Réglez un refus de démarrage de Flow"
description: "Lisez chaque refus de démarrage de Flow, ce qu'il signifie et le correctif en une ligne."
---

Au-delà des simples erreurs de configuration, comme une faute de frappe YAML ou un mauvais port, Flow refuse de démarrer pour cinq raisons. Chaque refus protège l'usine. Chacun affiche le correctif plutôt qu'une trace de pile. Celui qui fixe un CrashLoopBackOff lit la réponse dans le journal.

| Refus | Correction |
|---|---|
| L'authentification est désactivée | Configurez un utilisateur. Ou, si le réseau est vraiment isolé et que vous avez décidé d'assumer, définissez `HOTLOOP_FLOW_INSECURE=true` dans l'environnement. `auth.enabled: false` dans le fichier ne suffit pas à lui seul. (Jusqu'à 2.0.4 incluse, la variable ne faisait rien et vous obteniez ce refus quand même. Corrigé en 2.0.5.) |
| L'authentification est activée sans utilisateurs | Définissez `auth.users`, ou `HOTLOOP_FLOW_ADMIN_USER` et `HOTLOOP_FLOW_ADMIN_PASSWORD_HASH`. |
| Un `passwordHash` qui n'est pas du bcrypt | Lancez `hotloop-flow hash-password`. Cette vérification existe pour qu'un mot de passe en clair ne finisse jamais par accident dans un ConfigMap. |
| Pas de secret d'identifiants | Définissez `HOTLOOP_FLOW_CREDENTIAL_SECRET`. Ou `HOTLOOP_FLOW_ALLOW_PLAINTEXT_CREDENTIALS=true` si cette instance ne détient aucun secret. |
| `discovery` ou `exec` activés avec une liste d'autorisations vide | Listez ce qui est permis, ou désactivez la fonction. Une liste d'autorisations vide lue de façon permissive, c'est exactement ainsi qu'une capacité étroite devient un shell. |

Un seul nœud défectueux n'empêche jamais Flow de démarrer. Un flux avec un seul nœud cassé exécute tous les autres nœuds et journalise l'échec. Faire tourner 40 nœuds sur 41 en le disant vaut mieux que d'arrêter une ligne pour une faute de frappe dans une boîte de dialogue. Une liste d'autorisation exec qui nomme quelque chose qui n'est pas encore dans le `PATH` avertit au démarrage. Elle se résout de nouveau quand un flux l'utilise, car un volume monté peut l'apporter après le démarrage.

Si le fichier de flux ne s'analyse pas, Flow essaie les sauvegardes de la plus récente à la plus ancienne. Il garde le fichier corrompu à côté sous le nom `.corrupt` et journalise précisément sur quelle sauvegarde il est revenu. Si aucune ne s'analyse, il s'arrête là. Il ne démarre jamais à vide en paraissant sain alors que tous vos flux ont disparu. Un déploiement écrit le fichier de flux *avant* d'arrêter l'ancien runtime. Si l'enregistrement échoue, vos flux précédents continuent de tourner. Cet ordre est voulu, et un test échoue si quelqu'un l'inverse.
