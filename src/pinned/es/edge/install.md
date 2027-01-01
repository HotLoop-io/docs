---
title: "Instale HotLoop Edge {{hotloop}} en k3s o PC"
description: "Instale HotLoop Edge en k3s con Helm o en un PC industrial con Podman Quadlet, con servidor OPC UA y publicación Sparkplug activos desde el primer arranque."
sidebar:
  label: "Instalación"
---

Puede tener Edge leyendo su máquina esa misma hora, y dos vías de instalación lo mantienen en marcha cuando la shell que lo lanzó ya no existe. HotLoop Edge se publicó por primera vez en la 4.18.10. La imagen es `ghcr.io/hotloop-io/hotloop-edge:{{hotloop}}`, compilada para amd64, arm64 y arm/v7, y el chart es `hotloop-edge`, en el mismo repositorio de Helm que el resto de la gama. Ambos se descargan sin inicio de sesión. Un `podman run` sencillo sirve para probar, y las dos vías de abajo son las instalaciones que siguen funcionando.

Un clúster usa Helm, y un PC industrial o un equipo de bajo coste sin clúster usa Podman Quadlet. Elige la base de datos una sola vez: TimescaleDB (la predeterminada), PostgreSQL simple o un archivo SQLite sin ningún contenedor de base de datos.

## Instale en un clúster con Helm

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install hotloop hotloop/hotloop-edge --version {{hotloop}} \
  --namespace hotloop --create-namespace
```

Llame a la release `hotloop` sea cual sea el producto. El volumen de la base de datos, los Secrets y el Service llevan el nombre de la release, así que conservar el nombre es lo que permite a un sitio subir de producto más adelante.

Eso despliega Edge más TimescaleDB 2.30.1 sobre PostgreSQL 17 a su lado, en un volumen de 20 Gi, con 90 días de historial. El chart genera la contraseña de la base de datos, el token MCP y una contraseña de administrador en el Secret de la versión, y los reutiliza en cada actualización. También genera `<release>-secret-key`, la clave que cifra cada contraseña de dispositivo que guarda HotLoop. Esa clave forma parte de sus datos, y [la página de instalación del Gateway](/es/gateway/install/#haga-copia-de-la-clave-antes-de-necesitarla) explica por qué y cómo guardarla. Es la misma clave.

Para PostgreSQL normal o un archivo SQLite, ponga `database.type` en `postgresql` o `sqlite` al instalar. Un archivo SQLite es un solo escritor en un solo disco local, así que es una réplica y nunca NFS. Cambiar de base de datos más adelante es una copia de seguridad y una restauración, porque la nueva base empieza vacía. [Copias de seguridad](/es/iot/backup/) tiene la restauración.

### Inicie sesión y abra la primera pantalla

El usuario es `admin`. Las notas de instalación imprimen el comando que lee la contraseña:

```bash
kubectl -n hotloop get secret hotloop \
  -o jsonpath='{.data.admin-password}' | base64 -d
kubectl -n hotloop port-forward svc/hotloop 8080:8080
```

Abra `http://localhost:8080`. Cada tag arranca en solo lectura hasta que alguien lo arma, y `safety.allowWrites` sigue en `false` hasta que usted decide que este equipo puede mover maquinaria. [La puerta de escritura](/es/gateway/write-gate/) recoge todas las comprobaciones, en orden.

### Apunte el servidor OPC UA y la publicación Sparkplug a su planta

Ambos están activos desde la primera instalación. Cada uno espera en reposo hasta tener lo que necesita, así que ninguno detiene la instalación ni el arranque. Ponga cualquiera de los dos en `false` y no se crea ningún listener, Service, volumen ni Ingress.

**El servidor OPC UA** está activado (`opcuaServer.enabled`), en el puerto 4840, con la autenticación activada y un inicio de sesión `opcua-reader` generado que un administrador ve en Ajustes. Fije `opcuaServer.endpointHost` al nombre con el que un cliente llega a la máquina, para que el certificado coincida. [El servidor OPC UA](/es/edge/opc-ua-server/) explica el modelo de seguridad, y un cliente escribe un tag armado a través de Safe writes.

**Salud de la caja y el montaje del host.** El servidor OPC UA del chart también sirve la salud de esta caja (CPU, memoria, disco y la fluctuación de tiempo real cuando un agente escribe el archivo) para el panel de EmberNET, y crea un acceso para el panel que puede leer tags y valores y nada más. Está activado por defecto: el chart monta la raíz del host en `/host` y su `/proc` en `/host/proc`, ambos de solo lectura, y no añade privilegios. Un clúster que aplica el perfil restringido de Pod Security rechaza un hostPath, y ahí se pone `opcuaServer.dashboard.boxHealth.enabled: false` para no tener dispositivo ni montajes, o `opcuaServer.dashboard.boxHealth.hostMount: false` para conservar el dispositivo con la lectura de disco y CPU marcada como mala e indicando qué montar. [El servidor OPC UA](/es/edge/opc-ua-server/#salud-del-equipo-para-el-panel-de-embernet) tiene el resto.

**La publicación Sparkplug** está activada (`edgePublish.enabled`) y espera un destino. Fije `edgePublish.broker` y `edgePublish.group`, o haga que un administrador los introduzca en Ajustes, "Adónde van las alarmas y las lecturas" (lo que se guarda ahí prevalece sobre los valores, y el publicador del edge lo toma en el siguiente reinicio). Fije también `edgePublish.node`, o el id del nodo será el nombre de la release. La cola de reenvío vive en un volumen de 1 Gi, `edgePublish.queueMaxBytes` vale por defecto 64 MiB (unas 248 000 lecturas: unos dos minutos a 2000 lecturas por segundo, con unos 240 bytes por lectura), y al superarlo se descartan las lecturas más antiguas y se cuentan. `0` es sin límite, y una caída lo bastante larga llena entonces el volumen. La publicación en el edge necesita `replicaCount` 1, y el chart se niega a generarse en otro caso. [Publicación en el edge y store-and-forward](/es/edge/edge-publish/) explica qué hace cuando el enlace de subida se cae.

### Ajuste estos valores antes de que una planta real dependa de Edge

| Valor | Predeterminado | Por qué tocarlo |
|---|---|---|
| `plant.name`, `plant.siteId` | `HotLoop`, vacío | Cómo se llama la planta en las pantallas, en las páginas y para otros sitios. |
| `global.timezone` | `America/New_York` | Las programaciones y los cambios de turno se rigen por ella. Tiene que ser un nombre de zona real. |
| `publicUrl` | vacío | La dirección con la que un teléfono en el Wi-Fi de la planta llega a HotLoop. Sin ella, las notificaciones no tienen enlace de vuelta. |
| `safety.allowWrites` | `false` | El interruptor general. Apagado, nada escribe en una máquina, desde ningún sitio. |
| `historian.retentionDays` | `90` | Días de historial que se conservan. |
| `database.postgresql.persistence.size` | `20Gi` | Aquí vive su historial. Dimensiónelo según el número de tags y la retención anterior. |
| `opcuaClient.persistence.enabled` | `false` | Actívelo antes de añadir un dispositivo OPC UA seguro, para que los certificados del cliente sobrevivan a un reinicio. |
| `secretKey.existingSecret` | vacío | Un Secret que usted gestiona con la clave de contraseñas de dispositivo. Póngalo si genera el chart con `helm template`. |

## Instale en un PC con Podman Quadlet

Quadlet convierte los contenedores en servicios systemd de verdad. Arrancan con el equipo sin nadie conectado, se reinician si caen y escriben en el journal. Necesita **Podman 5.0 o superior**. Debian Bookworm trae Podman 4.3, que no tiene Quadlet, así que un equipo de bajo coste debe pasar a Trixie o posterior. Ponga el volumen de la base de datos en un SSD USB y no en la tarjeta SD.

Las unidades están en el directorio `edge/` del repositorio de HotLoop, dentro de `deploy/quadlet/`, y tienen los mismos nombres que las de IoT y el Gateway. [Podman Quadlet](/es/install/quadlet/) explica cada archivo.

```bash
sudo cp hotloop.network hotloop.container hotloop-db.container \
  hotloop-db.volume hotloop-data.volume /etc/containers/systemd/

openssl rand -hex 24 | sudo podman secret create hotloop-db-password -
sudo podman run --rm ghcr.io/hotloop-io/hotloop-edge:stable gen-secret-key \
  | sudo podman secret create hotloop-secret-key -
printf '%s' 'a long admin password' \
  | sudo podman run --rm -i ghcr.io/hotloop-io/hotloop-edge:stable hash-password \
  | sudo podman secret create hotloop-admin-password-hash -

sudo systemctl daemon-reload
sudo systemctl start hotloop.service
sudo systemctl status hotloop.service hotloop-db.service
curl -s localhost:8080/api/status
```

Luego abra `http://<this box>:8080` e inicie sesión como `admin`. Guarde una copia de la clave fuera de este equipo: con la clave nunca tendrá que volver a escribir la contraseña de un dispositivo.

La unidad publica el puerto 8080. El servidor OPC UA (4840) y el broker MQTT integrado (1883) están activos dentro del contenedor, y una línea `PublishPort=` en `hotloop.container` llega a cualquiera de los dos desde fuera del equipo. La unidad Quadlet conserva 90 días de historial de forma predeterminada, igual que el chart.

Para PostgreSQL simple, tome la unidad de TimescaleDB y añada `Environment=HOTLOOP_HISTORIAN_TIMESCALE=false` a `hotloop.container`. Para un archivo SQLite, use los archivos de `edge/sqlite/` y nada del directorio superior, porque comparten nombres de unidad: `hotloop.container`, `hotloop-data.volume` y dos secretos, `hotloop-secret-key` y `hotloop-admin-password-hash`.

La unidad sigue `:stable`, y Podman la actualiza cuando el temporizador está activado:

```bash
sudo systemctl enable --now podman-auto-update.timer
```

Una imagen nueva migra la base de datos al arrancar, y si no puede iniciar, Podman devuelve la anterior. El contenedor de la base de datos no sigue a `:stable`, así que usted decide cuándo se actualiza la base de datos. [Actualizaciones seguras](/es/install/auto-update/) explica qué hace una actualización, qué no puede deshacer una reversión y cómo retener las actualizaciones hasta que usted diga. Haga una copia de seguridad antes de activar las actualizaciones.

## Suba de producto sin perder el historial

Pasar de IoT a Edge y al Gateway conserva cada dispositivo, tag, entidad, automatización, alarma, usuario y hora de historial. En Quadlet consiste en copiar `hotloop.container` y `hotloop-db.container` del producto mayor sobre los suyos, y [la gama](/es/products/) tiene la forma con Helm. El paso se ha ejecutado en Quadlet, de IoT a Edge y al Gateway sobre un mismo volumen de base de datos, y como `helm upgrade` en un clúster real. Haga antes una copia de seguridad y deje el equipo en su producto una vez que haya subido.

## Probado bajo systemd y en hardware real

Las unidades Quadlet de Edge se han ejecutado bajo systemd, sin privilegios, incluida una actualización que migra, no puede iniciar y se revierte. Un equipo real de bajo coste con systemd como root y las imágenes arm de 32 bits se han ejecutado en hardware real, en bare metal (2026-11-17).

## Use Edge gratis con la HotLoop Source License

HotLoop Edge está bajo el HotLoop Source License Agreement 1.0. Bajo el HotLoop Source License Agreement 1.0, es de uso gratuito y de código disponible. Cada versión pasa a AGPL-3.0 o posterior cuatro años después de su publicación. El uso doméstico es gratuito, y también el de escuelas, organizaciones sin ánimo de lucro y organismos públicos para su propia actividad. Consulte [la página de licencia](/es/license/) y [Usar HotLoop en una empresa](/es/business/).
