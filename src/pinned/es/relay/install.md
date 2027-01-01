---
title: "Instale HotLoop Relay con Helm o Quadlet"
description: "Ejecute HotLoop Relay en un clúster con Helm, o en un equipo de bajo coste o un PC industrial con Podman Quadlet, con los archivos de unidad incluidos."
sidebar:
  label: "Instalación"
---

Dos vías de instalación mantienen reenviadas las lecturas de su máquina cuando cae el enlace. HotLoop Relay se ejecuta desde el chart de Helm en un clúster o desde una unidad Podman Quadlet en un equipo que no está en uno. Ambos arrancan con el equipo y se reinician si caen. Un `podman run` a secas desde una sesión SSH es una forma rápida de probar el Relay. El contenedor se va con la sesión cuando alguien cierra la suya, y el historiador se queda con un hueco que nadie nota, así que use Helm o Quadlet para un Relay que importe.

Elija la vía que elija, el Relay necesita dos cosas: un broker donde publicar y un id de grupo Sparkplug. La imagen se descarga sin inicio de sesión.

## Actualice un Edge Relay existente sin moverlo

Edge Relay es ahora HotLoop Relay. Una instalación que ya funciona sigue funcionando. La imagen `ghcr.io/hotloop-io/hotloop-edge-relay` es la misma imagen, incluido `:stable`. Actualice una release de Helm existente con el chart `hotloop-edge-relay`, para que el selector del pod siga igual. Una instalación nueva usa `hotloop-relay`. El binario `/edge-relay` es el mismo archivo que `/relay`. `HOTLOOP_EDGE_RELAY_*` se lee cuando `HOTLOOP_RELAY_*` no está definido. El archivo Quadlet `edge-relay.container` sigue instalando `edge-relay.service`. Instale solo uno de los dos archivos, `edge-relay.container` o `relay.container`. El tema de configuración `hotloop/edge-relay-config/<group>/<node>` no cambia.

:::note[Si viene de 4.17.0 o 4.16.0]
Actualice el chart con `--reset-then-reuse-values`, y quienes usan Quadlet toman el nuevo `relay.container`, que sigue a `:stable` en lugar de fijar una versión. [Actualizar desde la 4.18.10](/es/gateway/upgrading/#quadlet-y-el-relay) tiene la parte del Relay.
:::

## Describa sus dispositivos y tags en un archivo de dispositivos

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

Son las mismas formas de dispositivo y tag que acepta la API del Gateway, comprobadas con las mismas reglas: un dispositivo necesita un protocolo que HotLoop conozca, y un tag necesita un dispositivo que exista. Además, el Relay detecta los dos errores que comete un archivo editado a mano y que una base de datos habría detectado. Rechaza un id de dispositivo declarado dos veces y un tag que apunta a un dispositivo que nunca se declaró.

El Relay lee el archivo local al arrancar y de nuevo cuando se borra un envío, así que reinicie el Relay después de cambiarlo. Un archivo de dispositivos enviado desde un Gateway es el que se aplica en vivo, y prevalece sobre el archivo local mientras exista.

El archivo también puede llevar una lista `discovery` de brokers MQTT que el Relay escucha para detectar dispositivos que se anuncian solos, en solo lectura. [La referencia](/es/relay/reference/) tiene el formato.

El bloque `config` de un dispositivo puede contener credenciales, como el `username` y el `password` de OPC UA. Están en ese archivo en claro, y el Relay no tiene ninguna API detrás de la que ocultarlas, así que importa dónde vive el archivo. Las dos vías de abajo lo resuelven.

## Instale en un clúster con Helm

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

Fije `edgePublish.broker` y `edgePublish.group`, porque el chart se niega a generarse sin ellos. Fije también `edgePublish.node`. Si queda vacío, es el nombre de host del pod, y el pod de un Deployment recibe un nombre nuevo cada vez que se reemplaza. Tras el siguiente drenaje de nodo, la flota del Gateway y cada host Sparkplug de arriba verían un nodo de borde nuevo, y el que usted registró aparecería sin conexión.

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

Eso acaba en un ConfigMap y en el registro de la release de Helm. Cualquiera que pueda leer ConfigMaps en el namespace puede leerlo. Si un dispositivo lleva una contraseña, ponga todo el archivo de dispositivos en un Secret bajo la clave `devices.json` y nómbrelo. El Secret se monta en lugar del ConfigMap, y `devices` y `tags` se ignoran:

```bash
kubectl -n hotloop create secret generic press-devices --from-file=devices.json
helm upgrade press-line-3 hotloop/hotloop-relay --version {{hotloop}} \
  --reset-then-reuse-values --set devicesSecret=press-devices
```

Use `--reset-then-reuse-values` y evite `--reuse-values`. El simple repite los valores que la release ya tiene y omite cualquier valor predeterminado que haya añadido un chart más nuevo. En un Relay instalado en la 4.16.0 descarta `pushedDevicesFile`, así que un envío vuelve a morir en el montaje de solo lectura, y nada falla para avisarle.

Las notas de instalación avisan entonces de que no hay dispositivos configurados, porque cuentan la lista `devices` del chart, que usted dejó vacía. Compruebe `/status` en su lugar:

```bash
kubectl -n hotloop logs deploy/press-line-3
kubectl -n hotloop port-forward svc/press-line-3 8081:8081
curl localhost:8081/status
```

### La cola de reenvío y su volumen

La cola de reenvío vive en su propio PVC, de 256Mi de forma predeterminada (`persistence.size`), así que las lecturas en búfer sobreviven a que el pod se mueva. El mismo volumen contiene el certificado de cliente OPC UA y su almacén de confianza en `/data/opcua-client-pki`. Un servidor protegido confía entonces en el Relay una vez y no tras cada reinicio.

`edgePublish.queueMaxBytes` es 64 MiB de forma predeterminada (`67108864`), donde antes era `0`, sin límite. Pasado el tope se descartan y se cuentan las lecturas más antiguas. Son unas 248.000 lecturas, unos dos minutos a 2.000 lecturas por segundo, así que dimensiónelo con su propio ritmo, unos 240 bytes por lectura con nombres de tag cortos (medido sobre la misma cola en Edge 4.21.1), y manténgalo bien por debajo de `persistence.size`. Póngalo en `0` y vuelve a no tener límite: un corte del broker lo bastante largo llena entonces el volumen en lugar de descartar lecturas viejas, un volumen lleno es un segundo corte apilado sobre el primero, y las notas de instalación lo dicen. Un Relay actualizado con `--reuse-values` conserva lo que tenía.

Puede ejecutar con `persistence.enabled=false` desde la 4.17.0 (en la 4.16.0 mataba el Relay al arrancar). El Relay usa entonces un emptyDir en `/data` limitado a `persistence.size`. Cada reemplazo del pod pierde la cola de reenvío y cada lectura que tenía en búfer. Un drenaje de nodo, un desalojo, un `kubectl delete pod` y un `helm upgrade` que renueve el pod lo reemplazan. El reemplazo también pierde cualquier archivo de dispositivos enviado, así que el Relay vuelve a los `devices` del chart, y pierde el certificado de cliente OPC UA, así que cada servidor protegido vuelve a confiar en el Relay desde cero. Las notas de instalación imprimen esa advertencia. Eso sirve para una prueba, y un Relay cuyas lecturas importan conserva el PVC.

Un archivo de dispositivos enviado vive en ese mismo volumen, en `/data/pushed-devices.json` (`pushedDevicesFile` en los valores del chart). Prevalece sobre los `devices` del chart mientras exista, a través de reinicios, reprogramaciones y un `helm upgrade` que cambie `devices`. El Relay registra de qué archivo arrancó. Para volver a la lista del chart, borre el envío con `DELETE /api/fleet/{id}/config` en el Gateway mientras el Relay esté conectado, y pasa a la lista del chart en el acto. Un envío también se aplica en vivo, sin reinicio.

## Instale en un equipo con Podman Quadlet

Use Quadlet en un equipo de bajo coste o un PC industrial fuera de cualquier clúster. Convierte el contenedor en un servicio systemd de verdad. El servicio arranca con el equipo sin nadie conectado, se reinicia si cae y escribe en el journal. Esta unidad se ejecutó en Podman 4.9.3, y sus claves se comprobaron con el binario `quadlet` de Podman 5.8.6. Debian Bookworm trae Podman 4.3, que no tiene Quadlet, así que use Trixie o posterior.

La unidad y su volumen de datos están en `deploy/quadlet/` en el repositorio de HotLoop, junto a `devices.example.json`. Cree primero los directorios:

```bash
sudo mkdir -p /etc/containers/systemd /etc/relay
```

Guarde esto como `/etc/containers/systemd/relay.container` y cambie el broker, el grupo y el nodo para esta máquina:

```ini
[Unit]
Description=HotLoop Relay
Documentation=https://hotloop.io/docs/relay/reference/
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

Si su broker acepta conexiones anónimas, omita el secreto y borre la línea `Secret=`, lo que sirve para una red OT aislada. El `:Z` en el montaje del archivo de dispositivos es para SELinux, y es inofensivo en una distribución que no lo tenga.

Para cambiar dispositivos desde el equipo, edite el archivo y ejecute `sudo systemctl restart relay.service`. Un archivo de dispositivos enviado desde el Gateway no necesita nada de eso, porque se aplica en vivo. Mientras hay un envío, es lo que el Relay ejecuta y de lo que arranca, así que sus cambios en el archivo local surten efecto cuando borra el envío con `DELETE /api/fleet/{id}/config` en el Gateway. Cuando algo parezca mal, haga `sudo journalctl -u relay.service` antes que nada. El Relay dice en qué archivo está, y por qué rechazó un archivo de dispositivos o un envío, y leerlo lleva menos tiempo que dudar de su JSON.

### Deje que Podman actualice el Relay y revierta una imagen mala

La unidad sigue `:stable`, y Podman la actualiza cuando su temporizador está activado:

```bash
sudo systemctl enable --now podman-auto-update.timer
```

Cuando salta el temporizador, Podman descarga `:stable`, y si el digest cambió reinicia la unidad con la nueva imagen. La unidad no está activa hasta que pasa el healthcheck propio del Relay, así que si la nueva imagen nunca lo pasa, Podman devuelve la anterior y la arranca. Una versión que no puede arrancar cuesta unos minutos en un equipo, y el Relay no se queda caído. La cola de reenvío y un archivo de dispositivos enviado viven en el volumen de datos, que una imagen nueva no toca. La lista de flota del Gateway muestra la versión y el digest de imagen de cada Relay y registra una línea cuando uno cambia.

Podman actualiza todos los contenedores etiquetados de la máquina cuando se ejecuta, no solo este. Un sitio que quiere que una persona decida cuándo tiene dos opciones, ambas en `deploy/quadlet/`. `relay-hold.conf` retiene las actualizaciones hasta que un administrador del Gateway las aprueba con `POST /api/fleet/{id}/update`, y necesita el temporizador apagado en toda la máquina. `update-window.conf` deja que el temporizador salte solo en una ventana, como el domingo a las 03:00. El Gateway lista lo que ejecuta cada Relay ahora. La retención se ejecutó con una actualización real retenida 30 segundos y luego aceptada por aprobación, y la página de referencia, [Actualizar un Relay](/es/relay/reference/#actualizar-un-relay), tiene todo lo que hace y no puede hacer.

## Gestione cada Relay desde un solo Gateway

La gestión de flota está activada de forma predeterminada en el Gateway. Sin `HOTLOOP_FLEET_BROKER`, escucha en el broker integrado del propio Gateway, así que un Relay que apunte al Gateway aparece sin configurar nada. Para usar otro broker, apunte `HOTLOOP_FLEET_BROKER` al broker en el que publican los Relays, con `HOTLOOP_FLEET_USER`, `HOTLOOP_FLEET_PASSWORD` y `HOTLOOP_FLEET_TLS` si los necesita. El chart del Gateway no tiene valores de flota propios, así que van en su `extraEnv`:

```yaml
extraEnv:
  - name: HOTLOOP_FLEET_ENABLED
    value: "true"
  - name: HOTLOOP_FLEET_BROKER
    value: tcp://gateway.plant.local:1883
```

Después registre cada Relay por su grupo y nodo. Un Relay que aparece en el broker pasa a ser miembro de la flota cuando lo registra. Haga `POST` de esto a `/api/fleet` como usuario con `fleet.write`:

```json
{
  "id": "press-line-3",
  "name": "Press line 3",
  "group": "Plant1",
  "nodeId": "press-line-3",
  "statusUrl": "http://press-line-3.hotloop.svc:8081"
}
```

`statusUrl` es opcional. Sin él, el Gateway sabe si está conectado o no por los births y deaths. Con él, el Gateway también consulta el `/status` del Relay para ver la profundidad de la cola y el número de dispositivos. Un Relay al que no llega aparece como inalcanzable, nunca como un cero sano. La unidad Quadlet de arriba publica el 8081 en `127.0.0.1`. Cambie `PublishPort=` para que un Gateway en otro equipo llegue a `/status`, y entonces cualquiera en esa red llega también.

A partir de ahí el Gateway sigue al Relay. Puede enviar `POST /api/fleet/{id}/rebirth`, `POST /api/fleet/{id}/restart`, `POST /api/fleet/{id}/update` o `POST /api/fleet/{id}/config`. Este último es el envío, disponible desde la 4.17.0 y aplicado en vivo desde la 4.18.10. `DELETE /api/fleet/{id}/config` borra un envío, y el Relay vuelve a su archivo local en el acto. Todo esto se maneja por la API y MCP. Antes de apoyarse en cualquiera de ello, cierre la ACL del broker para que solo el Gateway pueda publicar órdenes y archivos de dispositivos. [La visión general](/es/relay/overview/#quién-puede-darle-órdenes) explica por qué.
