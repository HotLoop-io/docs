---
title: "Traccia dei messaggi"
description: "Clicca un messaggio di debug e vedi dove è andato, riproducilo in una bozza, trasforma una traccia in test e invia gli span a OpenTelemetry."
---

Alle 2 di notte un valore va storto e la barra laterale di debug ti dice qual è. Non ti dice quale dei nove nodi attraversati l'ha cambiato, quanto tempo l'ha trattenuto il più lento o che aspetto aveva in ingresso. Il vecchio metodo: spargere nodi Debug nel flusso, fare il deploy, aspettare che succeda di nuovo e toglierli.

Per questo ogni messaggio che entra nel flusso riceve una traccia. Ogni messaggio di debug nella barra laterale ha un pulsante **Trace**: un clic illumina sul canvas il percorso fatto da quel messaggio, con i nodi attraversati e i fili percorsi accesi e tutto ciò che non ha mai toccato attenuato. Ogni nodo indica per quanto tempo ha avuto il messaggio (`8.3 µs`, oppure `8.3 µs ×3` quando ne ha gestiti tre pezzi). Il pannello Trace accanto elenca ogni salto in ordine, con il messaggio così come quel nodo l'ha ricevuto. Clicca una riga e sei sul nodo. Un salto fallito è rosso, con l'errore sotto.

Segue il messaggio dove va davvero:

- **Attraverso una divisione.** Una lettura diventa tre. Tutte e tre sono nella traccia, ciascuna come salto a sé in ogni nodo dopo la divisione.
- **Attraverso un'unione.** Il salto dopo un'unione ha come genitori tutti i messaggi che l'unione ha ricevuto, non solo l'ultimo arrivato. Tutti e tre i rami che l'hanno alimentata sono illuminati.
- **Attraverso un sottoflusso.** I nodi all'interno girano come copie con id propri, quindi i salti sono registrati sotto quegli id. Il canvas illumina l'istanza del sottoflusso, perché è il nodo sulla scheda che stai guardando.
- **Fino a un Catch.** Il nodo che ha fallito porta l'errore sul suo salto. Il Catch che l'ha ricevuto è il salto successivo, segnato come raggiunto da un errore.

La traccia viaggia con il messaggio ma non è dentro di esso. Nessun flusso può leggerla o romperla con `msg = {...}`, e non compare mai in un nodo Debug, in un test o in un payload sul cavo.

## Non può crescere

Gira sulla linea che sorveglia, quindi ogni direzione ha un limite, e i limiti sono sotto `trace:` nella [configurazione](/it/flow/configuration/):

| Limite | Predefinito |
|---|---|
| Tracce conservate, le più recenti | 256 |
| Passaggi che una traccia conserva, così un ciclo non può annotarsi all'infinito | 512 |
| Messaggio più grande di cui un passaggio conserva una copia | 16 KiB |
| Tutto insieme, contato in modo approssimativo, si dimentica prima il più vecchio | 16 MiB |
| Nuove tracce avviate in un secondo | 1,000 |

Un messaggio oltre 16 KiB conserva i suoi tempi ed è segnato come troppo grande per essere mostrato; non si può rieseguire né trasformare in test. Oltre 1,000 nuove tracce al secondo, il resto dei messaggi di quel secondo resta senza traccia. Altrimenti un sensore che parla centomila volte al secondo pagherebbe una traccia per ciascuna. Un messaggio saltato, o la cui traccia è stata espulsa mentre era ancora in viaggio, resta senza traccia per il resto del percorso. Avviare una traccia nuova a metà strada riempirebbe il buffer solo di code di viaggi di cui non esistono più le teste. Tutto viene contato su `/metrics`, così vedi quando succede.

La prova di resistenza: **un milione di messaggi attraverso cinque nodi, 2026-10-18**, sulla stessa macchina dei [numeri qui sopra](/it/flow/overview/#i-numeri). Heap dopo un GC forzato, rilevato ogni centomila messaggi:

| Tracciamento | Heap, a ogni punto di controllo | Messaggi al secondo |
|---|---|---|
| Tracciamento disattivato | **1.3 MiB** | 192,596 |
| Tracciamento di ogni messaggio (`perSecond: 0`) | **2.7 MiB** | 115,770 |
| Limiti predefiniti | **4.0 MiB** | 195,199 |

È lo stesso numero in tutti e dieci i checkpoint. Il tracer ha tenuto 808,448 byte in 256 tracce dal primo checkpoint all'ultimo, ha dimenticato 999,744 del milione strada facendo e non si è mai avvicinato ai suoi 16 MiB. Tracciare ogni messaggio ha un costo: questa catena è scesa da 192k al secondo a 116k. Per questo esiste il limite predefinito. A 1,000 tracce al secondo il costo si perde nel rumore, e sotto quella soglia una traccia pesa circa 3 KB. Se vuoi comunque ogni messaggio, imposta `perSecond: 0` e leggi la prima riga di quella tabella prima di decidere. Riproducilo con:

Se l'heap smette di essere piatto, il test fallisce.

## Riproducilo in una bozza

Hai trovato il valore sbagliato, pensi di conoscere la correzione e hai modificato un nodo sul canvas. Non fare il deploy per scoprirlo. **Replay into draft** prende il messaggio che ha avviato la traccia e lo inserisce nel flusso così com'è adesso sul tuo canvas, distribuito o no. Ti dice dove finisce il messaggio rispetto a dove era finito la prima volta.

"Finisce" indica i punti in cui il messaggio si è fermato: un nodo Debug, un MQTT Out, uno Switch che non ha trovato corrispondenze o un Join ancora in attesa. Per ognuno il confronto dice che è uguale oppure quali proprietà sono cambiate (`payload: "HIGH" -> "CRITICAL"`). Dice anche quando l'originale è finito lì e la riesecuzione no, o il contrario. Il percorso della riesecuzione è illuminato sul canvas, così vedi dove l'ha mandato la bozza. **Back to the original trace** rimette la prima.

Gira come un [test di flusso](/it/flow/tests/), in un processo figlio con il runtime vero e i nodi veri. Anche il motivo è lo stesso: la tua bozza avvia ogni nodo e niente può toccare l'impianto. Un nodo che avrebbe chiamato un servizio web risponde quindi con niente, e un flusso la cui uscita dipende da una risposta appare come una differenza. È il risultato onesto: non finge mai di aver parlato con un PLC con cui non ha parlato.

## Una traccia diventa un test

**Make test** nel pannello Trace prepara un [test di flusso](/it/flow/tests/#test-dalleditor) dall'intera traccia. Inserisce il messaggio che l'ha avviata alla sorgente da cui è entrato e si aspetta, in ogni punto in cui è finito e che un test può osservare, ciò che quel nodo ha ricevuto. Sono gli stessi due clic di un test da un messaggio di debug, e meglio per i flussi complicati, perché una traccia ricorda ogni estremità raggiunta da un messaggio. Una divisione in tre nodi Debug sono tre aspettative, dove un messaggio di debug era una.

Quando non può, dice perché. Una traccia nata dentro un sottoflusso, dalla seconda uscita di una sorgente o da un messaggio troppo grande da conservare non si può ricostruire come serve a un test. Un messaggio scartato da uno Switch non finisce in nessun punto che un test possa osservare, quindi viene rifiutato. Un test vuoto passerebbe senza controllare nulla.

## OpenTelemetry

Puntalo a un collettore e ogni passaggio esce come span:

```yaml
trace:
  otlp:
    endpoint: http://collector:4318   # OTLP over HTTP; /v1/traces is added
    headers: {x-api-key: ...}         # if the collector wants one
    serviceName: hotloop-flow
```

Una traccia è una traccia OpenTelemetry e un salto è uno span. Il salto che ha inviato il messaggio ne è il genitore. Lo span di un'unione ha il primo come genitore e gli altri come link. Ogni span porta l'id del nodo, il tipo di nodo, l'id del messaggio, quanti messaggi il nodo ha inoltrato e la porta di uscita da cui è stato raggiunto. Un errore è uno span con stato di errore. **I messaggi restano a casa.** Un payload sono i dati di un impianto e un collector è il server di qualcun altro, quindi esce solo la forma del viaggio e la sua temporizzazione.

Parla OTLP/HTTP con la codifica JSON definita dalla specifica, scritta a mano in un solo file. Così evita di caricare l'SDK OpenTelemetry con il suo protobuf e gRPC per fare lo stesso unico POST. Il binario ha un budget di dimensione e non lo spendiamo per questo. Un client scritto a mano va provato nell'unico modo che conta: rilegge ciò che il collector dice di aver ricevuto. Ogni id di span, genitore, link, nome, attributo e stato di errore deve coincidere. In quel test non c'è alcun mock. Se il collector è spento, l'export scarta gli span e li conta, e il flusso non se ne accorge. Lo scopri quando `hotloop_flow_otlp_spans_failed_total` supera zero.
