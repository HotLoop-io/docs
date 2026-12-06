---
title: "Cámaras ONVIF"
description: "Añada cualquier cámara, codificador o NVR ONVIF con su dirección y usuario. Obtenga streams, capturas, pan tilt zoom y eventos de movimiento como tags."
---

Cualquier cámara IP, codificador o NVR que hable ONVIF entra en HotLoop con su dirección y su usuario. Obtiene la marca y el firmware. Obtiene una dirección de stream en vivo y una captura de cada perfil, además de pan, tilt y zoom. Los eventos propios de la cámara (movimiento, manipulación, una entrada digital) llegan como tags. Llegan al registro de actividad en el mismo segundo en que ocurren. Una persona puede habilitar una cámara para moverse, ir a una posición predefinida o detenerse. Una alarma de HotLoop puede hacer lo mismo.

## Cómo encontrarlas

`POST /api/onvif/discover` envía la sonda ONVIF estándar desde cada interfaz de red. Enumera cada cámara que responde: su dirección, nombre, hardware y los perfiles (S, T, G) que admite. No añade nada. Añada la que quiera como dispositivo con el protocolo `onvif`.

## Cómo añadir una

1. Añada un dispositivo con el protocolo `onvif` y la dirección de la cámara. Use `192.168.1.50`, `192.168.1.50:8080` o la URL completa del servicio del dispositivo.
2. Ponga su usuario en las opciones del dispositivo: `{"username":"...","password":"..."}`. La contraseña se guarda cifrada como todas las contraseñas de dispositivo.
3. Los tags se añaden solos. Nada queda habilitado para escritura hasta que una persona lo habilita.

HotLoop llega a todos los servicios de una cámara en la dirección que usted indicó. Una cámara detrás de NAT o en un contenedor suele informar de una dirección que nadie más puede alcanzar. Si una cámara realmente tiene sus servicios en hosts distintos, añada `"keepXAddrHosts":true`.

## Lo que obtiene

| Tag | Qué es |
|---|---|
| `device.manufacturer`, `.model`, `.firmware`, `.serial`, `.hardware_id`, `.online` | qué es la cámara y si respondió al último sondeo |
| `profile.<token>.stream_uri`, `.snapshot_uri`, `.encoding`, `.width`, `.height` | para cada perfil de medios |
| `ptz.<token>.pan`, `.tilt`, `.zoom`, `.moving` | hacia dónde apunta una cámara PTZ, en el rango de -1 a 1 propio de ONVIF |
| `event.<topic>\|<source>\|<item>` | lo que la cámara dice que está ocurriendo |

Las cámaras con Media2 (perfil T) se leen a través de él, y las demás a través de Media. Una cámara que ofrece solo la llamada de capacidades antigua se lee con ella.

## Cómo moverla

| Escritura | A |
|---|---|
| `ptz.<token>.move` | `"pan,tilt,zoom"` o `"pan,tilt,zoom,seconds"`, cada velocidad de -1 a 1; `"0,0,0"` o `"stop"` detiene |
| `ptz.<token>.absolute` | `"pan,tilt,zoom"`, ir a esa posición |
| `ptz.<token>.goto_preset` | el nombre o el token de una posición predefinida |
| `ptz.<token>.stop`, `.home` | `true`: detener, o ir a la posición inicial |

## Imágenes

`GET /api/onvif/<device>/profiles/<token>/snapshot` devuelve el JPEG actual de la cámara, obtenido cuando usted lo pide, con el usuario de la propia cámara. Una pantalla Glass puede mostrarlo y una automatización puede adjuntarlo a una notificación.

## Eventos

HotLoop se suscribe al servicio de eventos de la cámara y mantiene viva la suscripción. Crea otra si la cámara la corta. Una cámara que guarda estado (movimiento ahora, el nivel de una entrada) informa a HotLoop del estado cuando empieza la suscripción. Así un tag es correcto desde el primer segundo. Cada cambio posterior queda en el registro de actividad bajo la cámara: "Acme Cam-9 RuleEngine/CellMotionDetector/Motion (Rule=MyMotionDetectorRule): IsMotion=true".
