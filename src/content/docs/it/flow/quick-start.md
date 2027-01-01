---
title: "Avvio rapido: Flow sulla porta 1880"
description: "Compila o esegui HotLoop Flow, imposta l'account admin e il segreto delle credenziali che gli servono, e apri l'editor sulla porta 1880."
---

Fai servire a Flow il suo editor sulla porta 1880, con l'account admin e il segreto delle credenziali che gli servono per partire. Compilalo dai sorgenti:

```bash
cd web && npm install && npm run build && cd ..
go build -o hotloop-flow ./cmd/hotloop-flow

export HOTLOOP_FLOW_DATA_DIR=./data
export HOTLOOP_FLOW_ADMIN_USER=admin
export HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(./hotloop-flow hash-password -password 'something-long')"
export HOTLOOP_FLOW_CREDENTIAL_SECRET="$(openssl rand -hex 32)"

./hotloop-flow
```

Compila prima l'editor. Il bundle è incorporato con `go:embed`, quindi una build Go riesce solo quando il bundle esiste. Ogni binario prodotto ha l'editor dentro.

Oppure esegui l'immagine pubblicata e salta la compilazione:

```bash
podman run --rm -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH='<bcrypt hash>' \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET="$(openssl rand -hex 32)" \
  ghcr.io/hotloop-io/hotloop-flow:2.23.2
```

Genera l'hash con `podman run --rm ghcr.io/hotloop-io/hotloop-flow:2.23.2 hash-password -password 'something-long'`. L'immagine è distroless e gira senza root, senza shell dentro. Non c'è nulla in cui fare `exec` e nulla da cui fare pivot.

Apri <http://localhost:1880> per costruire il flusso nell'editor. Oppure metti un `flows.json` nella directory dei dati e riavvia. L'editor è Astro con isole Svelte su una tela di TypeScript puro e SVG nativo. Viene compilato in file statici dentro il binario, quindi funziona su una macchina senza internet. Letta da `web/dist/_astro` dopo `npm run build`, la sua dimensione è:

- JS: 62.5 kB compresso con gzip, 190.7 kB minificato
- CSS: 6.8 kB compresso con gzip, 30.1 kB minificato

## Ogni comando che il binario esegue

| Comando | Che cosa fa |
|---|---|
| `hotloop-flow` | Serve il runtime, l'API di amministrazione e l'editor. È l'impostazione predefinita. |
| `hotloop-flow -config <path>` | Lo stesso, da un file YAML. Legge anche `HOTLOOP_FLOW_CONFIG`. |
| `hotloop-flow hash-password` | Hash bcrypt di una password. Accetta `-password` o `HOTLOOP_FLOW_PASSWORD`. Rifiuta tutto ciò che è sotto gli 8 caratteri. |
| `hotloop-flow import <flows.json>` | Riporta che cosa succederebbe prima del rilascio. |
| `hotloop-flow diff <old> <new>` | Diff nodo per nodo di due file di flusso. È anche il driver diff e il difftool di git. |
| `hotloop-flow plugin keygen`, `sign`, `verify` | Crea una chiave di editore, firma un [plugin](/it/flow/plugins/) ed esegue tutti i controlli che un server fa al caricamento, dicendo perché lo rifiuterebbe. |
| `hotloop-flow test <tests.yaml>` | Esegue i [test di flusso](/it/flow/tests/) in processo. `-junit` per la CI/CD. |
| `hotloop-flow deploy -file <flows.json>` | Mostra il diff rispetto a un'istanza in esecuzione, poi rilascia con una nota. Per la CI/CD. |
| `hotloop-flow export` | Il file di flusso in esecuzione, byte per byte, oppure `-deployment N` dalla cronologia. |
| `hotloop-flow token` | Un nuovo token API e l'hash da configurare per esso. |
| `hotloop-flow bench` | Il banco di prova che ha prodotto [i numeri](/it/flow/overview/#i-numeri). |
| `hotloop-flow version` | La versione. |
