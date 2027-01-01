---
title: "Cámaras ONVIF"
description: "Añada cualquier cámara, codificador o NVR ONVIF con su dirección y usuario. Obtenga streams, capturas, pan tilt zoom y eventos de movimiento como tags."
---

Cualquier cámara IP, codificador o NVR que hable ONVIF se une a HotLoop con su dirección y su acceso. Usted obtiene:

* Su marca y su firmware.
* Una dirección de flujo en vivo y una instantánea por cada perfil.
* Giro, inclinación y zoom.
* Los eventos propios de la cámara como tags y en el registro de actividad, en el segundo en que ocurren: movimiento, manipulación y una entrada digital.

Una persona puede armar una cámara para que se mueva, vaya a una posición predefinida o se detenga. Una alarma de HotLoop puede hacer lo mismo.

## Encuentre todas las cámaras de la red en una llamada

`POST /api/onvif/discover` envía la sonda ONVIF estándar desde cada interfaz de red. Enumera cada cámara que responde: su dirección, nombre, hardware y los perfiles (S, T, G) que admite. No añade nada. Añada la que quiera como dispositivo con el protocolo `onvif`.

## Añada una cámara en tres pasos

1. Añada un dispositivo con el protocolo `onvif` y la dirección de la cámara. Use `192.168.1.50`, `192.168.1.50:8080` o la URL completa del servicio del dispositivo.
2. Ponga su acceso en las opciones del dispositivo: `{"username":"...","password":"..."}`. La contraseña se guarda cifrada como todas las contraseñas de dispositivos.
3. Los tags se añaden solos. Nada queda habilitado para escritura hasta que una persona lo habilita.

HotLoop llega a todos los servicios de una cámara en la dirección que usted indicó. Una cámara detrás de NAT o en un contenedor suele informar de una dirección que nadie más puede alcanzar. Si una cámara realmente tiene sus servicios en hosts distintos, añada `"keepXAddrHosts":true`.

## Cada cámara le da cuatro grupos de tags

| Tag | Qué es |
|---|---|
| `device.manufacturer`, `.model`, `.firmware`, `.serial`, `.hardware_id`, `.online` | qué es la cámara y si respondió al último sondeo |
| `profile.<token>.stream_uri`, `.snapshot_uri`, `.encoding`, `.width`, `.height` | para cada perfil de medios |
| `ptz.<token>.pan`, `.tilt`, `.zoom`, `.moving` | hacia dónde apunta una cámara PTZ, en el rango de -1 a 1 propio de ONVIF |
| `event.<topic>\|<source>\|<item>` | lo que la cámara dice que está ocurriendo |

Las cámaras que tienen Media2 (Perfil T) se leen por ella, y las demás por Media. Una cámara que ofrece solo la llamada de capacidades más antigua se lee por esa.

## Mueva la cámara con una escritura

| Escritura | A |
|---|---|
| `ptz.<token>.move` | `"pan,tilt,zoom"` o `"pan,tilt,zoom,seconds"`, cada velocidad de -1 a 1; `"0,0,0"` o `"stop"` detiene |
| `ptz.<token>.absolute` | `"pan,tilt,zoom"`, ir a esa posición |
| `ptz.<token>.goto_preset` | el nombre o el token de una posición predefinida |
| `ptz.<token>.stop`, `.home` | `true`: detener, o ir a la posición inicial |

## Pida una imagen cuando la necesite

`GET /api/onvif/<device>/profiles/<token>/snapshot` devuelve el JPEG actual de la cámara. HotLoop lo obtiene cuando usted lo pide, con el acceso propio de la cámara. Una pantalla Glass puede mostrarlo, y una automatización puede adjuntarlo a una notificación.

## El movimiento y la manipulación llegan al registro de actividad en el segundo en que ocurren

HotLoop se suscribe al servicio de eventos de la cámara y mantiene viva la suscripción. Crea una nueva si la cámara la descarta. Una cámara que mantiene un estado, como movimiento ahora, le dice ese estado a HotLoop cuando empieza la suscripción. Un tag es correcto desde el primer segundo. Cada cambio posterior queda en el registro de actividad bajo la cámara: «Acme Cam-9 RuleEngine/CellMotionDetector/Motion (Rule=MyMotionDetectorRule): IsMotion=true».

## Grabar en el nodo

Una cámara puede grabarse en el propio disco del nodo, sin enviar nada a ningún sitio. Configure una para grabar y el nodo abre el flujo de la cámara (RTSP, sobre TCP, H.264 o H.265). Escribe archivos MP4 según llega el flujo, sin ffmpeg y sin transcodificar. Una cámara le cuesta al nodo la red que usa y el disco que llena.

```
PUT /api/cameras/porch-cam/recording      {"mode":"events","pre_seconds":5,"post_seconds":10,"retention_days":14,"max_gb":20}
```

| Ajuste | Significa |
|---|---|
| `mode` `events` | un clip por cada evento de movimiento o de persona, con `pre_seconds` antes y `post_seconds` después |
| `mode` `continuous` | todo, en archivos de `segment_seconds` |
| `retention_days` | cuánto tiempo se guardan los clips |
| `max_gb` | lo máximo que ocupan en disco los clips de esta cámara; los más antiguos se van primero |
| `profile` | cuál de los perfiles de la cámara; si se omite, su imagen H.264 o H.265 más grande |

Un clip es un MP4 fragmentado. Se reproduce en el reproductor de un navegador, en VLC y en cualquier teléfono. Un clip cortado por un fallo o por un disco lleno se reproduce hasta donde se detuvo. Estas reglas dan forma a un clip:

* Un clip empieza en un fotograma clave, así que los segundos anteriores a un evento empiezan en el fotograma clave anterior.
* Una persona que entra durante un movimiento hace que el clip sea de persona.
* Una cámara que ve movimiento toda la noche hace un clip cada diez minutos, no un solo archivo.

Los clips están en `HOTLOOP_RECORDINGS_DIR`, que es `/data/recordings` en su propio volumen en los charts. Cada cámara tiene una carpeta, y luego la fecha. Trabaja con ellos mediante tres rutas:

* Lístelos con `GET /api/cameras/{id}/clips`.
* Reproduzca uno en `/api/camera-clips/{clip}/video`.
* Pida uno ahora con `POST /api/cameras/{id}/record`.

### Los eventos de movimiento y de persona de una cámara ponen en marcha sus reglas

Cada cámara grabada tiene dos sensores, `binary_sensor.<camera>_motion` y `binary_sensor.<camera>_person`. Están activados mientras la cámara lo dice. Son desconocidos hasta que ha dicho algo, porque no toda cámara detecta personas. Una regla con un disparador de estado sobre uno empieza en el momento en que lo dice la cámara:

```json
{"id":"porch-person","name":"Person at the porch","enabled":true,
 "triggers":[{"type":"state","entityId":"binary_sensor.porch_cam_person","to":"on"}],
 "actions":[{"type":"log_event","params":{"message":"someone is at the porch"}}]}
```

El atributo `clip` del sensor es el clip que se está escribiendo, así que un flujo puede llevarlo en un mensaje. Los nombres propios de la cámara para estos eventos se reconocen por lo que dicen. `CellMotionDetector/Motion` y `MotionAlarm` son movimiento. Los temas con `Person`, `People` o `Human` son una persona. Una manipulación, un vehículo, una cara o un animal no son ninguna de las dos cosas.

La pantalla Cámaras (grupo Planta) lista las cámaras grabadas con lo que ve cada una ahora. Desde ella puede:

* Pedir un clip.
* Cambiar o detener la grabación de una cámara.
* Listar sus clips y reproducir uno en la página.

Sus textos están en los 14 idiomas. La herramienta de agente `record_camera_now` pide un clip. `set_camera_recording`, `delete_camera_recording`, `list_cameras` y `list_camera_clips` hacen el resto. El [paquete del hogar](/es/iot/home-pack/) pone una imagen y los sensores de cada cámara en una pantalla Cámaras propia.

### Dónde guarda HotLoop los clips, y los ajustes que los rigen

| Ajuste | Por defecto | Significa |
|---|---|---|
| `HOTLOOP_RECORDINGS_ENABLED` | `true` | el grabador; no hace nada hasta que una cámara se configura para grabar |
| `HOTLOOP_RECORDINGS_DIR` | `/data/recordings` | dónde están los clips. En los charts de Helm es su propio volumen (`recordings.persistence`, 50Gi) |

La grabación se escribe tal como llega el flujo. Una cámara que envía fotogramas B se temporiza con sus propias marcas, así que el clip se reproduce en orden. El nodo lee el flujo de la cámara por TCP. Pasa por NAT y Flux como cualquier otra conexión con la cámara. Una cámara que pierde su flujo se vuelve a abrir a los 2 segundos, y después a intervalos mayores, hasta un minuto.
