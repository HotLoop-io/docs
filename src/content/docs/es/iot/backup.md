---
title: "Copias de seguridad y restauración"
description: "Haga instantáneas lógicas de la base de datos, restáurelas con protección frente a un esquema más nuevo y copie la clave de contraseñas por separado."
---

:::note[Incluye lo que está por llegar]
Esta página también cubre algunas cosas más nuevas que HotLoop core 4.33.1, la última versión. Puede que partes de ella no estén en lo que usted tiene instalado. Las [notas de versión](/es/releases/) dicen qué se movió.
:::

HotLoop hace una copia de seguridad de los datos de su planta cada día y los restaura con un solo comando. Un disco muerto le cuesta entonces una restauración, no una reconstrucción. Desde la 4.12.0 toma instantáneas lógicas del historiador, solo con datos de tablas, y las restaura. Las copias están activadas por defecto, a diario (`HOTLOOP_BACKUP_ENABLED`, `HOTLOOP_BACKUP_INTERVAL` 24h), en el binario y en el chart de Helm. Van bajo `HOTLOOP_BACKUP_DIR`, que por defecto es `backups` en el directorio de datos de HotLoop. Ese es `HOTLOOP_DATA_DIR`, si no `/data` cuando se puede escribir, si no `~/.local/share/hotloop`. Un despliegue sin volumen de copias configurado nunca escribe copias en silencio en el sistema de archivos efímero de un contenedor.

## Qué le da una copia de seguridad

Una copia de seguridad es una instantánea de cada fila de cada tabla de datos de usuario. Cada copia es un directorio con un archivo por tabla y un pequeño `manifest.json`. El manifiesto guarda la versión de HotLoop, las migraciones que la base de datos tenía aplicadas y la marca de tiempo. También guarda el recuento de filas de cada tabla y sus columnas con sus tipos.

## Dónde terminan las copias y empieza su propio plan

- **No es `pg_dump`/`pg_restore`.** La imagen de runtime del Gateway (`gcr.io/distroless/static-debian12:nonroot`) es deliberadamente un binario estático y nada más. No tiene shell, ni gestor de paquetes, ni binarios externos de ningún tipo. Todo aquí va por la misma conexión de base de datos que la aplicación ya tiene.
- **No es una copia del esquema.** El esquema se reconstruye automáticamente en cada arranque (`HOTLOOP_DB_MIGRATE`, activado por defecto). Una copia solo captura los *datos* de las tablas, y una restauración siempre da por hecho que esas migraciones ya han reconstruido el esquema.
- **No es recuperación a un punto en el tiempo.** Aquí no hay archivado de WAL ni replicación continua, así que una copia es una instantánea del momento en que se ejecutó. Lo que se escriba después de ella y antes de la siguiente no está cubierto.
- **No es almacenamiento fuera de la caja.** El directorio de copias (`HOTLOOP_BACKUP_DIR`, respaldado por el PVC `backup.persistence` del chart) sigue siendo un volumen dentro del mismo clúster. Llevar las copias a almacenamiento duradero, replicado o sin conexión es tarea del operador. Copie el volumen a un almacén de objetos, haga una instantánea del PVC o use lo que ofrezca su infraestructura. HotLoop considera el almacenamiento duradero una responsabilidad de la infraestructura y no reinventa un adaptador multinube para ello.

## Proteja los archivos de copia

Los archivos de copia son sensibles. El archivo `users.copy` guarda hashes bcrypt de contraseñas y de PIN de quiosco. `sessions.copy` y `write_audit.copy` guardan los registros de sesión y el rastro de auditoría de escrituras. Los archivos se crean con modo `0640` (el directorio de copias con `0750`). Un archivo ya existente es un error y nunca se sobrescribe. Eso es un suelo, no un sustituto de proteger el volumen. Mantenga el volumen de copias en almacenamiento cifrado en reposo y restrinja quién y qué puede leerlo. Dé a cualquier copia fuera de la caja el mismo cuidado.

El archivo `devices.copy` guarda la dirección y la configuración de protocolo de cada dispositivo tal como están almacenadas. Eso incluye las credenciales con las que inician sesión los drivers. Lo legibles que sean depende de la clave, más abajo. Desde la 4.15.1 la API oculta toda credencial de dispositivo a todos los roles, admin incluido, pero un archivo de copia no está detrás de la API. Vea [Autenticación y usuarios](/es/iot/authentication/#dónde-siguen-las-credenciales-en-claro).

## Credenciales de dispositivos y la clave secreta

Una copia se copia a un portátil, a una carpeta compartida y a un ticket, así que las credenciales que lleva están cifradas. La clave nunca está en la base de datos ni en una copia.

- **Con `HOTLOOP_SECRET_KEY_FILE` definido** (el chart lo define, con una clave que genera en la instalación y conserva entre actualizaciones y desinstalaciones), cada credencial con clave está cifrada en la base de datos. Eso cubre la `password` de los dispositivos OPC UA, CODESYS, MQTT, HTTP, MTConnect y UniFi, la `community` y las frases de paso de los dispositivos SNMP, los valores de cabeceras HTTP y MTConnect como las claves de API, la contraseña de cada otro broker MQTT que escucha discovery y la contraseña de cada destino del historiador. `devices.copy`, `mqtt_sources.copy` y `historian_targets.copy` guardan el texto cifrado. El manifiesto lista la clave con la que se cifró como `secretKeyIds`: un id, nunca la clave.
- **Sin ella**, esas credenciales están en la base de datos y en `devices.copy` en claro, y HotLoop lo dice en su registro de arranque. Sin clave no puede guardar consolas UniFi, brokers MQTT con contraseña ni destinos del historiador con contraseña. Defina una y reinicie, y todo lo ya almacenado se cifra en ese arranque.
- **Una credencial escrita en una URL o en un texto también se sella**: `mqtt://user:pass@host`, un valor de consulta `?token=` o `?api_key=`, o un `body` HTTP que menciona una contraseña. Una dirección u opción de un dispositivo que tiene una dentro se sella entera. Los drivers la reciben exactamente como se escribió. Una URL sin nada secreto sigue siendo legible. Sin clave, estas quedan en claro como el resto, y el registro de arranque lo dice. Con clave, todo lo ya almacenado se sella en ese arranque. La opción de contraseña sigue siendo el mejor lugar para una.

**Restaurar necesita la misma clave.** `--restore-from` comprueba el manifiesto antes de cargar una fila, y rechaza una copia cifrada con una clave que el HotLoop que restaura no tiene. El error nombra la clave que necesita. Restaure con ese archivo de clave montado. Si la clave se ha perdido para siempre, añada `--restore-keep-unreadable-credentials`. Todo lo demás vuelve. Cada dispositivo cuya credencial no se puede abrir sigue caído y dice qué clave necesita, hasta que alguien introduzca la credencial de nuevo. Una copia hecha antes de que hubiera una clave se restaura en cualquier sitio. Sus credenciales se cifran en cuanto termina la restauración.

**Guarde la clave donde no esté la copia.** Una clave guardada junto a sus copias no protege nada. Con el chart es el Secret `<release>-secret-key`, del que usted hace copia por separado, como del resto de los secretos del clúster.

## Qué se copia y en qué orden

Cada tabla de datos de usuario, en el orden de dependencia de claves foráneas (una tabla va siempre después de todas las tablas a las que apuntan sus propias claves foráneas):

```
devices → tags → tag_latest → alarm_definitions → alarm_state →
alarm_events → automations → automation_runs → blueprints → scripts → script_runs →
recipes → recipe_versions → recipe_applications → events → write_audit →
settings → users → sessions → user_certificates → energy_meters → energy_meter_state →
energy_buckets → fleet_members → report_definitions →
report_runs → entity_state_log → tag_history
```

Esta lista está abreviada, y `backup.Tables` es la lista completa, con las tablas de entidades y de equipos y `entity_last_state`. El `entity_state_log` del registro de actividad está particionado por meses en ambos modos de histórico. Va justo antes de `tag_history`, la única tabla más grande. Una restauración carga sus filas antes de que exista ninguna de sus particiones mensuales, así que caen en la partición por defecto. Cuando arranca un Gateway que registra, el mantenimiento del registro de actividad crea las particiones del mes pasado y del actual alrededor de las filas que les corresponden. Borra las filas más antiguas de la partición por defecto a medida que superan la retención, así que la retención alcanza cada fila restaurada. Vea [Registro de actividad](/es/iot/logbook/).

Los scripts vuelven con su historial. Una ejecución que la copia pilló a medias vuelve como `running`. El primer arranque del Gateway la marca como cancelada, `interrupted by restart`, igual que una ejecución cortada por un fallo, porque nada reanuda una ejecución. Vea [Scripts de procedimientos](/es/iot/scripts/).

Las recetas vuelven con cada versión y cada aplicación. Una aplicación que la copia pilló a medias vuelve como `applying`. El primer arranque del Gateway la marca como `failed`, señalando su id de llamada en la auditoría de escrituras, porque nada reanuda una ni deshace una. Vea [Recetas de consignas](/es/iot/recipes/).

`schema_migrations` se excluye a propósito: `store.Migrate` la reconstruye, junto con el DDL de cada tabla, a partir de las migraciones incluidas. Es la única entrada de `backup.ExcludedTables`, que registra por qué se excluye cada tabla excluida.

La lista se mantiene a mano, y así es como una migración puede añadir una tabla y que quede fuera de todas las copias sin que nadie lo note. Dos pruebas lo evitan, y ambas se ejecutan contra una base de datos real en los dos modos de almacenamiento. Las tablas de informes programados (`report_definitions`, `report_runs`) son las primeras tablas añadidas bajo estas protecciones. Los archivos de salida de los informes están en el volumen de informes y no forman parte de una copia de la base de datos. `tag_history` se carga la última al restaurar: no tiene clave foránea propia y es con diferencia la tabla más grande, de modo que todas las tablas pequeñas de configuración fallan pronto, si es que van a fallar, antes de que ese largo paso siquiera empiece.

**`settings` tiene una excepción deliberada.** La fila `history_mode` la escribe `store.ensureHistorySchema` por sí mismo, una vez, en el momento en que `Migrate` construye un esquema desde cero. Registra si *este servidor* construyó `tag_history` como hipertabla de TimescaleDB o como tabla particionada nativa, que es un hecho sobre la base de datos contra la que `Migrate` acaba de ejecutarse, no sobre la planta. Queda excluida tanto de la copia como de la restauración de `settings`: restaurar la decisión histórica de una instalación de origen en un destino con capacidades distintas (o incluso en una ejecución nueva de `Migrate` contra la misma clase de servidor) reescribiría esta fila para describir una forma que el destino en realidad no tiene. El propio `Migrate` del destino ya ha tomado la decisión correcta antes de que `Restore` mire siquiera `settings`, y esa decisión no se toca.

## Haga una copia a demanda

- `POST /api/backup` (`backup.run`, solo para administradores) hace una copia ahora mismo y devuelve el manifiesto.
- `GET /api/backup` (`backup.read`, solo para administradores) lista lo que hay en el volumen de copias: nombre, tamaño en disco y el manifiesto (lista de tablas, número de filas, versión de HotLoop, marca de tiempo) de cada una.

Ambas son solo para admin por omisión del rol de operador, el mismo estrechamiento que `fleet.restart`/`fleet.config`/`notify.test` ya aplican a otras acciones operativas de "hazlo ahora" o de alcance administrativo. Los recuentos de filas de un listado de copias, incluidos `users` y `sessions`, se parecen más a un diagnóstico administrativo que a las lecturas de planta (dispositivos, tags, alarmas) que el rol de operador debe ver, así que `backup.read` no se separó en un permiso más bajo como algunas lecturas; es una decisión de criterio, no una restricción técnica, y está abierta a revisión cuando un flujo de trabajo real de operador lo necesite.

## Programe las copias y fije cuánto tiempo se conservan

`HOTLOOP_BACKUP_INTERVAL` (p. ej. `24h`) ejecuta una copia a intervalo fijo. Es deliberadamente un intervalo simple y no un analizador de expresiones cron, porque la necesidad real es "haz copia de esto cada cierto tiempo", y este proyecto no construye nada para una necesidad que nadie tiene todavía. Dejarlo sin definir (o `0`) desactiva el planificador; el endpoint a demanda sigue funcionando, para un operador o un cron externo que prefiera dispararlo por su cuenta.

`HOTLOOP_BACKUP_RETAIN` (por defecto `7`) conserva los N directorios de copia más recientes y borra los más antiguos tras cada copia correcta. `0` o menos conserva todo, una decisión que quien opera debe tomar deliberadamente en un volumen pequeño.

## Restaurar una copia

**En un Gateway en marcha, un administrador restaura mediante la API o MCP.** `POST /api/backup/{name}/restore` (`backup.restore`, solo administradores) y la herramienta MCP `restore_backup` toman un nombre del listado de copias. Cada tabla que lleva la copia se vacía y se carga desde ella en una sola transacción, así que una copia que el esquema no puede contener, o un fallo a mitad, deja la base de datos exactamente como estaba. Al confirmarse, las credenciales de dispositivo guardadas se sellan con la clave de este HotLoop y el runtime se recarga sobre la planta restaurada. Un cuerpo opcional, `{"keepUnreadableCredentials": true}`, restaura una copia cuyas credenciales están selladas con una clave que este HotLoop no tiene; cada uno de esos dispositivos vuelve a pedir sus credenciales. La tabla de sesiones forma parte de la copia, así que las personas con sesión iniciada vuelven como estaban cuando se hizo.

En una máquina nueva, o sin nada en marcha, la misma restauración es una opción del binario, que se ejecuta una vez contra una base de datos vacía recién migrada:

```sh
hotloop --restore-from=/data/backups/20260918T220000Z
```

Un standby hace lo mismo en cada arranque con `--restore-latest-if-empty=/data/backups`: carga la copia más reciente del directorio solo cuando la base de datos no contiene nada de esos datos, y sale con 0 sin tocar nada cuando sí los contiene, cuando el directorio aún no tiene copia o cuando la más reciente aún está llegando (una copia cuenta cuando su manifiesto está allí, y el manifiesto se escribe al final). Una copia que no puede cargar, de un esquema más nuevo o sellada con una clave que este HotLoop no tiene, es un error y el pod no arranca vacío. El chart la ejecuta como contenedor de inicialización cuando `backup.restoreLatestIfEmpty` es true, valor que EmberCORE activa en la segunda instalación de una pareja de redundancia.

Lo que hace, por orden:

1. Carga la configuración y se conecta a la base de datos exactamente como un arranque normal: `store.Open` ejecuta las mismas migraciones y construye el esquema en el que la restauración va a cargar los datos.
2. **Rechaza una copia que no puede cargar sin perder algo**: una hecha con un esquema más nuevo que el de esta base de datos, o una con una tabla o columna que esta versión ya no tiene. Ambas cosas se comprueban antes de cargar una sola fila. Consulte "Restaurar en una versión distinta" más abajo.
3. **La opción se niega si alguna tabla de destino ya tiene datos** más allá de lo que `Migrate` acaba de sembrar (la única fila `history_mode` de `settings`), así que una tabla con aunque sea una fila existente detiene toda la restauración antes de que se ejecute ningún `COPY FROM STDIN`. La ruta de la API es la manera de restaurar sobre una base de datos que ya tiene datos.
4. Carga cada tabla, en orden de dependencia, dentro de una única transacción, en las columnas que nombra el manifiesto.
5. Reinicia la secuencia de respaldo de cada tabla con clave primaria `bigserial` (`tags`, `alarm_events`, `automation_runs`, `events`, `write_audit`, `sessions`) a uno más que el id restaurado más alto: `COPY FROM STDIN` carga valores de id explícitos sin tocar la secuencia, así que omitir esto dejaría que la siguiente inserción normal chocase con una fila restaurada.
6. Vuelve a contar cada tabla y compara con el número de filas del manifiesto, dentro de la misma transacción todavía abierta.
7. Confirma solo cuando todos los recuentos coincidieron. Una discrepancia, o cualquier error en un paso anterior, revierte toda la transacción. La base de datos de destino queda exactamente tan vacía como se encontró, nunca cargada a medias.
8. Termina. Nada más en el proceso arranca: ni planificador de sondeo, ni motor de alarmas, ni servidor de API. Una restauración no tiene uso para ninguno de ellos, y arrancar el entorno de ejecución contra una base de datos a mitad de restauración sería un riesgo en sí mismo.

### Pasar a PostgreSQL 17

Esta copia la hace la aplicación en ejecución, por su conexión a la base de datos en ejecución, así que no puede ser la copia para el paso de PostgreSQL 16 a 17: ese paso ocurre antes de que arranque la base de datos. La seguridad de la propia actualización es que nunca escribe en el directorio de PostgreSQL 16, que conserva entero como `pgdata.pg16` (la página de k3s y Helm, "PostgreSQL 17"). Haga igualmente esta copia en la versión antigua antes de actualizar, porque es la copia que vive fuera del equipo. Restaurarla en la nueva base de datos es la restauración normal de abajo: lleva filas, no el motor, así que no le importa qué versión mayor las escribió.

### Restaurar en una versión distinta

La versión con la que restaura rara vez es la que hizo la copia. La copia se hizo hace meses con lo que hubiera entonces, y el equipo que está reconstruyendo ejecuta la de hoy. Así que esto es lo que se restaura sobre qué.

**Una copia antigua en un HotLoop más nuevo: sí.** Es el caso que importa, y está probado desde todos los niveles de esquema que ha habido, desde `0001_core` hasta hoy, en TimescaleDB y en PostgreSQL normal, con la aplicación arrancada después.

- Cada manifiesto registra las columnas de cada tabla, nombres y tipos. La restauración carga cada archivo exactamente en esas columnas, por nombre. Una columna añadida desde la copia toma su valor por defecto. `entity_id`, `service` y `call_id` de `write_audit` vuelven vacíos en cada fila de auditoría anterior a los servicios de entidad, que es lo que eran esas filas: simples escrituras de tags.
- Una tabla añadida desde la copia queda vacía, y la aplicación rellena lo que puede al arrancar. La primera sincronización del registro de entidades da a cada tag restaurado su entidad de lectura, a cada tag armado su entidad de control y a cada definición de alarma su entidad de alarma, con los nombres que les habría dado el registro. Los dispositivos de una copia anterior al árbol de equipos se colocan en él según el texto de su sitio, área y línea durante la propia restauración, igual que los colocó la actualización. Lo que nunca estuvo en la copia no puede volver: etiquetas, entidades compuestas y nombres de entidad que un operador personalizó después de hacer la copia.

**Una copia más nueva en un HotLoop más antiguo: no, se rechaza.** El manifiesto registra todas las migraciones que tenía aplicadas la base de datos de la copia. Si tiene alguna que esta base de datos nunca ha ejecutado, la restauración se detiene antes de cargar una fila y lo dice:

```
refusing to restore: this backup was taken by HotLoop <its version> with the
database schema at <its newest migration>, which is newer than this database's
schema at <this database's newest migration> (HotLoop <this version>). ...
Restore it with HotLoop <its version> or a later release
```

"Más nueva" significa migraciones, no cadenas de versión. Una cadena de versión dice qué binario hizo la copia, y las compilaciones de desarrollo, las versiones candidatas y las ramas de corrección hacen que compararlas sea una conjetura. Las migraciones dicen cómo era realmente el esquema, y se comparan como conjunto, de modo que una migración que falta se detecta en cualquier lugar del orden. Las versiones aparecen en el mensaje porque la versión es lo que usted puede aplicar: con qué versión restaurar.

**Una copia con una columna que esta versión ya no tiene: se rechaza, por nombre.** El día que una migración elimina, renombra o cambia el tipo de una columna, una copia anterior tiene datos para los que la nueva tabla no tiene sitio. La restauración no adivina. Nombra todas esas columnas, de todas las tablas, antes de cargar nada:

- una columna que la tabla en ejecución no tiene se rechaza, salvo que `backup.columnRenames` la asigne a su nuevo nombre. Una migración que renombra una columna añade esa entrada, y una prueba que restaura una copia anterior a ella, en el mismo cambio. Hoy no hay renombrados, así que el mapa está vacío;
- una columna cuyo tipo cambió se rechaza. El COPY binario no lleva tipos, así que los bytes se leerían como el nuevo tipo o se rechazarían a medias;
- una columna que la tabla en marcha ha añadido como `NOT NULL` sin valor por defecto se rechaza, porque nada puede rellenarla.

La salida es la misma para los tres casos: restaurar con la versión que hizo la copia y luego actualizar esa base de datos en el sitio, que es como la migración estaba pensada para encontrarse con esos datos.

Cargar por nombre cubre también el cambio que nadie nota: una columna eliminada y vuelta a añadir, o una tabla reconstruida, de modo que las columnas quedan en otro orden. Cargar por posición metería los valores de una columna en otra sin ningún error siempre que los tipos coincidan. Por nombre, cada uno cae donde le corresponde.

**Las copias hechas antes de que los manifiestos registraran nada de esto** (toda copia hecha antes de esta versión) no tienen listas de columnas ni esquema. Aun así se restauran:

- Sin listas de columnas, la restauración recurre a la posición. Un archivo con menos columnas que la tabla va a las primeras columnas de la tabla, y el resto toma sus valores por defecto. Eso es correcto para todos los esquemas hasta ahora, porque todas las migraciones hasta la fecha solo han añadido columnas, y `ALTER TABLE ADD COLUMN` siempre añade al final. Un archivo con más columnas que la tabla lo rechaza el propio PostgreSQL.
- Sin esquema, la restauración supone que la copia es todo lo nueva que puede ser: `0007_service_audit.sql`, la migración más reciente que había cuando los manifiestos empezaron a registrarla. Esa suposición solo puede rechazar una restauración que habría funcionado, nunca dejar pasar una que no. En la práctica no rechaza nada, porque cualquier HotLoop con esta comprobación ya ha ejecutado todas las migraciones hasta esa.

La primera copia que haga esta versión lo registra todo, así que la alternativa solo importa para las copias que ya están en un volumen de copias.

### Procedimiento de restauración, paso a paso

1. Lleve el directorio de la copia al equipo o volumen que pueda leer el binario `hotloop` del despliegue de destino: este es el punto en que vuelve a entrar en juego la copia que quien opera haya hecho del volumen de copias fuera del equipo.
2. Apunte `HOTLOOP_DB_*` a la base de datos de **destino**. Debe ser accesible y no tener datos todavía en ninguna de las tablas de la copia (una base de datos nueva y vacía es lo normal; el esquema se construirá en el paso 3).
3. Ejecute `hotloop --restore-from=<path to the backup directory>`.
4. Lea la última línea del registro: `restore complete` con el número de tablas y de filas, o un error que explique exactamente qué se rechazó y por qué.
5. Arranque `hotloop` normalmente contra esa misma base de datos.

## Pasar de una base de datos a otra

Una copia es lo mismo con independencia de la base de datos que la hizo: archivos COPY binarios de PostgreSQL y un manifiesto que nombra el tipo de Postgres de cada columna. Por eso pasar una planta de una base de datos a otra es una copia en la antigua y una restauración en la nueva. Nada más.

- **SQLite a Postgres o TimescaleDB.** Para una caja que se ha quedado pequeña con su archivo: haga una copia, apunte `HOTLOOP_DB_*` al servidor nuevo (`HOTLOOP_DB_TYPE=postgres`) y restaure. En un servidor TimescaleDB, el histórico cae en una hipertabla.
- **Postgres o TimescaleDB a SQLite.** Para una planta que pasa a una caja pequeña, haga lo mismo en sentido contrario, con `HOTLOOP_DB_TYPE=sqlite`.
- **De Postgres normal a TimescaleDB, y viceversa.** El modo de historial es persistente, así que apuntar un Gateway al Postgres normal de una caja IoT mantiene sus particiones. Para obtener una hypertable, restaure en un TimescaleDB nuevo. Al revés se obtienen particiones.

Lo que se comprueba al entrar es lo que se comprueba en cualquier restauración: cada columna por nombre y tipo frente al destino, leyendo las columnas de SQLite como sus tipos de Postgres, de modo que una copia de uno se restaura en el otro o se rechaza por la misma razón que en cualquier otro sitio. `history_mode` nunca se copia: el destino conserva lo que decidieron sus propias migraciones. Las secuencias quedan bien en ambos: en Postgres las mueve `fixSequences`, y el AUTOINCREMENT de SQLite avanza solo más allá de cualquier id restaurado en él.

## Haga una instantánea antes de actualizar

Activada por defecto (`snapshot.enabled` en el chart, requiere `backup.enabled`). Cuando una actualización de Helm lleva la release a otra versión del chart, un Job previo a la actualización ejecuta `hotloop --snapshot-to=/data/backups/snapshots/<the version it left>` antes de cambiar nada, y deja un ConfigMap marcador llamado `<release>-snap-<version>` (puntos como guiones) cuando la copia instantánea está completa. La copia instantánea es una copia de seguridad como cualquier otra, tomada en una sola lectura consistente, guardada en un directorio propio para que la retención de las copias diarias nunca la cuente ni la borre.

- **No se ejecuta ninguna migración antes.** El Job es la imagen nueva apuntando a la base de datos antigua, así que abre la base de datos sin migrar, y respalda las tablas que esa base de datos tiene: una tabla que añade la nueva release no está allí y no tiene nada que perder. Eso también significa que la primera actualización a una release que tiene esta función queda cubierta aunque la release que se deja no tenga el comando de copia instantánea.
- **Una copia instantánea que no se puede tomar detiene la actualización.** No se cambia nada sin una.
- **La reversión devuelve los datos.** La reversión con un toque del panel a una versión cuyo marcador existe define `snapshot.restore`, y el chart ejecuta `hotloop --snapshot-restore` en un contenedor de inicialización, después de que la base de datos responda y antes de que arranque la aplicación, con el pod más nuevo ya retirado. Reemplaza todas las tablas que lleva la copia instantánea en una sola transacción, exactamente como lo hace la restauración de la API, y deja `.restored` en el directorio de la copia nombrando la copia que repuso, así que un reinicio del pod nunca vuelve a poner la misma copia sobre lo que la planta ha escrito desde entonces. Lo que la planta escribió después de la actualización y antes de la reversión se reemplaza por la copia instantánea: la copia es el punto al que vuelve la reversión.
- **Qué puede alcanzar.** La restauración forma parte del chart al que se vuelve, así que la primera reversión que trae datos de vuelta es hacia una versión que tiene esta función.

## Desactive y active las copias

Un admin la desactiva o la vuelve a activar en Ajustes, Servicios integrados, o con `save_settings` de MCP (`ui.backupEnabled`, true o false). Desactivada detiene la programación y el botón Ejecutar copia (las rutas de copia responden que las copias están desactivadas); activada inicia una programación nueva desde ese momento. Las copias ya hechas se quedan en el volumen en ambos casos. La elección se guarda en la base de datos, prevalece sobre `HOTLOOP_BACKUP_ENABLED` y se mantiene tras un reinicio y una actualización; la variable es solo el valor por defecto para una instalación que nunca ha elegido. La entrada muestra si está en marcha y, cuando está activada y no en marcha, por qué (una copia no pudo iniciarse). Cada cambio queda en el registro del sistema con quién lo hizo.

## Configuración

| Variable | Valor por defecto | <span class="sr-only">Detalles</span> |
|---|---|---|
| `HOTLOOP_BACKUP_ENABLED` | `true` | Activado en el binario y en el chart; `false` desactiva la programación y las rutas de la API. Una elección hecha en Ajustes prevalece |
| `HOTLOOP_BACKUP_DIR` | `/data/backups` | Dónde se escriben las copias; pensado para ser un PVC (`backup.persistence` en el chart) |
| `HOTLOOP_BACKUP_RETAIN` | `7` | Se conservan las N copias más recientes; `0` o menos conserva todo |
| `HOTLOOP_BACKUP_INTERVAL` | sin definir | p. ej. `24h`; sin definir significa solo bajo demanda |

`--restore-from=<dir>` es una opción de línea de comandos del binario `hotloop`, no una variable de entorno; consulte "Restaurar una copia" más arriba.

## Contra qué se ha ejecutado

HotLoop se ha ejecutado con equipos reales y servidores reales, y en bare metal el 2026-11-17.
