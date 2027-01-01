---
title: "Registro delle attività"
description: "Cambi di stato, scritture, allarmi, esecuzioni di regole e modifiche di configurazione su un'unica linea del tempo, per l'impianto, un'area o un'entità."
---

Quando qualcosa va storto, la prima domanda è «cosa è successo un attimo prima?». La risposta stava in cinque posti:

* L'audit delle scritture.
* La cronologia degli allarmi.
* Le esecuzioni delle automazioni.
* Il registro di sistema.
* La memoria di nessuno su ciò che hanno fatto le apparecchiature.

Il registro mette quei cinque in un'unica lista, così leggi un'unica linea del tempo dell'impianto, dalla più recente:

* La pompa si è accesa.
* Qualcuno ha scritto 180 nel setpoint della zona 1.
* L'allarme di temperatura alta è stato sollevato e riconosciuto.
* L'automazione di raffreddamento è stata eseguita.
* Un dispositivo è stato riconfigurato.

Leggilo per l'intero impianto, per un punto dell'albero dell'impianto con tutto ciò che c'è sotto, o per una sola entità. Lo ottieni in quattro modi:

* La scheda Registro.
* Una sezione del cassetto di ogni entità.
* `GET /api/logbook` (vedi [L'API HTTP](/it/iot/api/#registro-eventi)).
* Lo strumento MCP `get_logbook` (vedi [Accesso degli agenti](/it/iot/mcp/)).

## Un'unica lista sostituisce i cinque posti che dovevi controllare

| Tipo | Da | Che cosa dice una riga |
|---|---|---|
| `state` | `entity_state_log` | lo stato di un'entità è cambiato: `changed to on (was off)` |
| `write` | `write_audit` | una scrittura su un tag, riuscita, rifiutata o fallita, da chi e attraverso quale porta |
| `alarm` | `alarm_events` | un allarme scattato, riconosciuto, azzerato, sospeso, con la nota data |
| `automation` | `automation_runs` | una regola è stata eseguita, come è finita, che cosa l'ha avviata |
| `event` | `events` | modifiche di configurazione, riepiloghi delle chiamate di servizio e motivi dati per le scritture, e ciò che una console UniFi segnala nell'istante in cui accade, archiviato sotto lo switch o l'access point a cui si riferisce (uno switch che perde il contatto è un avviso) |
| `script` | `script_runs` | uno [script](/it/iot/scripts/) è stato eseguito, come è finito, chi l'ha avviato e che cosa l'ha chiamato |
| `recipe` | `recipe_applications` | una [ricetta](/it/iot/recipes/) è stata applicata o rifiutata: quale versione, da chi, quanti target hanno ricevuto il valore e sono stati riletti |

Solo `state` è nuovo. Gli altri tipi vengono letti dove già si trovano, al momento della richiesta, e fusi. Nulla viene scritto due volte, quindi nulla può contraddire la traccia da cui viene. Ogni traccia mantiene la propria conservazione (più sotto).

Il registro prende due cose dal registro di sistema:

* La categoria `config`.
* Le righe proprie della categoria `write`, cioè il riepilogo di una chiamata di servizio, di una chiamata di servizio d'allarme e il motivo dato per una scrittura.

Lascia fuori le righe che dicono che una scrittura sicura è stata eseguita o rifiutata: l'audit delle scritture le contiene già, quindi altrimenti ogni scrittura comparirebbe due volte.

### Cosa resta fuori, così le righe che vuoi sono facili da trovare

**Le letture numeriche.** Un sensore, un numero, un anello o un contatore di PLC cambia a ogni lettura, e lo storico contiene già ogni lettura. Registrarle di nuovo seppellirebbe le righe che tutti vogliono sotto un milione al giorno: falle invece vedere in trend.

**I pulsanti.** Lo stato di un pulsante è l'ora della sua ultima pressione, e ogni pressione è già una scrittura nell'audit. Un pulsante torna anche a sconosciuto a ogni riavvio, il che farebbe una riga per pulsante per riavvio senza dire nulla.

**Gli stati delle entità di allarme.** La cronologia propria dell'allarme è nel registro come righe `alarm`. Portano di più: il valore, la nota e chi ha riconosciuto.

Tutto il resto viene registrato: sensori binari, interruttori, testi, selezioni, motori, valvole, helper e script, man mano che arrivano.

**Gli helper vengono registrati da chi li ha cambiati.** Il cambiamento di un helper viene scritto nel registro nella stessa transazione del suo valore. Lo scrive il processo che ha fatto il cambiamento, con chi l'ha fatto, da dove e con quale id di chiamata. Non ha mai un limite di frequenza. Il registratore lascia stare gli helper per due motivi:

* Gira solo nel Gateway, quindi il cambiamento di un agente tramite `--mcp-stdio` gli sfuggirebbe.
* Ogni processo che tiene l'helper vede il cambiamento, quindi ognuno lo registrerebbe.

L'orario fa eccezione, perché nessuno lo imposta e lo muove l'orologio: il registratore lo registra come ogni altra entità.

## Un contatto che rimbalza diventa una riga, non trentaseimila all'ora

Un contatto che rimbalza a 10 Hz è un solo fatto: ha vibrato, tante volte. Non sono trentaseimila righe all'ora. Ogni entità ottiene dieci cambiamenti di fila, poi uno ogni due secondi. Un cambiamento oltre non viene registrato, e viene contato sulla riga successiva dell'entità:

```
changed to closed (was open); 14 changes before this not logged, it was changing faster than the logbook records
```

Il conteggio è esatto, perché le righe più i loro conteggi sono ogni cambiamento che l'entità ha fatto. Quando le vibrazioni cessano, lo stato finale dell'entità viene sempre registrato entro due secondi: il registro non finisce mai su uno stato che l'apparecchiatura ha lasciato. `/api/diagnostics` mostra il numero soppresso dall'avvio come `suppressed` sotto `logbook`.

## Un riavvio conserva `last_changed`, quindi nulla sembra appena cambiato

Lo stato di un'entità è calcolato dai tag in tempo reale e mai memorizzato. Prima del registro, ogni riavvio faceva sembrare ogni entità appena cambiata. Il registro ora conserva l'ultimo stato di ogni entità tracciata e quando è cambiato l'ultima volta (`entity_last_state`). Il motore delle entità lo legge all'avvio: un'entità il cui stato torna uguale mantiene il suo `last_changed`.

Un riavvio visto dall'interno somiglia a questo. Un dispositivo non è ancora connesso, quindi le sue entità vanno a unavailable, poi a unknown, poi mostrano la loro lettura. Quei passaggi sono questo processo che recupera, non l'impianto che cambia: il registro li aspetta quindi. Uno stato che è davvero cambiato mentre il Gateway era fermo riceve un nuovo `last_changed`, e una riga che dice cos'era prima.

Per lo stesso motivo il registro trattiene un passaggio a unavailable o unknown durante il primo minuto dopo un avvio. Un dispositivo ancora giù dopo di allora viene registrato allora, all'ora in cui è stato visto giù la prima volta.

## Restringi la lista per posto, entità, persona, tipo o ora

* **Dove:** un nodo dell'albero dell'impianto e tutto ciò che c'è sotto. HotLoop trasforma un posto in ogni nome con cui le tracce lo conoscono:
  * Le entità che ci sono, per il loro posto, altrimenti quello del loro dispositivo, la stessa regola della schermata Entità.
  * I dispositivi che ci sono e ogni tag che portano.
  * Gli allarmi su quei tag.
  * Le automazioni con un trigger su una qualsiasi di queste cose.
  * Il nodo stesso, per i suoi cambi di configurazione.
  * Un'esecuzione di automazione è anche in un posto se vi ha scritto mentre girava, qualunque cosa l'abbia fatta scattare.
* **Eventi UniFi:** gli eventi di una console UniFi si trovano dalla rete, non da qualcosa che una persona ha collocato nell'albero. Appartengono allo switch a cui è appeso un dispositivo collegato e a ogni switch tra esso e il gateway. Uno switch che cade compare quindi sotto ogni linea che alimenta. Una console collocata nell'albero trova gli eventi su tutto ciò che ha adottato. Vedi [UniFi Network](/it/iot/unifi/#eventi).
* **Entità:** lo stesso, per una sola entità. Trova:
  * I suoi cambi di stato.
  * Le scritture su di essa e sui suoi tag.
  * I suoi allarmi.
  * Le regole che fa scattare o che vi hanno scritto.
  * I cambi di configurazione su di essa o sui suoi tag.
  * Un'entità cancellata nel frattempo si trova ancora con il nome che aveva.
* **Chi:** una parte dell'attore, senza distinguere le maiuscole. Esempi:
  * `alice`.
  * `automation:cooldown`, cioè le esecuzioni della regola e ogni scrittura che ha fatto.
  * `mcp:`, cioè tutto ciò che ha fatto un qualsiasi agente.
  * Un cambio di stato che l'apparecchiatura ha fatto da sola non ha attore.
* **Tipi:** uno qualsiasi dei tipi della tabella sopra.
* **Quando:** `from` e `to`.

La paginazione usa un cursore: l'ora, il tipo e l'id dell'ultima riga. Una pagina non viene mai spostata dalle righe aggiunte dopo quella precedente.

La schermata si aggiorna in tempo reale. Finché qualcuno guarda, il flusso in tempo reale esamina le tracce una volta al secondo. Invia un evento `logbook` che nomina i tipi con qualcosa di nuovo, e la schermata chiede allora di nuovo la sua pagina. Il flusso osserva le tabelle e non questo processo: una scrittura che un agente fa tramite `--mcp-stdio` compare quindi lo stesso, da un altro processo.

## Imposta per quanto il registro conserva le righe: 90 giorni per impostazione predefinita

`entity_state_log` è partizionata per mese, in entrambe le modalità di storico. È una normale tabella partizionata PostgreSQL, che `tag_history` sia o no una hypertable. Un mese viene eliminato per intero quando ogni riga in esso è più vecchia di `HOTLOOP_LOGBOOK_RETENTION_DAYS`. Il valore predefinito è **90**. Eliminare un mese è istantaneo, mentre cancellarne le righe una a una non lo è: per questo la tabella è partizionata. Una riga viene quindi conservata tra 90 giorni e 90 giorni più un mese. `0` conserva tutto, e il Gateway lo dice all'avvio, perché la tabella cresce allora finché il volume si riempie.

Se ne occupa la manutenzione propria del registro, una volta all'avvio e poi ogni giorno. Crea in anticipo la partizione del mese scorso e quelle dei tre mesi successivi: una riga ha così sempre dove finire. Una riga di un mese senza partizione finisce nella partizione predefinita. La manutenzione sposta quelle righe nel loro mese quando crea quella partizione, cosa che accade dopo un ripristino (vedi [Backup e ripristino](/it/iot/backup/)), e le elimina una volta superata la conservazione.

Le altre tracce conservano ciò che hanno sempre conservato:

| Traccia | Conservato |
|---|---|
| `write_audit` | tutto, finché qualcuno non lo riduce |
| `alarm_events` | tutto, finché qualcuno non lo riduce |
| `automation_runs` | le 500 esecuzioni più recenti di ogni automazione |
| `events` | le 100.000 righe più recenti |

In uno stabilimento attivo, scritture e allarmi risalgono più indietro dei cambi di stato, mentre le esecuzioni delle automazioni e i cambi di configurazione meno. Il registro mostra ciò che le tracce hanno.

## Un solo processo registra, quindi nessun cambiamento viene registrato due volte

Il Gateway registra. L'helper di un agente può girare accanto come secondo processo avviato con `--mcp-stdio`: quel processo legge il registro e la sua linea di base, così ciò che dice su `last_changed` concorda con il Gateway. Non scrive nulla e non mantiene nulla, perché due registratori registrerebbero ogni cambiamento due volte.

Il registratore è un hook sul motore delle entità che si limita ad accodare. Una volta al secondo, un worker prende ciò che è in coda:

* Trasforma la coda in righe e applica il limite di frequenza.
* Le scrive con un solo `COPY` e un solo upsert degli stati più recenti, in una sola transazione.

La coda contiene 50.000 cambiamenti, e oltre i più vecchi vengono scartati e contati. Un database che è giù tiene le righe in coda fino allo stesso limite, e queste entrano al suo ritorno.

`/api/diagnostics` mostra tutto sotto `logbook`:

```json
{"recording":true,"retentionDays":90,"queued":0,"dropped":0,"written":212,"suppressed":36,"writeErrors":0}
```

Leggi i numeri così:

* `dropped` sopra zero significa che mancano cambiamenti nel registro.
* Un `queued` che continua a crescere significa che il database non tiene il passo.
* `lastError` dice perché l'ultima scrittura è fallita.

## Entrambe le tabelle del registro vanno in ogni backup

`entity_last_state` viene dopo le tabelle delle entità, ed `entity_state_log` subito prima di `tag_history`. Vedi [Backup e ripristino](/it/iot/backup/).
