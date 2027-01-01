---
title: "Démarrage rapide : Flow sur le port 1880"
description: "Compilez ou lancez HotLoop Flow, définissez le compte admin et le secret d'identifiants dont il a besoin, et ouvrez l'éditeur sur le port 1880."
---

Faites servir l'éditeur de Flow sur le port 1880, avec le compte admin et le secret d'identifiants dont il a besoin pour démarrer. Compilez-le depuis les sources :

```bash
cd web && npm install && npm run build && cd ..
go build -o hotloop-flow ./cmd/hotloop-flow

export HOTLOOP_FLOW_DATA_DIR=./data
export HOTLOOP_FLOW_ADMIN_USER=admin
export HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(./hotloop-flow hash-password -password 'something-long')"
export HOTLOOP_FLOW_CREDENTIAL_SECRET="$(openssl rand -hex 32)"

./hotloop-flow
```

Compilez d'abord l'éditeur. Le bundle est embarqué avec `go:embed`, donc une compilation Go ne réussit que lorsque le bundle existe. Chaque binaire produit contient l'éditeur.

Ou lancez l'image publiée et sautez la compilation :

```bash
podman run --rm -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH='<bcrypt hash>' \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET="$(openssl rand -hex 32)" \
  ghcr.io/hotloop-io/hotloop-flow:2.23.2
```

Générez le hash avec `podman run --rm ghcr.io/hotloop-io/hotloop-flow:2.23.2 hash-password -password 'something-long'`. L'image est distroless et tourne sans root, sans shell à l'intérieur. Il n'y a rien où faire un `exec` et rien pour rebondir.

Ouvrez <http://localhost:1880> pour construire le flux dans l'éditeur. Ou déposez un `flows.json` dans le répertoire de données et redémarrez. L'éditeur est en Astro avec des îlots Svelte sur un canevas de TypeScript pur et de SVG natif. Il est compilé en fichiers statiques dans le binaire, donc il fonctionne sur une machine sans internet. Lue dans `web/dist/_astro` après `npm run build`, sa taille est :

- JS : 62.5 kB en gzip, 190.7 kB minifié
- CSS : 6.8 kB en gzip, 30.1 kB minifié

## Toutes les commandes que le binaire exécute

| Commande | Ce qu'elle fait |
|---|---|
| `hotloop-flow` | Sert le runtime, l'API d'administration et l'éditeur. C'est le défaut. |
| `hotloop-flow -config <path>` | Pareil, depuis un fichier YAML. Lit aussi `HOTLOOP_FLOW_CONFIG`. |
| `hotloop-flow hash-password` | Hash bcrypt d'un mot de passe. Accepte `-password` ou `HOTLOOP_FLOW_PASSWORD`. Refuse tout ce qui fait moins de 8 caractères. |
| `hotloop-flow import <flows.json>` | Indique ce qui se passerait avant de le déployer. |
| `hotloop-flow diff <old> <new>` | Diff nœud par nœud de deux fichiers de flux. Sert aussi de pilote de diff et de difftool pour git. |
| `hotloop-flow plugin keygen`, `sign`, `verify` | Crée une clé d'éditeur, signe un [plugin](/fr/flow/plugins/) et lance toutes les vérifications qu'un serveur fait au chargement, en disant pourquoi il refuserait. |
| `hotloop-flow test <tests.yaml>` | Lance des [tests de flux](/fr/flow/tests/) dans le processus. `-junit` pour la CI/CD. |
| `hotloop-flow deploy -file <flows.json>` | Affiche le diff par rapport à une instance en marche, puis déploie avec une note. Pour la CI/CD. |
| `hotloop-flow export` | Le fichier de flux en cours d'exécution, octet pour octet, ou `-deployment N` depuis l'historique. |
| `hotloop-flow token` | Un nouveau jeton d'API et le hash à configurer pour lui. |
| `hotloop-flow bench` | Le banc d'essai qui a produit [les chiffres](/fr/flow/overview/#les-chiffres). |
| `hotloop-flow version` | La version. |
