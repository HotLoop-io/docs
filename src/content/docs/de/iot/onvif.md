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
