---
title: "Despliegue de Flow"
description: "Flow en Kubernetes con Helm, en una máquina con Podman y Quadlet, o con un simple podman run, más copias de seguridad y el secreto que nunca debe perder."
---

:::note[Incluye lo que viene]
Esta página también cubre algunas cosas más nuevas que HotLoop Flow {{flow}}, la última versión. Es posible que parte de ello no esté en lo que tiene instalado. Las [notas de versión](/es/releases/) dicen qué cambió.
:::

Tres vías de entrada, todas con la misma imagen, `ghcr.io/hotloop-io/hotloop-flow`, compilada para amd64 y arm64:

| Usted tiene | Use |
|---|---|
| Un clúster de Kubernetes, incluido k3s en una placa | [Helm](#kubernetes) |
| Una máquina Linux con systemd | [Podman con Quadlet](#podman-con-quadlet) |
| Diez minutos y curiosidad | [`podman run`](#podman-run) |

No hay un archivo de Docker Compose, y no lo habrá. Quadlet entrega el contenedor a systemd, que ya sabe reiniciar cosas, ordenarlas después de la red y conservar sus registros. Un segundo supervisor encima de eso es solo una cosa más que puede estar caída cuando la necesita.

## Qué necesita toda instalación

Sea cual sea la vía que elija, Flow no arranca sin tres cosas:

- **Una cuenta de administración.** Un nombre de usuario y un **hash bcrypt** de su contraseña, nunca la contraseña en sí. `hotloop-flow hash-password -password '...'` genera uno, y la imagen puede ejecutarlo por usted. Todo lo que no sea un hash bcrypt es un error de arranque, así que una contraseña en texto plano no puede acabar en un archivo de configuración por accidente.
- **Un secreto de credenciales.** Cifra cada contraseña de broker y cada acceso a bases de datos que guardan sus flujos. **Si lo pierde, esas credenciales desaparecen**, y parece un arranque perfectamente limpio hasta que MQTT deja de autenticarse. Genérelo una vez, guárdelo en un lugar que sobreviva a la máquina y no permita que nada lo regenere.
- **Un lugar donde viva `/data`.** Ahí van los flujos, las credenciales y tres generaciones de copias de seguridad. Un contenedor sin volumen funciona hasta que se reinicia.

El contexto (de flujo, global y de nodo) se guarda en un archivo SQLite, `state.db`, en ese mismo volumen, y sobrevive a un reinicio sea cual sea la forma de despliegue. También las colas detrás de los cables duraderos. Un contenedor sin volumen pierde el archivo con todo lo demás, así que solo conserva el contexto hasta que se sustituye el contenedor. Qué se escribe, con qué frecuencia y cuánto cuesta a una tarjeta flash está en [Estado duradero, medido](/es/flow/durable-state/).

---

## Kubernetes

```bash
helm repo add hotloop-flow https://hotloop.io/hotloop-flow/
helm install line3-flows hotloop-flow/hotloop-flow
```

Esa es toda la instalación, en cualquier clúster. El chart genera la contraseña de administración y el secreto de credenciales en la primera instalación y guarda ambos en un Secret con el nombre del release. Lea la contraseña con:

```bash
kubectl get secret line3-flows-auth -o jsonpath='{.data.admin-password}' | base64 -d
```

**En una actualización lee ambos de ese Secret en lugar de crear otros nuevos.** Esa es la línea entre una actualización y perder todas las credenciales del PVC. (La contraseña generada no funcionaba en absoluto antes de la 2.0.2: el hash que comprobaba la aplicación se hizo a partir de una contraseña aleatoria distinta de la que guardó el chart. Corregido, y una release instalada con el fallo se arregla en el sitio al actualizar, sin cambiar la contraseña ni el secreto de credenciales.)

Para elegir las suyas en su lugar:

```bash
helm install line3-flows hotloop-flow/hotloop-flow \
  --set auth.passwordHash="$(podman run --rm ghcr.io/hotloop-io/hotloop-flow:{{flow}} hash-password -password 'something-long')" \
  --set hotloopFlow.credentialSecret="$(openssl rand -hex 32)"
```

`auth.password` toma una contraseña en texto plano y la convierte en hash al instalar, si lo prefiere. `auth.passwordHash` prevalece cuando se definen ambas.

### Una instancia, un pod

Varias instancias significa varios **releases**, no varias réplicas, y el chart fija `replicaCount: 1`, que mantiene una única fuente de verdad para la instancia. Flow mantiene el estado de los flujos y conexiones abiertas con brokers y PLC, así que dos pods tras un mismo Service se suscribirían ambos y escribirían ambos, y su historiador recibiría todo dos veces sin avisar. ¿Necesita más? Instale un segundo release con sus propios flujos.

### Recursos

Preajustes, no números en bruto. `resources.preset` es `small` (el valor por defecto), `medium`, `large` o `custom`:

| Preajuste | Solicitudes | Límites |
|---|---|---|
| `small` | 10m CPU, 64Mi | 500m CPU, 256Mi |
| `medium` | 50m CPU, 128Mi | 1 CPU, 512Mi |
| `large` | 200m CPU, 512Mi | 2 CPU, 2Gi |

En reposo, el proceso ocupa unos 16,6 MiB residentes (método y comando en [docs/bench/](/es/flow/benchmarks/#memoria)), así que `small` se programa en un nodo de borde con 64Mi libres.

Flow lee el límite de memoria del contenedor al arrancar y pide al runtime de Go que mantenga su heap por debajo del 85 % de él, de modo que el recolector trabaja más a medida que el heap se acerca al límite en lugar de dejar que se duplique y lo maten. El registro lo dice al arrancar (`memory limit for the collector`). Si define `GOMEMLIMIT` usted mismo, ese prevalece. El límite tiene que dejar espacio para lo que está vivo: un archivo de flujos de unos 13 000 nodos ocupa aproximadamente 800 MiB, así que dimensione una planta de ese tamaño con 3Gi o más con `custom`.

### Modos de red

Por esto Flow se gana un sitio en una planta industrial. Un motor de flujos que solo ve lo que el clúster le enruta no puede inventariar un segmento de OT.

| `network.mode` | Qué obtiene | Instancias por nodo |
|---|---|---|
| `cluster` | ClusterIP. Lo que enrute el clúster. El valor por defecto, y la respuesta correcta salvo que necesite L2. | ilimitadas |
| `host` | Las interfaces, la tabla ARP y el dominio de difusión del nodo. | una, el puerto es el del nodo |
| `macvlan` | Su **propia MAC e IP** en la VLAN de destino, justo en el segmento con los PLC. Requiere Multus. | ilimitadas |

`macvlan` es la interesante: es seguro ejecutar varias en un nodo **y** en el segmento de OT, sin colisiones de puertos porque cada instancia tiene su propia dirección. Defina `network.macvlan.master` con la interfaz del nodo en esa VLAN y complete `network.macvlan.ipam`.

### Lo que puede hacer el pod

Distroless sin root como uid 65532, sistema de archivos raíz de solo lectura, sin escalada de privilegios, seccomp `RuntimeDefault`, todas las capacidades eliminadas. Descubrimiento incluido: `scan` solo hace conexiones TCP, que no necesitan ninguna capacidad, y termina el handshake en lugar de dejar conexiones a medio abrir en un PLC.

Un valor añade una capacidad, y solo cuando lo define: `bindToInterface.netRaw`. Un nodo puede vincular sus conexiones a una interfaz de red (`SO_BINDTODEVICE`), para una máquina cuyo puerto transporta una VLAN por cada equipo con la misma subred en todas. En Linux 5.7 y posteriores eso no necesita ninguna capacidad y el valor sigue en `false`. En un kernel más antiguo necesita `CAP_NET_RAW`: póngalo en `true` y el pod añade esa única capacidad, con todas las demás aún eliminadas. El pod también tiene que ver las interfaces del host, que es `network.mode: host`. Cómo elige su interfaz una pestaña está en node-red-types.md.

### Plantas con una VLAN por máquina

Una máquina, un puerto, una VLAN por secadora, todas las VLAN con la misma `192.168.1.0/24` y las mismas direcciones de dispositivo. Ejecute un Flow con `network.mode: host`, dé a la pestaña de cada secadora la variable de entorno `FLOW_NETWORK_INTERFACE` (`enp2s0.14`, `enp2s0.15` y así sucesivamente), y cada cliente de esa pestaña llega solo a su propia VLAN. Con Podman y Quadlet, `Network=host`, y `AddCapability=NET_RAW` solo en un kernel anterior a 5.7. Los detalles, el orden en que un nodo elige su interfaz y lo que se demostró están en node-red-types.md.

### Inicio de sesión desde el panel de EmberCORE

Cuando el panel despliega Flow desde la App Store, entrega al chart su clave pública (`embernetSignin.publicKey`), y desde entonces el panel es la vía de entrada. Pone un token que firmó en `X-Embernet-Assertion` en cada solicitud que hace de proxy, incluido el websocket del editor, y Flow lo comprueba con esa clave: la firma (ES256), el emisor (`embernet-dashboard`), que se hizo para esta aplicación en este tenant (la audiencia es `<tenant>/<release>`, así que un token para otra aplicación no abre nada aquí) y su caducidad (aproximadamente un minuto, así que no hay nada que revocar y un rol cambiado en el panel llega con la siguiente solicitud).

El permiso viene del mapa de roles del tenant en el panel: `*` es acceso total, `read` es solo lectura (los flujos, la paleta, los ajustes y el estado, y nada que los cambie, ni registro de despliegues ni inject). Un rol que no sea ninguno de los dos, o ninguno, no obtiene acceso. Quien inicia sesión así aparece en el registro de despliegues y en el registro de auditoría como `dashboard:<email>`.

Desactivado salvo que se defina la clave. Sin clave, Flow ignora la cabecera y se comporta como siempre. Con clave, un token incorrecto se rechaza de plano y nada más en la solicitud lo rescata. El inicio de sesión de administración y los tokens de portador siguen funcionando junto a él, que es el acceso de emergencia para el personal y la automatización, y el editor muestra "Open this from the EmberCORE dashboard" en lugar de su propio formulario de inicio de sesión (`embernetSignin.hideLoginForm`).

En un pod que ejecute usted mismo, monte el PEM y defina `HOTLOOP_FLOW_ASSERTION_PUBLIC_KEY_FILE` y `HOTLOOP_FLOW_ASSERTION_AUDIENCE`; Flow se niega a arrancar con una clave que no puede leer o sin audiencia.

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
| `stations.dashboardUrl`, `stations.tenant`, `stations.dashboardTokenSecret.name`, `.key`, `stations.deployTokenSecret.name`, `.key` | vacío, vacío, vacío, `token`, vacío, `token` | Envía un archivo de flujos a cada instalación de Flow que el tenant ejecuta en EmberNet, con una comprobación después de cada una ([Envío a las estaciones de un tenant](/es/flow/stations/)). Se definen los cuatro valores del panel, el tenant y los dos nombres de Secret, o ninguno; un render con algunos de ellos se rechaza. Cada Secret contiene un token y se monta como archivo, nunca se pone en el ConfigMap. El token de despliegue es el que aceptan las estaciones y necesita `flows.read`, `flows.write` y `status.read`. |
| `failover.urlSecret.name`, `.key`, `failover.name`, `failover.ttl`, `failover.renewEvery`, `failover.writeMargin` | vacío, `url`, `flow`, `15s`, un tercio del ttl, `5s` | Un par de failover: dos instalaciones comparten una concesión en un PostgreSQL, una escribe en los equipos y la otra retiene sus escrituras hasta que toma el relevo ([Reserva en caliente con concesión](/es/flow/failover/)). Desactivado hasta que se nombra el Secret. La clave del Secret contiene la URL de PostgreSQL y se monta como archivo, nunca se pone en el ConfigMap. |
| `audit.maxBytes`, `audit.keep` | 16 MiB, `4` | Cuándo rota `/data/audit.log` y cuántos archivos rotados se quedan junto a él. |
| `tests.gate`, `tests.timeout` | activada, `2m` | `true` rechaza un despliegue cuyos flujos fallan `/data/flows.test.yaml`. Sin suite no hay nada que falle y el despliegue sigue. `false` despliega sin comprobar. |
| `discovery.enabled`, `discovery.allowedCIDRs` | activado, los rangos privados | Los nodos de escaneo, limitados por la lista. Indique sus propias redes para sustituirla. Activado con una lista vacía se niega a arrancar. |
| `exec.enabled`, `exec.allowedCommands` | activado, una lista corta de herramientas de campo | El nodo exec. Indique sus propios comandos para sustituir la lista. Misma regla. |
| `files.allowedPaths` | vacío | Árboles adicionales a los que pueden llegar los nodos de archivos más allá de `/data`. |
| `secrets.mounts` | vacío | Secrets que montar en solo lectura, cada uno `{secretName, mountPath}`, para los archivos de un tls-config y `ew_credentialFiles`. Cada ruta se une al ámbito de secretos y nunca al de los nodos de archivos. |
| `plugins.enabled` | activado | [Plugins](/es/flow/plugins/). Activado, con `plugins.trustedKeys` vacío, se rechaza todo plugin. |
| `plugins.trustedKeys`, `plugins.grants` | vacío | Las claves de editor en las que creer, y lo que puede usar cada plugin por nombre (`clock`, `random`, `context.flow`, `context.global`). Un flujo que use un plugin que pida más hace fallar el despliegue. |
| `plugins.maxMemoryMiB`, `plugins.maxTimeout` | `64`, `5s` | La mayor memoria y el mayor tiempo que se puede dar a un nodo de plugin. |
| `plugins.volume`, `plugins.mountPath`, `plugins.dir` | vacío, `/etc/hotloop-flow/plugins`, vacío | Cómo llegan los archivos de plugins. Sin volumen: cópielos en `plugins/` en el volumen de datos. Un volumen es cualquier origen de volumen de Kubernetes (un claim existente, un ConfigMap, un Secret), montado en solo lectura en `mountPath`, y `dir` lo sigue. |
| `metrics.serviceMonitor.enabled` | desactivado | Scraping con Prometheus Operator. |
| `ingress.enabled` | desactivado | Si lo quiere accesible desde fuera del clúster. |

Un render por defecto también tiene que igualar los valores por defecto del propio binario, así que un ajuste de `values.yaml` siempre hace lo que dice en el proceso.

El Service escucha en 8080 y reenvía al 1880 del binario. Todo lo demás está documentado junto al valor en `charts/hotloop-flow/values.yaml`.

---

## Podman con Quadlet

Para una sola máquina que no ejecuta Kubernetes: un PC industrial, una pasarela, una VM junto al historiador. Quadlet convierte un archivo de unidad corto en un servicio de systemd que ejecuta el contenedor, de modo que Flow arranca con el sistema, se reinicia cuando muere y escribe en el journal como todo lo demás de la máquina.

Necesita un Podman que incluya Quadlet (existe `/usr/libexec/podman/quadlet`). Los pasos siguientes se ejecutaron exactamente como están escritos, como root, en Podman 4.9.3 con la imagen 2.0.5: arrancó, aceptó un inicio de sesión, aceptó un despliegue y volvió tras `systemctl restart` con los flujos y las credenciales cifradas intactos.

**1. Mantenga los dos secretos fuera del archivo de unidad.** Los secretos de Podman viven fuera de él, así que la unidad puede copiarse, subirse a un repositorio y revisarse sin llevar nada que importe.

```bash
printf '%s' "$(podman run --rm ghcr.io/hotloop-io/hotloop-flow:{{flow}} \
  hash-password -password 'something-long')" | podman secret create hotloop-flow-admin-hash -
printf '%s' "$(openssl rand -hex 32)" | podman secret create hotloop-flow-credential-secret -
```

El `printf '%s' "$(...)"` elimina el salto de línea final. Sin él, el salto de línea pasa a formar parte del secreto, y un hash con un salto de línea al final no coincide con nada.

**2. La unidad.** `/etc/containers/systemd/hotloop-flow.container`:

```ini
[Unit]
Description=HotLoop Flow
Wants=network-online.target
After=network-online.target

[Container]
ContainerName=hotloop-flow
Image=ghcr.io/hotloop-io/hotloop-flow:{{flow}}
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

Quadlet genera el servicio con `daemon-reload`, y la sección `[Install]` es lo que lo arranca con el sistema. No hay un paso `systemctl enable`: la documentación de Podman dice que una unidad generada no puede activarse, y el generador aplica `[Install]` por sí mismo.

Sin root funciona igual con el archivo en `~/.config/containers/systemd/`, `systemctl --user` en lugar de `systemctl` y `WantedBy=default.target`. Ejecute también `loginctl enable-linger <user>`, o systemd detiene los servicios de ese usuario cuando cierra sesión, y Flow con ellos. Ese es el comportamiento documentado de [Podman](https://docs.podman.io/en/latest/markdown/podman-systemd.unit.5.html) y de systemd. La unidad con root de arriba es la que ejecutamos.

**Enviar a las otras estaciones del tenant** desde esta unidad son cuatro ajustes y dos secretos de Podman montados como archivos (vea [Envío a las estaciones de un tenant](/es/flow/stations/)). Cree los secretos con `podman secret create` y luego añada a `[Container]`:

```ini
Environment=HOTLOOP_FLOW_STATIONS_DASHBOARD_URL=https://dashboard.example
Environment=HOTLOOP_FLOW_STATIONS_TENANT=acme
Environment=HOTLOOP_FLOW_STATIONS_DASHBOARD_TOKEN_FILE=/run/secrets/stations-dashboard-token
Environment=HOTLOOP_FLOW_STATIONS_DEPLOY_TOKEN_FILE=/run/secrets/stations-deploy-token
Secret=hotloop-flow-dashboard-token,type=mount,target=stations-dashboard-token
Secret=hotloop-flow-station-token,type=mount,target=stations-deploy-token
```

Los cuatro ajustes o ninguno: Flow se niega a arrancar con algunos de ellos. El token de despliegue se crea con `hotloop-flow token` y se entrega a cada estación como token de API con `flows.read`, `flows.write` y `status.read`.

**Un par de failover** son dos unidades como esta, cada una con su propio volumen, y las mismas tres líneas en cada sección `[Container]` (vea [Reserva en caliente con concesión](/es/flow/failover/)); el nombre de host de la segunda unidad es el suyo, así que las dos nunca comparten nombre de titular:

```ini
Environment=HOTLOOP_FLOW_FAILOVER_URL_FILE=/run/secrets/flow-lease-url
Environment=HOTLOOP_FLOW_FAILOVER_NAME=line3
Secret=hotloop-flow-lease-url,type=mount,target=flow-lease-url
```

**Actualizar** es cambiar la etiqueta en `Image=`, luego `daemon-reload` y `restart`. Los flujos, las credenciales y el secreto se quedan donde estaban. Fije la etiqueta. `:latest` en una planta industrial significa que se entera de lo que cambió cuando se rompe.

**Activar cosas** son más líneas `Environment=`: `HOTLOOP_FLOW_EXEC_ENABLED` y `HOTLOOP_FLOW_EXEC_ALLOWED_COMMANDS`, `HOTLOOP_FLOW_DISCOVERY_ENABLED` y `HOTLOOP_FLOW_DISCOVERY_CIDRS`, y el resto de la tabla del [README](/es/flow/configuration/#variables-de-entorno). Para los ajustes que solo existen en archivo (TTL de sesión, generaciones de copias de seguridad, tiempos de espera), monte un archivo YAML y apunte `HOTLOOP_FLOW_CONFIG` a él.

Para el descubrimiento en un segmento de OT, `Network=host` da al contenedor las interfaces propias de la máquina. Misma contrapartida que el modo `host` en Kubernetes: una instancia por puerto.

---

## `podman run`

Para probarlo, no para ejecutar una línea de producción:

```bash
podman run --rm -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(podman run --rm ghcr.io/hotloop-io/hotloop-flow:{{flow}} hash-password -password 'something-long')" \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET="$(openssl rand -hex 32)" \
  ghcr.io/hotloop-io/hotloop-flow:{{flow}}
```

Después abra <http://localhost:1880>. Ese secreto de credenciales es nuevo cada vez que ejecuta el comando, así que una credencial guardada en una ejecución no puede leerse en la siguiente. Basta para echar un vistazo. Por eso mismo la instalación con Quadlet lo guarda en un secreto de Podman.

La imagen es distroless sin root y sin shell, así que no hay nada en lo que hacer `exec`, y nada con lo que pivotar para quien consiga ejecutar código.

---

## Copias de seguridad

Todo lo que vale la pena conservar está en `/data`: `flows.json`, `credentials.json`, `flows.json.bak.1` a `.bak.3`, el registro de despliegues en `deployments/` (un archivo por despliegue), el registro de auditoría en `audit.log`, las inscripciones de dos factores en `mfa.json` y las sesiones de inicio de sesión en `sessions.json`. Los registros del log y las inscripciones están cifrados con el mismo secreto que las credenciales, y las sesiones son hashes. `git-mirror/` es solo un clon, reconstruido desde el repositorio si se pierde. Haga copia del directorio y del secreto de credenciales, **por separado**. El archivo de credenciales es inútil sin el secreto, que es la idea, y una copia que guarde ambos en un mismo lugar es una copia que entrega ambos a quien la robe.
