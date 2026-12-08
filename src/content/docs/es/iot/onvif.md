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

## Grabar en el nodo

Una cámara puede grabarse en el disco del propio nodo, sin enviar nada a ningún sitio. Configure una para grabar y el nodo abre el flujo de la cámara (RTSP, por TCP, H.264 o H.265) y escribe archivos MP4 tal como llega: sin ffmpeg, sin transcodificación, así que una cámara le cuesta al nodo la red que usa y el disco que llena.

```
PUT /api/cameras/porch-cam/recording      {"mode":"events","pre_seconds":5,"post_seconds":10,"retention_days":14,"max_gb":20}
```

| Ajuste | Significa |
|---|---|
| `mode` `events` | un clip por cada evento de movimiento o de persona, con `pre_seconds` de antes de que empezara y `post_seconds` después de que terminara |
| `mode` `continuous` | todo, en archivos de `segment_seconds` |
| `retention_days` | cuánto tiempo se guardan los clips |
| `max_gb` | lo máximo que ocupan en disco los clips de esta cámara; los más antiguos se van primero |
| `profile` | cuál de los perfiles de la cámara; si se omite, su imagen H.264 o H.265 más grande |

Un clip es un MP4 fragmentado: se reproduce en el reproductor de un navegador, en VLC y en cualquier teléfono, y un clip que un fallo o un disco lleno cortó se reproduce hasta donde se detuvo. Un clip empieza en un key frame, así que los segundos anteriores a un evento empiezan en el key frame previo. Una persona que entra durante el movimiento hace que el clip sea de persona, y una cámara que ve movimiento toda la noche hace un clip cada diez minutos, no un solo archivo. Los clips están bajo `HOTLOOP_RECORDINGS_DIR` (`/data/recordings`, un volumen propio en los charts), una carpeta por cámara y luego la fecha. Lístelos con `GET /api/cameras/{id}/clips`, reproduzca uno en `/api/camera-clips/{clip}/video`, pida uno ahora con `POST /api/cameras/{id}/record`.

### Los eventos inician flujos

Cada cámara grabada tiene dos sensores, `binary_sensor.<camera>_motion` y `binary_sensor.<camera>_person`, activos mientras la cámara lo indica y desconocidos hasta que ha dicho algo (no todas las cámaras detectan personas). Una regla con un disparador de estado sobre uno de ellos arranca en el instante en que la cámara lo dice:

```json
{"id":"porch-person","name":"Person at the porch","enabled":true,
 "triggers":[{"type":"state","entityId":"binary_sensor.porch_cam_person","to":"on"}],
 "actions":[{"type":"log_event","params":{"message":"someone is at the porch"}}]}
```

El atributo `clip` del sensor es el clip que se está escribiendo, así que un flujo puede llevarlo en un mensaje. Los nombres propios de la cámara para estos eventos se comparan con lo que dicen: `CellMotionDetector/Motion` y `MotionAlarm` son movimiento, y los tópicos con `Person`, `People` o `Human` son una persona. Un sabotaje, un vehículo, una cara o un animal no es ni lo uno ni lo otro.

La pantalla Cameras (grupo Plant) lista las cámaras grabadas con lo que ve ahora cada una, pide un clip, cambia o detiene la grabación de una cámara, lista sus clips y reproduce uno en la página. Sus textos están en los 14 idiomas. La herramienta de agente `record_camera_now` pide un clip, y `set_camera_recording`, `delete_camera_recording`, `list_cameras` y `list_camera_clips` hacen el resto. El [paquete del hogar](/es/iot/home-pack/) pone una imagen y los sensores de cada cámara en una pantalla Cameras propia.

### Dónde los guarda

| Ajuste | Por defecto | Significa |
|---|---|---|
| `HOTLOOP_RECORDINGS_ENABLED` | `true` | el grabador; no hace nada hasta que una cámara se configura para grabar |
| `HOTLOOP_RECORDINGS_DIR` | `/data/recordings` | dónde están los clips. En los charts de Helm es su propio volumen (`recordings.persistence`, 50Gi) |

La grabación se escribe tal como llega el flujo. Una cámara que envía B-frames se sincroniza con sus propias marcas, así que el clip se reproduce en orden. El nodo lee el flujo de la cámara por TCP, así que pasa por NAT y Flux como cualquier otra conexión a la cámara. Una cámara que pierde su flujo se vuelve a abrir 2 segundos después y luego más tarde, hasta un minuto.
