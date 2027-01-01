---
title: "Despliegue de Flow"
description: "Flow en Kubernetes con Helm, en una máquina con Podman y Quadlet, o con un simple podman run, más copias de seguridad y el secreto que nunca debe perder."
---

Tres vías de entrada, todas con la misma imagen, `ghcr.io/hotloop-io/hotloop-flow`, compilada para amd64 y arm64:

| Usted tiene | Use |
|---|---|
| Un clúster de Kubernetes, incluido k3s en una placa | [Helm](#kubernetes) |
| Una máquina Linux con systemd | [Podman con Quadlet](#podman-con-quadlet) |
| Diez minutos y curiosidad | [`podman run`](#podman-run) |

No hay archivo Docker Compose, ni lo habrá. Quadlet entrega el contenedor a systemd. Systemd ya sabe reiniciar cosas, ordenarlas después de la red y conservar sus registros. Un segundo supervisor encima es solo una cosa más que puede estar caída justo cuando la necesita.

## Qué necesita toda instalación

Sea cual sea la vía que elija, Flow no arranca sin tres cosas:

- **Una cuenta de administrador.** Un nombre de usuario y un **hash bcrypt** de su contraseña, nunca la contraseña en sí, y `hotloop-flow hash-password -password '...'` lo genera. La imagen puede ejecutarlo por usted. Cualquier cosa que no sea un hash bcrypt es un error de arranque, así que una contraseña en texto plano nunca acaba por accidente en un archivo de configuración.
- **Un secreto de credenciales.** Cifra cada contraseña de broker y cada acceso a bases de datos que guardan sus flujos. **Si lo pierde, esas credenciales desaparecen**, y parece un arranque perfectamente limpio hasta que MQTT deja de autenticarse. Genérelo una vez, guárdelo en un lugar que sobreviva a la máquina y no permita que nada lo regenere.
- **Un lugar donde viva `/data`.** Ahí van los flujos, las credenciales y tres generaciones de copias de seguridad. Un contenedor sin volumen funciona hasta que se reinicia.

El contexto (de flujo, global y de nodo) se guarda en un archivo SQLite, `state.db`, en ese mismo volumen. Sobrevive a un reinicio con cualquier forma de despliegue. Igual que las colas de los cables duraderos. Un contenedor sin volumen conserva el contexto solo hasta que se sustituye el contenedor. Qué se escribe, con qué frecuencia y cuánto cuesta a una tarjeta flash está en [Estado duradero, medido](/es/flow/durable-state/).

---

## Kubernetes

```bash
helm repo add hotloop-flow https://hotloop.io/hotloop-flow/
helm install line3-flows hotloop-flow/hotloop-flow
```

Esa es toda la instalación, en cualquier clúster. El chart genera la contraseña de administrador y el secreto de credenciales en la primera instalación. Guarda ambos en un Secret con el nombre de la versión. Lea la contraseña con:

```bash
kubectl get secret line3-flows-auth -o jsonpath='{.data.admin-password}' | base64 -d
```

**En una actualización lee ambos de ese Secret en lugar de crear otros nuevos.** Así cada credencial del PVC sigue siendo legible tras una actualización.

Para elegir las suyas en su lugar:

```bash
helm install line3-flows hotloop-flow/hotloop-flow \
  --set auth.passwordHash="$(podman run --rm ghcr.io/hotloop-io/hotloop-flow:2.23.2 hash-password -password 'something-long')" \
  --set hotloopFlow.credentialSecret="$(openssl rand -hex 32)"
```

`auth.password` toma una contraseña en texto plano y la convierte en hash al instalar, si lo prefiere. `auth.passwordHash` prevalece cuando se definen ambas.

### Una instancia, un pod

Varias instancias significan varias **versiones**, no varias réplicas, y el chart fija `replicaCount: 1`, lo que mantiene una única fuente de verdad para la instancia. Flow guarda el estado de los flujos y las conexiones abiertas con brokers y PLC. Dos pods detrás de un mismo Service se suscribirían los dos y escribirían los dos, y su historian recibiría todo por duplicado. ¿Necesita más? Instale una segunda versión con sus propios flujos.

### Recursos

Preajustes, no números en bruto. `resources.preset` es `small` (el valor por defecto), `medium`, `large` o `custom`:

| Preajuste | Solicitudes | Límites |
|---|---|---|
| `small` | 10m CPU, 64Mi | 500m CPU, 256Mi |
| `medium` | 50m CPU, 128Mi | 1 CPU, 512Mi |
| `large` | 200m CPU, 512Mi | 2 CPU, 2Gi |

En reposo, el proceso ocupa unos 16.6 MiB residentes (método y comando en [docs/bench/](/es/flow/benchmarks/#memoria)). Por eso `small` se planifica en un nodo de borde con 64Mi de sobra.

Flow lee el límite de memoria del contenedor al arrancar y pide al entorno de ejecución de Go que mantenga el heap por debajo del 85% de él. El recolector trabaja más a medida que el heap se acerca al límite, en lugar de dejar que el heap se duplique y que lo maten. El registro lo indica al arrancar (`memory limit for the collector`). Si define `GOMEMLIMIT` usted mismo, ese valor manda. El límite tiene que dejar sitio a lo que está vivo. Un archivo de flujos de unos 13,000 nodos ocupa aproximadamente 800 MiB, así que dimensione una planta de ese tamaño en 3Gi o más con `custom`.

### Modos de red

Por esto Flow se gana un sitio en una planta industrial. Un motor de flujos que solo ve lo que el clúster le enruta no puede inventariar un segmento de OT.

| `network.mode` | Qué obtiene | Instancias por nodo |
|---|---|---|
| `cluster` | ClusterIP. Lo que enrute el clúster. El valor por defecto, y la respuesta correcta salvo que necesite L2. | ilimitadas |
| `host` | Las interfaces, la tabla ARP y el dominio de difusión del nodo. | una, el puerto es el del nodo |
| `macvlan` | Su **propia MAC e IP** en la VLAN de destino, justo en el segmento con los PLC. Requiere Multus. | ilimitadas |

`macvlan` es la opción para varias instancias en un mismo nodo **y** en el segmento OT. No hay choques de puertos, porque cada instancia tiene su propia dirección. Defina `network.macvlan.master` con la interfaz del nodo en esa VLAN y complete `network.macvlan.ipam`.

### Lo que puede hacer el pod

Distroless sin privilegios como uid 65532, sistema de archivos raíz de solo lectura, sin escalada de privilegios, seccomp `RuntimeDefault` y todas las capacidades eliminadas. El descubrimiento está incluido. `scan` solo hace conexiones TCP, que no necesitan ninguna capacidad, y completa el handshake en lugar de dejar conexiones a medio abrir en un PLC.

Un valor añade una capacidad, y solo cuando usted lo define: `bindToInterface.netRaw`. Un nodo puede vincular sus conexiones a una interfaz de red (`SO_BINDTODEVICE`), para una caja cuyo puerto transporta una VLAN por máquina, con la misma subred en todas. En Linux 5.7 y posteriores no hace falta ninguna capacidad y el valor se queda en `false`. En un kernel anterior hace falta `CAP_NET_RAW`. Póngalo en `true` y el pod añade esa única capacidad, con todas las demás eliminadas. El pod también tiene que ver las interfaces del host, lo que es `network.mode: host`. Cómo elige una pestaña su interfaz está en node-red-types.md.

### Plantas con una VLAN por máquina

Una caja, un puerto, una VLAN por secadora, todas con la misma `192.168.1.0/24` y las mismas direcciones de dispositivo. Ejecute un solo Flow con `network.mode: host` y dé a la pestaña de cada secadora la variable de entorno `FLOW_NETWORK_INTERFACE` (`enp2s0.14`, `enp2s0.15` y las demás). Cada cliente de esa pestaña llega entonces solo a su propia VLAN. Con Podman y Quadlet, `Network=host`, y `AddCapability=NET_RAW` solo en un kernel anterior a la 5.7. Los detalles, el orden en que un nodo elige su interfaz y lo que se comprobó están en node-red-types.md.

### Inicio de sesión desde el panel de EmberCORE

Cuando el panel despliega Flow desde la App Store, entrega al chart su clave pública (`embernetSignin.publicKey`). A partir de ahí, el panel es la vía de entrada. Pone un token firmado por él en `X-Embernet-Assertion` en cada petición que hace pasar por su proxy, incluido el websocket del editor. Flow comprueba cuatro cosas con esa clave: la firma (ES256), el emisor (`embernet-dashboard`), que se emitió para esta aplicación en este tenant y su caducidad. La audiencia es `<tenant>/<release>`, así que un token de otra aplicación no abre nada aquí. La caducidad es de un minuto aproximadamente, así que no hay nada que revocar y un rol cambiado en el panel se aplica en la siguiente petición.

El permiso viene del mapa de roles del tenant en el panel. `*` es acceso completo. `read` es de solo lectura: cubre los flujos, la paleta, los ajustes y el estado, sin poder cambiar ninguno, sin registro de despliegues y sin inject. Un rol que no sea ninguno de los dos, o ninguno, no tiene acceso. Quien entra de este modo aparece en el registro de despliegues y en la auditoría como `dashboard:<email>`.

Desactivado salvo que se defina la clave. Sin clave, Flow ignora la cabecera y se comporta como siempre. Con clave, un token incorrecto se rechaza de plano y nada más en la petición lo rescata. El inicio de sesión de administrador y los tokens bearer siguen funcionando a su lado, como acceso de emergencia para el personal y la automatización. El editor muestra «Ábralo desde el panel de EmberCORE» en lugar de su propio formulario de acceso (`embernetSignin.hideLoginForm`).

En un pod que ejecute usted mismo, monte el PEM y defina `HOTLOOP_FLOW_ASSERTION_PUBLIC_KEY_FILE` y `HOTLOOP_FLOW_ASSERTION_AUDIENCE`. Flow se niega a arrancar con una clave que no puede leer o sin audiencia.

### Los valores que realmente tocará

| Valor | Por defecto | Para qué sirve |
|---|---|---|
| `image.tag` | la versión de la aplicación del chart | Fíjela. La etiqueta explícita es el mecanismo de actualización. |
| `persistence.size`, `persistence.storageClass` | `2Gi`, el valor por defecto del clúster | Dónde vive `/data`. |
| `store.context.persist`, `store.context.flushInterval` | activado, `30s` | El contexto entre reinicios, y cuánto espera un valor cambiado antes de escribirse. Un kill -9 pierde esa cantidad. |
| `store.durable.maxBytes`, `store.durable.ackFlush` | 256 MiB, `100ms` | La cuota de disco de los cables duraderos, y cuánto espera un mensaje entregado antes de marcarse como terminado. |
| `store.synchronous` | `normal` | `full` hace fsync de cada commit. Más seguro frente a un corte de corriente, más duro para la tarjeta. |
| `trace.enabled`, `trace.perSecond` | activado, `1000` | El seguimiento de mensajes, lo que hay detrás de pulsar un mensaje de depuración para ver adónde fue. `perSecond` limita los seguimientos nuevos por segundo para que una línea rápida no pague por ello; `0` sigue todos los mensajes. |
| `trace.traces`, `trace.maxHops`, `trace.maxMessageBytes`, `trace.maxBytes` | `256`, `512`, `16384`, `16777216` | Cuánto seguimiento conserva, en memoria, y nunca más. Un reinicio empieza la lista de nuevo. |
| `trace.otlp.endpoint` | vacío | La dirección OTLP/HTTP de un colector OpenTelemetry, como `http://collector:4318`. Vacío significa sin exportación. `trace.otlp.serviceName` y `trace.otlp.interval` van con ella. |
| `trace.otlp.headersSecret.name`, `.key` | vacío, `headers` | Un Secret con las cabeceras del colector como pares `Name=value` separados por comas, para la clave de API de un colector alojado. Llega al pod como variable de entorno y nunca toca el ConfigMap. |
| `history.retain` | `100` | Cuántos registros de despliegue se conservan en `/data/deployments`. `0` conserva todos, lo cual es una decisión sobre el disco, ya que cada registro es una copia del archivo de flujos. |
| `history.git.url` | vacío | Replica cada despliegue en un repositorio git como un commit de quien desplegó. Vacío es desactivado. `history.git.branch`, `.path`, `.emailDomain` y `.username` van con él, y si se dejan vacíos toman los valores por defecto del propio binario. |
| `history.git.passwordSecret.name`, `.key` | vacío, `password` | Un Secret con el token de acceso a ese repositorio. Llega al pod como `HOTLOOP_FLOW_GIT_PASSWORD` y nunca toca el ConfigMap. |
| `stations.dashboardUrl`, `stations.tenant`, `stations.dashboardTokenSecret.name`, `.key`, `stations.deployTokenSecret.name`, `.key` | vacío, vacío, vacío, `token`, vacío, `token` | Envía un archivo de flujos a cada instalación de Flow que el tenant ejecuta en EmberNET, con una comprobación después de cada una ([Envío a las estaciones de un tenant](/es/flow/stations/)). Se definen los cuatro valores del panel, el tenant y los dos nombres de Secret, o ninguno; un render con algunos de ellos se rechaza. Cada Secret contiene un token y se monta como archivo, nunca se pone en el ConfigMap. El token de despliegue es el que aceptan las estaciones y necesita `flows.read`, `flows.write` y `status.read`. |
| `failover.urlSecret.name`, `.key`, `failover.name`, `failover.ttl`, `failover.renewEvery`, `failover.writeMargin` | vacío, `url`, `flow`, `15s`, un tercio del ttl, `5s` | Un par de failover: dos instalaciones comparten una concesión en un PostgreSQL, una escribe en los equipos y la otra retiene sus escrituras hasta que toma el relevo ([Reserva en caliente con concesión](/es/flow/failover/)). Desactivado hasta que se nombra el Secret. La clave del Secret contiene la URL de PostgreSQL y se monta como archivo, nunca se pone en el ConfigMap. |
| `audit.maxBytes`, `audit.keep` | 16 MiB, `4` | Cuándo rota `/data/audit.log` y cuántos archivos rotados se quedan junto a él. |
| `tests.gate`, `tests.timeout` | activada, `2m` | `true` rechaza un despliegue cuyos flujos fallan `/data/flows.test.yaml`. Sin suite no hay nada que falle y el despliegue sigue. `false` despliega sin comprobar. |
| `discovery.enabled`, `discovery.allowedCIDRs` | activado, los rangos privados | Los nodos de escaneo, limitados por la lista. Indique sus propias redes para sustituirla. Activado con una lista vacía se niega a arrancar. |
| `exec.enabled`, `exec.allowedCommands` | desactivado, una lista corta de herramientas de campo en el chart | El nodo exec se entrega desactivado. Actívelo e indique los comandos que un flujo puede ejecutar. Activado con una lista vacía, se niega a arrancar. |
| `files.allowedPaths` | vacío | Árboles adicionales a los que pueden llegar los nodos de archivos más allá de `/data`. |
| `secrets.mounts` | vacío | Secrets que montar en solo lectura, cada uno `{secretName, mountPath}`, para los archivos de un tls-config y `ew_credentialFiles`. Cada ruta se une al ámbito de secretos y nunca al de los nodos de archivos. |
| `plugins.enabled` | activado | [Plugins](/es/flow/plugins/). Activado, con `plugins.trustedKeys` vacío, se rechaza todo plugin. |
| `plugins.trustedKeys`, `plugins.grants` | vacío | Las claves de editor en las que creer, y lo que puede usar cada plugin por nombre (`clock`, `random`, `context.flow`, `context.global`). Un flujo que use un plugin que pida más hace fallar el despliegue. |
| `plugins.maxMemoryMiB`, `plugins.maxTimeout` | `64`, `5s` | La mayor memoria y el mayor tiempo que se puede dar a un nodo de plugin. |
| `plugins.volume`, `plugins.mountPath`, `plugins.dir` | vacío, `/etc/hotloop-flow/plugins`, vacío | Cómo llegan los archivos de plugins. Sin volumen: cópielos en `plugins/` en el volumen de datos. Un volumen es cualquier origen de volumen de Kubernetes (un claim existente, un ConfigMap, un Secret), montado en solo lectura en `mountPath`, y `dir` lo sigue. |
| `metrics.serviceMonitor.enabled` | desactivado | Scraping con Prometheus Operator. |
| `ingress.enabled` | desactivado | Si lo quiere accesible desde fuera del clúster. |

Cada valor `trace.*`, `store.*`, `history.*`, `audit.*` y `tests.*` tiene que llegar al campo del mismo nombre en `config.yaml`. Un renderizado por defecto también tiene que coincidir con los valores por defecto del propio binario, así que un ajuste en `values.yaml` siempre hace en el proceso lo que dice.

El Service escucha en 8080 y reenvía al 1880 del binario. Todo lo demás está documentado junto al valor en `charts/hotloop-flow/values.yaml`.

---

## Podman con Quadlet

Para una sola caja que no ejecuta Kubernetes: un PC industrial, una pasarela, una VM junto al historian. Quadlet convierte un archivo de unidad corto en un servicio de systemd que ejecuta el contenedor. Flow arranca entonces con el sistema, se reinicia si se cae y registra en el journal como todo lo demás de la caja.

Necesita un Podman que incluya Quadlet (existe `/usr/libexec/podman/quadlet`). Los pasos de abajo se ejecutaron tal como están escritos, como root, en Podman 4.9.3 con la imagen 2.0.5. Flow arrancó, aceptó un inicio de sesión, aceptó un despliegue y volvió tras `systemctl restart` con los flujos y las credenciales cifradas intactos.

**1. Mantenga los dos secretos fuera del archivo de unidad.** Los secretos de Podman viven fuera de él, así que la unidad puede copiarse, subirse a un repositorio y revisarse sin llevar nada que importe.

```bash
printf '%s' "$(podman run --rm ghcr.io/hotloop-io/hotloop-flow:2.23.2 \
  hash-password -password 'something-long')" | podman secret create hotloop-flow-admin-hash -
printf '%s' "$(openssl rand -hex 32)" | podman secret create hotloop-flow-credential-secret -
```

`printf '%s' "$(...)"` elimina el salto de línea final. Sin él, el salto de línea pasa a formar parte del secreto, y un hash con un salto de línea al final no coincide con nada.

**2. La unidad.** `/etc/containers/systemd/hotloop-flow.container`:

```ini
[Unit]
Description=HotLoop Flow
Wants=network-online.target
After=network-online.target

[Container]
ContainerName=hotloop-flow
Image=ghcr.io/hotloop-io/hotloop-flow:2.23.2
PublishPort=1880:1880
Volume=hotloop-flow-data:/data
Environment=HOTLOOP_FLOW_ADMIN_USER=admin
Environment=HOTLOOP_FLOW_LOG_FORMAT=json
Secret=hotloop-flow-admin-hash,type=env,target=HOTLOOP_FLOW_ADMIN_PASSWORD_HASH
Secret=hotloop-flow-credential-secret,type=env,target=HOTLOOP_FLOW_CREDENTIAL_SECRET
ReadOnly=true
NoNewPrivileges=true
DropCapability=ALL

[Service]
Restart=always
TimeoutStopSec=30

[Install]
WantedBy=multi-user.target
```

**3. Arránquela.**

```bash
systemctl daemon-reload
systemctl start hotloop-flow.service
journalctl -u hotloop-flow -f
```

Quadlet genera el servicio en `daemon-reload`, y la sección `[Install]` es lo que lo arranca con el sistema. No hace falta ningún paso `systemctl enable`. La documentación de Podman dice que una unidad generada no se puede habilitar, y el generador aplica `[Install]` por sí mismo.

Sin root funciona igual con el archivo en `~/.config/containers/systemd/`, `systemctl --user` en lugar de `systemctl` y `WantedBy=default.target`. Ejecute también `loginctl enable-linger <user>`, o systemd detiene los servicios de ese usuario cuando cierra sesión, y Flow con ellos. Ese es el comportamiento documentado de [Podman](https://docs.podman.io/en/latest/markdown/podman-systemd.unit.5.html) y de systemd. La unidad con root de arriba es la que ejecutamos.

**Enviar a las demás estaciones del tenant** desde esta unidad requiere cuatro ajustes y dos secretos de Podman montados como archivos (consulte [Enviar a las estaciones de un tenant](/es/flow/stations/)). Cree los secretos con `podman secret create` y añada a `[Container]`:

```ini
Environment=HOTLOOP_FLOW_STATIONS_DASHBOARD_URL=https://dashboard.example
Environment=HOTLOOP_FLOW_STATIONS_TENANT=acme
Environment=HOTLOOP_FLOW_STATIONS_DASHBOARD_TOKEN_FILE=/run/secrets/stations-dashboard-token
Environment=HOTLOOP_FLOW_STATIONS_DEPLOY_TOKEN_FILE=/run/secrets/stations-deploy-token
Secret=hotloop-flow-dashboard-token,type=mount,target=stations-dashboard-token
Secret=hotloop-flow-station-token,type=mount,target=stations-deploy-token
```

Los cuatro ajustes o ninguno: Flow se niega a arrancar con solo algunos. Cree el token de despliegue con `hotloop-flow token` y entréguelo a cada estación como token de API con `flows.read`, `flows.write` y `status.read`.

**Un par de conmutación por fallo** son dos unidades como esta, cada una con su propio volumen y las mismas tres líneas en cada sección `[Container]` (consulte [Una espera en caliente con arrendamiento](/es/flow/failover/)). El nombre de host de la segunda unidad es propio, así que las dos nunca comparten nombre de titular:

```ini
Environment=HOTLOOP_FLOW_FAILOVER_URL_FILE=/run/secrets/flow-lease-url
Environment=HOTLOOP_FLOW_FAILOVER_NAME=line3
Secret=hotloop-flow-lease-url,type=mount,target=flow-lease-url
```

**Actualizar** es cambiar la etiqueta en `Image=`, luego `daemon-reload` y `restart`. Los flujos, las credenciales y el secreto se quedan donde estaban. Fije la etiqueta. `:latest` en una planta industrial significa que se entera de lo que cambió cuando se rompe.

**Activar funciones** requiere más líneas `Environment=`. Son `HOTLOOP_FLOW_EXEC_ENABLED` y `HOTLOOP_FLOW_EXEC_ALLOWED_COMMANDS`, `HOTLOOP_FLOW_DISCOVERY_ENABLED` y `HOTLOOP_FLOW_DISCOVERY_CIDRS`, y el resto de la tabla del [README](/es/flow/configuration/#variables-de-entorno). Para los ajustes solo de archivo (TTL de sesión, generaciones de copias, tiempos de espera), monte un archivo YAML y apunte `HOTLOOP_FLOW_CONFIG` a él.

Para el descubrimiento en un segmento de OT, `Network=host` da al contenedor las interfaces propias de la máquina. Misma contrapartida que el modo `host` en Kubernetes: una instancia por puerto.

---

## `podman run`

Para probarlo, no para ejecutar una línea de producción:

```bash
podman run --rm -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(podman run --rm ghcr.io/hotloop-io/hotloop-flow:2.23.2 hash-password -password 'something-long')" \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET="$(openssl rand -hex 32)" \
  ghcr.io/hotloop-io/hotloop-flow:2.23.2
```

Luego abra <http://localhost:1880>. Ese secreto de credenciales es nuevo cada vez que ejecuta el comando, así que una credencial guardada en una ejecución no se puede leer en la siguiente. Vale para echar un vistazo. Por eso mismo la instalación con Quadlet lo guarda en un secreto de Podman.

La imagen es distroless sin privilegios y sin shell, así que no hay nada en lo que hacer `exec` ni desde lo que pivotar.

---

## Copias de seguridad

Todo lo que vale la pena conservar está en `/data`. Eso es `flows.json`, `credentials.json`, `flows.json.bak.1` a `.bak.3`, el registro de despliegues en `deployments/` (un archivo por despliegue), la auditoría en `audit.log`, las inscripciones de doble factor en `mfa.json` y las sesiones en `sessions.json`. Los registros del log y las inscripciones están cifrados con el mismo secreto que las credenciales, y las sesiones son hashes. `git-mirror/` es solo un clon, que se reconstruye desde el repositorio si se pierde. Haga copia del directorio y del secreto de credenciales, **por separado**. El archivo de credenciales no sirve sin el secreto, y ese es el objetivo. Una copia que guarda ambos en un mismo sitio se los entrega a quien la robe.
