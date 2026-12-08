---
title: "Caméras ONVIF"
description: "Ajoutez n'importe quelle caméra, encodeur ou NVR ONVIF avec son adresse et son identifiant. Flux, instantanés, pan tilt zoom et événements de mouvement en tags."
---

Toute caméra IP, tout encodeur ou NVR qui parle ONVIF rejoint HotLoop avec son adresse et son identifiant. Vous obtenez sa marque et son firmware. Vous obtenez une adresse de flux en direct et un instantané pour chaque profil, ainsi que le pan, le tilt et le zoom. Les événements propres à la caméra (mouvement, sabotage, une entrée numérique) arrivent comme tags. Ils arrivent dans le journal d'activité à la seconde où ils se produisent. Une personne peut autoriser une caméra à bouger, à aller à une position prédéfinie ou à s'arrêter. Une alarme dans HotLoop peut faire de même.

## Les trouver

`POST /api/onvif/discover` envoie la sonde ONVIF standard depuis chaque interface réseau. Il liste chaque caméra qui répond : son adresse, son nom, son matériel et les profils (S, T, G) qu'elle gère. Il n'ajoute rien. Ajoutez celle que vous voulez comme appareil avec le protocole `onvif`.

## En ajouter une

1. Ajoutez un appareil avec le protocole `onvif` et l'adresse de la caméra. Utilisez `192.168.1.50`, `192.168.1.50:8080` ou l'URL complète du service de l'appareil.
2. Mettez son identifiant dans les options de l'appareil : `{"username":"...","password":"..."}`. Le mot de passe est stocké chiffré comme tous les mots de passe d'appareil.
3. Les tags s'ajoutent d'eux-mêmes. Rien n'est autorisé en écriture tant qu'une personne ne l'autorise pas.

HotLoop joint tous les services d'une caméra à l'adresse que vous avez donnée. Une caméra derrière un NAT ou dans un conteneur annonce souvent une adresse que personne d'autre ne peut atteindre. Si une caméra a vraiment ses services sur des hôtes différents, ajoutez `"keepXAddrHosts":true`.

## Ce que vous obtenez

| Tag | Ce que c'est |
|---|---|
| `device.manufacturer`, `.model`, `.firmware`, `.serial`, `.hardware_id`, `.online` | ce qu'est la caméra, et si elle a répondu à la dernière interrogation |
| `profile.<token>.stream_uri`, `.snapshot_uri`, `.encoding`, `.width`, `.height` | pour chaque profil média |
| `ptz.<token>.pan`, `.tilt`, `.zoom`, `.moving` | où pointe une caméra PTZ, dans la plage -1 à 1 propre à ONVIF |
| `event.<topic>\|<source>\|<item>` | ce que la caméra dit qu'il se passe |

Les caméras qui ont Media2 (profil T) sont lues par lui, et les autres par Media. Une caméra qui n'offre que l'ancien appel de capacités est lue par celui-ci.

## La déplacer

| Écriture | Vers |
|---|---|
| `ptz.<token>.move` | `"pan,tilt,zoom"` ou `"pan,tilt,zoom,seconds"`, chaque vitesse de -1 à 1 ; `"0,0,0"` ou `"stop"` arrête |
| `ptz.<token>.absolute` | `"pan,tilt,zoom"`, aller à cette position |
| `ptz.<token>.goto_preset` | le nom ou le token d'une position prédéfinie |
| `ptz.<token>.stop`, `.home` | `true` : arrêter, ou aller à la position d'origine |

## Images

`GET /api/onvif/<device>/profiles/<token>/snapshot` renvoie le JPEG actuel de la caméra, récupéré quand vous le demandez, avec l'identifiant de la caméra elle-même. Un écran Glass peut l'afficher, une automatisation peut le joindre à une notification.

## Événements

HotLoop s'abonne au service d'événements de la caméra et maintient l'abonnement. Il en crée un nouveau si la caméra le coupe. Une caméra qui garde un état (mouvement en cours, niveau d'une entrée) communique l'état à HotLoop au début de l'abonnement. Ainsi un tag est juste dès la première seconde. Chaque changement ensuite est dans le journal d'activité sous la caméra : "Acme Cam-9 RuleEngine/CellMotionDetector/Motion (Rule=MyMotionDetectorRule): IsMotion=true".

## Enregistrer sur le nœud

Une caméra peut être enregistrée sur le disque du nœud lui-même, sans rien envoyer nulle part. Réglez-en une pour enregistrer et le nœud ouvre le flux de la caméra (RTSP, sur TCP, H.264 ou H.265) et écrit des fichiers MP4 tels qu'il arrive : pas de ffmpeg, pas de transcodage, donc une caméra coûte au nœud le réseau qu'elle utilise et le disque qu'elle remplit.

```
PUT /api/cameras/porch-cam/recording      {"mode":"events","pre_seconds":5,"post_seconds":10,"retention_days":14,"max_gb":20}
```

| Réglage | Signification |
|---|---|
| `mode` `events` | un clip pour chaque événement de mouvement ou de personne, avec `pre_seconds` d'avant son début et `post_seconds` après sa fin |
| `mode` `continuous` | tout, en fichiers de `segment_seconds` |
| `retention_days` | combien de temps les clips sont conservés |
| `max_gb` | le maximum que les clips de cette caméra occupent sur le disque ; les plus anciens partent en premier |
| `profile` | lequel des profils de la caméra ; omis, son image H.264 ou H.265 la plus grande |

Un clip est un MP4 fragmenté : il se lit dans le lecteur d'un navigateur, dans VLC et sur n'importe quel téléphone, et un clip interrompu par un plantage ou un disque plein se lit jusqu'à l'endroit où il s'est arrêté. Un clip commence sur une key frame, donc les secondes d'avant un événement commencent à la key frame qui les précède. Une personne qui entre pendant un mouvement fait du clip un clip de personne, et une caméra qui voit du mouvement toute la nuit fait un clip toutes les dix minutes, et non un seul fichier. Les clips sont sous `HOTLOOP_RECORDINGS_DIR` (`/data/recordings`, un volume à part dans les charts), un dossier par caméra puis la date. Listez-les avec `GET /api/cameras/{id}/clips`, lisez-en un sur `/api/camera-clips/{clip}/video`, demandez-en un maintenant avec `POST /api/cameras/{id}/record`.

### Les événements lancent des flux

Chaque caméra enregistrée a deux capteurs, `binary_sensor.<camera>_motion` et `binary_sensor.<camera>_person`, actifs tant que la caméra le dit et inconnus tant qu'elle n'a rien dit (toutes les caméras ne détectent pas les personnes). Une règle avec un déclencheur d'état sur l'un d'eux démarre à l'instant où la caméra le dit :

```json
{"id":"porch-person","name":"Person at the porch","enabled":true,
 "triggers":[{"type":"state","entityId":"binary_sensor.porch_cam_person","to":"on"}],
 "actions":[{"type":"log_event","params":{"message":"someone is at the porch"}}]}
```

L'attribut `clip` du capteur est le clip en cours d'écriture, si bien qu'un flux peut le transporter dans un message. Les noms que la caméra donne elle-même à ces événements sont reconnus d'après ce qu'ils disent : `CellMotionDetector/Motion` et `MotionAlarm` sont du mouvement, et les topics contenant `Person`, `People` ou `Human` sont une personne. Un sabotage, un véhicule, un visage ou un animal n'est ni l'un ni l'autre.

L'écran Cameras (groupe Plant) liste les caméras enregistrées avec ce que chacune voit en ce moment, demande un clip, modifie ou arrête l'enregistrement d'une caméra, liste ses clips et en lit un dans la page. Ses textes existent dans les 14 langues. L'outil d'agent `record_camera_now` demande un clip, et `set_camera_recording`, `delete_camera_recording`, `list_cameras` et `list_camera_clips` font le reste. Le [pack maison](/fr/iot/home-pack/) met une image et les capteurs de chaque caméra sur un écran Cameras à part.

### Où il les conserve

| Réglage | Par défaut | Signification |
|---|---|---|
| `HOTLOOP_RECORDINGS_ENABLED` | `true` | l'enregistreur ; il ne fait rien tant qu'une caméra n'est pas configurée pour enregistrer |
| `HOTLOOP_RECORDINGS_DIR` | `/data/recordings` | où sont les clips. Dans les charts Helm, c'est un volume à part (`recordings.persistence`, 50Gi) |

L'enregistrement est écrit tel que le flux arrive. Une caméra qui envoie des B-frames est cadencée d'après ses propres horodatages, donc le clip se lit dans l'ordre. Le nœud lit le flux de la caméra sur TCP, il traverse donc le NAT et Flux comme toute autre connexion vers la caméra. Une caméra qui perd son flux est rouverte 2 secondes plus tard, puis de plus en plus tard, jusqu'à une minute.
