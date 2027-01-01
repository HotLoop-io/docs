---
title: "Installare HotLoop Gateway {{hotloop}} con Helm"
description: "Installa HotLoop Gateway dal chart Helm su k3s o qualsiasi Kubernetes, accedi e imposta i pochi valori che contano prima che un impianto reale dipenda da esso."
sidebar:
  label: "Installazione"
---

Puoi avere oggi stesso lo storico del Gateway in funzione sul tuo cluster. HotLoop Gateway {{hotloop}} è distribuito come immagine container per amd64 e arm64, circa 70 MB su amd64 e 65 MB su arm64, e come chart Helm. Entrambi si scaricano senza login. Mantiene i nomi con cui è uscito fino alla 4.17.0, immagine `ghcr.io/hotloop-io/hotloop` e chart `hotloop`, quindi chi lo usa già non deve cambiare nulla. Hai già una versione precedente? Segui [Aggiornamento](/it/gateway/upgrading/) invece di installare sopra. Dalla 4.17.0 è un semplice `helm upgrade`, e dalla 4.16.0 e dalla 4.3.1 si procede per salti.

Due strade di installazione mantengono il Gateway in funzione anche quando la shell che lo ha avviato non c'è più: il chart Helm su qualsiasi Kubernetes, k3s compreso, e Podman Quadlet su un dispositivo che non sta in un cluster, più sotto. Un semplice `podman run` va bene per provare, e queste due sono le installazioni.

## Installa su un cluster con Helm

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install hotloop hotloop/hotloop --version {{hotloop}} \
  --namespace hotloop --create-namespace
```

Questo distribuisce il Gateway, con accanto TimescaleDB 2.30.1 su un volume da 20 Gi, che conserva 90 giorni di storico. Il database è un'impostazione, `database.type`: `timescaledb` è il predefinito, `postgresql` esegue PostgreSQL 17 semplice e `sqlite` esegue il Gateway su un file senza alcun pod di database, con una replica e storage locale, mai NFS. Passare dall'uno all'altro più avanti richiede un backup e un ripristino, perché il nuovo database parte vuoto. Un dispositivo che contiene già dati PostgreSQL 16 passa alla 17 al prossimo aggiornamento senza che tu esegua nulla, quindi [leggi come funziona](/it/gateway/upgrading/#aggiornamento-da-41810) prima di toccare un impianto in produzione. Il chart genera la password del database, il token MCP e una password di amministratore nel Secret della release, e le riusa a ogni aggiornamento, così un `helm upgrade` mantiene ogni password e ti lascia connesso al tuo impianto.

## Fate il backup della chiave prima di averne bisogno

Il chart genera anche un secondo Secret, `<release>-secret-key` (`hotloop-secret-key` con il comando sopra). Contiene la chiave che cifra ogni password che HotLoop conserva per un dispositivo: un `password` OPC UA, MQTT, HTTP, MTConnect o UniFi, i valori di intestazione HTTP e MTConnect come le chiavi API, la password di ogni altro broker MQTT ascoltato dalla discovery e la password di ogni destinazione dello storico. La chiave sta fuori dal database e fuori da ogni backup, quindi un dump che esce dalla porta su un portatile contiene testo cifrato e non le chiavi dell'impianto.

Il chart conserva quel Secret tra un aggiornamento e l'altro, e anche dopo un `helm uninstall`, perché un database rimasto sul suo volume è inutile per le sue credenziali senza di esso. Significa anche che **la chiave fa parte dei tuoi dati.** Avvia il Gateway senza e ogni dispositivo con una password sigillata resta fermo, a ritentare, con un errore che nomina la chiave di cui ha bisogno. Un backup si ripristina dove quella chiave è montata, e `--restore-from` lo rifiuta per nome ovunque altrove.

Quindi fai il backup del Secret come fai per gli altri secret del cluster, e tienilo lontano dai tuoi backup. Una chiave accanto ai backup che protegge non protegge nulla.

**Renderizzate il chart invece di installarlo? Portate una chiave vostra.** La chiave è generata da un `lookup` che solo un vero `helm install` o `helm upgrade` può fare. Tutto ciò che esegue `helm template` e applica il risultato ottiene una chiave nuova a ogni rendering, e la sincronizzazione successiva blocca fuori ogni password sigillata. Create una chiave con `hotloop gen-secret-key`, mettetela in un Secret che gestite voi sotto la chiave `secret.key` e nominate quel Secret in `secretKey.existingSecret`. Helm, Fleet e l'App Store di EmberNET installano tutti davvero e non ne hanno bisogno.

Per far cifrare una credenziale, mettila in `password`, perché una credenziale scritta in un URL (`mqtt://user:pass@host`) o in testo libero resta in chiaro. [Credenziali dei dispositivi](/it/iot/protocols/#credenziali-del-dispositivo) ha l'elenco completo di ciò che viene cifrato.

## Accedi e apri la prima schermata

L'utente è `admin`. Le note di installazione stampano il comando che rilegge la password:

```bash
kubectl -n hotloop get secret hotloop \
  -o jsonpath='{.data.admin-password}' | base64 -d
kubectl -n hotloop port-forward svc/hotloop 8080:8080
```

Apri `http://localhost:8080`. L'account amministratore è un bootstrap, non un interruttore di reset. Una volta creato, cambiare `auth.admin.password` e aggiornare non cambia nulla, quindi una password impostata nell'interfaccia sopravvive al deploy successivo.

Ora aggiungi un dispositivo, scopri i suoi tag e prova a scrivere su uno. Ogni tag parte in sola lettura e si arma uno alla volta, e `safety.allowWrites` resta disattivato finché non decidi che questo pod può muovere macchinari. Il tuo primo giorno con HotLoop finisce con ogni macchina che fa solo ciò che hai chiesto.

## Salute della macchina e mount dell'host

Il server OPC UA del chart serve anche la salute di questa macchina (CPU, memoria, disco e jitter in tempo reale quando un agente scrive il file) per la dashboard EmberNET, e crea per la dashboard un accesso che può leggere tag e valori e nient'altro, con la password conservata nel Secret `<release>-opcua-dashboard` tra un aggiornamento e l'altro. I mount sono attivi per impostazione predefinita: il chart monta la radice dell'host su `/host` e il suo `/proc` su `/host/proc`, entrambi in sola lettura, e non aggiunge privilegi. Un cluster che applica il profilo Pod Security restricted rifiuta un hostPath, quindi lì si imposta `opcuaServer.dashboard.boxHealth.enabled: false` per non avere né dispositivo né mount, oppure `opcuaServer.dashboard.boxHealth.hostMount: false` per tenere il dispositivo con disco e CPU segnati come non validi e con l'indicazione di cosa montare. Il drop-in Quadlet è `deploy/quadlet/opcua-dashboard.conf`.

## Imposta questi valori prima che un impianto reale dipenda dal Gateway

Mettili in un file di valori e installa con `-f`. Tutto ciò che passi con `--set` sparisce al prossimo aggiornamento, quindi un'impostazione che ti serve di nuovo va in un file di valori.

| Valore | Predefinito | Perché modificarlo |
|---|---|---|
| `plant.name`, `plant.siteId` | `HotLoop`, vuoto | Come si chiama l'impianto sulle schermate, nelle pagine e per gli altri siti. |
| `global.timezone` | `America/New_York` | Pianificazioni, report e cambi turno seguono questo fuso. Deve essere un nome di fuso reale (`America/Chicago`, non `CST`), perché un fuso che non si carica ferma l'avvio invece di girare in silenzio su UTC. |
| `publicUrl` | vuoto | L'indirizzo con cui un telefono sul Wi-Fi dell'impianto raggiunge HotLoop. Senza, le notifiche non hanno un link di ritorno e ntfy non riceve il pulsante Riconosci. |
| `safety.allowWrites` | `false` | L'interruttore generale. Disattivato, nulla scrive su una macchina, da nessuna parte. Attivatelo quando l'installazione è stata rivista. |
| `safety.allowMcpWrites` | `true` | Permette agli agenti di scrivere attraverso la stessa porta, attivo dalla 4.19.4. Segue l'interruttore generale: con `safety.allowWrites` disattivato, nulla scrive, agenti compresi. Impostatelo su `false` e gli agenti possono ancora leggere tutto lo stabilimento ma non scrivono mai. I chart impostano sempre un token MCP, quindi `/mcp` non è mai aperto. |
| `database.postgresql.persistence.size` | `20Gi` | Qui vive il vostro storico. Dimensionatelo in base al numero di tag e a `historian.retentionDays` (90). |
| `logbook.retentionDays` | `90` | Giorni di cambi di stato delle entità che il [registro](/it/iot/logbook/) conserva. `0` conserva tutto finché il volume si riempie, e il Gateway ve lo segnala all'avvio. |
| `secretKey.existingSecret` | vuoto | Un Secret che gestite voi con la chiave delle password dei dispositivi. Lasciatelo vuoto e il chart ne crea uno. Impostatelo se renderizzate il chart con `helm template`. |
| `database.type` | `timescaledb` | Su quale database gira l'applicazione: `timescaledb`, `postgresql` o `sqlite`. Un'impostazione, non un'altra immagine. |
| `plant.latitude`, `plant.longitude` | vuoto | Dove si trova lo stabilimento, in gradi decimali, così [il sole](/it/iot/sun/) viene calcolato sulla macchina. Entrambi o nessuno. |
| `edgePublish.queueMaxBytes` | `67108864` | Il limite della coda di interruzione quando pubblicate a monte via Sparkplug, 64 MiB. Oltre, le letture più vecchie vengono scartate e contate. `0` è illimitato, e un'interruzione abbastanza lunga riempie allora il volume. |
| `database.postgresql.enabled` | `true` | Impostatelo su `false` e compilate `database.external` per usare il vostro PostgreSQL. Con l'estensione TimescaleDB avete una hypertable, senza un partizionamento nativo. |
| `opcuaClient.persistence.enabled` | `false` | Attivatelo prima di aggiungere un dispositivo OPC UA protetto. Senza, i certificati del client non hanno dove sopravvivere a un riavvio, e il dispositivo rifiuta di connettersi invece di farvi riapprovare la fiducia su entrambi i lati a ogni nuovo deploy. |
| `ingress` | attivo, qualsiasi host | L'Ingress risponde a qualsiasi host che la tua classe di ingress serve. Imposta `ingress.hosts[0].host` per limitarlo a un nome, oppure `ingress.enabled: false` per non averne nessuno. |

Ogni tag parte in sola lettura, e questo protegge le tue macchine. Anche con `safety.allowWrites` attivo, un tag resta in sola lettura finché non lo armi da solo, e ogni valore viene controllato rispetto all'intervallo del tag e rifiutato, mai troncato. [Il write gate](/it/gateway/write-gate/) riporta ogni controllo, in ordine.

## Installa su un dispositivo con Podman Quadlet

Usa Quadlet per un dispositivo che non sta in un cluster. Trasforma i container in veri servizi systemd che partono all'avvio senza nessuno connesso, si riavviano se si fermano e scrivono nel journal. Richiede **Podman 5.0 o successivo**. Debian Bookworm include Podman 4.3, che non ha Quadlet, quindi un dispositivo a basso costo deve passare a Trixie o successivo. Metti il volume del database su un SSD USB e non sulla scheda SD.

Le unit si trovano nella directory `gateway/` del repository HotLoop, sotto `deploy/quadlet/`. [Podman Quadlet](/it/install/quadlet/) spiega ogni file.

```bash
sudo cp hotloop.network hotloop.container hotloop-db.container \
  hotloop-db.volume hotloop-data.volume /etc/containers/systemd/

openssl rand -hex 24 | sudo podman secret create hotloop-db-password -
sudo podman run --rm ghcr.io/hotloop-io/hotloop:stable gen-secret-key \
  | sudo podman secret create hotloop-secret-key -
printf '%s' 'a long admin password' \
  | sudo podman run --rm -i ghcr.io/hotloop-io/hotloop:stable hash-password \
  | sudo podman secret create hotloop-admin-password-hash -

sudo systemctl daemon-reload
sudo systemctl start hotloop.service
sudo systemctl status hotloop.service hotloop-db.service
curl -s localhost:8080/api/status
```

Poi apri `http://<this box>:8080` e accedi come `admin`. I tre secret sono la password del database, la chiave delle password dei dispositivi (fanne un backup fuori da questo dispositivo, per lo stesso motivo di sopra) e l'hash bcrypt della password dell'amministratore, che prende il posto della password stessa. L'unità conserva 90 giorni di storico e segue `:stable`.

Per PostgreSQL semplice al posto di TimescaleDB, aggiungi `Environment=HOTLOOP_HISTORIAN_TIMESCALE=false` a `hotloop.container`. Per un file SQLite, usa i file in `gateway/sqlite/` e nulla dalla directory sopra, perché condividono i nomi delle unità: `hotloop.container` e `hotloop-data.volume`, e due secret, `hotloop-secret-key` e `hotloop-admin-password-hash`.

Attivate il timer di Podman una volta per macchina e il Gateway si aggiorna da solo:

```bash
sudo systemctl enable --now podman-auto-update.timer
```

Il container del database non segue `:stable`, quindi decidi tu quando avviene un aggiornamento del database, e un aggiornamento che non riesce a partire viene annullato. [Aggiornamenti sicuri](/it/install/auto-update/) spiega cosa fa un aggiornamento, cosa un rollback non può annullare e come sospendere gli aggiornamenti finché non lo dici tu. Queste sono le unità eseguite davvero: senza privilegi con systemd, incluso un aggiornamento che migra, non riesce a partire e torna indietro. Da allora è stato eseguito anche su bare metal (2026-11-17).

## Aggiungi il tuo primo dispositivo e guarda arrivare i tag

Aggiungete un dispositivo, scoprite i suoi tag e guardateli arrivare. [Protocolli](/it/iot/protocols/) dice fin dove è stato provato ogni driver, compresi i due eseguiti su hardware reale il 2026-11-17, S7comm ed EtherNet/IP. Se lo usate sotto EmberCORE, EmberCORE lo trova da solo e lo inoltra all'indirizzo interno al cluster, senza ingress.

## Usa il Gateway gratis con la HotLoop Source License

HotLoop Gateway è sotto l'HotLoop Source License Agreement 1.0. Sotto l'HotLoop Source License Agreement 1.0, è gratuito da usare e con sorgenti disponibili. Ogni versione passa ad AGPL-3.0 o successiva quattro anni dopo il rilascio. L'uso domestico è gratuito, così come quello di scuole, organizzazioni non profit ed enti pubblici per le proprie attività. Vedete [la pagina della licenza](/it/license/) e [Usare HotLoop in un'azienda](/it/business/).
