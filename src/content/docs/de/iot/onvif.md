---
title: "ONVIF-Kameras"
description: "Fügen Sie jede ONVIF-Kamera, jeden Encoder oder NVR mit Adresse und Login hinzu. Streams, Schnappschüsse, Schwenken, Neigen, Zoom und Bewegung als Tags."
---

Jede IP-Kamera, jeder Encoder und jeder NVR, der ONVIF spricht, kommt mit Adresse und Login zu HotLoop. Sie bekommen:

* Hersteller und Firmware.
* Eine Live-Stream-Adresse und einen Snapshot für jedes Profil.
* Schwenken, Neigen und Zoomen.
* Die eigenen Ereignisse der Kamera als Tags und im Logbuch, in der Sekunde, in der sie geschehen: Bewegung, Manipulation und ein digitaler Eingang.

Eine Person kann eine Kamera scharf schalten, damit sie sich bewegt, zu einer Voreinstellung fährt oder stoppt. Ein Alarm in HotLoop kann dasselbe tun.

## Jede Kamera im Netzwerk mit einem Aufruf finden

`POST /api/onvif/discover` sendet die ONVIF-Standardsonde von jeder Netzwerkschnittstelle. Es listet jede Kamera auf, die antwortet: Adresse, Name, Hardware und die unterstützten Profile (S, T, G). Es fügt nichts hinzu. Fügen Sie die gewünschte Kamera als Gerät mit dem Protokoll `onvif` hinzu.

## Eine Kamera in drei Schritten hinzufügen

1. Fügen Sie ein Gerät mit dem Protokoll `onvif` und der Adresse der Kamera hinzu. Nutzen Sie `192.168.1.50`, `192.168.1.50:8080` oder die vollständige URL des Gerätedienstes.
2. Tragen Sie ihren Login in die Geräteoptionen ein: `{"username":"...","password":"..."}`. Das Passwort wird wie jedes Gerätepasswort verschlüsselt gespeichert.
3. Die Tags legen sich selbst an. Nichts ist zum Schreiben freigegeben, bis eine Person es freigibt.

HotLoop erreicht jeden Dienst einer Kamera unter der Adresse, die Sie angegeben haben. Eine Kamera hinter NAT oder in einem Container meldet oft eine Adresse, die sonst niemand erreicht. Hat eine Kamera ihre Dienste wirklich auf verschiedenen Hosts, fügen Sie `"keepXAddrHosts":true` hinzu.

## Jede Kamera liefert Ihnen vier Gruppen von Tags

| Tag | Was es ist |
|---|---|
| `device.manufacturer`, `.model`, `.firmware`, `.serial`, `.hardware_id`, `.online` | was die Kamera ist und ob sie die letzte Abfrage beantwortet hat |
| `profile.<token>.stream_uri`, `.snapshot_uri`, `.encoding`, `.width`, `.height` | für jedes Medienprofil |
| `ptz.<token>.pan`, `.tilt`, `.zoom`, `.moving` | wohin eine PTZ-Kamera zeigt, im ONVIF-eigenen Bereich von -1 bis 1 |
| `event.<topic>\|<source>\|<item>` | was die Kamera als aktuelles Geschehen meldet |

Kameras mit Media2 (Profil T) werden darüber gelesen, die übrigen über Media. Eine Kamera, die nur den älteren Aufruf für Fähigkeiten anbietet, wird darüber gelesen.

## Die Kamera mit einem Schreibzugriff bewegen

| Schreiben | Auf |
|---|---|
| `ptz.<token>.move` | `"pan,tilt,zoom"` oder `"pan,tilt,zoom,seconds"`, jede Geschwindigkeit -1 bis 1; `"0,0,0"` oder `"stop"` hält an |
| `ptz.<token>.absolute` | `"pan,tilt,zoom"`, fährt diese Position an |
| `ptz.<token>.goto_preset` | Name oder Token einer Voreinstellung |
| `ptz.<token>.stop`, `.home` | `true`: anhalten oder die Grundposition anfahren |

## Ein Bild holen, wenn Sie danach fragen

`GET /api/onvif/<device>/profiles/<token>/snapshot` gibt das aktuelle JPEG der Kamera zurück. HotLoop holt es, wenn Sie danach fragen, mit dem eigenen Login der Kamera. Ein Glass-Bildschirm kann es zeigen, und eine Automatisierung kann es an eine Benachrichtigung anhängen.

## Bewegung und Manipulation erreichen das Logbuch in der Sekunde, in der sie geschehen

HotLoop abonniert den Ereignisdienst der Kamera und hält das Abonnement am Leben. Es legt ein neues an, wenn die Kamera es verwirft. Eine Kamera, die einen Zustand hält, etwa Bewegung jetzt, teilt HotLoop diesen Zustand mit, wenn das Abonnement beginnt. Ein Tag stimmt ab der ersten Sekunde. Jede Änderung danach steht im Logbuch unter der Kamera: „Acme Cam-9 RuleEngine/CellMotionDetector/Motion (Rule=MyMotionDetectorRule): IsMotion=true“.

## Auf dem Knoten aufzeichnen

Eine Kamera kann auf die eigene Platte des Knotens aufgezeichnet werden, ohne dass etwas irgendwohin gesendet wird. Stellen Sie eine zum Aufzeichnen ein, und der Knoten öffnet den Stream der Kamera (RTSP, über TCP, H.264 oder H.265). Er schreibt MP4-Dateien, während der Stream ankommt, ohne ffmpeg und ohne Transkodierung. Eine Kamera kostet den Knoten das Netzwerk, das sie nutzt, und die Platte, die sie füllt.

```
PUT /api/cameras/porch-cam/recording      {"mode":"events","pre_seconds":5,"post_seconds":10,"retention_days":14,"max_gb":20}
```

| Einstellung | Bedeutung |
|---|---|
| `mode` `events` | ein Clip für jedes Bewegungs- oder Personenereignis, mit `pre_seconds` davor und `post_seconds` danach |
| `mode` `continuous` | alles, in Dateien von `segment_seconds` |
| `retention_days` | wie lange Clips aufbewahrt werden |
| `max_gb` | das Meiste, was die Clips dieser Kamera auf der Platte belegen; die ältesten gehen zuerst |
| `profile` | welches der Profile der Kamera; weggelassen, ihr größtes H.264- oder H.265-Bild |

Ein Clip ist ein fragmentiertes MP4. Er spielt im Player eines Browsers, in VLC und auf jedem Telefon. Ein Clip, der durch einen Absturz oder eine volle Platte abgeschnitten wurde, spielt bis dorthin, wo er aufhörte. Diese Regeln formen einen Clip:

* Ein Clip beginnt bei einem Keyframe, die Sekunden vor einem Ereignis beginnen also beim Keyframe davor.
* Eine Person, die während einer Bewegung hereinkommt, macht den Clip zu dem einer Person.
* Eine Kamera, die die ganze Nacht Bewegung sieht, macht alle zehn Minuten einen Clip und nicht eine Datei.

Clips liegen unter `HOTLOOP_RECORDINGS_DIR`, das in den Charts `/data/recordings` in einem eigenen Volume ist. Jede Kamera hat einen Ordner, darin das Datum. Sie arbeiten damit über drei Routen:

* Listen Sie sie mit `GET /api/cameras/{id}/clips` auf.
* Spielen Sie einen unter `/api/camera-clips/{clip}/video` ab.
* Fordern Sie jetzt einen an mit `POST /api/cameras/{id}/record`.

### Bewegungs- und Personenereignisse einer Kamera starten Ihre Regeln

Jede aufgezeichnete Kamera hat zwei Sensoren, `binary_sensor.<camera>_motion` und `binary_sensor.<camera>_person`. Sie sind an, solange die Kamera es sagt. Sie sind unbekannt, bis sie etwas gesagt hat, denn nicht jede Kamera erkennt Personen. Eine Regel mit einem Zustandsauslöser darauf startet in dem Moment, in dem die Kamera es sagt:

```json
{"id":"porch-person","name":"Person at the porch","enabled":true,
 "triggers":[{"type":"state","entityId":"binary_sensor.porch_cam_person","to":"on"}],
 "actions":[{"type":"log_event","params":{"message":"someone is at the porch"}}]}
```

Das Attribut `clip` des Sensors ist der Clip, der gerade geschrieben wird, sodass ein Flow ihn in einer Nachricht mittragen kann. Die eigenen Namen der Kamera für diese Ereignisse werden nach dem abgeglichen, was sie sagen. `CellMotionDetector/Motion` und `MotionAlarm` sind Bewegung. Topics mit `Person`, `People` oder `Human` darin sind eine Person. Eine Manipulation, ein Fahrzeug, ein Gesicht oder ein Tier ist keines von beiden.

Der Bildschirm Kameras (Gruppe Werk) listet die aufgezeichneten Kameras mit dem, was jede gerade sieht. Von dort aus können Sie:

* Einen Clip anfordern.
* Die Aufzeichnung einer Kamera ändern oder stoppen.
* Ihre Clips auflisten und einen auf der Seite abspielen.

Seine Worte gibt es in allen 14 Sprachen. Das Agenten-Werkzeug `record_camera_now` fordert einen Clip an. `set_camera_recording`, `delete_camera_recording`, `list_cameras` und `list_camera_clips` erledigen den Rest. Das [Home-Paket](/de/iot/home-pack/) setzt ein Bild und die Sensoren jeder Kamera auf einen eigenen Bildschirm Kameras.

### Wo HotLoop die Clips hält, und die Einstellungen, die sie regeln

| Einstellung | Standard | Bedeutung |
|---|---|---|
| `HOTLOOP_RECORDINGS_ENABLED` | `true` | der Recorder; er tut nichts, bis eine Kamera zur Aufzeichnung eingestellt ist |
| `HOTLOOP_RECORDINGS_DIR` | `/data/recordings` | wo die Clips liegen. In den Helm-Charts ist es ein eigenes Volume (`recordings.persistence`, 50Gi) |

Die Aufzeichnung wird so geschrieben, wie der Stream ankommt. Eine Kamera, die B-Frames sendet, wird nach ihren eigenen Zeitstempeln getaktet, der Clip spielt also in der richtigen Reihenfolge. Der Knoten liest den Stream der Kamera über TCP. Er geht durch NAT und Flux wie jede andere Verbindung zur Kamera. Eine Kamera, die ihren Stream abbricht, wird nach 2 Sekunden erneut geöffnet, dann nach längerer Zeit, bis zu einer Minute.
