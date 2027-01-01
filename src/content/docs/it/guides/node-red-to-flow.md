---
title: "Alternative a Node-RED che eseguono i flussi"
description: "Alternative a Node-RED che eseguono il tuo flows.json: HotLoop Flow aggiunge un tetto a ogni coda, registri dei deploy, tracciamento e schermate Glass pronte."
sidebar:
  label: "Da Node-RED a Flow"
---

L'hai costruito in Node-RED e funziona. Esegui lo stesso flows.json in HotLoop Flow. Vedi alla tua scrivania cosa richiede il tuo intervento, prima che sia una linea a dirtelo.

## Un'alternativa a Node-RED che puoi mettere in produzione

La dispersione di Node-RED ti sta costando. HotLoop porta le stesse connessioni in un sistema che è tuo, con 20 driver nativi e schermate HotLoop Glass. [Configura una demo gratuita](https://hotloop.io/free-demo/).

## Un HMI Node-RED che puoi mettere in produzione

Hai costruito i flussi e ora ti serve un HMI Node-RED che regga in produzione. HotLoop Glass è quell'HMI. [Configura una demo gratuita](https://hotloop.io/free-demo/).

## Alternative a Node-RED che mantengono i tuoi flussi

Flow legge il flows.json v1 di Node-RED, l'array JSON piatto dietro ogni esportazione di Node-RED e ogni voce della libreria di flussi. Indicagli il tuo file e funziona. Un tipo di nodo sconosciuto a questa versione sopravvive a un caricamento e a un salvataggio con tutte le proprietà intatte. Puoi eseguire un flusso qui e restituirlo poi a Node-RED.

Abbiamo fatto girare i 62 flussi di esempio registrati di Node-RED su entrambi i runtime. Flow dà ciò che dà Node-RED su tutti e 62. Flow elenca ogni nodo che salterà prima del deploy, così ogni sorpresa capita alla tua scrivania.

[Leggi la guida alla migrazione.](/it/flow/migrating-from-node-red/)

## Un HMI Node-RED che arriva già pronto

Un HMI Node-RED significa costruire la schermata da sé. Le schede Glass arrivano pronte: indicatori, trend, pulsanti di scrittura ed elenchi di allarmi. Un unico layout si adatta da un PC a pannello a un telefono. Ogni scrittura fatta da un pulsante passa per Safe writes, così la schermata non comanda mai una macchina da sola.

[Scopri come funziona Glass.](https://hotloop.io/features/#glass)

## 1. Prendi il file dei flussi

Flow legge il `flows.json` v1 di Node-RED, l'array JSON piatto dietro ogni esportazione di Node-RED e ogni voce della libreria di flussi. Lo carica e lo salva byte per byte, così il file in git resta uguale quando un pod si riavvia. Una modifica di una proprietà è un diff di una riga.

## 2. Esegui il report di importazione

```bash
hotloop-flow import flows.json
```

Il report elenca ogni tipo di nodo nel file, compresi quelli dentro i sottoflussi. Li divide in supportati, parzialmente supportati con la lacuna spiegata e non supportati. Un nodo che punta a un nodo di configurazione mancante o di tipo sbagliato viene indicato con l'id che cercava.

## 3. Leggi le lacune rispetto alla matrice di compatibilità

Ogni nodo dice come si confronta con Node-RED: completo, parziale, divergente o solo Flow. Un test fa fallire la build se un nodo dichiara compatibilità parziale senza elencare cosa manca. L'intera matrice è [Compatibilità con Node-RED](/it/flow/compatibility/).

Le divergenze sono volute. Ogni destinatario di un fan-out riceve la propria copia. Il nodo `exec` gira da una allowlist senza shell, e i nodi file sono limitati a un ambito. Ogni coda ha un tetto, come spiega [Back-pressure, in piena vista](/it/flow/back-pressure/).

## 4. Mantieni i nodi della community su cui si regge uno stabilimento

Flow esegue nativamente in Go i tipi Node-RED per Modbus, dashboard (disegnata come HotLoop Glass), PostgreSQL ed e-mail. Ognuno mantiene il proprio nome di tipo, e un flusso che li usa si carica ed esegue senza modifiche.

Altri nodi della community richiedono Node.js perché sono pacchetti npm. Ognuno fallisce da solo, con il suo tipo indicato, e il resto del flusso parte. Per ciò che scrivi tu stesso, i [plugin WebAssembly firmati](/it/flow/plugins/) prendono il posto di un pacchetto npm.

## 5. Porta le tue credenziali e imposta l'account amministratore

Il `flows_cred.json` di Node-RED si importa in sola lettura. Tutto ciò che viene letto così viene ricifrato con cifratura autenticata al salvataggio successivo. Imposta l'account amministratore e il segreto delle credenziali di cui Flow ha bisogno prima del primo avvio, come mostra la [guida rapida](/it/flow/quick-start/).

## 6. Controlla pianificazioni, JSONata e Link Call, poi esegui il deploy

- **Pianificazioni.** Un Inject su crontab scatta nello stesso minuto di quello di Node-RED. È stato verificato su 22 620 attivazioni in sei fusi orari, prima e dopo veri cambi d'ora.
- **JSONata.** Il motore proprio di Flow supera 1 673 dei 1 686 casi di test pubblicati. I 13 insuccessi sono fissati in un test con il motivo di ciascuno. `$moment` ti dice cosa usare al suo posto invece di fallire in silenzio.
- **Link Call.** Funziona, con la modalità di ritorno di Link Out.

Poi esegui il deploy. Il deploy mostra la modifica sul canvas e a parole. Chiede una nota e conserva un record che puoi confrontare e annullare. [Porta i tuoi flussi Node-RED](/it/flow/migrating-from-node-red/) ha la versione estesa di ogni passo. [Installa HotLoop Flow](/it/flow/install/) per avere un runtime in funzione.

## Le risposte alle domande che chi compra pone per prime

### Qual è la migliore alternativa a Node-RED per l'automazione industriale?

HotLoop Flow mantiene i tuoi flussi. Esegue lo stesso flows.json. Aggiunge un tetto a ogni coda, un record di ogni deploy, tracciamento, replay e un nodo Function sigillato.

### Posso importare i miei flussi Node-RED in HotLoop Flow?

Sì. Flow legge il flows.json piatto in cui è scritta ogni esportazione di Node-RED e lo esegue. Un file si carica e si salva byte per byte, così la modifica di una proprietà resta un diff di una riga in git.

### Esiste un HMI Node-RED che funziona subito, appena installato?

Sì. HotLoop Glass ti dà indicatori, trend, pulsanti di scrittura ed elenchi di allarmi come schede pronte, così eviti di costruire la schermata. Ogni scrittura passa per Safe writes.
