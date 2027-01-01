---
title: "Instalar HotLoop Gateway {{hotloop}} con Helm"
description: "Instale HotLoop Gateway desde el chart de Helm en k3s o Kubernetes, inicie sesión y ajuste los pocos valores clave antes de que una planta real dependa de él."
sidebar:
  label: "Instalación"
---

Puede tener hoy mismo el historiador del Gateway funcionando en su clúster. HotLoop Gateway {{hotloop}} se entrega como imagen de contenedor para amd64 y arm64, de unos 70 MB en amd64 y 65 MB en arm64, y como chart de Helm. Ambos se descargan sin inicio de sesión. Conserva los nombres con los que salió hasta la 4.17.0, imagen `ghcr.io/hotloop-io/hotloop` y chart `hotloop`, así que quien ya lo ejecuta no tiene que cambiar nada. ¿Ya tiene una versión anterior? Siga [Actualización](/es/gateway/upgrading/) en lugar de instalar encima. Es un simple `helm upgrade` desde la 4.17.0, y desde la 4.16.0 y la 4.3.1 se hace por saltos.

Dos vías de instalación mantienen el Gateway en marcha cuando la shell que lo lanzó ya no existe: el chart de Helm en cualquier Kubernetes, k3s incluido, y Podman Quadlet en un equipo que no está en un clúster, más abajo. Un `podman run` sencillo sirve para probar, y estas dos son las instalaciones.

## Instale en un clúster con Helm

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install hotloop hotloop/hotloop --version {{hotloop}} \
  --namespace hotloop --create-namespace
```

Eso despliega el Gateway y, a su lado, TimescaleDB 2.30.1 en un volumen de 20 Gi que guarda 90 días de historial. La base de datos es un ajuste, `database.type`: `timescaledb` es el valor predeterminado, `postgresql` ejecuta PostgreSQL 17 simple y `sqlite` ejecuta el Gateway sobre un archivo sin ningún pod de base de datos, con una réplica y almacenamiento local, nunca NFS. Cambiar de una a otra más tarde es una copia de seguridad y una restauración, porque la nueva base empieza vacía. Un equipo que ya tiene datos de PostgreSQL 16 pasa a la 17 en su próxima actualización sin que usted ejecute nada, así que [lea cómo transcurre](/es/gateway/upgrading/#actualizar-desde-41810) antes de tocar una planta en marcha. El chart genera la contraseña de la base de datos, el token MCP y una contraseña de administrador en el Secret de la release, y las reutiliza en cada actualización, de modo que un `helm upgrade` conserva todas las contraseñas y mantiene su sesión en su propia planta.

## Haga copia de la clave antes de necesitarla

El chart también genera un segundo Secret, `<release>-secret-key` (`hotloop-secret-key` con el comando anterior). Contiene la clave que cifra cada contraseña que HotLoop guarda para un dispositivo: un `password` de OPC UA, MQTT, HTTP, MTConnect o UniFi, los valores de cabecera HTTP y MTConnect como las claves de API, la contraseña de cada otro broker MQTT que escucha el descubrimiento y la contraseña de cada destino del historiador. La clave vive fuera de la base de datos y fuera de cualquier copia de seguridad, así que un volcado que salga por la puerta en un portátil contiene texto cifrado y no las llaves de la planta.

El chart conserva ese Secret entre actualizaciones, y también tras un `helm uninstall`, porque una base de datos que queda en su volumen no sirve de nada para sus credenciales sin él. Eso significa también que **la clave forma parte de sus datos.** Si arranca el Gateway sin ella, cada dispositivo con una contraseña sellada se queda caído, reintentando, con un error que nombra la clave que necesita. Una copia de seguridad se restaura donde esa clave está montada, y `--restore-from` la rechaza por su nombre en cualquier otro sitio.

Por eso, haga copia del Secret igual que de los demás secretos del clúster, y manténgala lejos de sus copias de seguridad. Una clave guardada junto a las copias que protege no protege nada.

**¿Renderiza el chart en lugar de instalarlo? Traiga su propia clave.** La clave la genera un `lookup` que solo un `helm install` o `helm upgrade` reales pueden hacer. Todo lo que ejecuta `helm template` y aplica el resultado obtiene una clave nueva en cada renderizado, y la siguiente sincronización deja fuera todas las contraseñas selladas. Cree una clave con `hotloop gen-secret-key`, póngala en un Secret que usted gestione bajo la clave `secret.key`, y nombre ese Secret en `secretKey.existingSecret`. Helm, Fleet y la App Store de EmberNET instalan de verdad y no necesitan esto.

Para que una credencial quede cifrada, póngala en `password`, porque una credencial escrita en una URL (`mqtt://user:pass@host`) o en texto libre queda en claro. [Credenciales de dispositivo](/es/iot/protocols/#credenciales-de-dispositivo) tiene la lista completa de lo que se cifra.

## Inicie sesión y abra la primera pantalla

El usuario es `admin`. Las notas de instalación imprimen el comando que lee la contraseña:

```bash
kubectl -n hotloop get secret hotloop \
  -o jsonpath='{.data.admin-password}' | base64 -d
kubectl -n hotloop port-forward svc/hotloop 8080:8080
```

Abra `http://localhost:8080`. La cuenta de administrador es un arranque inicial y no un interruptor de restablecimiento. Una vez que existe, cambiar `auth.admin.password` y actualizar no cambia nada, así que una contraseña fijada en la interfaz sobrevive al siguiente despliegue.

Ahora añada un dispositivo, descubra sus tags e intente escribir en uno. Cada tag empieza en solo lectura y se arma uno por uno, y `safety.allowWrites` sigue desactivado hasta que usted decide que este pod puede mover maquinaria. Su primer día con HotLoop termina con cada máquina haciendo solo lo que usted pidió.

## Salud de la caja y el montaje del host

El servidor OPC UA del chart también sirve la salud de esta caja (CPU, memoria, disco y jitter de tiempo real cuando un agente escribe el archivo) para el panel de EmberNET, y crea un acceso para el panel que puede leer tags y valores y nada más, con su contraseña guardada en el Secret `<release>-opcua-dashboard` entre actualizaciones. Los montajes vienen activados: el chart monta la raíz del host en `/host` y su `/proc` en `/host/proc`, ambos de solo lectura, y no añade privilegios. Un clúster que aplica el perfil restringido de Pod Security rechaza un hostPath, así que allí se pone `opcuaServer.dashboard.boxHealth.enabled: false` para no tener dispositivo ni montajes, o `opcuaServer.dashboard.boxHealth.hostMount: false` para conservar el dispositivo con el disco y la CPU marcados como no válidos y diciendo qué montar. El drop-in de Quadlet es `deploy/quadlet/opcua-dashboard.conf`.

## Ajuste estos valores antes de que una planta real dependa del Gateway

Póngalos en un archivo de valores e instale con `-f`. Todo lo que pase con `--set` desaparece en la siguiente actualización, así que un ajuste que necesite de nuevo va en un archivo de valores.

| Valor | Predeterminado | Por qué tocarlo |
|---|---|---|
| `plant.name`, `plant.siteId` | `HotLoop`, vacío | Cómo se llama la planta en las pantallas, en las páginas y para otros sitios. |
| `global.timezone` | `America/New_York` | Los horarios, los informes y los cambios de turno se rigen por ella. Tiene que ser un nombre de zona real (`America/Chicago`, no `CST`), porque una zona horaria que no carga detiene el arranque en lugar de funcionar en silencio en UTC. |
| `publicUrl` | vacío | La dirección con la que un teléfono en el Wi-Fi de la planta llega a HotLoop. Sin ella, las notificaciones no tienen enlace de vuelta y ntfy no recibe botón de confirmar. |
| `safety.allowWrites` | `false` | El interruptor general. Desactivado, nada escribe en una máquina, desde ningún sitio. Actívelo cuando se haya revisado el despliegue. |
| `safety.allowMcpWrites` | `true` | Deja que los agentes escriban por la misma puerta, activado desde la 4.19.4. Sigue al interruptor general: con `safety.allowWrites` desactivado, nada escribe, tampoco los agentes. Póngalo en `false` y los agentes siguen pudiendo leer toda la planta y nunca escriben. Los charts siempre fijan un token MCP, así que `/mcp` nunca está abierto. |
| `database.postgresql.persistence.size` | `20Gi` | Aquí vive su historial. Dimensiónelo según su número de tags y `historian.retentionDays` (90). |
| `logbook.retentionDays` | `90` | Días de cambios de estado de entidades que conserva el [libro de registro](/es/iot/logbook/). `0` lo conserva todo hasta que se llena el volumen, y el Gateway se lo advierte al arrancar. |
| `secretKey.existingSecret` | vacío | Un Secret que usted gestiona con la clave de las contraseñas de dispositivo. Déjelo vacío y el chart crea uno. Póngalo si renderiza el chart con `helm template`. |
| `database.type` | `timescaledb` | Sobre qué base de datos funciona la aplicación: `timescaledb`, `postgresql` o `sqlite`. Un ajuste, no otra imagen. |
| `plant.latitude`, `plant.longitude` | vacío | Dónde está la planta, en grados decimales, para que [el sol](/es/iot/sun/) se calcule en la caja. Las dos o ninguna. |
| `edgePublish.queueMaxBytes` | `67108864` | El límite de la cola de cortes cuando publica hacia arriba por Sparkplug, 64 MiB. Pasado ese punto se descartan las lecturas más antiguas y se cuentan. `0` es sin límite, y un corte lo bastante largo llena entonces el volumen. |
| `database.postgresql.enabled` | `true` | Póngalo en `false` y rellene `database.external` para usar su propio PostgreSQL. Con la extensión TimescaleDB obtiene una hypertable, sin ella particionado nativo. |
| `opcuaClient.persistence.enabled` | `false` | Actívelo antes de añadir un dispositivo OPC UA seguro. Sin él, los certificados del cliente no tienen dónde sobrevivir a un reinicio, y el dispositivo se niega a conectar en lugar de obligarle a volver a aprobar la confianza en ambos extremos tras cada redespliegue. |
| `ingress` | activado, cualquier host | El Ingress responde a cualquier host que sirva su clase de ingress. Fije `ingress.hosts[0].host` para limitarlo a un nombre, o `ingress.enabled: false` para no tener ninguno. |

Cada tag empieza en solo lectura, y eso protege sus máquinas. Incluso con `safety.allowWrites` activado, un tag sigue en solo lectura hasta que usted lo arma por separado, y cada valor se comprueba contra el rango del tag y se rechaza, nunca se recorta. [La puerta de escritura](/es/gateway/write-gate/) recoge cada comprobación, en orden.

## Instale en un equipo con Podman Quadlet

Use Quadlet para un equipo que no está en un clúster. Convierte los contenedores en servicios systemd de verdad que arrancan con el equipo sin nadie conectado, se reinician si caen y escriben en el journal. Necesita **Podman 5.0 o superior**. Debian Bookworm trae Podman 4.3, que no tiene Quadlet, así que un equipo de bajo coste debe pasar a Trixie o posterior. Ponga el volumen de la base de datos en un SSD USB y no en la tarjeta SD.

Las unidades están en el directorio `gateway/` del repositorio de HotLoop, bajo `deploy/quadlet/`. [Podman Quadlet](/es/install/quadlet/) explica cada archivo.

```bash
sudo cp hotloop.network hotloop.container hotloop-db.container \
  hotloop-db.volume hotloop-data.volume /etc/containers/systemd/

openssl rand -hex 24 | sudo podman secret create hotloop-db-password -
sudo podman run --rm ghcr.io/hotloop-io/hotloop:stable gen-secret-key \
  | sudo podman secret create hotloop-secret-key -
printf '%s' 'a long admin password' \
  | sudo podman run --rm -i ghcr.io/hotloop-io/hotloop:stable hash-password \
  | sudo podman secret create hotloop-admin-password-hash -

sudo systemctl daemon-reload
sudo systemctl start hotloop.service
sudo systemctl status hotloop.service hotloop-db.service
curl -s localhost:8080/api/status
```

Luego abra `http://<this box>:8080` e inicie sesión como `admin`. Los tres secretos son la contraseña de la base de datos, la clave de contraseñas de dispositivos (haga copia fuera de este equipo, por la misma razón de antes) y el hash bcrypt de la contraseña del administrador, que hace las veces de la contraseña misma. La unidad conserva 90 días de historial y sigue a `:stable`.

Para PostgreSQL simple en lugar de TimescaleDB, añada `Environment=HOTLOOP_HISTORIAN_TIMESCALE=false` a `hotloop.container`. Para un archivo SQLite, use los archivos de `gateway/sqlite/` y nada del directorio superior, porque comparten nombres de unidad: `hotloop.container` y `hotloop-data.volume`, y dos secretos, `hotloop-secret-key` y `hotloop-admin-password-hash`.

Active el temporizador de Podman una vez por caja y el Gateway se actualiza solo:

```bash
sudo systemctl enable --now podman-auto-update.timer
```

El contenedor de la base de datos no sigue a `:stable`, así que usted decide cuándo se hace una actualización de la base, y una actualización que no puede iniciar se revierte. [Actualizaciones seguras](/es/install/auto-update/) explica qué hace una actualización, qué no puede deshacer una reversión y cómo retener las actualizaciones hasta que usted diga. Estas son las unidades que se ejecutaron de verdad: sin privilegios bajo systemd, incluida una actualización que migra, no puede iniciar y se revierte. Desde entonces se ha ejecutado en bare metal (2026-11-17).

## Añada su primer dispositivo y vea llegar los tags

Añada un dispositivo, descubra sus tags y vea cómo van llegando. [Protocolos](/es/iot/protocols/) dice hasta dónde se ha probado cada driver, incluidos los dos que se ejecutaron en hardware real el 2026-11-17, S7comm y EtherNet/IP. Si lo ejecuta bajo EmberCORE, EmberCORE lo encuentra solo y lo expone por la dirección interna del clúster, sin ingress.

## Use el Gateway gratis con la HotLoop Source License

HotLoop Gateway está bajo el HotLoop Source License Agreement 1.0. Bajo el HotLoop Source License Agreement 1.0, es de uso gratuito y de código disponible. Cada versión pasa a AGPL-3.0 o posterior cuatro años después de su publicación. El uso doméstico es gratuito, y también el de escuelas, organizaciones sin ánimo de lucro y organismos públicos para su propia actividad. Consulte [la página de licencia](/es/license/) y [Usar HotLoop en una empresa](/es/business/).
