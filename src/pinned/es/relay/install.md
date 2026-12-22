---
title: "Instalar el Relay con Helm o Quadlet"
description: "Ejecute HotLoop Relay en un clúster con Helm, o en una caja económica o un PC industrial como servicio systemd con Podman Quadlet. Unidades completas."
sidebar:
  label: "Instalación"
---

## Actualizar un Edge Relay ya instalado

Edge Relay ahora es HotLoop Relay. Una instalación que ya está en marcha sigue funcionando. La imagen `ghcr.io/hotloop-io/hotloop-edge-relay` es la misma imagen, incluido `:stable`. Actualice una release de Helm existente con el chart `hotloop-edge-relay`, para que el selector del pod no cambie. Una instalación nueva usa `hotloop-relay`. `/edge-relay` es el mismo binario que `/relay`, y `HOTLOOP_EDGE_RELAY_*` se lee cuando la variable `HOTLOOP_RELAY_*` equivalente no está definida. El archivo Quadlet `edge-relay.container` sigue instalando `edge-relay.service`. No lo instale junto a `relay.container`. El tema de configuración `hotloop/edge-relay-config/<group>/<node>` no cambia.

Hay dos formas admitidas, ambas con contenedores, ambas con arranque al encender y reinicio si se caen: el chart de Helm en un clúster y una unidad Podman Quadlet en una máquina que no está en uno. Un `podman run` suelto desde una sesión SSH no es ninguna de ellas. Así es como una máquina de borde deja de reenviar en silencio la primera vez que alguien cierra sesión y el contenedor se va con ella, y nadie se entera hasta que el historian tiene un hueco. Tampoco hay un camino con Docker.

Sea cual sea la forma que elija, el relay necesita dos cosas: un broker en el que publicar y un id de grupo Sparkplug. La imagen se descarga sin iniciar sesión.

:::note[Si viene de 4.17.0 o 4.16.0]
Desde 4.17.0, actualice el chart con `--reset-then-reuse-values`, y los usuarios de Quadlet toman el nuevo `relay.container`, que sigue `:stable` en lugar de fijar 4.17.0. [Actualizar desde 4.17.0](/es/gateway/upgrading/#el-relay-y-quadlet) tiene la parte del relay. El relay de 4.16.0 no podía recibir un archivo de dispositivos enviado en ninguna de las dos instalaciones siguientes: el envío fallaba en un montaje de solo lectura mientras el Gateway decía `config pushed`, y `persistence.enabled=false` ni siquiera arrancaba. 4.17.0 arregló ambas cosas, y [Actualizar desde 4.16.0](/es/gateway/upgrading/#el-relay) tiene esa parte, incluido el envío obsoleto que el broker puede devolver en el primer arranque.
:::

## El archivo de dispositivos

Las dos formas leen el mismo documento: los dispositivos que se consultan y los tags que se leen en ellos.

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

Son las mismas formas de dispositivo y tag que acepta la API del Gateway, comprobadas con las mismas reglas: un dispositivo necesita un protocolo que HotLoop conozca, y un tag necesita un dispositivo que exista. Además, el relay rechaza un id de dispositivo declarado dos veces y un tag que apunta a un dispositivo que nunca se declaró, los dos errores que comete un archivo editado a mano y que una base de datos habría detectado por usted.

El archivo local se lee al arrancar y de nuevo cuando se borra un envío. Cámbielo y reinicie el relay. No se vigila. Un archivo de dispositivos enviado desde un Gateway es el que se aplica en vivo, y prevalece sobre este mientras exista.

El archivo también puede llevar una lista `discovery` de brokers MQTT a los que el relay escucha para descubrir dispositivos que se anuncian, solo en lectura. [La referencia](/es/relay/reference/) tiene el formato.

El bloque `config` de un dispositivo puede contener credenciales, como el `username` y el `password` de OPC UA. Están en ese archivo en claro, y el relay no tiene API detrás de la que ocultarlas, así que importa dónde vive el archivo. Las dos rutas siguientes lo cubren.

## Helm

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install press-line-3 hotloop/hotloop-relay \
  --version {{hotloop}} --namespace hotloop --create-namespace \
  --set edgePublish.broker=tcp://gateway.plant.local:1883 \
  --set edgePublish.group=Plant1 \
  --set edgePublish.node=press-line-3 \
  -f devices.yaml
```

`edgePublish.broker` y `edgePublish.group` son obligatorios, y el chart se niega a renderizarse sin ellos. Defina también `edgePublish.node`. Si se deja vacío, es el hostname del pod, y el pod de un Deployment recibe un nombre nuevo cada vez que se reemplaza. Tras el siguiente drenaje de nodo, la flota del Gateway y todos los hosts Sparkplug aguas arriba ven un nodo de borde completamente nuevo, y el que usted registró aparece desconectado.

Contraseña del broker: póngala en `edgePublish.password`, o nombre un Secret con una clave `password` en `edgePublish.existingSecret`. Active `edgePublish.tls` si el broker habla TLS.

`devices.yaml` lleva las mismas dos listas que el archivo de dispositivos, bajo `devices:` y `tags:`:

```yaml
devices:
  - id: press-01
    name: Press 1
    protocol: opcua
    address: "opc.tcp://press-01.local:4840"
    enabled: true
    pollIntervalMs: 1000
tags:
  - deviceId: press-01
    name: Zone1_Temp
    address: "ns=2;s=Zone1.Temp"
    dataType: float
    enabled: true
```

Acaban en un ConfigMap y en el registro de la release de Helm, y cualquiera que pueda leer ConfigMaps en el namespace puede leerlos. Si un dispositivo lleva una contraseña, ponga todo el archivo de dispositivos en un Secret bajo la clave `devices.json` y nómbrelo en su lugar. El Secret se monta en lugar del ConfigMap, y `devices` y `tags` se ignoran:

```bash
kubectl -n hotloop create secret generic press-devices --from-file=devices.json
helm upgrade press-line-3 hotloop/hotloop-relay --version {{hotloop}} \
  --reset-then-reuse-values --set devicesSecret=press-devices
```

`--reset-then-reuse-values`, no `--reuse-values`. El simple reaplica los valores que la release ya tiene y se salta cualquier valor por defecto que un chart más nuevo haya añadido. Ejecútelo en un relay instalado en 4.16.0 y descarta `pushedDevicesFile`, de modo que un envío vuelve a fallar en el montaje de solo lectura, y nada falla para avisarle.

Las notas de instalación avisarán entonces de que no hay dispositivos configurados. Están contando la lista `devices` del chart, que usted dejó vacía. Compruebe `/status` en su lugar:

```bash
kubectl -n hotloop logs deploy/press-line-3
kubectl -n hotloop port-forward svc/press-line-3 8081:8081
curl localhost:8081/status
```

### La cola de reenvío y su volumen

La cola de reenvío vive en su propio PVC, de 256Mi por defecto (`persistence.size`), de modo que las lecturas en búfer sobreviven a que el pod se mueva. El mismo volumen guarda el certificado de cliente OPC UA y su almacén de confianza en `/data/opcua-client-pki`, para que un servidor protegido confíe en el relay una vez, no después de cada reinicio.

`edgePublish.queueMaxBytes` es de 64 MiB por defecto (`67108864`), cuando antes era `0`, sin límite. Pasado el tope, las lecturas más antiguas se descartan y se cuentan. Son unas 248.000 lecturas, unos dos minutos a 2000 lecturas por segundo, así que dimensiónelo según su propio ritmo, unos 240 bytes por lectura con nombres de tag cortos (medido en la misma cola en Edge 4.21.1), y manténgalo holgadamente por debajo de `persistence.size`. Póngalo en `0` y vuelve a no tener límite: una caída del broker lo bastante larga llena entonces el volumen en lugar de descartar lecturas antiguas, un volumen lleno es una segunda caída apilada sobre la primera, y las notas de instalación lo dicen. Un relay actualizado con `--reuse-values` conserva lo que tuviera.

`persistence.enabled=false` arranca desde 4.17.0 (en 4.16.0 mataba el relay al arrancar), con un emptyDir en `/data` limitado a `persistence.size`. Sepa lo que cuesta antes de elegirlo: cada vez que se reemplaza el pod (un drenaje de nodo, un desalojo, un `kubectl delete pod`, un `helm upgrade` que lo reinicia) pierde la cola de reenvío y todas las lecturas en búfer, cualquier archivo de dispositivos enviado (el relay vuelve en silencio a los `devices` del chart) y el certificado de cliente OPC UA, así que cada servidor protegido tiene que volver a confiar en el relay. Las notas de instalación imprimen esa advertencia. Vale para una prueba. Para un relay cuyas lecturas importan, conserve el PVC.

Un archivo de dispositivos enviado vive en ese mismo volumen, en `/data/pushed-devices.json` (`pushedDevicesFile` en los valores del chart), y prevalece sobre los `devices` del chart mientras exista, a través de reinicios, reprogramaciones y un `helm upgrade` que cambie `devices`. El relay registra desde qué archivo arrancó. Para volver a la lista del chart, borre el envío con `DELETE /api/fleet/{id}/config` en el Gateway mientras el relay está conectado, y pasa a la lista del chart al instante. Un envío también se aplica en vivo, sin reinicio.

## Quadlet

Para una Pi o un PC industrial fuera de cualquier clúster. Quadlet convierte el contenedor en un verdadero servicio systemd: arranca al encender sin nadie con sesión iniciada, se reinicia si se cae y registra en el journal. Esta unidad se ejecutó en Podman 4.9.3, y sus claves se comprobaron con el binario `quadlet` de Podman 5.8.6. Raspberry Pi OS Bookworm trae la 4.3, que no tiene Quadlet en absoluto, así que use Trixie o posterior.

La unidad y su volumen de datos están en `deploy/quadlet/` en el repositorio de HotLoop, junto a `devices.example.json`. Cree primero los directorios:

```bash
sudo mkdir -p /etc/containers/systemd /etc/relay
```

Guarde esto como `/etc/containers/systemd/relay.container` y cambie el broker, el grupo y el nodo para esta máquina:

```ini
[Unit]
Description=HotLoop Relay
Documentation=https://docs.hotloop.io/relay/reference/
After=network-online.target
Wants=network-online.target

[Container]
# Every box tracks :stable, so this line never needs editing.
Image=ghcr.io/hotloop-io/hotloop-relay:stable
AutoUpdate=registry
ContainerName=relay

# The image has no shell or curl, so the binary asks itself. A JSON array,
# not a string, because a string runs through /bin/sh -c and there isn't one.
HealthCmd=["/relay", "--healthcheck"]
HealthInterval=10s
HealthRetries=3
HealthStartPeriod=20s
Notify=healthy
# Podman 4.9 reads Notify=healthy as plain true. Without this line a broken
# release is not rolled back there.
PodmanArgs=--sdnotify=healthy

# The image digest, written by the ExecStartPre below, for the Gateway's fleet list.
EnvironmentFile=/run/relay/relay.env

Environment=HOTLOOP_EDGE_PUBLISH_BROKER=tcp://gateway.example.local:1883
Environment=HOTLOOP_EDGE_PUBLISH_GROUP=Plant1
Environment=HOTLOOP_EDGE_PUBLISH_NODE=press-line-3
# The outage queue's limit, 64 MiB.
Environment=HOTLOOP_EDGE_PUBLISH_QUEUE_MAX_BYTES=67108864
Environment=HOTLOOP_RELAY_DEVICES_FILE=/etc/relay/devices.json
# Where a pushed device file lands, instead of failing on the read-only
# mount below. It wins over the file above for as long as it exists.
Environment=HOTLOOP_RELAY_PUSHED_FILE=/data/pushed-devices.json
Environment=HOTLOOP_LOG_LEVEL=info

# Delete this line if the broker takes anonymous connections.
Secret=relay-broker-password,type=env,target=HOTLOOP_EDGE_PUBLISH_PASSWORD

Volume=/etc/relay/devices.json:/etc/relay/devices.json:ro,Z
Volume=relay-data.volume:/data

# Only reachable from this host, so /status needs no auth.
PublishPort=127.0.0.1:8081:8081

User=65532:65532
ReadOnly=true
Tmpfs=/tmp
NoNewPrivileges=true
DropCapability=all

[Service]
Restart=always
RestartSec=5
# Exit status 75 is a relay stopping because an operator approved an update.
SuccessExitStatus=75

RuntimeDirectory=relay
ExecStartPre=/bin/sh -c '/usr/bin/podman image exists ghcr.io/hotloop-io/hotloop-relay:stable || /usr/bin/podman pull ghcr.io/hotloop-io/hotloop-relay:stable'
ExecStartPre=/bin/sh -c 'echo HOTLOOP_IMAGE_DIGEST=$$(/usr/bin/podman image inspect --format "{{.Digest}}" ghcr.io/hotloop-io/hotloop-relay:stable) > /run/relay/relay.env'

# A bad image fails three healthchecks in about a minute, and then it is rolled back.
TimeoutStartSec=120

[Install]
WantedBy=multi-user.target
```

Y esto como `/etc/containers/systemd/relay-data.volume`. Guarda la cola de reenvío y cualquier archivo de dispositivos enviado. Es un volumen con nombre para que sobreviva a un `podman system prune`, y para que su propiedad coincida con el usuario no root del contenedor sin un chown:

```ini
[Volume]
```

Ponga el archivo de dispositivos en `/etc/relay/devices.json`, y después:

```bash
printf '%s' 'your-broker-password' | \
  sudo podman secret create relay-broker-password -
sudo systemctl daemon-reload
sudo systemctl start relay.service
sudo systemctl status relay.service
curl localhost:8081/status
```

¿El broker admite conexiones anónimas? Omita el secreto y borre la línea `Secret=`. En una red OT aislada es una configuración real, no un error que haya que esquivar. El `:Z` en el montaje del archivo de dispositivos es para SELinux, e inofensivo en una distribución que no lo tenga.

Para cambiar dispositivos desde la máquina: edite el archivo y luego `sudo systemctl restart relay.service`. Un archivo de dispositivos enviado desde el Gateway no necesita nada de eso, porque se aplica en vivo. Mientras hay un envío en vigor, es lo que el relay ejecuta y de lo que arranca, así que sus ediciones al archivo local no hacen nada hasta que borre el envío con `DELETE /api/fleet/{id}/config` en el Gateway. Cuando algo parezca mal, `sudo journalctl -u relay.service` antes que nada. El relay dice en qué archivo está y por qué rechazó un archivo de dispositivos o un envío, y leerlo lleva menos tiempo que dudar de su JSON.

### Actualizaciones

La unidad sigue `:stable`, y Podman la actualiza cuando su temporizador está activado:

```bash
sudo systemctl enable --now podman-auto-update.timer
```

Cuando salta el temporizador, Podman descarga `:stable` y, si el digest cambió, reinicia la unidad con la imagen nueva. La unidad no queda levantada hasta que pasa el healthcheck del propio relay, así que si la imagen nueva nunca lo pasa, Podman restaura la anterior y la arranca. Una release que no arranca cuesta unos minutos en una máquina, y no un relay que se queda caído. La cola de reenvío y un archivo de dispositivos enviado viven en el volumen de datos, que una imagen nueva no toca. La lista de flota del Gateway muestra la versión y el digest de imagen de cada relay y registra una línea cuando uno cambia.

Podman actualiza todos los contenedores etiquetados de la máquina cuando se ejecuta, no solo este. Un sitio que quiera que una persona decida cuándo tiene dos opciones, ambas en `deploy/quadlet/`. `relay-hold.conf` retiene las actualizaciones hasta que un administrador en el Gateway las aprueba con `POST /api/fleet/{id}/update`, y necesita el temporizador apagado para toda la máquina. `update-window.conf` deja que el temporizador salte solo dentro de una ventana, como el domingo a las 03:00. El Gateway no puede decirle que hay una actualización esperando, solo lo que ejecuta ahora cada relay. La retención se probó con una actualización real retenida durante 30 segundos y luego aplicada tras la aprobación, y la página de referencia, [Actualizar un relay](/es/relay/reference/#actualizar-un-relay), tiene todo lo que hace y lo que no puede hacer.

## Después: gestiónelo desde un Gateway

La gestión de flota está desactivada en el Gateway hasta que la active, porque un Gateway sin relays no tiene un broker al que apuntar. Defina `HOTLOOP_FLEET_ENABLED` como `true` y apunte `HOTLOOP_FLEET_BROKER` al mismo broker en el que publican los relays, con `HOTLOOP_FLEET_USER`, `HOTLOOP_FLEET_PASSWORD` y `HOTLOOP_FLEET_TLS` si los necesita. El chart del Gateway no tiene valores propios de flota, así que van en su `extraEnv`:

```yaml
extraEnv:
  - name: HOTLOOP_FLEET_ENABLED
    value: "true"
  - name: HOTLOOP_FLEET_BROKER
    value: tcp://gateway.plant.local:1883
```

Después registre cada relay por su grupo y nodo. Un relay que simplemente aparece en el broker no es miembro de la flota hasta que alguien lo dice. Envíe con `POST` esto a `/api/fleet` como usuario con `fleet.write`:

```json
{
  "id": "press-line-3",
  "name": "Press line 3",
  "group": "Plant1",
  "nodeId": "press-line-3",
  "statusUrl": "http://press-line-3.hotloop.svc:8081"
}
```

`statusUrl` es opcional. Sin él, el Gateway sabe si está en línea o desconectado por los nacimientos y muertes. Con él, el Gateway también consulta el `/status` del relay para ver la profundidad de la cola y el número de dispositivos, y un relay que no puede alcanzar aparece como inalcanzable, nunca como un cero sano. La unidad Quadlet de arriba solo publica 8081 en `127.0.0.1`, así que un Gateway en otra máquina no puede alcanzar `/status` hasta que cambie `PublishPort=`, y entonces también es accesible para cualquiera en esa red.

A partir de ahí, el Gateway sigue el relay y puede enviarle `POST /api/fleet/{id}/rebirth`, `POST /api/fleet/{id}/restart`, `POST /api/fleet/{id}/update` o `POST /api/fleet/{id}/config`. Este último es el envío, que llega desde 4.17.0 y nunca funcionó en 4.16.0, y se aplica en vivo desde 4.18.10. `DELETE /api/fleet/{id}/config` borra un envío, y el relay vuelve a su archivo local al instante. Todo esto es API y MCP: no hay pantalla de flota en la interfaz del Gateway. Antes de depender de nada de eso, restrinja la ACL del broker para que solo el Gateway pueda publicar comandos y archivos de dispositivos. [La visión general](/es/relay/overview/#quién-puede-darle-órdenes) explica por qué.
