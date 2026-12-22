---
title: "Aggiornare HotLoop Gateway a {{hotloop}}"
description: "Aggiorni HotLoop Gateway da qualsiasi versione. Otto percorsi coprono un helm upgrade semplice, le migrazioni aggiunte e il passaggio a PostgreSQL 17."
sidebar:
  label: "Aggiornamento"
---

Otto strade verso {{hotloop}}, e non si somigliano affatto. Da 4.25.7 è un semplice `helm upgrade`. Aggiunge quattro migrazioni e un volume di registrazioni. Il volume non fa nulla finché una telecamera non è impostata a registrare. Da 4.24.7 è un semplice `helm upgrade` che aggiunge due migrazioni e attiva l'accesso X.509 del server OPC UA. Da 4.22.1 è un semplice `helm upgrade` che aggiunge cinque tabelle e colonne e monta l'host in sola lettura per lo stato della macchina, quindi controlli il profilo Pod Security. Da 4.18.11 è un semplice `helm upgrade`, ma due cose cambiano ciò che fa un impianto in funzione, quindi le legga prima. Da 4.18.10 il motore del database cambia sotto i suoi piedi, ed è meglio saperlo prima che accada. Da 4.17.0 è un semplice `helm upgrade`, con un paio di valori predefiniti che si sono spostati. Da 4.16.0 si passa prima da 4.17.0, e dopo un nuovo Secret fa parte dei dati del suo impianto quanto il database. Da 4.3.1 è un chart rinominato che un semplice `helm upgrade` non può toccare, e si passa per 4.16.0 e 4.17.0 lungo la strada. Le note di rilascio coprono un salto alla volta, e nessuna copre il salto di una versione, quindi questa pagina non promette che funzioni. Trovi la strada che è la sua e la legga tutta prima di toccare un impianto in funzione.

:::caution[Da 4.20.2 o precedente: un client OPC UA su Basic256 smette di connettersi]
4.21.0 ha disattivato `Basic128Rsa15` e `Basic256` per impostazione predefinita, sia negli aggiornamenti sia nelle nuove installazioni. Il server non li elenca più e rifiuta un client che ne chiede uno per nome. Controlli se qualche suo client OPC UA (lo mostra la connessione di Ignition) non parla niente di più recente di `Basic256`, e lo porti a `Basic256Sha256`. Se non può passare, `HOTLOOP_OPCUA_SERVER_ALLOW_DEPRECATED_POLICIES=true` (chart `opcuaServer.allowDeprecatedPolicies: true`) riporta le due politiche, e il server lo dichiara all'avvio. 4.21.0 aggiunge anche la migrazione 0027, una nuova tabella, quindi per il resto l'aggiornamento è un semplice `helm upgrade`. Il controllo di rilascio ha avviato 4.20.2 sullo schema migrato e ha funzionato, quindi la tabella non è un motivo per cui un rollback sia rischioso.
:::

:::note[I chart più vecchi si scaricano per URL]
L'indice del repository dei chart conserva i chart del Gateway fino a 4.18.10, quindi `hotloop/hotloop --version 4.18.10` si risolve. IoT ed Edge partono da 4.18.10.
:::

## Aggiornare da 4.25.7

Un semplice `helm upgrade`, e nulla di ciò che è già sulla macchina cambia. Quattro migrazioni vengono eseguite al primo avvio, e ciascuna si limita ad aggiungere. Sono `0033_protocol_definitions` e `0034_energy_role`. Sono anche `0035_camera_recording` e `0036_net_finds_adapters`. Nessun nuovo Secret e nessun valore predefinito cambiato.

- **I chart aggiungono un volume di registrazioni.** `recordings.persistence` è di 50Gi di default. Non fa nulla finché una telecamera non è impostata a registrare.

## Aggiornare da 4.24.7

Un semplice `helm upgrade`, e nulla di ciò che c'è già sulla macchina cambia. Al primo avvio girano due migrazioni e ciascuna si limita ad aggiungere: `0031_unifi_known_home` e `0032_security_levels`. Un ritorno a 4.24.7 funziona sul nuovo schema, ed è stato provato così.

- **L'accesso X.509 sul server OPC UA è attivo.** `opcuaServer.allowX509` è `true` nei chart, e un certificato accede solo come l'utente a cui un amministratore lo ha associato.
- **Il Service del broker pubblica 1883 e 8883 per nome.** Qualunque sia la porta su cui il pod ascolta, ogni client del cluster continua a chiamare `<release>-broker:1883`, così un pod sulla rete del nodo accanto al broker proprio del nodo funziona senza cambiare nulla da parte tua.

## Aggiornamento da 4.22.1

Un semplice `helm upgrade`, e nulla di ciò che c'è già sulla macchina cambia. Al primo avvio girano cinque migrazioni e ciascuna si limita ad aggiungere: `0028_unifi_port_cycles`, `0029_energy`, `0030_energy_demand`, `0031_unifi_known_home` e `0032_security_levels`. I due valori predefiniti di [Aggiornare da 4.24.7](#aggiornare-da-4247) valgono anche qui. Un backup fatto su 4.22.1 si ripristina qui, e uno fatto qui non si ripristina su una versione più vecchia, quindi fai prima un backup se potresti tornare indietro.

- **Il chart ora monta l'host in sola lettura per lo stato della macchina.** I chart Gateway ed Edge montano la radice dell'host e `/proc` perché la dashboard EmberNet possa leggere disco, CPU e memoria della macchina. Non viene aggiunto alcun privilegio. Un cluster con il profilo Pod Security restricted rifiuta un hostPath, quindi imposti lì `opcuaServer.dashboard.boxHealth.enabled: false` prima di aggiornare. [Installare il Gateway](/it/gateway/install/#salute-della-macchina-e-mount-dellhost) riporta i valori.
- **Le funzioni complete ora sono attive per impostazione predefinita.** Dove un chart ha la funzione, `broker.enabled`, `opcuaServer.enabled`, `reports.enabled`, `backup.enabled` (giornaliero, `backup.interval: 24h`), `notify.enabled` con ogni canale di allarme, `edgePublish.enabled`, `monitoring.serviceMonitor.enabled` (generato solo dove sono installati i CRD dell'operatore Prometheus) e `ingress.enabled` valgono true. L'Ingress non ha un nome host, quindi risponde a qualsiasi host serva la sua classe di ingress: imposti `ingress.hosts[0].host` per fissarlo a un solo nome. Un canale di allarme o il publisher Edge senza destinazione aspetta e lo dice, e un amministratore gli dà una destinazione in Impostazioni, "Dove vanno allarmi e letture". Un valore impostato dal suo file prevale ancora, e ognuno impostato a `false` non genera listener, Service, volume né Ingress.
- **Un nuovo accesso che può leggere e nient'altro.** Il chart crea `embernet-dashboard-read` e il suo Secret `<release>-opcua-dashboard` alla prima installazione di questa versione e non lo ruota mai.
- **I comandi UniFi esistono e sono disattivati.** Cinque tipi di punto possono comandare una console, e ciascuno resta in sola lettura finché una persona non arma quel tag. L'account della console deve essere Amministratore locale perché funzionino.
- **L'unità di aggiornamento Quadlet si salta da sola.** `hotloop-db-upgrade` gira solo quando il volume contiene ancora dati PostgreSQL 16, quindi su una macchina già a 17 risulta inattiva, non fallita. Prenda i nuovi file di unità da `deploy/quadlet/`.
- **I chart conservano il Secret delle credenziali alla disinstallazione,** come il volume del database. Per ripartire da zero, elimini il Secret a mano insieme al volume.

## Aggiornamento da 4.18.11

Perché farlo: gli agenti via MCP ora possono scrivere, un valore scritto su un tag con scala arriva nel registro come intendeva, un runtime CODESYS si legge con i nomi che il suo programmatore ha dato alle variabili, HotLoop può inviare letture e log di sistema a un broker Kafka, OPC UA PubSub su UADP funziona in entrambe le direzioni, e un'installazione dallo store la fa accedere come lei stesso. [Le note di rilascio di 4.19.4](/it/releases/hotloop-4-19-4/) hanno l'elenco completo, [4.19.5](/it/releases/hotloop-4-19-5/) è la build multi-architettura, e [4.19.8](/it/releases/hotloop-4-19-8/) aggiunge una correzione del Logbook e selettori di tag che cercano in tutto l'impianto. 4.19.0 a 4.19.3, 4.19.6 e 4.19.7 sono state taggate e mai pubblicate, quindi nessuna esiste come punto di partenza.

```bash
helm repo update
helm upgrade hotloop hotloop/hotloop --version {{hotloop}} \
  --namespace hotloop --reset-then-reuse-values
```

Lo stesso per `hotloop-edge`, `hotloop-iot` e `hotloop-relay`. Il database è già PostgreSQL 17 da 4.18.11, e nulla qui lo cambia, quindi `helm rollback` a 4.18.11 va bene.

- **Gli agenti possono scrivere.** `allowMcpWrites` è attivo per impostazione predefinita nel codice e in tutti e tre i chart. Un deployment che ha `allowWrites` attivo e non ha mai impostato `allowMcpWrites` ottiene le scritture degli agenti con questo aggiornamento, attraverso lo stesso gate dello schermo. Un deployment che ha salvato `allowMcpWrites: false` resta disattivato. Se vuole gli agenti in sola lettura, lo imposti a `false` prima di aggiornare.
- **L'endpoint MCP ha sempre un token.** Un binario da solo o un'unità Quadlet che non ne ha mai impostato uno ne genera uno al primo avvio e lo tiene nel suo database. `hotloop mcp-token` lo stampa, e un agente puntato su `/mcp` senza token smette di funzionare finché non gli dà quello.
- **Tag con scala.** Scriva 55.5 su un tag con scala 0.1 e nel registro entra 555, dove prima entrava 55. Se qualcuno digitava valori grezzi per aggirarlo, ora invia dieci volte troppo. Controlli ogni tag con una scala o un offset che qualcuno scrive a mano, da un'automazione o da una ricetta, e cambi quei numeri in valori ingegneristici nello stesso passo dell'aggiornamento.
- **Gli orari sono in `Z`.** Ogni orario che l'API scrive è UTC. Uno script che leggeva il suo offset locale ora riceve `Z`.
- **Una migrazione,** `0026`, aggiunge una colonna `options` alle destinazioni dello storico, vuota per ogni destinazione esistente.

## Aggiornamento da 4.18.10

Perché farlo: il database ora è PostgreSQL 17, e la macchina si sposta da sola. Ottiene anche le [integrazioni](/it/iot/integrations/) con SNMP e BACnet/IP, l'accesso in modalità kiosk, l'escalation degli allarmi e un'interfaccia che si installa sul telefono. [Le note di rilascio di 4.18.11](/it/releases/hotloop-4-18-11/) hanno l'elenco. Quello che segue è la parte che morde.

PostgreSQL non apre la directory dati di un'altra versione maggiore, quindi un semplice cambio di immagine avrebbe lasciato ogni macchina esistente con un database che non parte. HotLoop non le chiede di fare dump e ricarica. Il primo avvio dopo l'aggiornamento esegue uno script prima del database, e lo script fa lo spostamento.

```bash
helm repo update hotloop
helm upgrade <release> hotloop/hotloop --version {{hotloop}} --reset-then-reuse-values
```

Lo stesso per `hotloop-edge` e `hotloop-iot`. Faccia prima un backup su 4.18.10 e lo copi fuori dalla macchina. Il backup di HotLoop lo fa l'app in esecuzione attraverso il database in esecuzione, quindi non si può fare nel passo che gira prima dell'avvio del database.

### Cosa succede al primo avvio da 4.18.10

- **Il pod del database resta in `Init`, e l'app lo aspetta.** Sul chart sono due init container nel pod del database: la vecchia immagine consegna la sua installazione PostgreSQL 16 e la nuova immagine esegue `pg_upgrade`, in modalità copia, in una nuova directory accanto alla vecchia. Avvia il nuovo server una volta per provare che si apre, e solo allora scambia i nomi. Quanto ci mette dipende dai suoi dati, quindi la prima volta su uno grande guardi il log: `kubectl logs <release>-postgresql-0 -c pg-upgrade`. Su Quadlet è `hotloop-db-upgrade.container`, un'unità oneshot richiesta dall'unità del database: `journalctl -u hotloop-db-upgrade`.
- **Serve circa tanto spazio libero quanto occupano i suoi dati, e controlla prima di partire.** Se non c'è posto, si ferma con i dati 16 esattamente come erano e il database non avviato. Liberi disco e lo riavvii.
- **`pgdata.pg16` resta sul volume, ed è lei a doverlo eliminare.** La vecchia directory viene rinominata e lasciata lì. È l'intero database PostgreSQL 16 com'era all'aggiornamento, cioè il suo backup e la sua via del ritorno, ed è grande quanto il database. Quando la macchina ha girato su 17 per tutto il tempo che vuole:

  ```bash
  # chart
  kubectl -n hotloop exec hotloop-postgresql-0 -c postgresql -- rm -rf /var/lib/postgresql/data/pgdata.pg16
  # Quadlet
  sudo rm -rf "$(sudo podman volume inspect hotloop-db --format '{{.Mountpoint}}')/pgdata.pg16"
  ```

- **Un errore la lascia dov'era.** Se qualcosa fallisce prima dello scambio, i dati 16 restano intatti e il database non parte su una directory costruita a metà. Sul chart il pod resta in `Init:Error`. Su Quadlet l'unità di aggiornamento fallisce e l'unità del database dietro non parte mai. Corregga ciò che dice il log e riavvii.
- **`helm rollback` a 4.18.10 non farà partire il suo database.** È l'avvertenza. Un rollback rimette l'immagine del database a PostgreSQL 16, e 16 non apre una directory 17. Non si perde nulla e nulla resta a metà, il database semplicemente non parte. Recuperarlo richiede lo scambio di [Tornare indietro](/it/install/helm/#tornare-indietro) nella pagina k3s e Helm: fermare il database, spostare `pgdata` in `pgdata.pg17` e `pgdata.pg16` in `pgdata`. **Questo scarta ogni scrittura fatta su 17 dall'aggiornamento,** perché `pgdata.pg16` è il database com'era in quel momento. Vada avanti quando può. Lo scambio di ritorno funziona una volta, e il prossimo aggiornamento si rifiuta di girare finché c'è un `pgdata.pg16` di mezzo. È documentato, non eseguito da un test.
- **Le macchine Quadlet non ne sono colpite.** L'aggiornamento automatico di Podman annulla solo l'app, mai il database, e l'app 4.18.10 legge senza problemi un database PostgreSQL 17, perché le migrazioni si limitano ad aggiungere. Una macchina Quadlet che annulla un aggiornamento continua a funzionare.
- **Una nuova migrazione, `0025_kiosk_pin`.** Aggiunge solo colonne, tutte con un valore predefinito, quindi 4.18.10 funziona sullo schema che lascia.
- **Ora c'è un blocco, su ogni installazione.** Dieci password o PIN errati di fila bloccano quell'account per 5 minuti, e un amministratore può sbloccarlo. Uno script che ritenta una password sbagliata più di dieci volte inizia a ricevere `429`. `HOTLOOP_AUTH_LOCKOUT_ATTEMPTS=0` lo disattiva.
- **Disattivare l'aggiornamento.** `database.postgresql.upgrade.enabled: false` elimina gli init container, e un volume ancora a 16 impedisce allora al database di partire. Lo lasci attivo. Con l'opzione attiva, una nuova installazione scarica comunque l'immagine PostgreSQL 16 una volta per nodo, perché l'immagine di un init container viene scaricata prima dell'esecuzione.

### Quadlet e il Relay

Copi i nuovi `hotloop-db.container`, `hotloop-db-upgrade.container` e `hotloop-db-upgrade.sh` dalla directory del suo prodotto in `deploy/quadlet/` nella directory delle unità, esegua `systemctl daemon-reload` e riavvii `hotloop-db.service`. L'unità del database richiede l'unità di aggiornamento, quindi una macchina che ha ricevuto solo la nuova unità del database non parte su dati 16, e dice perché. Il Relay non ha database e nulla da fare. Esce a {{hotloop}} perché ogni prodotto esce in sincronia.

### Modifiche all'API da 4.18.10

- **Nuove route:** `GET` e `PUT /api/notify/escalation`, `GET /manifest.webmanifest` e `GET /sw.js` (senza sessione, perché un telefono le chiede prima che qualcuno abbia effettuato l'accesso), `GET /api/integrations` con `POST /api/integrations/{id}/probe` e `/setup`, `POST /api/auth/kiosk`, `POST /api/auth/activity`, `PUT` e `DELETE /api/users/{username}/pin`, e `DELETE /api/users/{username}/lockout`.
- **Una nuova autorizzazione, `notify.escalation`,** solo per amministratori. I ruoli visualizzatore e operatore non l'hanno ricevuta.
- **Due nuovi protocolli,** `snmp` e `bacnet`, in `GET /api/protocols`. Il registro degli allarmi ha due nuovi tipi di evento, `escalated` e `escalation-ended`, e uno script che presume il vecchio elenco li incontrerà.
- **Gli orari tornano in UTC,** tutti quelli che restituisce lo storico. Uno script che confrontava le stringhe vede l'offset diventare `Z`. Uno che confronta istanti non vede nulla.

## Aggiornamento da 4.17.0

I chart precedenti a 4.18.10 non sono più pubblicati, quindi il percorso di aggiornamento parte da 4.18.10. Segua la sezione di 4.18.10.

## Aggiornamento da 4.16.0

I chart precedenti a 4.18.10 non sono più pubblicati, quindi il percorso di aggiornamento parte da 4.18.10. Segua la sezione di 4.18.10.

## Aggiornamento da 4.3.1

I chart precedenti a 4.18.10 non sono più pubblicati, quindi il percorso di aggiornamento parte da 4.18.10. Segua la sezione di 4.18.10.
