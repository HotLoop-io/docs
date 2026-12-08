---
title: "ONVIF-kameraer"
description: "Legg til et hvilket som helst ONVIF-kamera, en encoder eller NVR med adresse og pålogging. Få strømmer, bilder, pan tilt zoom og bevegelseshendelser som tagger."
---

Alle IP-kameraer, encodere og NVR-er som snakker ONVIF kommer inn i HotLoop med adresse og pålogging. Du får merke og firmware. Du får en live strømadresse og et bilde for hver profil, pluss pan, tilt og zoom. Kameraets egne hendelser (bevegelse, sabotasje, en digital inngang) kommer som tagger. De når loggboken i det sekundet de skjer. En person kan gi et kamera lov til å flytte seg, gå til en forhåndsinnstilling eller stoppe. En alarm i HotLoop kan gjøre det samme.

## Finn dem

`POST /api/onvif/discover` sender standard ONVIF-sonde fra hvert nettverksgrensesnitt. Den lister hvert kamera som svarer: adresse, navn, maskinvare og profilene (S, T, G) det støtter. Den legger ikke til noe. Legg til det du vil ha som en enhet med protokollen `onvif`.

## Legg til ett

1. Legg til en enhet med protokollen `onvif` og kameraets adresse. Bruk `192.168.1.50`, `192.168.1.50:8080` eller hele URL-en til enhetstjenesten.
2. Legg påloggingen i enhetens alternativer: `{"username":"...","password":"..."}`. Passordet lagres kryptert som alle enhetspassord.
3. Taggene legger seg til selv. Ingenting er gitt skrivetilgang før en person gir det.

HotLoop når hver tjeneste i et kamera på adressen du oppga. Et kamera bak NAT eller i en container melder ofte en adresse ingen andre kan nå. Hvis et kamera virkelig har tjenestene sine på ulike verter, legg til `"keepXAddrHosts":true`.

## Det du får

| Tagg | Hva det er |
|---|---|
| `device.manufacturer`, `.model`, `.firmware`, `.serial`, `.hardware_id`, `.online` | hva kameraet er, og om det svarte på siste polling |
| `profile.<token>.stream_uri`, `.snapshot_uri`, `.encoding`, `.width`, `.height` | for hver medieprofil |
| `ptz.<token>.pan`, `.tilt`, `.zoom`, `.moving` | hvor et PTZ-kamera peker, i ONVIFs eget område fra -1 til 1 |
| `event.<topic>\|<source>\|<item>` | det kameraet sier skjer |

Kameraer som har Media2 (profil T) leses gjennom den, og resten gjennom Media. Et kamera som bare tilbyr det eldre kallet for egenskaper leses gjennom det.

## Flytt det

| Skriving | Til |
|---|---|
| `ptz.<token>.move` | `"pan,tilt,zoom"` eller `"pan,tilt,zoom,seconds"`, hver hastighet -1 til 1; `"0,0,0"` eller `"stop"` stopper |
| `ptz.<token>.absolute` | `"pan,tilt,zoom"`, gå til den posisjonen |
| `ptz.<token>.goto_preset` | navnet eller token på en forhåndsinnstilling |
| `ptz.<token>.stop`, `.home` | `true`: stopp, eller gå til hjemmeposisjonen |

## Bilder

`GET /api/onvif/<device>/profiles/<token>/snapshot` returnerer kameraets gjeldende JPEG, hentet når du ber om det, med kameraets egen pålogging. Et Glass-skjermbilde kan vise det, en automatisering kan legge det ved en varsling.

## Hendelser

HotLoop abonnerer på kameraets hendelsestjeneste og holder abonnementet i live. Det lager et nytt hvis kameraet dropper det. Et kamera som holder en tilstand (bevegelse nå, nivået på en inngang) forteller HotLoop tilstanden når abonnementet starter. Så en tagg er riktig fra første sekund. Hver endring etterpå står i loggboken under kameraet: "Acme Cam-9 RuleEngine/CellMotionDetector/Motion (Rule=MyMotionDetectorRule): IsMotion=true".

## Ta opp på noden

Et kamera kan tas opp til nodens egen disk, uten at noe sendes noe sted. Sett ett til å ta opp, så åpner noden kameraets strøm (RTSP, over TCP, H.264 eller H.265) og skriver MP4-filer slik den kommer: ingen ffmpeg, ingen transkoding, så et kamera koster noden nettverket det bruker og disken det fyller.

```
PUT /api/cameras/porch-cam/recording      {"mode":"events","pre_seconds":5,"post_seconds":10,"retention_days":14,"max_gb":20}
```

| Innstilling | Betyr |
|---|---|
| `mode` `events` | ett klipp for hver bevegelses- eller personhendelse, med `pre_seconds` fra før den begynte og `post_seconds` etter at den sluttet |
| `mode` `continuous` | alt, i filer på `segment_seconds` |
| `retention_days` | hvor lenge klippene oppbevares |
| `max_gb` | det meste klippene fra dette kameraet tar på disken; de eldste går først |
| `profile` | hvilken av kameraets profiler; utelatt er det det største H.264- eller H.265-bildet |

Et klipp er en fragmentert MP4: det spilles i nettleserens spiller, i VLC og på enhver telefon, og et klipp som et krasj eller en full disk avbrøt, spilles til der det stoppet. Et klipp begynner på en key frame, så sekundene før en hendelse starter på key framen før dem. En person som kommer inn under bevegelsen gjør klippet til et personklipp, og et kamera som ser bevegelse hele natten lager et klipp hvert tiende minutt, ikke én fil. Klippene ligger under `HOTLOOP_RECORDINGS_DIR` (`/data/recordings`, et eget volum i chartene), en mappe for hvert kamera og så datoen. List dem med `GET /api/cameras/{id}/clips`, spill ett på `/api/camera-clips/{clip}/video`, be om ett nå med `POST /api/cameras/{id}/record`.

### Hendelser starter flyter

Hvert opptakskamera har to sensorer, `binary_sensor.<camera>_motion` og `binary_sensor.<camera>_person`, på så lenge kameraet sier det og ukjent til det har sagt noe (ikke alle kameraer oppdager personer). En regel med en tilstandstrigger på én av dem starter i det øyeblikket kameraet sier det:

```json
{"id":"porch-person","name":"Person at the porch","enabled":true,
 "triggers":[{"type":"state","entityId":"binary_sensor.porch_cam_person","to":"on"}],
 "actions":[{"type":"log_event","params":{"message":"someone is at the porch"}}]}
```

Sensorens `clip`-attributt er klippet som skrives, så en flyt kan bære det i en melding. Kameraets egne navn på disse hendelsene gjenkjennes etter det de sier: `CellMotionDetector/Motion` og `MotionAlarm` er bevegelse, og topics med `Person`, `People` eller `Human` i seg er en person. Sabotasje, et kjøretøy, et ansikt eller et dyr er ingen av delene.

Cameras-skjermen (Plant-gruppen) lister kameraene som tas opp med det hver ser nå, ber om et klipp, endrer eller stopper et kameras opptak, lister klippene og spiller ett av dem i siden. Ordene finnes på alle 14 språk. Agentverktøyet `record_camera_now` ber om et klipp, og `set_camera_recording`, `delete_camera_recording`, `list_cameras` og `list_camera_clips` gjør resten. [Hjempakken](/nb/iot/home-pack/) legger et bilde og sensorene til hvert kamera på en egen Cameras-skjerm.

### Hvor den lagrer dem

| Innstilling | Standard | Betyr |
|---|---|---|
| `HOTLOOP_RECORDINGS_ENABLED` | `true` | opptakeren; den gjør ingenting før et kamera er satt til å ta opp |
| `HOTLOOP_RECORDINGS_DIR` | `/data/recordings` | hvor klippene ligger. I Helm-chartene er det et eget volum (`recordings.persistence`, 50Gi) |

Opptaket skrives slik strømmen kommer. Et kamera som sender B-frames tidsstemples etter sine egne tidsstempler, så klippet spilles i riktig rekkefølge. Noden leser kameraets strøm over TCP, så den går gjennom NAT og Flux som enhver annen tilkobling til kameraet. Et kamera som mister strømmen åpnes igjen 2 sekunder senere og så lenger, opptil ett minutt.
