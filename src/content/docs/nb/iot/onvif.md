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
