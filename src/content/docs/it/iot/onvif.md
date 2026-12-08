---
title: "Telecamere ONVIF"
description: "Aggiungi qualsiasi telecamera, encoder o NVR ONVIF con indirizzo e credenziali. Ottieni stream, istantanee, pan tilt zoom ed eventi di movimento come tag."
---

Qualsiasi telecamera IP, encoder o NVR che parla ONVIF entra in HotLoop con il suo indirizzo e le sue credenziali. Ottieni marca e firmware. Ottieni un indirizzo di stream dal vivo e un'istantanea per ogni profilo, oltre a pan, tilt e zoom. Gli eventi della telecamera stessa (movimento, manomissione, un ingresso digitale) arrivano come tag. Arrivano nel registro delle attività nel secondo in cui accadono. Una persona può abilitare una telecamera a muoversi, andare a una posizione preimpostata o fermarsi. Un allarme in HotLoop può fare lo stesso.

## Trovarle

`POST /api/onvif/discover` invia la sonda ONVIF standard da ogni interfaccia di rete. Elenca ogni telecamera che risponde: indirizzo, nome, hardware e i profili (S, T, G) supportati. Non aggiunge nulla. Aggiungi quella che vuoi come dispositivo con il protocollo `onvif`.

## Aggiungerne una

1. Aggiungi un dispositivo con il protocollo `onvif` e l'indirizzo della telecamera. Usa `192.168.1.50`, `192.168.1.50:8080` o l'URL completo del servizio del dispositivo.
2. Inserisci le credenziali nelle opzioni del dispositivo: `{"username":"...","password":"..."}`. La password viene salvata cifrata come ogni password di dispositivo.
3. I tag si aggiungono da soli. Niente è abilitato alla scrittura finché una persona non lo abilita.

HotLoop raggiunge ogni servizio di una telecamera all'indirizzo che hai indicato. Una telecamera dietro NAT o in un container spesso comunica un indirizzo che nessun altro può raggiungere. Se una telecamera ha davvero i servizi su host diversi, aggiungi `"keepXAddrHosts":true`.

## Che cosa ottenete

| Tag | Che cos'è |
|---|---|
| `device.manufacturer`, `.model`, `.firmware`, `.serial`, `.hardware_id`, `.online` | che cos'è la telecamera e se ha risposto all'ultima interrogazione |
| `profile.<token>.stream_uri`, `.snapshot_uri`, `.encoding`, `.width`, `.height` | per ogni profilo multimediale |
| `ptz.<token>.pan`, `.tilt`, `.zoom`, `.moving` | dove punta una telecamera PTZ, nell'intervallo da -1 a 1 di ONVIF |
| `event.<topic>\|<source>\|<item>` | ciò che la telecamera dice che sta succedendo |

Le telecamere che hanno Media2 (profilo T) si leggono tramite quello, le altre tramite Media. Una telecamera che offre solo la vecchia chiamata delle capacità si legge con quella.

## Muoverla

| Scrittura | A |
|---|---|
| `ptz.<token>.move` | `"pan,tilt,zoom"` o `"pan,tilt,zoom,seconds"`, ogni velocità da -1 a 1; `"0,0,0"` o `"stop"` ferma |
| `ptz.<token>.absolute` | `"pan,tilt,zoom"`, va a quella posizione |
| `ptz.<token>.goto_preset` | il nome o il token di una posizione preimpostata |
| `ptz.<token>.stop`, `.home` | `true`: ferma, oppure va alla posizione iniziale |

## Immagini

`GET /api/onvif/<device>/profiles/<token>/snapshot` restituisce il JPEG attuale della telecamera, prelevato quando lo chiedi, con le credenziali della telecamera stessa. Una schermata Glass può mostrarlo, un'automazione può allegarlo a una notifica.

## Eventi

HotLoop si iscrive al servizio eventi della telecamera e mantiene viva l'iscrizione. Ne crea una nuova se la telecamera la interrompe. Una telecamera che mantiene uno stato (movimento in corso, il livello di un ingresso) comunica lo stato a HotLoop all'avvio dell'iscrizione. Così un tag è corretto fin dal primo secondo. Ogni cambiamento successivo è nel registro delle attività sotto la telecamera: "Acme Cam-9 RuleEngine/CellMotionDetector/Motion (Rule=MyMotionDetectorRule): IsMotion=true".

## Registrare sul nodo

Una telecamera può essere registrata sul disco del nodo stesso, senza inviare nulla altrove. Impostane una a registrare e il nodo apre il flusso della telecamera (RTSP, su TCP, H.264 o H.265) e scrive file MP4 così come arriva: niente ffmpeg, niente transcodifica, quindi una telecamera costa al nodo la rete che usa e il disco che riempie.

```
PUT /api/cameras/porch-cam/recording      {"mode":"events","pre_seconds":5,"post_seconds":10,"retention_days":14,"max_gb":20}
```

| Impostazione | Significato |
|---|---|
| `mode` `events` | un clip per ogni evento di movimento o di persona, con `pre_seconds` da prima che iniziasse e `post_seconds` dopo che è finito |
| `mode` `continuous` | tutto, in file da `segment_seconds` |
| `retention_days` | per quanto tempo i clip vengono conservati |
| `max_gb` | il massimo che i clip di questa telecamera occupano sul disco; i più vecchi se ne vanno per primi |
| `profile` | quale dei profili della telecamera; se omesso, la sua immagine H.264 o H.265 più grande |

Un clip è un MP4 frammentato: si riproduce nel lettore di un browser, in VLC e su qualsiasi telefono, e un clip interrotto da un arresto anomalo o da un disco pieno si riproduce fino al punto in cui si è fermato. Un clip inizia su un key frame, quindi i secondi prima di un evento partono dal key frame precedente. Una persona che entra durante il movimento rende il clip un clip di persona, e una telecamera che vede movimento tutta la notte fa un clip ogni dieci minuti, non un solo file. I clip sono sotto `HOTLOOP_RECORDINGS_DIR` (`/data/recordings`, un volume a sé nei chart), una cartella per telecamera e poi la data. Elencali con `GET /api/cameras/{id}/clips`, riproducine uno su `/api/camera-clips/{clip}/video`, chiedine uno adesso con `POST /api/cameras/{id}/record`.

### Gli eventi avviano flussi

Ogni telecamera registrata ha due sensori, `binary_sensor.<camera>_motion` e `binary_sensor.<camera>_person`, attivi finché la telecamera lo dice e sconosciuti finché non ha detto nulla (non tutte le telecamere rilevano le persone). Una regola con un trigger di stato su uno dei due parte nell'istante in cui la telecamera lo dice:

```json
{"id":"porch-person","name":"Person at the porch","enabled":true,
 "triggers":[{"type":"state","entityId":"binary_sensor.porch_cam_person","to":"on"}],
 "actions":[{"type":"log_event","params":{"message":"someone is at the porch"}}]}
```

L'attributo `clip` del sensore è il clip in scrittura, così un flusso può portarlo in un messaggio. I nomi che la telecamera dà a questi eventi sono riconosciuti da ciò che dicono: `CellMotionDetector/Motion` e `MotionAlarm` sono movimento, e i topic con `Person`, `People` o `Human` sono una persona. Una manomissione, un veicolo, un volto o un animale non è né l'uno né l'altro.

La schermata Cameras (gruppo Plant) elenca le telecamere registrate con ciò che ognuna vede ora, chiede un clip, modifica o ferma la registrazione di una telecamera, elenca i suoi clip e ne riproduce uno nella pagina. I suoi testi sono in tutte e 14 le lingue. Lo strumento per agenti `record_camera_now` chiede un clip, e `set_camera_recording`, `delete_camera_recording`, `list_cameras` e `list_camera_clips` fanno il resto. Il [pacchetto casa](/it/iot/home-pack/) mette un'immagine e i sensori di ogni telecamera su una schermata Cameras a sé.

### Dove li conserva

| Impostazione | Predefinito | Significato |
|---|---|---|
| `HOTLOOP_RECORDINGS_ENABLED` | `true` | il registratore; non fa nulla finché una telecamera non è impostata a registrare |
| `HOTLOOP_RECORDINGS_DIR` | `/data/recordings` | dove sono i clip. Nei chart Helm è un volume a sé (`recordings.persistence`, 50Gi) |

La registrazione è scritta così come arriva il flusso. Una telecamera che invia B-frame è temporizzata dai suoi stessi timestamp, così il clip si riproduce in ordine. Il nodo legge il flusso della telecamera su TCP, quindi passa attraverso NAT e Flux come qualsiasi altra connessione alla telecamera. Una telecamera che perde il flusso viene riaperta 2 secondi dopo e poi sempre più tardi, fino a un minuto.
