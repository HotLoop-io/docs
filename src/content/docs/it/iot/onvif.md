---
title: "Telecamere ONVIF"
description: "Aggiungi qualsiasi telecamera, encoder o NVR ONVIF con indirizzo e credenziali. Ottieni stream, istantanee, pan tilt zoom ed eventi di movimento come tag."
---

Qualsiasi telecamera IP, encoder o NVR che parli ONVIF entra in HotLoop con il suo indirizzo e il suo login. Ottieni:

* Marca e firmware.
* Un indirizzo di flusso dal vivo e uno snapshot per ogni profilo.
* Brandeggio, inclinazione e zoom.
* Gli eventi propri della telecamera come tag e nel registro, nel secondo in cui accadono: movimento, manomissione e un ingresso digitale.

Una persona può armare una telecamera per muoversi, andare a un preset o fermarsi. Un allarme in HotLoop può fare lo stesso.

## Trova ogni telecamera sulla rete con una sola chiamata

`POST /api/onvif/discover` invia la sonda ONVIF standard da ogni interfaccia di rete. Elenca ogni telecamera che risponde: indirizzo, nome, hardware e i profili (S, T, G) supportati. Non aggiunge nulla. Aggiungi quella che vuoi come dispositivo con il protocollo `onvif`.

## Aggiungi una telecamera in tre passi

1. Aggiungi un dispositivo con il protocollo `onvif` e l'indirizzo della telecamera. Usa `192.168.1.50`, `192.168.1.50:8080` o l'URL completo del servizio del dispositivo.
2. Metti il suo login nelle opzioni del dispositivo: `{"username":"...","password":"..."}`. La password viene memorizzata cifrata come ogni password di dispositivo.
3. I tag si aggiungono da soli. Niente è abilitato alla scrittura finché una persona non lo abilita.

HotLoop raggiunge ogni servizio di una telecamera all'indirizzo che hai indicato. Una telecamera dietro NAT o in un container spesso comunica un indirizzo che nessun altro può raggiungere. Se una telecamera ha davvero i servizi su host diversi, aggiungi `"keepXAddrHosts":true`.

## Ogni telecamera ti dà quattro gruppi di tag

| Tag | Che cos'è |
|---|---|
| `device.manufacturer`, `.model`, `.firmware`, `.serial`, `.hardware_id`, `.online` | che cos'è la telecamera e se ha risposto all'ultima interrogazione |
| `profile.<token>.stream_uri`, `.snapshot_uri`, `.encoding`, `.width`, `.height` | per ogni profilo multimediale |
| `ptz.<token>.pan`, `.tilt`, `.zoom`, `.moving` | dove punta una telecamera PTZ, nell'intervallo da -1 a 1 di ONVIF |
| `event.<topic>\|<source>\|<item>` | ciò che la telecamera dice che sta succedendo |

Le telecamere che hanno Media2 (Profile T) vengono lette tramite esso, le altre tramite Media. Una telecamera che offre solo la vecchia chiamata delle capacità viene letta tramite quella.

## Muovi la telecamera con una scrittura

| Scrittura | A |
|---|---|
| `ptz.<token>.move` | `"pan,tilt,zoom"` o `"pan,tilt,zoom,seconds"`, ogni velocità da -1 a 1; `"0,0,0"` o `"stop"` ferma |
| `ptz.<token>.absolute` | `"pan,tilt,zoom"`, va a quella posizione |
| `ptz.<token>.goto_preset` | il nome o il token di una posizione preimpostata |
| `ptz.<token>.stop`, `.home` | `true`: ferma, oppure va alla posizione iniziale |

## Recupera un'immagine quando la chiedi

`GET /api/onvif/<device>/profiles/<token>/snapshot` restituisce il JPEG attuale della telecamera. HotLoop lo recupera quando lo chiedi, con il login proprio della telecamera. Una schermata Glass può mostrarlo, e un'automazione può allegarlo a una notifica.

## Movimento e manomissione raggiungono il registro nel secondo in cui accadono

HotLoop si iscrive al servizio eventi della telecamera e mantiene viva la sottoscrizione. Ne crea una nuova se la telecamera la lascia cadere. Una telecamera che mantiene uno stato, come un movimento in corso, lo dice a HotLoop all'avvio della sottoscrizione: un tag è giusto dal primo secondo. Ogni cambiamento dopo compare nel registro sotto la telecamera: «Acme Cam-9 RuleEngine/CellMotionDetector/Motion (Rule=MyMotionDetectorRule): IsMotion=true».

## Registrare sul nodo

Una telecamera può essere registrata sul disco del nodo, senza inviare nulla da nessuna parte. Impostane una a registrare e il nodo apre il flusso della telecamera (RTSP, su TCP, H.264 o H.265). Scrive file MP4 man mano che il flusso arriva, senza ffmpeg e senza transcodifica. Una telecamera costa al nodo la rete che usa e il disco che riempie.

```
PUT /api/cameras/porch-cam/recording      {"mode":"events","pre_seconds":5,"post_seconds":10,"retention_days":14,"max_gb":20}
```

| Impostazione | Significato |
|---|---|
| `mode` `events` | un clip per ogni evento di movimento o di persona, con `pre_seconds` prima e `post_seconds` dopo |
| `mode` `continuous` | tutto, in file da `segment_seconds` |
| `retention_days` | per quanto tempo i clip vengono conservati |
| `max_gb` | il massimo che i clip di questa telecamera occupano sul disco; i più vecchi se ne vanno per primi |
| `profile` | quale dei profili della telecamera; se omesso, la sua immagine H.264 o H.265 più grande |

Una clip è un MP4 frammentato. Si riproduce nel player di un browser, in VLC e su qualsiasi telefono. Una clip interrotta da un crash o da un disco pieno si riproduce fino a dove si è fermata. Queste regole danno forma a una clip:

* Una clip inizia su un fotogramma chiave: i secondi prima di un evento iniziano quindi al fotogramma chiave che li precede.
* Una persona che entra durante un movimento rende la clip una clip di persona.
* Una telecamera che vede movimento tutta la notte fa una clip ogni dieci minuti, non un solo file.

Le clip stanno sotto `HOTLOOP_RECORDINGS_DIR`, cioè `/data/recordings` nel suo volume nei chart. Ogni telecamera ha una cartella, poi la data. Le gestisci con tre route:

* Elencale con `GET /api/cameras/{id}/clips`.
* Riproducine una su `/api/camera-clips/{clip}/video`.
* Chiedine una adesso con `POST /api/cameras/{id}/record`.

### Movimento e persone visti da una telecamera avviano le tue regole

Ogni telecamera registrata ha due sensori, `binary_sensor.<camera>_motion` e `binary_sensor.<camera>_person`. Sono attivi finché la telecamera lo dice. Sono sconosciuti finché non ha detto nulla, perché non tutte le telecamere rilevano le persone. Una regola con un trigger di stato su uno di essi parte nel momento in cui la telecamera lo dice:

```json
{"id":"porch-person","name":"Person at the porch","enabled":true,
 "triggers":[{"type":"state","entityId":"binary_sensor.porch_cam_person","to":"on"}],
 "actions":[{"type":"log_event","params":{"message":"someone is at the porch"}}]}
```

L'attributo `clip` del sensore è la clip che si sta scrivendo, così un flusso può portarlo in un messaggio. I nomi propri della telecamera per questi eventi vengono riconosciuti da ciò che dicono. `CellMotionDetector/Motion` e `MotionAlarm` sono movimento. I topic con `Person`, `People` o `Human` sono una persona. Una manomissione, un veicolo, un volto o un animale non è né l'uno né l'altro.

La schermata Telecamere (gruppo Impianto) elenca le telecamere registrate con ciò che ognuna sta vedendo adesso. Da lì puoi:

* Chiedere una clip.
* Cambiare o fermare la registrazione di una telecamera.
* Elencare le sue clip e riprodurne una nella pagina.

Le sue parole sono in tutte le 14 lingue. Lo strumento per agenti `record_camera_now` chiede una clip. `set_camera_recording`, `delete_camera_recording`, `list_cameras` e `list_camera_clips` fanno il resto. Il [pacchetto casa](/it/iot/home-pack/) mette un'immagine e i sensori di ogni telecamera su una schermata Telecamere a parte.

### Dove HotLoop tiene le clip, e le impostazioni che le governano

| Impostazione | Predefinito | Significato |
|---|---|---|
| `HOTLOOP_RECORDINGS_ENABLED` | `true` | il registratore; non fa nulla finché una telecamera non è impostata a registrare |
| `HOTLOOP_RECORDINGS_DIR` | `/data/recordings` | dove sono i clip. Nei chart Helm è un volume a sé (`recordings.persistence`, 50Gi) |

La registrazione viene scritta come arriva il flusso. Una telecamera che invia B-frame viene temporizzata dai propri timestamp, così la clip si riproduce in ordine. Il nodo legge il flusso della telecamera su TCP, che attraversa NAT e Flux come ogni altra connessione alla telecamera. Una telecamera che interrompe il suo flusso viene riaperta dopo 2 secondi, poi dopo più tempo, fino a un minuto.
