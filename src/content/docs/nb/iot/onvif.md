---
title: "ONVIF-kameraer"
description: "Legg til et hvilket som helst ONVIF-kamera, en encoder eller NVR med adresse og pålogging. Få strømmer, bilder, pan tilt zoom og bevegelseshendelser som tagger."
---

Et hvilket som helst IP-kamera, en hvilken som helst koder eller NVR som snakker ONVIF, kommer inn i HotLoop med adressen og innloggingen sin. Du får:

* Merke og firmware.
* En adresse til direktestrømmen og et snapshot for hver profil.
* Panorering, tilt og zoom.
* Kameraets egne hendelser som tagger og i loggboken, i samme sekund de skjer: bevegelse, sabotasje og en digital inngang.

Et menneske kan armere et kamera til å bevege seg, gå til en forhåndsinnstilling eller stoppe. En alarm i HotLoop kan gjøre det samme.

## Finn hvert kamera på nettverket i ett kall

`POST /api/onvif/discover` sender standard ONVIF-sonde fra hvert nettverksgrensesnitt. Den lister hvert kamera som svarer: adresse, navn, maskinvare og profilene (S, T, G) det støtter. Den legger ikke til noe. Legg til det du vil ha som en enhet med protokollen `onvif`.

## Legg til et kamera i tre steg

1. Legg til en enhet med protokollen `onvif` og kameraets adresse. Bruk `192.168.1.50`, `192.168.1.50:8080` eller hele URL-en til enhetstjenesten.
2. Legg innloggingen i enhetsvalgene: `{"username":"...","password":"..."}`. Passordet lagres kryptert som hvert enhetspassord.
3. Taggene legger seg til selv. Ingenting er gitt skrivetilgang før en person gir det.

HotLoop når hver tjeneste i et kamera på adressen du oppga. Et kamera bak NAT eller i en container melder ofte en adresse ingen andre kan nå. Hvis et kamera virkelig har tjenestene sine på ulike verter, legg til `"keepXAddrHosts":true`.

## Hvert kamera gir deg fire grupper tagger

| Tagg | Hva det er |
|---|---|
| `device.manufacturer`, `.model`, `.firmware`, `.serial`, `.hardware_id`, `.online` | hva kameraet er, og om det svarte på siste polling |
| `profile.<token>.stream_uri`, `.snapshot_uri`, `.encoding`, `.width`, `.height` | for hver medieprofil |
| `ptz.<token>.pan`, `.tilt`, `.zoom`, `.moving` | hvor et PTZ-kamera peker, i ONVIFs eget område fra -1 til 1 |
| `event.<topic>\|<source>\|<item>` | det kameraet sier skjer |

Kameraer som har Media2 (Profile T) leses gjennom det, og resten gjennom Media. Et kamera som bare tilbyr det eldre capabilities-kallet, leses gjennom det.

## Flytt kameraet med en skriving

| Skriving | Til |
|---|---|
| `ptz.<token>.move` | `"pan,tilt,zoom"` eller `"pan,tilt,zoom,seconds"`, hver hastighet -1 til 1; `"0,0,0"` eller `"stop"` stopper |
| `ptz.<token>.absolute` | `"pan,tilt,zoom"`, gå til den posisjonen |
| `ptz.<token>.goto_preset` | navnet eller token på en forhåndsinnstilling |
| `ptz.<token>.stop`, `.home` | `true`: stopp, eller gå til hjemmeposisjonen |

## Hent et bilde når du ber om det

`GET /api/onvif/<device>/profiles/<token>/snapshot` returnerer kameraets nåværende JPEG. HotLoop henter det når du ber om det, med kameraets egen innlogging. En Glass-skjerm kan vise det, og en automatisering kan legge det ved et varsel.

## Bevegelse og sabotasje når loggboken i samme sekund de skjer

HotLoop abonnerer på kameraets hendelsestjeneste og holder abonnementet i live. Den lager et nytt hvis kameraet dropper det. Et kamera som holder tilstand, som bevegelse nå, forteller HotLoop den tilstanden når abonnementet starter. En tag er riktig fra første sekund. Hver endring etter det står i loggboken under kameraet: "Acme Cam-9 RuleEngine/CellMotionDetector/Motion (Rule=MyMotionDetectorRule): IsMotion=true".

## Ta opp på noden

Et kamera kan tas opp til nodens egen disk, uten at noe sendes noe sted. Sett ett til å ta opp, så åpner noden kameraets strøm (RTSP, over TCP, H.264 eller H.265). Den skriver MP4-filer etter hvert som strømmen kommer, uten ffmpeg og uten omkoding. Et kamera koster noden nettverket det bruker og disken det fyller.

```
PUT /api/cameras/porch-cam/recording      {"mode":"events","pre_seconds":5,"post_seconds":10,"retention_days":14,"max_gb":20}
```

| Innstilling | Betyr |
|---|---|
| `mode` `events` | ett klipp for hver bevegelses- eller personhendelse, med `pre_seconds` før og `post_seconds` etter |
| `mode` `continuous` | alt, i filer på `segment_seconds` |
| `retention_days` | hvor lenge klippene oppbevares |
| `max_gb` | det meste klippene fra dette kameraet tar på disken; de eldste går først |
| `profile` | hvilken av kameraets profiler; utelatt er det det største H.264- eller H.265-bildet |

Et klipp er en fragmentert MP4. Den spilles av i en nettlesers spiller, VLC og hvilken som helst telefon. Et klipp som er kuttet av et krasj eller en full disk, spilles til der det stoppet. Disse reglene former et klipp:

* Et klipp begynner på en nøkkelramme, så sekundene før en hendelse starter på nøkkelrammen før dem.
* En person som går inn under bevegelse, gjør klippet til en persons.
* Et kamera som ser bevegelse hele natten, lager et klipp hvert tiende minutt, ikke én fil.

Klipp ligger under `HOTLOOP_RECORDINGS_DIR`, som er `/data/recordings` i et eget volum i chartene. Hvert kamera har en mappe, og så datoen. Du jobber med dem gjennom tre ruter:

* List dem med `GET /api/cameras/{id}/clips`.
* Spill av ett på `/api/camera-clips/{clip}/video`.
* Be om ett nå med `POST /api/cameras/{id}/record`.

### Et kameras bevegelses- og personhendelser starter reglene dine

Hvert opptatte kamera har to sensorer, `binary_sensor.<camera>_motion` og `binary_sensor.<camera>_person`. De er på mens kameraet sier det. De er ukjente til det har sagt noe, fordi ikke alle kameraer oppdager personer. En regel med en tilstandstrigger på en, starter i det øyeblikket kameraet sier det:

```json
{"id":"porch-person","name":"Person at the porch","enabled":true,
 "triggers":[{"type":"state","entityId":"binary_sensor.porch_cam_person","to":"on"}],
 "actions":[{"type":"log_event","params":{"message":"someone is at the porch"}}]}
```

Sensorens `clip`-attributt er klippet som skrives, så en flyt kan bære det i en melding. Kameraets egne navn på disse hendelsene matches på det de sier. `CellMotionDetector/Motion` og `MotionAlarm` er bevegelse. Emner med `Person`, `People` eller `Human` i seg er en person. En sabotasje, et kjøretøy, et ansikt eller et dyr er ingen av delene.

Cameras-skjermen (Plant-gruppen) lister de opptatte kameraene med det hvert ser nå. Fra den kan du:

* Be om et klipp.
* Endre eller stoppe et kameras opptak.
* Liste klippene og spille ett på siden.

Ordene står på alle 14 språk. Agentverktøyet `record_camera_now` ber om et klipp. `set_camera_recording`, `delete_camera_recording`, `list_cameras` og `list_camera_clips` gjør resten. [Hjem-pakken](/nb/iot/home-pack/) legger et bilde og sensorene til hvert kamera på en egen Cameras-skjerm.

### Hvor HotLoop beholder klippene, og innstillingene som styrer dem

| Innstilling | Standard | Betyr |
|---|---|---|
| `HOTLOOP_RECORDINGS_ENABLED` | `true` | opptakeren; den gjør ingenting før et kamera er satt til å ta opp |
| `HOTLOOP_RECORDINGS_DIR` | `/data/recordings` | hvor klippene ligger. I Helm-chartene er det et eget volum (`recordings.persistence`, 50Gi) |

Opptak skrives slik strømmen kommer. Et kamera som sender B-rammer, tidsettes fra sine egne stempler, så klippet spilles i rekkefølge. Noden leser kameraets strøm over TCP. Den går gjennom NAT og Flux som enhver annen tilkobling til kameraet. Et kamera som dropper strømmen, åpnes på nytt etter 2 sekunder, så etter lengre, opptil ett minutt.
