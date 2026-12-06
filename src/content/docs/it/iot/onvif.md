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
