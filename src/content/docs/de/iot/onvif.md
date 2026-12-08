---
title: "ONVIF-Kameras"
description: "Fügen Sie jede ONVIF-Kamera, jeden Encoder oder NVR mit Adresse und Login hinzu. Streams, Schnappschüsse, Schwenken, Neigen, Zoom und Bewegung als Tags."
---

Jede IP-Kamera, jeder Encoder und jeder NVR, der ONVIF spricht, kommt mit Adresse und Login in HotLoop. Sie erhalten Hersteller und Firmware. Sie erhalten eine Live-Stream-Adresse und einen Schnappschuss für jedes Profil sowie Schwenken, Neigen und Zoom. Die eigenen Ereignisse der Kamera (Bewegung, Sabotage, ein digitaler Eingang) kommen als Tags. Sie erreichen das Logbuch in der Sekunde, in der sie eintreten. Eine Person kann eine Kamera zum Bewegen, zum Anfahren einer Voreinstellung oder zum Stoppen freigeben. Ein Alarm in HotLoop kann dasselbe tun.

## Kameras finden

`POST /api/onvif/discover` sendet die ONVIF-Standardsonde von jeder Netzwerkschnittstelle. Es listet jede Kamera auf, die antwortet: Adresse, Name, Hardware und die unterstützten Profile (S, T, G). Es fügt nichts hinzu. Fügen Sie die gewünschte Kamera als Gerät mit dem Protokoll `onvif` hinzu.

## Eine Kamera hinzufügen

1. Fügen Sie ein Gerät mit dem Protokoll `onvif` und der Adresse der Kamera hinzu. Nutzen Sie `192.168.1.50`, `192.168.1.50:8080` oder die vollständige URL des Gerätedienstes.
2. Tragen Sie den Login in die Geräteoptionen ein: `{"username":"...","password":"..."}`. Das Passwort wird wie jedes Gerätepasswort verschlüsselt gespeichert.
3. Die Tags legen sich selbst an. Nichts ist zum Schreiben freigegeben, bis eine Person es freigibt.

HotLoop erreicht jeden Dienst einer Kamera unter der Adresse, die Sie angegeben haben. Eine Kamera hinter NAT oder in einem Container meldet oft eine Adresse, die sonst niemand erreicht. Hat eine Kamera ihre Dienste wirklich auf verschiedenen Hosts, fügen Sie `"keepXAddrHosts":true` hinzu.

## Was Sie bekommen

| Tag | Was es ist |
|---|---|
| `device.manufacturer`, `.model`, `.firmware`, `.serial`, `.hardware_id`, `.online` | was die Kamera ist und ob sie die letzte Abfrage beantwortet hat |
| `profile.<token>.stream_uri`, `.snapshot_uri`, `.encoding`, `.width`, `.height` | für jedes Medienprofil |
| `ptz.<token>.pan`, `.tilt`, `.zoom`, `.moving` | wohin eine PTZ-Kamera zeigt, im ONVIF-eigenen Bereich von -1 bis 1 |
| `event.<topic>\|<source>\|<item>` | was die Kamera als aktuelles Geschehen meldet |

Kameras mit Media2 (Profil T) werden darüber gelesen, alle anderen über Media. Eine Kamera, die nur den älteren Aufruf für Fähigkeiten anbietet, wird darüber gelesen.

## Kamera bewegen

| Schreiben | Auf |
|---|---|
| `ptz.<token>.move` | `"pan,tilt,zoom"` oder `"pan,tilt,zoom,seconds"`, jede Geschwindigkeit -1 bis 1; `"0,0,0"` oder `"stop"` hält an |
| `ptz.<token>.absolute` | `"pan,tilt,zoom"`, fährt diese Position an |
| `ptz.<token>.goto_preset` | Name oder Token einer Voreinstellung |
| `ptz.<token>.stop`, `.home` | `true`: anhalten oder die Grundposition anfahren |

## Bilder

`GET /api/onvif/<device>/profiles/<token>/snapshot` liefert das aktuelle JPEG der Kamera, abgeholt, wenn Sie es anfordern, mit dem eigenen Login der Kamera. Eine Glass-Bildschirmseite kann es zeigen, eine Automatisierung kann es an eine Benachrichtigung anhängen.

## Ereignisse

HotLoop abonniert den Ereignisdienst der Kamera und hält das Abonnement am Leben. Es legt ein neues an, wenn die Kamera es beendet. Eine Kamera, die einen Zustand hält (Bewegung jetzt, der Pegel eines Eingangs), meldet HotLoop den Zustand beim Start des Abonnements. So stimmt ein Tag von der ersten Sekunde an. Jede weitere Änderung steht im Logbuch unter der Kamera: "Acme Cam-9 RuleEngine/CellMotionDetector/Motion (Rule=MyMotionDetectorRule): IsMotion=true".

## Auf dem Knoten aufzeichnen

Eine Kamera kann auf der eigenen Platte des Knotens aufgezeichnet werden, ohne dass etwas irgendwohin gesendet wird. Stellen Sie eine zur Aufzeichnung ein, und der Knoten öffnet den Stream der Kamera (RTSP, über TCP, H.264 oder H.265) und schreibt MP4-Dateien, so wie er ankommt: kein ffmpeg, keine Transkodierung, sodass eine Kamera den Knoten das Netz kostet, das sie nutzt, und die Platte, die sie füllt.

```
PUT /api/cameras/porch-cam/recording      {"mode":"events","pre_seconds":5,"post_seconds":10,"retention_days":14,"max_gb":20}
```

| Einstellung | Bedeutung |
|---|---|
| `mode` `events` | ein Clip für jedes Bewegungs- oder Personenereignis, mit `pre_seconds` von vor seinem Beginn und `post_seconds` nach seinem Ende |
| `mode` `continuous` | alles, in Dateien von `segment_seconds` |
| `retention_days` | wie lange Clips aufbewahrt werden |
| `max_gb` | das Meiste, was die Clips dieser Kamera auf der Platte belegen; die ältesten gehen zuerst |
| `profile` | welches der Profile der Kamera; weggelassen, ihr größtes H.264- oder H.265-Bild |

Ein Clip ist ein fragmentiertes MP4: Er spielt im Player eines Browsers, in VLC und auf jedem Telefon, und ein Clip, den ein Absturz oder eine volle Platte abgeschnitten hat, spielt bis zu der Stelle, an der er aufhörte. Ein Clip beginnt an einem Key Frame, die Sekunden vor einem Ereignis beginnen also am Key Frame davor. Eine Person, die während der Bewegung hereinkommt, macht den Clip zu dem einer Person, und eine Kamera, die die ganze Nacht Bewegung sieht, macht alle zehn Minuten einen Clip, nicht eine Datei. Die Clips liegen unter `HOTLOOP_RECORDINGS_DIR` (`/data/recordings`, in den Charts ein eigenes Volume), je ein Ordner pro Kamera und dann das Datum. Listen Sie sie mit `GET /api/cameras/{id}/clips`, spielen Sie einen unter `/api/camera-clips/{clip}/video` ab, fordern Sie jetzt einen an mit `POST /api/cameras/{id}/record`.

### Ereignisse starten Abläufe

Jede aufgezeichnete Kamera hat zwei Sensoren, `binary_sensor.<camera>_motion` und `binary_sensor.<camera>_person`, an, solange die Kamera es sagt, und unbekannt, bis sie etwas gesagt hat (nicht jede Kamera erkennt Personen). Eine Regel mit einem Zustands-Trigger auf einen von ihnen startet in dem Moment, in dem die Kamera es sagt:

```json
{"id":"porch-person","name":"Person at the porch","enabled":true,
 "triggers":[{"type":"state","entityId":"binary_sensor.porch_cam_person","to":"on"}],
 "actions":[{"type":"log_event","params":{"message":"someone is at the porch"}}]}
```

Das Attribut `clip` des Sensors ist der Clip, der gerade geschrieben wird, sodass ein Ablauf ihn in einer Nachricht mitführen kann. Die eigenen Bezeichnungen der Kamera für diese Ereignisse werden nach dem erkannt, was sie sagen: `CellMotionDetector/Motion` und `MotionAlarm` sind Bewegung, und Topics mit `Person`, `People` oder `Human` darin sind eine Person. Eine Manipulation, ein Fahrzeug, ein Gesicht oder ein Tier ist weder das eine noch das andere.

Der Bildschirm Cameras (Gruppe Plant) listet die aufgezeichneten Kameras mit dem, was jede gerade sieht, fordert einen Clip an, ändert oder stoppt die Aufzeichnung einer Kamera, listet ihre Clips und spielt einen in der Seite ab. Seine Texte gibt es in allen 14 Sprachen. Das Agenten-Tool `record_camera_now` fordert einen Clip an, und `set_camera_recording`, `delete_camera_recording`, `list_cameras` und `list_camera_clips` erledigen den Rest. Das [Home-Paket](/de/iot/home-pack/) legt ein Bild und die Sensoren jeder Kamera auf einen eigenen Cameras-Bildschirm.

### Wo sie abgelegt werden

| Einstellung | Standard | Bedeutung |
|---|---|---|
| `HOTLOOP_RECORDINGS_ENABLED` | `true` | der Recorder; er tut nichts, bis eine Kamera zur Aufzeichnung eingestellt ist |
| `HOTLOOP_RECORDINGS_DIR` | `/data/recordings` | wo die Clips liegen. In den Helm-Charts ist es ein eigenes Volume (`recordings.persistence`, 50Gi) |

Die Aufzeichnung wird so geschrieben, wie der Stream ankommt. Eine Kamera, die B-Frames sendet, wird nach ihren eigenen Zeitstempeln getaktet, sodass der Clip in der richtigen Reihenfolge spielt. Der Knoten liest den Stream der Kamera über TCP, er läuft also durch NAT und Flux wie jede andere Verbindung zur Kamera. Eine Kamera, die ihren Stream verliert, wird 2 Sekunden später wieder geöffnet und dann immer später, bis zu einer Minute.
