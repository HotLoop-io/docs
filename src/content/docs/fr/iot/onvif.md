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
