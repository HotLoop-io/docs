---
title: "Instalar HotLoop Gateway {{hotloop}} con Helm"
description: "Instale HotLoop Gateway desde el chart de Helm en k3s o cualquier Kubernetes, inicie sesión y ajuste lo importante antes de que lo vea una planta."
sidebar:
  label: "Instalación"
---

HotLoop Gateway {{hotloop}} se entrega como una imagen de contenedor para amd64 y arm64, de unos 69 MB en amd64 y 65 MB en arm64, y un chart de Helm. Ambos se descargan sin iniciar sesión. Conserva los nombres con los que salió hasta la 4.17.0, imagen `ghcr.io/hotloop-io/hotloop` y chart `hotloop`, así que nadie que lo ejecute tiene que cambiar nada. ¿Ya tiene una versión anterior en marcha? No instale encima. [Actualización](/es/gateway/upgrading/) explica el camino desde la 4.17.0, que es un simple `helm upgrade`, y los caminos desde la 4.16.0 y la 4.3.1, que van por etapas.

Hay dos formas de ejecutarlo de verdad: el chart de Helm en cualquier Kubernetes, k3s incluido, y Podman Quadlet en una caja que no está en un clúster, más abajo. No hay camino con Docker ni Compose, y un simple `podman run` desde una shell que muere con la sesión no es una instalación.

## Helm

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install hotloop hotloop/hotloop --version {{hotloop}} \
  --namespace hotloop --create-namespace
```

Eso despliega el Gateway, más TimescaleDB 2.30.1 a su lado en un volumen de 20 Gi, con 90 días de historial. La base de datos es un ajuste, `database.type`: `timescaledb` es el predeterminado, `postgresql` ejecuta PostgreSQL 17 normal, y `sqlite` ejecuta el Gateway sobre un archivo sin ningún pod de base de datos, con una réplica y almacenamiento local, nunca NFS. Cambiar de una a otra más adelante es una copia de seguridad y una restauración, porque la nueva base de datos empieza vacía. Una caja que ya tiene datos de PostgreSQL 16 pasa a 17 en su próxima actualización sin que usted haga nada, así que [lea cómo transcurre](/es/gateway/upgrading/#actualizar-desde-41810) antes de tocar una planta en marcha. El chart genera la contraseña de la base de datos, el token MCP y una contraseña de administrador en el Secret de la versión, y los reutiliza en cada actualización, de modo que un `helm upgrade` nunca cambia una contraseña sin avisar ni le cierra la sesión en su propia planta.

## Haga copia de la clave antes de necesitarla

El chart también genera un segundo Secret, `<release>-secret-key` (`hotloop-secret-key` con el comando de arriba). Guarda la clave que cifra cada contraseña que HotLoop conserva de un dispositivo: la `password` de un dispositivo OPC UA, MQTT, HTTP, MTConnect o UniFi, los valores de cabecera HTTP y MTConnect como las claves de API, la contraseña de cada otro broker MQTT que escucha el descubrimiento, y la contraseña de cada destino del historian. La clave nunca está en la base de datos ni en una copia de seguridad, así que un volcado que sale por la puerta en un portátil contiene texto cifrado, no las llaves de la planta.

El chart conserva ese Secret entre actualizaciones, y también tras un `helm uninstall`, porque una base de datos que queda en su volumen es inútil para sus credenciales sin él. Eso significa también que **la clave forma parte de sus datos.** Arranque el Gateway sin ella y todo dispositivo con una contraseña sellada se queda caído, reintentando, con un error que nombra la clave que necesita. Una copia de seguridad solo se restaura donde esa clave está montada, y `--restore-from` la rechaza por su nombre en cualquier otro sitio.

Así que haga copia del Secret como hace con el resto de los secretos del clúster, y guárdela en un lugar distinto de donde guarda sus copias de seguridad. Una clave junto a las copias que protege no protege nada.

**¿Renderiza el chart en lugar de instalarlo? Traiga su propia clave.** La clave la genera un `lookup` que solo un `helm install` o `helm upgrade` reales pueden hacer. Todo lo que ejecuta `helm template` y aplica el resultado obtiene una clave nueva en cada renderizado, y la siguiente sincronización deja fuera todas las contraseñas selladas. Cree una clave con `hotloop gen-secret-key`, póngala en un Secret que usted gestione bajo la clave `secret.key`, y nombre ese Secret en `secretKey.existingSecret`. Helm, Fleet y la App Store de EmberNet instalan de verdad y no necesitan esto.

Una credencial escrita en una URL (`mqtt://user:pass@host`) o en texto libre queda en claro. Póngala en `password`. [Credenciales de dispositivo](/es/iot/protocols/#credenciales-de-dispositivo) tiene la lista completa de lo que se cifra.

## Iniciar sesión

El usuario es `admin`. Las notas de instalación imprimen el comando que lee la contraseña:

```bash
kubectl -n hotloop get secret hotloop \
  -o jsonpath='{.data.admin-password}' | base64 -d
kubectl -n hotloop port-forward svc/hotloop 8080:8080
```

Abra `http://localhost:8080`. Esa cuenta de administrador es un arranque, no un interruptor de restablecimiento. Una vez que existe, cambiar `auth.admin.password` y actualizar no hace nada, de modo que una contraseña que alguien puso en la interfaz nunca la pisa el siguiente despliegue.

Ahora añada un dispositivo, descubra sus tags e intente escribir en uno. No puede. Cada tag empieza de solo lectura y se arma de uno en uno, y `safety.allowWrites` sigue desactivado hasta que usted decida que este pod puede mover maquinaria. Nadie debería terminar su primer día con HotLoop con una prensa haciendo algo que no pidió.

## Salud de la caja y el montaje del host

El servidor OPC UA del chart también sirve la salud de esta caja (CPU, memoria, disco y jitter de tiempo real cuando un agente escribe el archivo) para el panel de EmberNet, y crea un acceso para el panel que puede leer tags y valores y nada más, con su contraseña guardada en el Secret `<release>-opcua-dashboard` entre actualizaciones. Los montajes vienen activados: el chart monta la raíz del host en `/host` y su `/proc` en `/host/proc`, ambos de solo lectura, y no añade privilegios. Un clúster que aplica el perfil restringido de Pod Security rechaza un hostPath, así que allí se pone `opcuaServer.dashboard.boxHealth.enabled: false` para no tener dispositivo ni montajes, o `opcuaServer.dashboard.boxHealth.hostMount: false` para conservar el dispositivo con el disco y la CPU marcados como no válidos y diciendo qué montar. El drop-in de Quadlet es `deploy/quadlet/opcua-dashboard.conf`.

## Qué ajustar antes de que una planta real lo vea

Ponga esto en un archivo de valores e instale con `-f`. No confíe en `--set` para nada que vaya a necesitar en la siguiente actualización, porque usted no lo recordará y la actualización tampoco.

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

Las escrituras vienen desactivadas, y ese es el objetivo. Incluso con `safety.allowWrites` activado, un tag es de solo lectura hasta que lo arma por separado, y cada valor se comprueba contra el rango del tag, se rechaza y nunca se recorta. [La puerta de escritura](/es/gateway/write-gate/) tiene cada comprobación, en orden.

## Podman Quadlet

Para una caja que no está en un clúster. Quadlet convierte los contenedores en servicios de systemd de verdad: arrancan con el sistema sin que nadie haya iniciado sesión, se reinician cuando mueren y escriben en el diario. Necesita **Podman 5.0 o más reciente**. Debian Bookworm trae la 4.3, que no tiene Quadlet en absoluto, así que una placa necesita Debian Trixie o posterior. Ponga el volumen de la base de datos en un SSD USB y no en la tarjeta SD.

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

Luego abra `http://<this box>:8080` e inicie sesión como `admin`. Los tres secretos son la contraseña de la base de datos, la clave de las contraseñas de dispositivo (guárdela en un sitio que no sea esta caja, por la misma razón de antes) y el hash bcrypt de la contraseña del administrador, nunca la contraseña en sí. La unidad conserva 90 días de historial y sigue `:stable`.

PostgreSQL normal en lugar de TimescaleDB es la misma unidad con `Environment=HOTLOOP_HISTORIAN_TIMESCALE=false` añadido a `hotloop.container`. Un archivo SQLite son los archivos de `gateway/sqlite/` y nada del directorio superior, porque comparten nombres de unidad: `hotloop.container` y `hotloop-data.volume`, y dos secretos, `hotloop-secret-key` y `hotloop-admin-password-hash`.

Active el temporizador de Podman una vez por caja y el Gateway se actualiza solo:

```bash
sudo systemctl enable --now podman-auto-update.timer
```

El contenedor de la base de datos no sigue `:stable`, así que una actualización de la base de datos siempre es un paso que usted da, y una actualización que no puede arrancar se revierte. [Actualizaciones seguras](/es/install/auto-update/) explica qué hace una actualización, qué no puede deshacer una reversión y cómo retener las actualizaciones hasta que usted lo diga. Estas son las unidades que se ejecutaron de verdad: sin root bajo systemd, incluida una actualización que migra, luego no puede arrancar y se revierte. Desde entonces también se ha ejecutado en hardware real (2026-11-17).

## Después

Añada un dispositivo, descubra sus tags y vea cómo van llegando. [Protocolos](/es/iot/protocols/) dice hasta dónde se ha probado cada driver, incluidos los dos que se ejecutaron en hardware real el 2026-11-17, S7comm y EtherNet/IP. Si lo ejecuta bajo EmberCORE, EmberCORE lo encuentra solo y lo expone por la dirección interna del clúster, sin ingress.

## Licencia

HotLoop Gateway está bajo el HotLoop Source License Agreement 1.0. Bajo el HotLoop Source License Agreement 1.0, es de uso gratuito y de código disponible. Cada versión pasa a AGPL-3.0 o posterior cuatro años después de su publicación. El uso doméstico es gratuito, y también el de escuelas, organizaciones sin ánimo de lucro y organismos públicos para su propia actividad. Consulte [la página de licencia](/es/license/) y [Usar HotLoop en una empresa](/es/business/).
