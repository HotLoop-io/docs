---
title: "Caméras ONVIF"
description: "Ajoutez n'importe quelle caméra, encodeur ou NVR ONVIF avec son adresse et son identifiant. Flux, instantanés, pan tilt zoom et événements de mouvement en tags."
---

Toute caméra IP, tout encodeur ou NVR qui parle ONVIF rejoint HotLoop avec son adresse et son identifiant. Vous obtenez :

* Sa marque et son firmware.
* Une adresse de flux en direct et un instantané pour chaque profil.
* Panoramique, inclinaison et zoom.
* Les événements propres de la caméra en tags et dans le journal, à la seconde où ils se produisent : mouvement, sabotage et une entrée numérique.

Une personne peut armer une caméra pour bouger, aller à un préréglage ou s'arrêter. Une alarme dans HotLoop peut faire de même.

## Trouver chaque caméra du réseau en un seul appel

`POST /api/onvif/discover` envoie la sonde ONVIF standard depuis chaque interface réseau. Il liste chaque caméra qui répond : son adresse, son nom, son matériel et les profils (S, T, G) qu'elle gère. Il n'ajoute rien. Ajoutez celle que vous voulez comme appareil avec le protocole `onvif`.

## Ajouter une caméra en trois étapes

1. Ajoutez un appareil avec le protocole `onvif` et l'adresse de la caméra. Utilisez `192.168.1.50`, `192.168.1.50:8080` ou l'URL complète du service de l'appareil.
2. Mettez son identifiant dans les options de l'appareil : `{"username":"...","password":"..."}`. Le mot de passe est stocké chiffré comme tout mot de passe d'appareil.
3. Les tags s'ajoutent d'eux-mêmes. Rien n'est autorisé en écriture tant qu'une personne ne l'autorise pas.

HotLoop joint tous les services d'une caméra à l'adresse que vous avez donnée. Une caméra derrière un NAT ou dans un conteneur annonce souvent une adresse que personne d'autre ne peut atteindre. Si une caméra a vraiment ses services sur des hôtes différents, ajoutez `"keepXAddrHosts":true`.

## Chaque caméra vous donne quatre groupes de tags

| Tag | Ce que c'est |
|---|---|
| `device.manufacturer`, `.model`, `.firmware`, `.serial`, `.hardware_id`, `.online` | ce qu'est la caméra, et si elle a répondu à la dernière interrogation |
| `profile.<token>.stream_uri`, `.snapshot_uri`, `.encoding`, `.width`, `.height` | pour chaque profil média |
| `ptz.<token>.pan`, `.tilt`, `.zoom`, `.moving` | où pointe une caméra PTZ, dans la plage -1 à 1 propre à ONVIF |
| `event.<topic>\|<source>\|<item>` | ce que la caméra dit qu'il se passe |

Les caméras qui ont Media2 (Profile T) sont lues par ce biais, et les autres par Media. Une caméra qui n'offre que l'ancien appel de capacités est lue par celui-ci.

## Déplacer la caméra par une écriture

| Écriture | Vers |
|---|---|
| `ptz.<token>.move` | `"pan,tilt,zoom"` ou `"pan,tilt,zoom,seconds"`, chaque vitesse de -1 à 1 ; `"0,0,0"` ou `"stop"` arrête |
| `ptz.<token>.absolute` | `"pan,tilt,zoom"`, aller à cette position |
| `ptz.<token>.goto_preset` | le nom ou le token d'une position prédéfinie |
| `ptz.<token>.stop`, `.home` | `true` : arrêter, ou aller à la position d'origine |

## Récupérer une image quand vous la demandez

`GET /api/onvif/<device>/profiles/<token>/snapshot` renvoie le JPEG courant de la caméra. HotLoop le récupère quand vous le demandez, avec l'identifiant propre de la caméra. Un écran Glass peut l'afficher, et une automatisation peut le joindre à une notification.

## Mouvement et sabotage atteignent le journal à la seconde où ils se produisent

HotLoop s'abonne au service d'événements de la caméra et garde l'abonnement actif. Il en crée un nouveau si la caméra le laisse tomber. Une caméra qui garde un état, comme un mouvement en cours, le dit à HotLoop au démarrage de l'abonnement : un tag est juste dès la première seconde. Chaque changement ensuite figure dans le journal sous la caméra : « Acme Cam-9 RuleEngine/CellMotionDetector/Motion (Rule=MyMotionDetectorRule): IsMotion=true ».

## Enregistrer sur le nœud

Une caméra peut être enregistrée sur le disque propre du nœud, sans rien envoyer nulle part. Réglez-en une sur l'enregistrement et le nœud ouvre le flux de la caméra (RTSP, sur TCP, H.264 ou H.265). Il écrit des fichiers MP4 à mesure que le flux arrive, sans ffmpeg et sans transcodage. Une caméra coûte au nœud le réseau qu'elle utilise et le disque qu'elle remplit.

```
PUT /api/cameras/porch-cam/recording      {"mode":"events","pre_seconds":5,"post_seconds":10,"retention_days":14,"max_gb":20}
```

| Réglage | Signification |
|---|---|
| `mode` `events` | un clip pour chaque événement de mouvement ou de personne, avec `pre_seconds` avant et `post_seconds` après |
| `mode` `continuous` | tout, en fichiers de `segment_seconds` |
| `retention_days` | combien de temps les clips sont conservés |
| `max_gb` | le maximum que les clips de cette caméra occupent sur le disque ; les plus anciens partent en premier |
| `profile` | lequel des profils de la caméra ; omis, son image H.264 ou H.265 la plus grande |

Un clip est un MP4 fragmenté. Il se lit dans le lecteur d'un navigateur, dans VLC et sur n'importe quel téléphone. Un clip coupé court par un plantage ou un disque plein se lit jusqu'où il s'est arrêté. Ces règles façonnent un clip :

* Un clip commence sur une image clé : les secondes avant un événement commencent donc à l'image clé qui les précède.
* Une personne qui entre pendant un mouvement fait du clip un clip de personne.
* Une caméra qui voit du mouvement toute la nuit fait un clip toutes les dix minutes, pas un seul fichier.

Les clips se trouvent sous `HOTLOOP_RECORDINGS_DIR`, soit `/data/recordings` dans son propre volume dans les charts. Chaque caméra a un dossier, puis la date. Vous les manipulez par trois routes :

* Listez-les avec `GET /api/cameras/{id}/clips`.
* Lisez-en un à `/api/camera-clips/{clip}/video`.
* Demandez-en un maintenant avec `POST /api/cameras/{id}/record`.

### Le mouvement et les personnes vus par une caméra déclenchent vos règles

Chaque caméra enregistrée a deux capteurs, `binary_sensor.<camera>_motion` et `binary_sensor.<camera>_person`. Ils sont actifs tant que la caméra le dit. Ils sont inconnus tant qu'elle n'a rien dit, parce que toutes les caméras ne détectent pas les personnes. Une règle avec un déclencheur d'état sur l'un d'eux démarre à l'instant où la caméra le dit :

```json
{"id":"porch-person","name":"Person at the porch","enabled":true,
 "triggers":[{"type":"state","entityId":"binary_sensor.porch_cam_person","to":"on"}],
 "actions":[{"type":"log_event","params":{"message":"someone is at the porch"}}]}
```

L'attribut `clip` du capteur est le clip en cours d'écriture : un flux peut donc le porter dans un message. Les noms propres de la caméra pour ces événements sont reconnus d'après ce qu'ils disent. `CellMotionDetector/Motion` et `MotionAlarm` sont du mouvement. Les topics contenant `Person`, `People` ou `Human` sont une personne. Un sabotage, un véhicule, un visage ou un animal n'est ni l'un ni l'autre.

L'écran Caméras (groupe Usine) liste les caméras enregistrées avec ce que chacune voit maintenant. Vous pouvez y :

* Demander un clip.
* Changer ou arrêter l'enregistrement d'une caméra.
* Lister ses clips et en lire un dans la page.

Ses mots sont dans les 14 langues. L'outil d'agent `record_camera_now` demande un clip. `set_camera_recording`, `delete_camera_recording`, `list_cameras` et `list_camera_clips` font le reste. Le [pack maison](/fr/iot/home-pack/) met une image et les capteurs de chaque caméra sur un écran Caméras à part.

### Où HotLoop garde les clips, et les réglages qui les gouvernent

| Réglage | Par défaut | Signification |
|---|---|---|
| `HOTLOOP_RECORDINGS_ENABLED` | `true` | l'enregistreur ; il ne fait rien tant qu'une caméra n'est pas configurée pour enregistrer |
| `HOTLOOP_RECORDINGS_DIR` | `/data/recordings` | où sont les clips. Dans les charts Helm, c'est un volume à part (`recordings.persistence`, 50Gi) |

L'enregistrement est écrit comme le flux arrive. Une caméra qui envoie des B-frames est cadencée d'après ses propres horodatages : le clip se lit donc dans l'ordre. Le nœud lit le flux de la caméra sur TCP, qui traverse le NAT et Flux comme toute autre connexion à la caméra. Une caméra qui coupe son flux est rouverte après 2 secondes, puis après plus longtemps, jusqu'à une minute.
