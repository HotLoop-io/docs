---
title: "Standby caldo con un lease"
description: "Due installazioni di Flow condividono un compito: un lease in PostgreSQL e una barriera su ogni scrittura verso le apparecchiature, ne scrive una sola."
---

Due installazioni di Flow possono dividersi il lavoro di una. Una è lo scrittore: è l'unica che invia qualcosa alle apparecchiature. L'altra è lo standby. Esegue gli stessi flussi, legge, si sottoscrive e tiene caldo il suo contesto, ma trattiene ogni scrittura verso le apparecchiature finché non prende il posto dello scrittore. Se lo scrittore muore, si blocca o perde il collegamento, lo standby subentra in circa la durata di un lease. Chi era lo scrittore non può riscrivere finché non riconquista il lease.

Serve quando un riavvio non è abbastanza veloce e un secondo scrittore è peggio di una breve attesa. Se un riavvio basta, un'unica installazione con una riprogrammazione di Kubernetes è più semplice, ed è ciò che il chart fa per impostazione predefinita.

## Come funziona

Il lease è una riga in un PostgreSQL raggiungibile da entrambe le installazioni. Chi scrive lo rinnova ogni pochi secondi. Lo standby lo richiede con lo stesso ritmo e lo ottiene solo dopo che è scaduto. Ogni volta che il titolare cambia, il numero di fencing sulla riga aumenta, e Flow lo riporta.

Ogni scrittura verso le apparecchiature pone la stessa domanda subito prima di inviare: tengo il lease, con più tempo residuo di quanto ne serve a una scrittura? Se no, la scrittura viene rifiutata con un errore conteggiato che raggiunge il nodo Catch del flusso. Non viene inviato nulla, nemmeno una connessione. Questo controllo, fatto nel momento di ogni scrittura, impedisce a due installazioni di scrivere insieme:

- Il titolare conta il suo lease dal momento in cui l'ha richiesto, non da quello in cui è arrivata la risposta, così non crede mai di avere più tempo del database.
- Il titolare smette di scrivere quando gli resta meno lease di quanto ne serve a una scrittura (`writeMargin`), e ciò avviene prima che il lease scada. Lo standby può prendere il lease solo dopo che è scaduto. C'è quindi un intervallo, mai una sovrapposizione.
- Un titolare che viene congelato e riattivato, o isolato e ricollegato, trova il suo lease perso e rifiuta le sue scritture. Poi chiede il lease come chiunque altro.
- L'orologio del database decide quando finisce il lease, quindi due macchine con orologi discordanti concordano comunque su chi lo detiene.

Le scritture che pongono la domanda sono quelle che possono comandare un'apparecchiatura: `modbus write`, `s7 write`, `opcua write` e `ethernetip write`, dirette o tramite le Safe writes di HotLoop, e i nodi `hotloop script` e `hotloop recipe`. In un diagramma FlowLab sono la scrittura seriale, un comando di strumento che scrive (oltre all'interruttore di scrittura proprio di quello strumento) e la scrittura HotLoop. Inviare un messaggio a un broker MQTT, a un database o una notifica non passa dalla barriera. Non è un comando a un'apparecchiatura, e ripeterlo è innocuo, mentre un setpoint ripetuto può contare. Un test di flusso sostituisce il mondo esterno e non viene mai trattenuto.

## Cosa costa e cosa non vi dà

- **Il tempo di subentro** è circa la durata del lease. Con i valori predefiniti (lease di 15 secondi, rinnovato ogni 5 secondi, margine di 5 secondi), uno standby è subentrato 14,7 secondi dopo che lo scrittore era stato terminato. Con un lease di 6 secondi, 5,7 secondi. Uno scrittore che si ferma in modo pulito cede il lease, e lo standby è subentrato in 0,35 secondi.
- **Una scrittura che dura più di `writeMargin`** può sopravvivere al lease. Tenete i timeout di protocollo dei nodi che scrivono al di sotto. Una scrittura già in volo quando un processo viene congelato ha già superato il controllo e può ancora arrivare.
- **Almeno una volta.** Un PLC che ha accettato una scrittura la cui conferma è andata persa vede il nuovo scrittore inviarla di nuovo. Per un setpoint è sicuro, per un impulso o un incremento no, quindi scrivete setpoint, non delta.
- **Le code restano locali.** I fili durevoli e il contesto stanno sul disco di ciascuna installazione. Ciò che era in coda su uno scrittore morto non è sullo standby.
- **Il database è una dipendenza.** Uno scrittore che non lo raggiunge non può rinnovare, quindi smette di scrivere quando il suo lease si accorcia. Mettete il lease su un database almeno altrettanto disponibile dell'apparecchiatura che protegge.

## Configurazione

Installate Flow due volte, come due release Helm o due unità Quadlet, ciascuna con il proprio volume. Puntate entrambe allo stesso lease. Date alla seconda lo stesso file di flussi della prima e tenetelo allineato con un invio alle stazioni ([Invio alle stazioni di un tenant](/it/flow/stations/)). Flow non copia i flussi tra le due.

| Impostazione | Ambiente | Cos'è |
|---|---|---|
| `failover.urlFile` | `HOTLOOP_FLOW_FAILOVER_URL_FILE` | Un file con l'URL PostgreSQL del database del lease. Impostarlo attiva il failover. |
| `failover.name` | `HOTLOOP_FLOW_FAILOVER_NAME` | Il lease. Lo stesso su entrambe. Predefinito `flow`. |
| `failover.holder` | `HOTLOOP_FLOW_FAILOVER_HOLDER` | Il nome di questa installazione. Deve essere diverso tra le due, e per impostazione predefinita è il nome host. |
| `failover.ttl` | `HOTLOOP_FLOW_FAILOVER_TTL` | Quanto dura una concessione, e quindi circa il tempo di subentro. Predefinito `15s`. |
| `failover.renewEvery` | `HOTLOOP_FLOW_FAILOVER_RENEW_EVERY` | Ogni quanto il titolare lo richiede di nuovo. Predefinito un terzo del ttl. |
| `failover.writeMargin` | `HOTLOOP_FLOW_FAILOVER_WRITE_MARGIN` | Quanto lease deve restare a una scrittura. Predefinito `5s`. |

Flow si rifiuta di avviarsi quando le impostazioni porterebbero il titolare sotto il suo margine tra un rinnovo e l'altro, ad esempio con un margine lungo quanto il ttl.

Nel chart sono `failover.urlSecret`, `failover.name`, `failover.ttl`, `failover.renewEvery` e `failover.writeMargin`. Il primo è un Secret la cui chiave contiene l'URL, montato come file e mai messo nel ConfigMap. Con Quadlet sono le variabili d'ambiente qui sopra, e l'URL è un secret di Podman montato come file:

```ini
Environment=HOTLOOP_FLOW_FAILOVER_URL_FILE=/run/secrets/flow-lease-url
Environment=HOTLOOP_FLOW_FAILOVER_NAME=line3
Secret=hotloop-flow-lease-url,type=mount,target=flow-lease-url
```

## Come vederlo

- `GET /failover` (e lo strumento MCP `get_failover`) dice se questa installazione è `active`, `standby` o `lost`. Dice anche chi detiene il lease, il numero di fencing che detiene e quante scritture ha trattenuto, in base a ciò che stava scrivendo. Richiede `status.read` ed è presente solo quando il failover è configurato.
- L'editor mostra un banner su uno standby e su un titolare che ha perso il lease.
- L'endpoint delle metriche ha `hotloop_flow_failover_active`, `hotloop_flow_failover_epoch`, `hotloop_flow_failover_takeovers_total` e `hotloop_flow_failover_refused_total{op}`.
- Entrambe le installazioni registrano quando prendono il lease e quando viene loro tolto.

## Contro che cosa è stato eseguito

La prova è stata eseguita su due veri processi Flow contro un vero PostgreSQL e un server Modbus TCP che registra ogni scrittura, con ogni installazione che scriveva un valore con tag ogni 200 ms. Con lo scrittore terminato a metà flusso, lo standby è subentrato dopo un lease, e nessuna scrittura dello standby è arrivata prima dell'ultima scrittura dello scrittore né dopo di essa (0 e 0). Con lo scrittore congelato più a lungo del lease e poi riattivato, non ha più scritto. Con lo scrittore fermato in modo pulito, lo standby è subentrato in 0,35 secondi. Un test per ciascuna via di scrittura qui sopra mostra che la scrittura di uno standby o di un titolare scaduto viene rifiutata prima che venga inviato qualcosa. Mostra anche che la stessa scrittura viene inviata quando la barriera è aperta.

