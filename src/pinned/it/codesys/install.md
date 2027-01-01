---
title: "HotLoop for CODESYS accanto a un runtime"
description: "Installa HotLoop for CODESYS dall'App Store di EmberCORE o con Helm, e scopri cosa serve al nodo, cosa fa da solo e come verificarlo."
sidebar:
  label: "Installazione"
---

Puoi avere schermate accanto al tuo runtime CODESYS con una sola installazione. HotLoop for CODESYS è un chart Helm, `hotloop-codesys`, che installa HotLoop Edge e un provisioner sullo stesso nodo del runtime. Il chart è pubblicato in `{{codesysChartRepo}}`, con {{codesys}} come il più recente, e l'immagine del provisioner si scarica senza login. Su EmberNET è un'app dell'App Store, e altrove è Helm su k3s.

## Controlla quattro cose sul nodo prima di installare

- **Un runtime CODESYS sullo stesso nodo che pubblichi il proprio server OPC UA sulla porta 4840.** Il provisioner ricava da Kubernetes l'indirizzo del nodo stesso e legge `<node address>:4840`. Il chart del runtime pubblica quella porta sull'host.
- **Una Symbol Configuration nel programma del PLC** con *Support OPC UA features* attivo, che elenchi le variabili che vuoi vedere, oppure `{attribute 'symbol' := 'read'}` su di esse nella dichiarazione. Un PLC senza Symbol Configuration risponde alla configurazione con un messaggio che ti dice di aggiungerne una. È l'unica modifica al progetto del PLC.
- **HotLoop {{codesysNeeds}}**, che il chart racchiude. Il connettore CODESYS è arrivato con HotLoop 4.19.4. Il chart dipende dal chart `hotloop-edge` sulla linea `~{{codesysNeeds}}`.
- **Un profilo.** Un Secret con una chiave. [La pagina del profilo](/it/codesys/profile/) ne descrive la forma.

## Dall'App Store di EmberCORE

Il chart è marcato per il personale, quindi lo Store lo elenca per il personale EmberNET, che lo installa sul tenant del cliente. Chiedilo a chi si occupa del tuo tenant e lo fa per te. Lo Store scrive il profilo nel namespace del tenant come `<release>-profile`. Passa inoltre al chart il nodo che hai scelto e le etichette del tenant, e la chiave pubblica della dashboard per l'accesso. Dopo non resta altro da fare.

## Installa con Helm su k3s

```bash
kubectl -n <namespace> create secret generic <release>-profile --from-file=profile.json
helm repo add hotloop-codesys {{codesysChartRepo}}
helm repo update
helm install <release> hotloop-codesys/hotloop-codesys --version {{codesys}} -n <namespace>
```

Si chiama il Secret `<release>-profile`, oppure si cambia ciò che il chart cerca con `profile.existingSecret` (il Secret) e `profile.key` (la chiave, `profile.json` per impostazione predefinita). Per fissare l'installazione al nodo del runtime, si imposta `nodeSelector`. Per HotLoop da solo, senza profilo, da configurare a mano, si installa con `--set provisioner.enabled=false`.

## Esegui il runtime sulla rete del nodo

Un runtime installato dal suo chart con `network.hostNetwork=true` occupa la porta 8080 dell'host per WebVisu, quindi la pagina di HotLoop non può ascoltare anch'essa sulla 8080 lì. Il chart fa ascoltare la pagina di HotLoop sulla 8090 dentro il pod. Mantiene il Service sulla 8080, così il riquadro dell'App Store e il provisioner la raggiungono come prima. Installa con la rete host attiva per entrambi:

```bash
helm install <release> hotloop-codesys/hotloop-codesys --version {{codesys}} -n <namespace> \
  --set hotloop-edge.hostNetwork=true --set hotloop-edge.service.targetPort=8090
```

I listener OPC UA PubSub di HotLoop si legano a una porta UDP in modo esclusivo, quindi due listener sulla stessa porta non possono connettersi entrambi. Il provisioner rifiuta un profilo che lo richiede, e dice perché.

## Guarda l'installazione configurarsi da sola

1. HotLoop Edge si avvia su quel nodo con SQLite sullo storage local-path del nodo. Nessun pod di database, una replica, e la strategia di aggiornamento è `Recreate`.
2. Il provisioner si avvia sullo stesso nodo. Legge il profilo montato a ogni passaggio, quindi un profilo più recente raggiunge un'installazione in esecuzione. Attende HotLoop e il runtime CODESYS del nodo, poi imposta il dispositivo, le variabili, gli allarmi e la schermata del profilo.
3. Controlla di nuovo ogni cinque minuti e mantiene il dispositivo allineato mentre il programma del PLC cambia. Le variabili che un profilo elenca e che il PLC ora ha vengono aggiunte, e una che il PLC non ha più viene letta come non valida con il motivo del server.
4. Entrambi i pod tollerano `node.kubernetes.io/unreachable` e `not-ready` senza `tolerationSeconds`, così un nodo che perde il suo piano di controllo li mantiene. Il chart lo porta con sé e non dipende dall'impostazione del cluster.

Il server OPC UA, il broker integrato, la pubblicazione edge con store-and-forward e i backup sono tutti attivi fin dal primo avvio. Ogni funzione di HotLoop Edge è lì accanto al runtime, e i valori di `hotloop-edge` cambiano qualsiasi di esse.

## Conferma che legge il tuo PLC

```bash
kubectl -n <namespace> logs deploy/<release>-provision
```

Un buon avvio dice che il dispositivo è stato impostato con le sue variabili, nessuna scrivibile, e che sono stati creati gli allarmi e la schermata. Si apre il servizio HotLoop, si accede come `admin` e si guarda Dispositivi e Glass. La password di admin è nel Secret della release, come per qualsiasi chart HotLoop.

## Fai accedere le persone dalla dashboard

Da HotLoop 4.19 il chart di Edge fa accedere una persona dall'asserzione firmata della dashboard EmberCORE (i valori `embernetSignin`, quattro variabili `HOTLOOP_AUTH_ASSERTION_*` e l'annotazione di Service `embernet.ai/signin: assertion`). Questo chart eredita tutto dal sottochart `hotloop-edge`, e lo Store gli passa la chiave pubblica. Il provisioner usa l'account amministratore del chart, che l'accesso locale consente ancora. In un cluster di prova un'asserzione valida ha fatto accedere una persona come operatore o amministratore. Un'app sbagliata, un tenant sbagliato, una scaduta, un emittente sbagliato e una manomessa sono state rifiutate ciascuna.

## Eseguilo su bare metal, e generato dall'indice dal vivo

È stato eseguito su hardware fisico (2026-11-17), e il chart viene generato dall'indice in linea con Helm. [A che punto è](/it/codesys/where-it-stands/).

