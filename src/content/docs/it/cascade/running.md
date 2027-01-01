---
title: "Esegui Cascade su Podman o k3s"
description: "Come eseguire Cascade con Podman Quadlet oppure con Helm su k3s, su SQLite o Postgres, con il controllo di stato usato dalle unit e dalle probe del chart."
---

Scegli l'installazione adatta al tuo impianto: Podman Quadlet su una sola macchina, oppure il chart Helm su k3s. Su un host Podman, `deploy/quadlet` contiene le unit di systemd. Un file e un volume sono Cascade su SQLite. `deploy/quadlet/postgres` riunisce il server, un worker e PostgreSQL su una rete dedicata. Entrambe partono all'avvio, si riavviano in caso di errore e girano in sola lettura, senza root, con ogni capability rimossa. Il suo README lo spiega passo per passo.

Per scaricare una versione a mano:

```sh
podman pull ghcr.io/hotloop-io/hotloop-cascade:1.9.7
```

Le unit seguono `:stable` e il timer di aggiornamento automatico di Podman le aggiorna.

Su k3s, `charts/hotloop-cascade` è il chart Helm:

```sh
helm install cascade oci://ghcr.io/hotloop-io/charts/hotloop-cascade --version 1.9.7
```

Il chart applica al Service e ai pod dell'editor le etichette lette dalla dashboard EmberNET. Un Cascade installato dallo store compare quindi in Running Apps con un pulsante LAUNCH. Imposta `gui.appName`, `gui.port` e `gui.displayName` per cambiare ciò che mostra.

È un solo pod su SQLite con un volume. Aggiungi `--set split=true` con PostgreSQL per dividerlo in pod API, webhook e worker che scali separatamente. Usa `--set postgresql.enabled=true` per un database gestito dal chart, oppure `externalDatabase.existingSecret` per il tuo. La chiave che protegge le credenziali salvate viene creata alla prima installazione. La chiave sopravvive alla release, perché una chiave persa lascerebbe tutte le credenziali di un database conservato senza uscita. Fanne una copia di backup.

`hotloop-cascade healthcheck` interroga l'endpoint di stato del server in esecuzione e termina con 0 o 1. Sia le unit Quadlet sia le probe del chart usano gli endpoint che ci sono dietro.
