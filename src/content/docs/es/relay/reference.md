---
title: "Referencia de Relay"
description: "El nodo Sparkplug B sin interfaz que consulta y reenvía: qué hace, cada ajuste, la cola en disco, la configuración de flota y cómo se despliega."
---

:::note[Incluye lo que está por llegar]
Una parte de esta página es más nueva que HotLoop core 4.34.9, así que las [notas de versión](/es/releases/) dicen qué contiene su instalación.
:::

Edge Relay ahora es Relay, así que el producto es HotLoop Relay. HotLoop Edge es un producto distinto y se queda como estaba.

Una instalación que ya funciona sigue funcionando, y estos identificadores anteriores siguen haciendo lo que hacían:

| <span class="sr-only">Detalles</span> | Ahora | Sigue funcionando |
|---|---|---|
| Imagen | `ghcr.io/hotloop-io/hotloop-relay` | `ghcr.io/hotloop-io/hotloop-edge-relay` es la misma imagen, incluido `:stable` |
| Chart de Helm | `hotloop-relay` | `hotloop-edge-relay` se sigue publicando. Actualice una release existente con ese chart para que el selector del pod no cambie. Una instalación nueva usa `hotloop-relay` |
| Binario en la imagen | `/relay` | `/edge-relay` es el mismo archivo |
| Entorno | `HOTLOOP_RELAY_DEVICES_FILE`, `HOTLOOP_RELAY_PUSHED_FILE`, `HOTLOOP_RELAY_LISTEN_ADDR`, `HOTLOOP_RELAY_UPDATE_MODE` | `HOTLOOP_EDGE_RELAY_*` se lee cuando el nombre nuevo no está definido. El nombre nuevo prevalece cuando ambos están definidos |
| Quadlet | `deploy/quadlet/relay.container` | `edge-relay.container` sigue instalando `edge-relay.service` y conserva el volumen `edge-relay-data`. No instale ambas unidades |
| App Store | tarjeta "HotLoop Relay", chart `hotloop-relay`, etiqueta `HotLoop-Relay` | el chart `hotloop-edge-relay` sigue actualizando una app instalada con ese nombre. El título de su tarjeta es HotLoop Relay. Su etiqueta sigue siendo `HotLoop-Edge-Relay` para que la tienda encuentre el icono |
| Tópico de configuración | `hotloop/edge-relay-config/<group>/<node>` | sin cambios. Un Gateway y un relay ya desplegados hablan este tópico |

Un Relay sigue reenviando sus lecturas durante una caída del enlace, desde una caja sin base de datos. Desde la 4.6.0 es un segundo binario que funciona por sí solo. Es un nodo de borde Sparkplug B que consulta y reenvía, sin base de datos, sin interfaz web, sin autenticación y sin vía de escritura. Funciona en una caja barata o en un pequeño PC industrial en el borde. Desde allí reenvía todo lo que lee a un Gateway completo que tiene una base de datos de verdad. El publicador es el Sparkplug B que añadió la 4.5.0.

La nota de la 4.5.0 decía que la publicación en el borde era una función que se activaba dentro del proceso completo del Gateway. Llamaba al Relay «todavía no la edición independiente y más ligera», y el Relay es esa edición.

## Un Relay enlaza solo lo que necesita para consultar y reenviar

**Un binario distinto, con un conjunto de dependencias mucho más pequeño.** No lleva base de datos, ni interfaz web, ni autenticación, ni servidor ni cliente MCP. No tiene motor de automatización ni registro de entidades. En el Gateway no hay ningún interruptor `HOTLOOP_RELAY_MODE` que apague funciones. Lo comprueba una prueba. Falla si se cuela alguno de esos paquetes por uno compartido.

**Un Relay lee y reenvía, y nada más.** Servir una interfaz, aceptar una escritura o responder a una llamada de herramienta MCP necesita a alguien a quien atribuir la acción. Este binario no lo tiene a propósito, porque un relay no decide nada y no confirma nada a una persona.

**La configuración viene de un archivo, y un relay no tiene API de configuración propia.** Los dispositivos y los tags vienen de un archivo JSON local que se lee al arrancar. También pueden venir de un archivo que el Gateway envía por el broker, que se aplica en vivo (consulte [Envío de configuración](#envío-de-configuración-480)). Nada en el relay escucha una configuración nueva. La única entrada es la conexión con el broker por la que ya marca hacia fuera.

## Cómo encaja todo

Por dentro el Relay reutiliza el motor de consulta real del Gateway y no lo reimplementa. El código del worker, la reconexión, la espera progresiva y el bucle de sondeo funciona aquí sin cambios, como ha funcionado en producción dentro del Gateway. Lo que difiere es *adónde van la configuración y el historial*. Escribir historial no hace nada, porque este binario reenvía en lugar de almacenar. Las llamadas al registro del sistema que el Gateway enviaría a una tabla de la base de datos se convierten en una línea de registro estructurada.

Todo lo que hay después de una consulta es exactamente el mismo código que usa el Gateway cuando `HOTLOOP_EDGE_PUBLISH_ENABLED` está definido. Eso cubre el controlador, el bus de tags, el publicador Sparkplug y la cola de reenvío en disco. Consulte la página de publicación en el borde para saber qué hace ese publicador. Cubre los nacimientos, los números de secuencia, el almacenamiento temporal durante una caída y la reproducción al reconectar. Nada de eso cambió aquí, porque este binario es otra forma de llegar a la misma llamada `Offer()`.

## Describa sus dispositivos y tags en un solo archivo

```json
{
  "devices": [
    {
      "id": "press-01",
      "name": "Press 1",
      "protocol": "opcua",
      "address": "opc.tcp://press-01.local:4840",
      "enabled": true,
      "pollIntervalMs": 1000
    }
  ],
  "tags": [
    {
      "deviceId": "press-01",
      "name": "Zone1_Temp",
      "address": "ns=2;s=Zone1.Temp",
      "dataType": "float",
      "enabled": true
    }
  ]
}
```

Un tag admite todo lo que admiten los tags del Gateway, `noData` incluido. Es una lista de valores sin procesar que significan «sin medición» (el 0x8005 de un registrador), cada uno con un motivo. Un canal muerto se lee entonces como malo en el relay y en el flujo Sparkplug, en lugar de como un número. Consulte [Valores sin datos](/es/iot/protocols/#valores-sin-datos).

El archivo usa las mismas formas JSON `Device` y `Tag` que acepta la propia API del Gateway. Las mismas reglas lo validan, así que un dispositivo necesita un protocolo conocido y un tag necesita un dispositivo que exista. Un solo archivo puede cometer dos errores que una base de datos detectaría, así que el relay comprueba los dos. Son un id de dispositivo declarado dos veces y un tag que apunta a un dispositivo que nunca se declaró.

Los veintiún controladores de protocolo del Gateway están compilados:

- OPC UA, Modbus, MQTT/Sparkplug B, EtherNet/IP, S7comm, MTConnect, HTTP, BACnet/IP, CODESYS y SNMP.
- OPC UA PubSub, Box health, Shelly, IEC 61850, ONVIF, Bambu Lab, los protocolos de texto y serie y Firmata.
- UniFi Network, UniFi Protect y UniFi Access.

El formato del archivo de dispositivos es el propio del Gateway.

### Discovery (4.18.10)

Un relay puede escuchar un broker MQTT para encontrar dispositivos que se anuncian solos, como hace el Gateway (consulte [Descubrimiento MQTT](/es/iot/mqtt-discovery/)). Lee y reenvía todo lo que oye, así que nombre los brokers en el archivo de dispositivos:

```json
{
  "devices": [],
  "tags": [],
  "discovery": [
    {
      "id": "yard",
      "broker": "10.0.0.5:1883",
      "username": "hotloop",
      "password": "...",
      "prefix": "homeassistant",
      "listenOnly": true,
      "tasmota": true,
      "shelly": true
    }
  ]
}
```

`id` son de 1 a 63 letras minúsculas, dígitos y `-`, y no es `embedded`. `broker`, `username`, `password`, `useTls` y `insecureSkipVerify` son lo que admiten los ajustes MQTT del Gateway, comprobados por el mismo código. `prefix` vale `homeassistant` por defecto, y `tasmota` y `shelly` están activados. Un archivo que no nombra ningún broker no cambia nada en cómo funciona un relay.

Lo que oye el relay se convierte en dispositivos y tags, creados por el código que ejecuta el Gateway. Ese código lee el formato `homeassistant/`, el propio de Tasmota y los estados de Shelly. Se consultan y se reenvían por Sparkplug como cualquier otro. El id de un dispositivo sale del id del broker y de quién dice ser el dispositivo. Es el mismo cada vez (`disc-<identity>-<hash>`), así que un relay que se reinicia nombra sus métricas igual. Un dispositivo aparece un par de segundos después de anunciarse. Uno retirado deja el nacimiento del nodo en un renacimiento. Ninguno de los dos cuesta la sesión Sparkplug ni la cola de reenvío. Un archivo enviado que añade o quita un broker también se aplica en vivo.

**Nada de lo que descubre se puede armar, y la razón no es una comprobación.** Todo tag que crea el descubrimiento es de solo lectura, como en el Gateway. Todo dispositivo que crea no está aceptado, porque nadie en un relay puede aceptar uno. Un relay no tiene ninguna vía de escritura. Un comando a un punto descubierto, o a cualquier punto, se rechaza antes de acercarse a un dispositivo. La prueba pide a un relay con las escrituras permitidas que accione una bomba descubierta. Después comprueba que el tema de comandos de la bomba se quedó en silencio.

Un dispositivo que se puede mandar llega a un relay al revés. Usted lo acepta en un Gateway, arma los puntos que quiere y envía el archivo. Dos dispositivos cuentan como el mismo cuando comparten una identidad y un id de broker o una dirección. Cuando el archivo tiene uno de ellos, gana su copia. El relay no crea ninguna copia descubierta, así que un dispositivo nunca se reenvía dos veces.

`listenOnly` está activado por defecto, así que el relay no publica nada en ese broker:

- Ningún mensaje de nacimiento que haga que un publicador se vuelva a anunciar.
- Ningún `status_update` de Shelly.
- Ninguna consulta de encendido de Tasmota.

Un dispositivo que solo habla cuando cambia se lee como desconocido hasta que lo hace. Desactive `listenOnly` y esas son las únicas cosas que envía el relay, a los temas que nombra DISCOVERY.md.

Un relay no guarda nada de lo que oyó. Las configuraciones `homeassistant/` y de Tasmota se retienen en su broker, así que vuelven cuando arranca. Un Shelly dice sus estados cada vez que algo cambia. Uno que ha estado callado desde que arrancó el relay aparece cuando habla. Eso, y no tener una base de datos que recuerde un dispositivo aceptado, es la diferencia con el Gateway.

Para cada broker, `/status` dice bajo `discovery` si está escuchando y conectado. También da los mensajes recibidos, descartados y rechazados, los problemas que tiene, y los dispositivos y tags creados. Deja fuera del informe dónde está un broker y en qué tema estaba un problema.

### Credenciales en el archivo de dispositivos (4.15.0)

El controlador OPC UA del relay es el del Gateway. Un dispositivo puede llevar un `username` y una `password` de OPC UA en su bloque `config`. También puede hacerlo un dispositivo de cualquier otro protocolo: contraseñas de MQTT y HTTP, cabeceras HTTP y credenciales en una dirección. Las opciones de seguridad están en [Controladores nativos](/es/iot/protocols/#opc-ua-seguridad-y-credenciales). Las credenciales están en el archivo de dispositivos en claro, y el relay no tiene ninguna API tras la que esconderlas. La redacción de la API añadida al Gateway en la 4.15.1 no se le aplica (consulte [Autenticación y usuarios](/es/iot/authentication/#dónde-siguen-las-credenciales-en-claro)). Por eso importa dónde vive el archivo:

- **En el chart de Helm, use `devicesSecret`.** El chart genera los dispositivos y los tags de sus valores en un ConfigMap. Cualquiera que pueda leer ConfigMaps en el espacio de nombres puede leerlo, y Helm guarda una copia en el registro de la versión. Para dispositivos con credenciales, ponga todo el archivo de dispositivos en un Secret bajo la clave `devices.json`. Nombre ese Secret en `devicesSecret`, y se monta en lugar del ConfigMap, que entonces no se crea.
- **Un archivo de dispositivos enviado también las lleva.** Un archivo enviado con `POST /api/fleet/{id}/config` se publica, retenido, en un tema MQTT. El broker debe llevar TLS y restringir quién puede leer `hotloop/edge-relay-config/#`. Si no, quien pueda suscribirse a él puede leer todas las credenciales que contiene. El relay escribe un archivo enviado con modo `0600` en su volumen de datos. Es `/data/pushed-devices.json` en el chart y en la unidad Quadlet. Así que está también en el PVC, y no en un Secret.
- **Un dispositivo OPC UA protegido conserva un certificado y un almacén de confianza.** Viven bajo `/data/opcua-client-pki` (`HOTLOOP_OPCUA_CLIENT_PKI_DIR`), en el mismo volumen de persistencia que la cola de reenvío. Con la persistencia del chart apagada eso es un emptyDir, así que cada pod nuevo crea un certificado nuevo. Todo servidor protegido tiene que volver a confiar en él (consulte «Funcionar sin un volumen persistente» más abajo). A un dispositivo anónimo en un canal sin protección no le importa. Apruebe el certificado de un servidor como en el Gateway, moviéndolo de `rejected/` a `trusted/`. Hágalo en el volumen del relay.

## Comandos remotos (4.7.0)

El Relay admite tres comandos Sparkplug NCMD. Los tres llegan por la conexión por la que ya marca hacia fuera, así que no hace falta ninguna conexión entrante:

- **Reiniciar** (`Node Control/Reboot`) existe desde la 4.7.0. El relay publica su propio NDEATH ordenado y sale. Su supervisor lo vuelve a levantar: el `Restart=always` de una unidad Quadlet, o el `restartPolicy: Always` por defecto de un Deployment.

- **Actualizar** (`Node Control/Update`) es un operador que aprueba la actualización de imagen que retiene un relay. Actúa sobre un relay configurado para retener actualizaciones. Consulte [Actualizar un relay](#actualizar-un-relay).

Nada del lado del propio relay decide quién puede enviarlos. Consulte la página de gestión de flota para el gestor de flota del lado del Gateway que los envía. También nombra el requisito de ACL del broker, que es el verdadero límite de autorización.

## Actualizar un relay

El Gateway no actualiza un relay, porque no tiene forma de llegar a la caja. El relay no puede sustituir su propio contenedor. «Actualización remota» significa por tanto cosas distintas según las dos formas de instalarlo. Esta página dice cuál, porque una promesa que la plataforma no puede cumplir es peor que ninguna.

**Toda caja HotLoop sigue una regla: seguir `:stable`, nunca fijar.** Un relay fijado en `4.17.0` es exactamente tan viejo como el día en que alguien lo instaló. Nadie se acuerda de volver a una planta para subirlo. Por eso la imagen que sigue un relay es `ghcr.io/hotloop-io/hotloop-relay:stable`, y cada versión mueve esa etiqueta. Lo que cambia es quién reinicia el relay sobre ella.

### Quadlet en una caja barata o en un pequeño PC industrial: se actualiza solo

La unidad de [`deploy/quadlet`](/es/install/quadlet/) sigue `:stable` y lleva la etiqueta que busca la actualización automática de Podman. Active el temporizador una vez por máquina:

```sh
sudo systemctl enable --now podman-auto-update.timer
```

Cuando salta el temporizador, Podman descarga `:stable`. Si el digest cambió, reinicia la unidad con la imagen nueva. Tres cosas hacen que sea seguro dejarlo solo, y las tres se probaron ejecutándolas:

- **Un relay que no puede volver se repone.** La unidad tiene una comprobación de salud (`/relay --healthcheck`, porque la imagen no tiene shell ni curl para ejecutar una). Dice a systemd que no está arriba hasta que pasa. Si la imagen nueva nunca la pasa, Podman vuelve a poner la imagen anterior bajo `:stable` y arranca esa. Una versión que no puede arrancar cuesta unos minutos en una caja, y el relay no se queda caído. En Podman 4.9 (Ubuntu 24.04) `Notify=healthy` por sí solo no hace esto. Podman lo lee como un simple `true` y da el relay por levantado en el momento en que arranca su contenedor. Luego comunica la actualización como un éxito mientras el relay está muerto. La unidad define `--sdnotify=healthy` explícitamente por esa razón.
- **El Gateway ve cada actualización.** Un relay pone su versión y el digest de su imagen en cada nacimiento. La lista de flota del Gateway muestra ambos por cada relay. Escribe una línea en el registro del sistema cuando uno cambia. La línea da lo que era, lo que es ahora y los dos digests. Ese es el rastro de auditoría, y cubre una actualización por cualquier causa, incluido un operador en la caja.
- **Una actualización deja los datos en paz.** La cola de reenvío y un archivo de dispositivos enviado viven en el volumen de datos, que una imagen nueva deja en paz. El coste es la consulta mientras se reinicia el relay, unos segundos como máximo.

El digest que comunica un relay es lo que imprime `podman image inspect --format '{{.Digest}}'` en esa caja. La actualización automática sigue ese digest. Podman puede conocer una imagen con más de un digest, y los lista bajo `RepoDigests`. Eso ocurre cuando un registro guarda un formato de manifiesto distinto del que usa Podman. Compare el digest del mismo modo en todos los relays, y no contra la cabecera de un registro.

### Quadlet, reteniendo actualizaciones hasta que un operador apruebe (opcional)

Algunos sitios prefieren decir cuándo, como un relay en una línea que no puede parpadear durante un turno. Esa elección es `relay-hold.conf`, un drop-in de systemd, y nunca es el valor por defecto. Con él el relay comunica `"updateMode": "approve"` y el temporizador está apagado. No se actualiza nada hasta que un administrador envía `POST /api/fleet/{id}/update` desde el Gateway. Entonces el relay sale con el estado 75, y systemd lo vuelve a arrancar con la imagen que tiene. Una tarea aparte espera a que esté sano y ejecuta `podman auto-update`. Eso trae la imagen nueva si la hay, con el mismo retroceso. Si no la hay, el relay parpadeó para nada. Se probó con una actualización real, retenida durante 30 segundos mientras el relay funcionaba sin tocarlo y aceptada con aprobación.

La retención tiene dos costes que conviene conocer:

- El temporizador tiene que estar apagado para toda la máquina. La actualización automática de Podman actúa sobre todo contenedor con etiqueta y no se le puede decir que se salte uno. Una caja que tiene que ejecutarlo para otras cosas no puede retener este relay.
- El Gateway lista lo que ejecuta ahora cada relay, así que compare la lista de flota con lo que es `:stable` antes de aprobar. Una aprobación no lleva ninguna imagen, porque al relay solo se le puede decir que se actualice a lo que sigue su propia unidad.

### Helm: usted ejecuta `helm upgrade`

Un pod no puede sustituirse a sí mismo, y un Deployment es de Helm. Así que el chart no tiene actualización remota. El `image.tag` del chart es por defecto su `appVersion`, que es la versión, de modo que:

```sh
helm repo update
helm upgrade relay hotloop/hotloop-relay --reuse-values
```

lleva el pod a la versión nueva. La estrategia del chart detiene el pod antiguo antes de arrancar el nuevo (`maxSurge: 0`). La cola de reenvío es un archivo de un solo escritor en un volumen, así que se abre un hueco mientras arranca el pod nuevo. El Gateway sigue viendo la versión nueva en el siguiente nacimiento del relay y registra el cambio. Bajo Helm un relay comunica su versión y ningún digest de imagen. Un contenedor no puede ver su propio digest, y Kubernetes no se lo entrega. `Node Control/Update` no hace nada aquí y el relay lo dice en su registro, porque Helm es la aprobación.

### Lo que el Relay deja al Gateway, y por qué

- **Imágenes firmadas y una lista de digests permitidos.** El Gateway no puede hacer cumplir ninguna de las dos en una caja a la que no tiene acceso. Una comprobación que el relay se hace a sí mismo es una que un relay comprometido se salta. Podman verifica las firmas al descargar (`policy.json`), que es el sitio donde funciona. Usted configura esa política, y `:stable` es de confianza como lo es cualquier etiqueta.
- **Despliegue escalonado.** Todo relay de una caja sigue la misma etiqueta con su propio temporizador. Una flota se actualiza por tanto a lo largo de la dispersión del temporizador y no en oleadas. El retroceso de arriba es lo que limita una versión mala. Para escalonar a propósito, retenga los sitios que deben esperar con el drop-in de retención y apruébelos en el orden que elija.

## Envío de configuración (4.8.0)

Se puede enviar un archivo de dispositivos nuevo por un tema MQTT aparte, simple (no Sparkplug) y retenido. Consulte la sección «Envío de configuración» de la página de gestión de flota para el lado del Gateway. Hasta la 4.17 un envío solo dejaba el archivo preparado, así que el relay seguía consultando la lista antigua hasta un reinicio. Eso hacía que todo cambio en lo que consulta un relay fuera un reinicio del relay. El reinicio costaba su sesión con el broker y todas las sesiones de dispositivo que tenía. Se supone que una caja así se queda ahí meses sin tocarla. Ahora un envío se aplica en el momento en que llega.

- **Enviado mientras este relay funciona:** los bytes se validan con las mismas reglas que aplica `LoadDeviceFile` al arrancar. Se guardan en `HOTLOOP_RELAY_PUSHED_FILE`, o sobre `HOTLOOP_RELAY_DEVICES_FILE` cuando no está definido (vea más abajo), y se aplican en vivo. El relay guarda primero. Una lista que se ejecutó pero nunca se guardó volvería en silencio a la anterior en el siguiente arranque.
- **Un envío malo se rechaza y la lista antigua sigue funcionando.** Un envío que no se analiza, no se valida o no se puede guardar no cambia nada. Los dispositivos en marcha y el archivo en disco se quedan como estaban. Inválido significa un dispositivo duplicado, un tag de un dispositivo que nadie declaró o un protocolo desconocido. El registro dice por qué. También lo dice `/status` bajo `config.rejected`, que es donde lo recoge la pantalla de flota del Gateway.
- **Enviado mientras el relay está desconectado:** no hay nada que lo reciba hasta el siguiente arranque. En ese arranque el relay espera un par de segundos un envío retenido y luego carga su archivo de dispositivos local. Si llega uno, arranca directamente con él. Un envío que aparece pasados esos dos segundos se aplica en vivo como cualquier otro.
- **El broker devuelve el envío retenido en cada reconexión.** El relay conoce el archivo que ejecuta por su sha256, así que los mismos bytes que llegan otra vez no cambian nada.

### Qué conserva una aplicación en vivo y qué cambia

El relay calcula qué cambió entre el archivo que ejecuta y el nuevo, dispositivo por dispositivo. Solo toca eso:

- **Un dispositivo que no cambió conserva su sesión.** Conserva la misma conexión TCP con el PLC y la misma suscripción OPC UA. Sus lecturas no tienen ningún hueco.
- **Un dispositivo cambiado** (su dirección, protocolo, intervalo de consulta, timeout, bloque de configuración o etiquetas) se reconecta con la definición nueva.
- **Un dispositivo nuevo** se conecta y empieza a consultarse.
- **Un dispositivo eliminado** (o uno que ahora tiene `"enabled": false`) se desconecta.
- **La sesión Sparkplug sigue arriba.** Ningún NDEATH, ninguna reconexión, el mismo bdSeq, y la cola de reenvío no se toca. Una recarga durante una caída del broker deja todas las lecturas almacenadas en la cola. Se vacían cuando el broker vuelve, igual que sin recarga.

En la red el relay es un único nodo de borde Sparkplug B, y cada tag es una métrica del nodo llamada `device/tag`. Lo que cambia es el conjunto de métricas del nodo. Sparkplug da a un nodo exactamente una forma de cambiarlo, un NBIRTH nuevo, que sustituye entero al último. Así que:

- **Las métricas que desaparecieron** son un dispositivo eliminado, o un tag eliminado o deshabilitado. Se envían una vez más en un NDATA como null. Después el nodo renace sin ellas, con la misma sesión, el mismo bdSeq y seq de vuelta a 0. Es el mismo renacimiento que recibe un `Node Control/Rebirth`. Un host puede conservar el último valor de una métrica que un nacimiento nuevo deja fuera. El propio host Sparkplug del Gateway hace exactamente eso, por lo que el null está ahí. Con él, una válvula que usted quitó del relay no se queda para siempre en su última lectura buena, con aspecto sano.
- **Las métricas nuevas** entran en un nacimiento en la primera consulta de su dispositivo, como toda métrica al arrancar. Un nacimiento nunca nombra una métrica antes de que haya una lectura detrás.
- **Las lecturas de un tag eliminado que siguen en la cola de reenvío** se descartan cuando se vacía la cola. Una línea de registro las cuenta. El nacimiento del nodo ya no lleva esa métrica. Sparkplug no tiene ninguna forma legal de enviar lecturas de una métrica que el nacimiento no lleva. Enviarlas supondría un alias del que ningún host fue informado.

Editar a mano el archivo de dispositivos local sigue necesitando un reinicio. El relay lo lee al arrancar y cuando se borra un envío, y no lo vigila. Bajo el chart eso es lo que hace de todos modos un `helm upgrade` que cambia `devices`.

### Dónde vive un archivo enviado y qué archivo gana

Las dos instalaciones admitidas montan el archivo de dispositivos local en solo lectura. El chart lo monta desde un ConfigMap (o un Secret) y la unidad Quadlet como un bind `:ro`. Las dos funcionan también con un sistema de archivos raíz de solo lectura. Hasta la 4.16.0 el relay escribía un envío justo al lado de ese archivo. En cualquiera de las dos instalaciones eso significaba que todos y cada uno de los envíos morían con

```
a pushed config was rejected; keeping the current one and continuing to run
error="write /etc/relay/devices.json.tmp: open /etc/relay/devices.json.tmp: read-only file system"
```

y el relay seguía consultando la lista antigua, aunque el Gateway decía `config pushed` y el reinicio se hacía. La corrección da al envío su propio sitio:

- **`HOTLOOP_RELAY_PUSHED_FILE`** es donde se escribe un envío. El chart lo define como `/data/pushed-devices.json` en el PVC (`pushedDevicesFile` en values.yaml). La unidad Quadlet define la misma ruta en su volumen de datos con nombre. Los dos sobreviven al contenedor, y el PVC sobrevive a una reprogramación, lo que es deliberado. Un emptyDir también sería escribible, pero desaparece en cuanto el pod se mueve. Un relay que vuelve en silencio a su lista de dispositivos antigua tras un vaciado de nodo tiene el mismo fallo. Solo que necesita más pasos.
- **El archivo enviado gana.** Al arrancar, el relay carga el archivo enviado si existe, y el local cuando no. Eso se mantiene tras un reinicio y tras una reprogramación. Se mantiene después de que el broker pierda el envío retenido (un reinicio de Mosquitto sin persistencia). Se mantiene también tras un `helm upgrade` que cambia `devices` o `tags`. El envío es el cambio más reciente y deliberado. El broker devolvería la copia retenida de inmediato en el siguiente arranque de todos modos. Dejar que gane el archivo local solo duraría un reinicio. Las primeras líneas del registro dicen de qué archivo arrancó. Un envío se lee `booting from the pushed device file; the local one is ignored until the push is cleared`.
- **Volver al archivo local** (los `devices` del chart, o `/etc/relay/devices.json` bajo Quadlet) es `DELETE /api/fleet/{id}/config` en el Gateway. El borrado elimina el envío retenido del broker, así que ningún arranque posterior lo aplica. Un relay que está conectado en ese momento carga su archivo local y borra su archivo enviado. Registra `the config push was cleared; the local device file takes over`. Aplica el archivo local en vivo, como se aplica un envío. Si el archivo local no carga, el relay mantiene en marcha y en disco el archivo enviado. Lo dice en el registro y en `/status`. Borrarlo antes dejaría un relay que arranca con un archivo roto en su siguiente reinicio. Corrija el archivo local y envíe otra vez el borrado. Hágalo con el relay **en línea**, porque una limpieza no se retiene. Un relay que estuvo desconectado nunca se entera, y conserva su archivo enviado. Levántelo y envíe el borrado otra vez, lo cual se puede repetir sin riesgo.
- Un archivo enviado que existe pero no carga se registra como un error. Ocurre con un fallo de disco, o con una versión posterior que tiene reglas más estrictas. El relay arranca con el archivo local y se queda en marcha.
- Con `HOTLOOP_RELAY_PUSHED_FILE` sin definir, un envío sobrescribe el propio `HOTLOOP_RELAY_DEVICES_FILE`, el comportamiento de la 4.8.0. Eso solo conviene a un binario a secas con un archivo de dispositivos escribible. No hay entonces ninguna copia aparte que un borrado pueda quitar.

Si un envío «no surtió efecto», mire el registro del relay antes que nada. Dice de qué archivo arrancó, o dice por qué se rechazó el envío.

## Lea la salud del relay por HTTP

El relay responde a dos endpoints, ambos sin autenticación y ambos de solo lectura:

- `GET /healthz` dice que el proceso está en marcha, y nada más. Que un dispositivo esté desconectado no significa que este proceso no esté sano.
- `GET /status` es una instantánea de lo que hace el relay. Es una superficie de monitorización y no una copia más pequeña de la pantalla Glass del Gateway. No lleva valores de tags, ni direcciones de dispositivos, ni configuración.

La instantánea de `/status` le da:

- El recuento de dispositivos por estado de conexión, el número de tags, la profundidad de la cola de reenvío y la lista de protocolos compilados.
- `uplink`, que dice si el broker está conectado y si hay una reproducción en marcha. También dice qué contiene la cola de reenvío, cuánto pesa en disco y cuánto ha descartado en su límite. Consulte la página de publicación en el borde, «Cuando el enlace está caído».
- `version`, `imageDigest` y `updateMode`, que dicen qué compilación es y si retiene actualizaciones.
- `config`, que dice qué archivo de dispositivos está en marcha: `source` (`local` o `pushed`), `path`, su `digest` sha256, `appliedAt` y `rejected`. El campo `rejected` es el último archivo que rechazó el relay y por qué, hasta que se aplica un envío posterior.
- `discovery`, cuando el archivo nombra un broker. Dice cómo le va a cada uno y cuántos dispositivos encontró (consulte [Descubrimiento](#discovery-41810)).

`/status` comunica el digest y no el archivo, para que el Gateway pueda compararlo con lo que envió. Las direcciones y las credenciales del archivo nunca salen por un puerto sin autenticación.

Ninguno de los dos endpoints tiene autenticación delante. Un relay no tiene base de datos de usuarios, ni almacén de sesiones, ni sistema de identidad con el que construir una. Un solo token compartido sería teatro y no seguridad para dos endpoints que no exponen nada sensible. Ejecute el relay detrás del perímetro de red que protege al propio dispositivo. El modo `auth.insecure` del propio Gateway documenta la misma expectativa para un despliegue detrás de un proxy de confianza.

## Configuración

| Variable | Por defecto | <span class="sr-only">Detalles</span> |
|---|---|---|
| `HOTLOOP_RELAY_DEVICES_FILE` | n/a | Obligatorio. Ruta al archivo de dispositivos descrito arriba |
| `HOTLOOP_RELAY_PUSHED_FILE` | unset | Dónde se guarda un archivo de dispositivos enviado; gana al de arriba mientras exista. Debe ser escribible y persistente; el chart y la unidad Quadlet usan `/data/pushed-devices.json`. Vea [Dónde vive un archivo enviado](#dónde-vive-un-archivo-enviado-y-qué-archivo-gana) |
| `HOTLOOP_RELAY_LISTEN_ADDR` | `:8081` | El servidor de `/healthz` y `/status` |
| `HOTLOOP_RELAY_UPDATE_MODE` | `auto` | `auto` deja la actualización al supervisor e ignora una aprobación del Gateway; `approve` retiene las actualizaciones hasta que llegue una. Vea [Actualizar un relay](#actualizar-un-relay) |
| `HOTLOOP_IMAGE_DIGEST` | unset | El digest de la imagen con la que corre este relay, tal como lo conoce su supervisor. La unidad Quadlet lo fija antes de cada arranque. Se informa en `/status` y en cada birth; vacío está bien |
| `HOTLOOP_LOG_LEVEL` | `info` | |
| `HOTLOOP_POLL_INTERVAL` | `5s` | Intervalo de consulta por defecto; el `pollIntervalMs` propio de un dispositivo lo anula |
| `HOTLOOP_MIN_POLL_INTERVAL` | `100ms` | Mínimo que se impone a todos los dispositivos, sea cual sea su propio ajuste |
| `HOTLOOP_POLL_TIMEOUT` | `10s` | Timeout por consulta por defecto; el `timeoutMs` propio de un dispositivo lo anula |
| `HOTLOOP_MAX_CONCURRENT_POLLS` | `32` | Dispositivos que pueden estar a mitad de consulta a la vez |
| `HOTLOOP_RECONNECT_MIN` / `HOTLOOP_RECONNECT_MAX` | `1s` / `60s` | Límites de espera entre intentos de reconexión, con jitter |
| `HOTLOOP_RING_SIZE` | `120` | Muestras por etiqueta que se guardan para diagnósticos cercanos a `/status` |
| `HOTLOOP_OPCUA_CLIENT_PKI_DIR` | `/data/opcua-client-pki` | El certificado del controlador OPC UA y sus almacenes `trusted/` y `rejected/`; el `pkiDir` propio de un dispositivo lo anula. Solo lo toca un dispositivo OPC UA seguro |

Los nombres de las variables y sus valores por defecto son idénticos a los del propio `RuntimeConfig` del Gateway. Consulte su sección «Consulta» en la página de k3s y Helm para los mismos ajustes expresados como valores de Helm. Los dos binarios cargan esta configuración por la misma función `config.LoadRuntimeConfig()`, así que no hay dos copias que puedan separarse.

Todas las variables `HOTLOOP_EDGE_PUBLISH_*` que documenta la página de publicación en el borde se aplican también, con una diferencia. `HOTLOOP_EDGE_PUBLISH_ENABLED` se ignora y el reenvío está siempre activado, porque publicar lo que lee es todo el propósito de este binario. No es una función opcional, como lo es en el Gateway.

## Contra qué se ha ejecutado

HotLoop se ha ejecutado con equipos reales y servidores reales, y en hardware real el 2026-11-17.

## Despliéguelo con Helm o Quadlet

Dos caminos admitidos, ambos contenedores, arrancan el relay y lo mantienen en marcha cuando ya no existe la shell que lo arrancó:

- **`charts/hotloop-relay`** es un chart de Helm para k3s, aparte del propio chart del Gateway (`charts/hotloop`). Un relay es un artefacto genuinamente distinto. A menudo funciona en un clúster distinto y más pequeño que el Gateway al que reenvía. Usted declara dispositivos y tags en `values.yaml`, y el chart los genera en un ConfigMap. La cola de reenvío vive en un pequeño PVC (consulte «Funcionar sin un volumen persistente» más abajo antes de apagarlo).
- **`deploy/quadlet`** es una unidad Quadlet de Podman. Es para una caja barata o un pequeño PC industrial fuera de cualquier clúster k3s. Quadlet convierte el contenedor en un verdadero servicio de systemd que arranca al encender, se reinicia si falla y registra en journald. Consulte el propio README de ese directorio para los pasos de instalación.

Ambos usan la misma imagen y las mismas variables de entorno documentadas arriba.

Cada versión publica ambos, desde la 4.16.0. La imagen es `ghcr.io/hotloop-io/hotloop-relay`:

- Etiquetas: la versión, más `major.minor`, `major`, `latest` y `stable`. La unidad Quadlet sigue `stable` (consulte [Actualizar un relay](#actualizar-un-relay)).
- Arquitecturas: amd64 y arm64, más arm de 32 bits (arm/v7) desde la primera versión posterior a la 4.17.0. Una instalación de un sistema de 32 bits es exactamente la caja en la que acaba un relay.

El chart está en el mismo repositorio de Helm que el del Gateway:

```sh
helm repo add hotloop https://hotloop.io/hotloop/
helm install relay hotloop/hotloop-relay \
  --namespace hotloop --create-namespace \
  --set edgePublish.broker=tcp://gateway.example.local:1883 \
  --set edgePublish.group=Plant1
```

### Funcionar sin un volumen persistente

`persistence.enabled=false` le da un relay que funciona sin PVC. En la 4.16.0 ni siquiera funcionaba. No se montaba nada en `/data` y la raíz es de solo lectura. El relay moría al arrancar con `open forward queue at /data/forward.db: no such file or directory`. Ahora `/data` es un emptyDir, limitado a `persistence.size`, y todo lo que escribe el relay cae allí.

Un emptyDir vive lo que vive el pod. Un reinicio del contenedor dentro del mismo pod lo conserva, y un pod nuevo no. Obtiene un pod nuevo con un vaciado de nodo, la muerte de un nodo, un desalojo o un `kubectl delete pod`. También lo obtiene con todo `helm upgrade` que reinicia el Deployment. Cada vez, pierde:

- **La cola de reenvío.** Cada lectura almacenada mientras el broker estaba caído desaparece, y nada en el lado del Gateway sabe que falta.
- **Un archivo de dispositivos enviado.** El relay vuelve a arrancar con los `devices` del chart sin quejarse. Eso dura hasta que el Gateway vuelve a enviar o el broker reproduce un envío retenido. Es exactamente el fallo que el PVC está ahí para evitar, y apagarlo le devuelve a él.
- **El certificado de cliente OPC UA y el almacén de confianza.** Cada servidor seguro tiene que confiar en el certificado nuevo, y el operador tiene que aprobar de nuevo el certificado de cada servidor.

Una cola sin límite (`queueMaxBytes: 0`; el valor por defecto es 64 MiB) llena el tope en una caída suficientemente larga. Eso hace que se desaloje el pod y se pierden los tres a la vez. Aun así es mejor que llenar el disco del nodo bajo todo lo demás que hay en él. Las notas de instalación imprimen una advertencia cuando la persistencia está apagada. Eso sirve para una prueba. Para un relay cuyas lecturas importan, dele el PVC.

### Desde la App Store de EmberNET

La tienda lista el relay como HotLoop Relay, uno por nodo. Un despliegue desde la tienda entrega al chart tres cosas. Son el nombre para mostrar (el nombre de la versión), un selector de nodo y las etiquetas del tenant. La tienda no tiene ningún formulario para pedir nada más. El relay no puede funcionar sin un broker y un grupo Sparkplug. Así que un despliegue de la tienda del relay se detiene al generar. El error del registro del trabajo helm-install nombra lo que falta e imprime el comando exacto para arreglarlo.

El chart no tiene ningún broker por defecto, porque ningún broker es cierto para la planta de todos. Un relay apuntado a una dirección inventada parecería desplegado mientras no reenvía nada. El relay tampoco puede esperar un archivo de dispositivos enviado. Un envío llega por la conexión con el broker que todavía no tiene.

La solución es poner los dos valores en lo que escribió la tienda, y la instalación se reintenta sola:

```sh
# a node on the local cluster: add them under spec.valuesContent
kubectl -n default edit helmchart hotloop-relay-<node>

# a tenant on its own cluster (Fleet): add them under spec.helm.values
kubectl -n fleet-default edit helmop hotloop-relay-<node>
```

```yaml
edgePublish:
  broker: tcp://<gateway-or-broker>:1883
  group: <sparkplug group id>
```

Una vez en marcha aparece en Aplicaciones en ejecución con el nombre que le dio la tienda. Tiene el icono de HotLoop, está limitado al tenant que lo desplegó y no tiene botón LAUNCH. El chart lo etiqueta `embernet.ai/gui-type: none`. `/healthz` y `/status` son para una sonda y para el curl de un operador, no para una página en un iframe.

El relay y el Gateway comparten un número de versión. Una versión no arranca a menos que los dos charts lleven la versión de la etiqueta. La unidad Quadlet del relay también debe seguir `:stable`. Así el relay recibe una versión nueva en cada versión, haya cambiado o no su propio código. Usted obtiene un solo número por el que preguntar, y ningún chart del relay apuntando a una imagen de relay que nadie publicó.
