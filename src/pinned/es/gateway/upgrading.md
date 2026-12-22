---
title: "Actualizar HotLoop Gateway a {{hotloop}}"
description: "Actualice HotLoop Gateway desde cualquier versión. Ocho rutas cubren un helm upgrade simple, las migraciones añadidas y el paso a PostgreSQL 17."
sidebar:
  label: "Actualización"
---

Ocho caminos hasta {{hotloop}}, y no se parecen en nada. Desde 4.25.7 es un simple `helm upgrade`. Añade cuatro migraciones y un volumen de grabaciones. El volumen no hace nada hasta que una cámara se configura para grabar. Desde 4.24.7 es un simple `helm upgrade` que añade dos migraciones y activa el inicio de sesión X.509 del servidor OPC UA. Desde 4.22.1 es un simple `helm upgrade` que añade cinco tablas y columnas y monta el host en solo lectura para el estado del equipo, así que revise su perfil de Pod Security. Desde 4.18.11 es un simple `helm upgrade`, pero dos cosas cambian lo que hace una planta en marcha, así que léalas antes. Desde 4.18.10 el motor de la base de datos cambia por debajo, y conviene saberlo antes de que ocurra. Desde 4.17.0 es un simple `helm upgrade`, con un par de valores por defecto que se movieron. Desde 4.16.0 se pasa primero por 4.17.0, y después un Secret nuevo forma parte de los datos de su planta tanto como la base de datos. Desde 4.3.1 es un chart con otro nombre que un simple `helm upgrade` no puede tocar, y por el camino se pasa por 4.16.0 y 4.17.0. Las notas de versión cubren un salto cada vez, y ninguna cubre saltarse una versión, así que esta página no promete que eso funcione. Busque el camino que es el suyo y léalo entero antes de tocar una planta en marcha.

:::caution[Si viene de 4.20.2 o anterior: un cliente OPC UA con Basic256 deja de conectarse]
4.21.0 desactivó `Basic128Rsa15` y `Basic256` por defecto, tanto en actualizaciones como en instalaciones nuevas. El servidor ya no los lista y rechaza a un cliente que pida uno por su nombre. Compruebe si algún cliente OPC UA suyo (la conexión de Ignition lo muestra) no habla nada más nuevo que `Basic256`, y pase ese cliente a `Basic256Sha256`. Si no puede pasarlo, `HOTLOOP_OPCUA_SERVER_ALLOW_DEPRECATED_POLICIES=true` (en el chart, `opcuaServer.allowDeprecatedPolicies: true`) devuelve las dos políticas, y el servidor lo avisa al arrancar. 4.21.0 añade además la migración 0027, una tabla nueva, así que por lo demás la actualización es un simple `helm upgrade`. La comprobación de la versión arrancó 4.20.2 sobre el esquema migrado y funcionó, así que la tabla no es motivo para que un rollback sea inseguro.
:::

:::note[Los charts antiguos se descargan por URL]
El índice del repositorio de charts conserva los charts del Gateway hasta 4.18.10, así que `hotloop/hotloop --version 4.18.10` se resuelve. IoT y Edge empiezan en 4.18.10.
:::

## Actualizar desde 4.25.7

Un simple `helm upgrade`, y nada de lo que ya está en el equipo cambia. Cuatro migraciones se ejecutan en el primer arranque, y cada una solo añade. Son `0033_protocol_definitions` y `0034_energy_role`. También `0035_camera_recording` y `0036_net_finds_adapters`. Sin un Secret nuevo y sin ningún valor por defecto cambiado.

- **Los charts añaden un volumen de grabaciones.** `recordings.persistence` es de 50Gi por defecto. No hace nada hasta que una cámara se configura para grabar.

## Actualizar desde 4.24.7

Un simple `helm upgrade`, y nada de lo que ya hay en el equipo cambia. En el primer arranque se ejecutan dos migraciones y cada una solo añade: `0031_unifi_known_home` y `0032_security_levels`. Volver a 4.24.7 funciona sobre el esquema nuevo, y se probó así.

- **El inicio de sesión X.509 en el servidor OPC UA está activado.** `opcuaServer.allowX509` es `true` en los charts, y un certificado solo inicia sesión como el usuario al que un administrador lo asignó.
- **El Service del broker publica 1883 y 8883 por nombre.** Sea cual sea el puerto en el que escuche el pod, cada cliente del clúster sigue llamando a `<release>-broker:1883`, así que un pod en la red del nodo junto al broker propio del nodo funciona sin cambiar nada por su parte.

## Actualizar desde 4.22.1

Un simple `helm upgrade`, y nada de lo que ya hay en el equipo cambia. En el primer arranque se ejecutan cinco migraciones y cada una solo añade: `0028_unifi_port_cycles`, `0029_energy`, `0030_energy_demand`, `0031_unifi_known_home` y `0032_security_levels`. Los dos valores por defecto de [Actualizar desde 4.24.7](#actualizar-desde-4247) se aplican aquí también. Una copia de seguridad hecha en 4.22.1 se restaura aquí, y una hecha aquí no se restaura en una versión anterior, así que haga una copia primero si puede volver atrás.

- **El chart ahora monta el host en solo lectura para el estado del equipo.** Los charts de Gateway y Edge montan la raíz del host y `/proc` para que el panel de EmberNet pueda leer el disco, la CPU y la memoria del equipo. No se añade ningún privilegio. Un clúster con el perfil Pod Security restringido rechaza un hostPath, así que ponga `opcuaServer.dashboard.boxHealth.enabled: false` allí antes de actualizar. [Instalar el Gateway](/es/gateway/install/#salud-de-la-caja-y-el-montaje-del-host) tiene los valores.
- **Las funciones terminadas ahora vienen activadas.** Donde un chart tiene la función, `broker.enabled`, `opcuaServer.enabled`, `reports.enabled`, `backup.enabled` (diaria, `backup.interval: 24h`), `notify.enabled` con todos los canales de alarma, `edgePublish.enabled`, `monitoring.serviceMonitor.enabled` (solo se genera donde están instalados los CRD del operador de Prometheus) e `ingress.enabled` valen true. El Ingress no tiene nombre de host, así que responde a cualquier host que sirva su clase de ingress: ponga `ingress.hosts[0].host` para fijarlo a un solo nombre. Un canal de alarma o el publicador de Edge sin destino espera y lo dice, y un administrador le da un destino en Ajustes, "Adónde van las alarmas y las lecturas". Un valor que ponga su propio archivo sigue mandando, y cada uno puesto a `false` no genera escucha, Service, volumen ni Ingress.
- **Un acceso nuevo que puede leer y nada más.** El chart crea `embernet-dashboard-read` y su Secret `<release>-opcua-dashboard` en la primera instalación de esta versión y nunca lo rota.
- **Los comandos de UniFi existen y están desactivados.** Cinco tipos de punto pueden dar órdenes a una consola, y cada uno sigue en solo lectura hasta que una persona arma ese tag. La cuenta de la consola tiene que ser Administrador local para que funcionen.
- **La unidad de actualización de Quadlet se omite sola.** `hotloop-db-upgrade` solo se ejecuta cuando el volumen aún contiene datos de PostgreSQL 16, así que en un equipo que ya está en 17 aparece inactiva, no fallida. Tome los archivos de unidad nuevos de `deploy/quadlet/`.
- **Los charts conservan el Secret de credenciales al desinstalar,** igual que el volumen de la base de datos. Para empezar de cero, borre el Secret a mano junto con el volumen.

## Actualizar desde 4.18.11

Por qué hacerlo: los agentes por MCP ya pueden escribir, un valor que escribe en un tag con escala llega al registro como usted quería, un runtime de CODESYS se lee por los nombres que su programador dio a las variables, HotLoop puede enviar lecturas y el registro del sistema a un broker Kafka, OPC UA PubSub sobre UADP funciona en los dos sentidos, y una instalación desde la tienda le inicia sesión como usted mismo. [Las notas de la versión 4.19.4](/es/releases/hotloop-4-19-4/) tienen la lista completa, [4.19.5](/es/releases/hotloop-4-19-5/) es la compilación multiarquitectura de esa versión, y [4.19.8](/es/releases/hotloop-4-19-8/) añade una corrección del Libro de registro y selectores de tags que buscan en toda la planta. 4.19.0 a 4.19.3, 4.19.6 y 4.19.7 se etiquetaron y nunca se publicaron, así que ninguna existe como origen de una actualización.

```bash
helm repo update
helm upgrade hotloop hotloop/hotloop --version {{hotloop}} \
  --namespace hotloop --reset-then-reuse-values
```

Lo mismo para `hotloop-edge`, `hotloop-iot` y `hotloop-relay`. La base de datos ya es PostgreSQL 17 desde 4.18.11, y nada de aquí la cambia, así que `helm rollback` a 4.18.11 no da problemas.

- **Los agentes pueden escribir.** `allowMcpWrites` viene activado por defecto en el código y en los tres charts. Un despliegue que tiene `allowWrites` activado y nunca puso `allowMcpWrites` recibe escrituras de agentes en esta actualización, por la misma compuerta que la pantalla. Un despliegue que guardó `allowMcpWrites: false` sigue desactivado. Si quiere a los agentes en solo lectura, póngalo en `false` antes de actualizar.
- **El endpoint MCP siempre tiene token.** Un binario suelto o una unidad Quadlet que nunca puso uno genera el suyo en el primer arranque y lo guarda en su base de datos. `hotloop mcp-token` lo imprime, y un agente apuntado a `/mcp` sin token deja de funcionar hasta que le dé ese.
- **Tags con escala.** Escriba 55.5 en un tag con escala 0.1 y en el registro entra 555, donde antes entraba 55. Si alguien escribía cuentas en bruto para evitarlo, ahora eso envía diez veces demasiado. Revise cada tag con escala o desfase que alguien escriba a mano, desde una automatización o una receta, y cambie esos números a valores de ingeniería en el mismo paso que la actualización.
- **Las horas van en `Z`.** Toda hora que escribe la API es UTC. Un script que leía su desfase local ahora recibe `Z`.
- **Una migración,** `0026`, añade una columna `options` a los destinos del historiador, vacía en todos los destinos que existen.

## Actualizar desde 4.18.10

Por qué hacerlo: la base de datos ahora es PostgreSQL 17, y el equipo se mueve solo. Además obtiene [integraciones](/es/iot/integrations/) con SNMP y BACnet/IP, inicio de sesión de quiosco, escalado de alarmas y una interfaz que se instala en el teléfono. [Las notas de la versión 4.18.11](/es/releases/hotloop-4-18-11/) tienen la lista. Lo que sigue es la parte que muerde.

PostgreSQL no abre el directorio de datos de otra versión mayor, así que un simple cambio de imagen habría dejado a cada equipo existente con una base de datos que no puede arrancar. HotLoop no le pide volcar y recargar. El primer arranque después de la actualización ejecuta un script antes de la base de datos, y el script hace el traslado.

```bash
helm repo update hotloop
helm upgrade <release> hotloop/hotloop --version {{hotloop}} --reset-then-reuse-values
```

Lo mismo para `hotloop-edge` y `hotloop-iot`. Haga primero una copia de seguridad en 4.18.10 y cópiela fuera del equipo. La copia de HotLoop la hace la aplicación en marcha a través de la base de datos en marcha, así que no se puede hacer en el paso que se ejecuta antes de que arranque la base de datos.

### Qué pasa en el primer arranque desde 4.18.10

- **El pod de la base de datos se queda en `Init`, y la aplicación lo espera.** En el chart son dos contenedores init del pod de la base de datos: la imagen antigua entrega su instalación de PostgreSQL 16 y la imagen nueva ejecuta `pg_upgrade`, en modo copia, hacia un directorio nuevo junto al antiguo. Arranca el servidor nuevo una vez para comprobar que abre, y solo entonces cambia los nombres. Cuánto tarda depende de sus datos, así que en uno grande vigile el registro la primera vez: `kubectl logs <release>-postgresql-0 -c pg-upgrade`. En Quadlet es `hotloop-db-upgrade.container`, una unidad oneshot que requiere la unidad de la base de datos: `journalctl -u hotloop-db-upgrade`.
- **Necesita casi tanto espacio libre como ocupan sus datos, y lo comprueba antes de empezar.** Si no hay sitio, se detiene con los datos de 16 exactamente como estaban y la base de datos sin arrancar. Libere disco y vuelva a arrancarlo.
- **`pgdata.pg16` se queda en el volumen, y borrarlo es cosa suya.** El directorio antiguo se renombra y se deja ahí. Es toda la base de datos PostgreSQL 16 tal como estaba en la actualización, es decir, su copia de seguridad y su camino de vuelta, y es tan grande como la base de datos. Cuando el equipo lleve en 17 todo el tiempo que quiera:

  ```bash
  # chart
  kubectl -n hotloop exec hotloop-postgresql-0 -c postgresql -- rm -rf /var/lib/postgresql/data/pgdata.pg16
  # Quadlet
  sudo rm -rf "$(sudo podman volume inspect hotloop-db --format '{{.Mountpoint}}')/pgdata.pg16"
  ```

- **Un fallo le deja donde estaba.** Si algo falla antes del cambio, los datos de 16 quedan intactos y la base de datos no arranca sobre un directorio a medio construir. En el chart el pod se queda en `Init:Error`. En Quadlet la unidad de actualización falla y la unidad de la base de datos que va detrás nunca arranca. Corrija lo que diga el registro y vuelva a arrancarlo.
- **`helm rollback` a 4.18.10 no arrancará su base de datos.** Esta es la advertencia. Un rollback devuelve la imagen de la base de datos a PostgreSQL 16, y 16 no abre un directorio 17. No se pierde nada y nada queda a medias, solo que la base de datos no arranca. Recuperarla pide el intercambio de [Volver atrás](/es/install/helm/#volver-atrás) en la página de k3s y Helm: detener la base de datos, mover `pgdata` a `pgdata.pg17` y `pgdata.pg16` a `pgdata`. **Eso descarta todas las escrituras hechas en 17 desde la actualización,** porque `pgdata.pg16` es la base de datos tal como estaba en ese momento. Avance cuando pueda. El intercambio de vuelta funciona una vez, y la siguiente actualización se niega a ejecutarse mientras haya un `pgdata.pg16` en medio. Está documentado, no lo ejecuta ninguna prueba.
- **Los equipos con Quadlet no sufren eso.** La actualización automática de Podman revierte solo la aplicación, nunca la base de datos, y la aplicación 4.18.10 lee sin problema una base de datos PostgreSQL 17, porque las migraciones solo añaden. Un equipo Quadlet que revierte una actualización sigue funcionando.
- **Una migración nueva, `0025_kiosk_pin`.** Solo añade columnas, todas con valor por defecto, así que 4.18.10 funciona con el esquema que deja.
- **Ahora hay un bloqueo, en toda instalación.** Diez contraseñas o PIN incorrectos seguidos bloquean esa cuenta durante 5 minutos, y un administrador puede desbloquearla. Un script que reintenta una contraseña incorrecta más de diez veces empieza a recibir `429`. `HOTLOOP_AUTH_LOCKOUT_ATTEMPTS=0` lo desactiva.
- **Desactivar la actualización.** `database.postgresql.upgrade.enabled: false` quita los contenedores init, y un volumen que aún está en 16 impide entonces que la base de datos arranque. Déjelo activado. Con él activado, una instalación nueva sigue descargando la imagen de PostgreSQL 16 una vez por nodo, porque la imagen de un contenedor init se descarga antes de ejecutarse.

### Quadlet y el Relay

Copie los nuevos `hotloop-db.container`, `hotloop-db-upgrade.container` y `hotloop-db-upgrade.sh` del directorio de su producto en `deploy/quadlet/` al directorio de unidades, ejecute `systemctl daemon-reload` y reinicie `hotloop-db.service`. La unidad de la base de datos requiere la unidad de actualización, así que un equipo que solo recibió la unidad nueva de la base de datos no arranca sobre datos de 16, y dice por qué. El Relay no tiene base de datos ni nada que hacer. Se publica en {{hotloop}} porque todos los productos salen sincronizados.

### Cambios de la API desde 4.18.10

- **Rutas nuevas:** `GET` y `PUT /api/notify/escalation`, `GET /manifest.webmanifest` y `GET /sw.js` (sin sesión, porque un teléfono las pide antes de que nadie haya iniciado sesión), `GET /api/integrations` con `POST /api/integrations/{id}/probe` y `/setup`, `POST /api/auth/kiosk`, `POST /api/auth/activity`, `PUT` y `DELETE /api/users/{username}/pin`, y `DELETE /api/users/{username}/lockout`.
- **Un permiso nuevo, `notify.escalation`,** solo para administradores. Los roles de visor y operador no lo recibieron.
- **Dos protocolos nuevos,** `snmp` y `bacnet`, en `GET /api/protocols`. El registro de alarmas tiene dos tipos de evento nuevos, `escalated` y `escalation-ended`, y un script que suponga la lista antigua se los encontrará.
- **Las horas vuelven en UTC,** todas las que devuelve el historial. Un script que comparaba las cadenas ve el desfase convertido en `Z`. Uno que compara instantes no nota nada.

## Actualizar desde 4.17.0

Los charts anteriores a 4.18.10 ya no se publican, así que la ruta de actualización empieza en 4.18.10. Siga la sección de 4.18.10.

## Actualizar desde 4.16.0

Los charts anteriores a 4.18.10 ya no se publican, así que la ruta de actualización empieza en 4.18.10. Siga la sección de 4.18.10.

## Actualizar desde 4.3.1

Los charts anteriores a 4.18.10 ya no se publican, así que la ruta de actualización empieza en 4.18.10. Siga la sección de 4.18.10.
