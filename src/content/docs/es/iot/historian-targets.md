---
title: "Destinos del historiador"
description: "Envíe cada lectura que guarda HotLoop también a la propia PostgreSQL, TimescaleDB, SQL Server, InfluxDB, MySQL o MariaDB de la planta."
---

Su planta ya tiene una base de datos. TI la respalda, la parchea, apunta Power BI a ella y responde por ella en una auditoría. HotLoop guarda también su propio historial, y eso se mantiene. Nadie debería adoptar una segunda base de datos para tener una tendencia, así que HotLoop escribe además el historial en la suya.

Cada lectura que guarda el historiador integrado va a todos los destinos. Son las mismas lecturas, tras la misma banda muerta y con la misma calidad. Una tendencia dibujada desde el destino y otra dibujada en HotLoop coinciden, porque son las mismas filas.

Los destinos están en HotLoop IoT, Edge y Gateway. El Relay no tiene historial propio con el que poner al día a un destino. Todo su trabajo es llevar lecturas a un Gateway, que puede escribirlas en cualquier sitio.

HotLoop escribe en estas bases de datos:

| Tipo | Versiones probadas | <span class="sr-only">Detalles</span> |
|---|---|---|
| PostgreSQL y TimescaleDB | PostgreSQL 16 con TimescaleDB 2.30 | [abajo](#postgresql-y-timescaledb) |
| Microsoft SQL Server | SQL Server 2025 CU9 | [abajo](#microsoft-sql-server) |
| InfluxDB 2 y 3 | InfluxDB 2.9.1 e InfluxDB 3 Core 3.12.0 | [abajo](#influxdb-2-y-3) |
| MySQL y MariaDB | MySQL 26.7.0 y MariaDB 13.0.2 | [abajo](#mysql-y-mariadb) |
| API de Kafka (flujo de eventos) | Apache Kafka 4.4.0 y Redpanda 26.2.6; TLS mutuo, Kerberos, OAuth y registros de Avro, JSON Schema y Protobuf en Apache Kafka 4.4.0 | [abajo](#api-de-kafka-flujo-de-eventos) |
| Amazon S3 y almacenes compatibles con S3 | Garage 2.4.1 (firmado en una región propia); Amazon S3 en sí es lo siguiente | [abajo](#amazon-s3-y-almacenes-compatibles-con-s3) |
| Azure Event Hubs y Microsoft Fabric Eventstream | Apache Kafka 4.4.0 con el inicio de sesión de los servicios; los servicios de Azure en sí son lo siguiente | [abajo](#azure-event-hubs-y-microsoft-fabric) |

## Añada un destino

Vaya a **Ajustes, Destinos del historiador, Añadir un destino**, o llame a `POST /api/historian/targets` (consulte [la API HTTP](/es/iot/api/#destinos-del-historiador)). Solo un administrador puede añadir uno. Un destino es un lugar al que van datos de la planta, y decidir cuál es cosa de un administrador. Todos los que pueden leer los ajustes ven los destinos y cómo le va a cada uno.

Un destino es un tipo, una dirección (`host` o `host:port`), una base de datos, una tabla y un acceso. HotLoop sella la contraseña con la misma clave que las credenciales de dispositivo (`HOTLOOP_SECRET_KEY_FILE`, consulte [Copias de seguridad y restauración](/es/iot/backup/)). La API nunca la devuelve. Sin clave, se rechaza un destino con contraseña. Un acceso a una base de datos en claro dentro de una copia de seguridad es exactamente lo que esa clave existe para evitar.

HotLoop crea la tabla si no está. Supongamos que la tabla está y no la creó HotLoop, así que le faltan las seis columnas de abajo. El destino queda entonces caído y dice qué columnas faltan. Eso es mejor que rechazar cada lectura una a una.

## Compruebe lo que llega a la tabla del destino

La tabla tiene las mismas seis columnas que el propio historial de HotLoop, así que una consulta escrita para uno lee el otro:

| Columna | <span class="sr-only">Detalles</span> |
|---|---|
| `ts` | Cuándo se tomó la lectura, en UTC, al microsegundo |
| `device_id` | El dispositivo |
| `tag_name` | El tag |
| `value` | El número, o vacío si la lectura es de texto |
| `string_val` | El texto, o vacío si la lectura es un número |
| `quality` | `good`, `bad` o `uncertain` |

La clave primaria es `(device_id, tag_name, ts)`. El dispositivo y el tag van primero, porque una tendencia pide un tag a lo largo del tiempo. La clave es también la razón de que enviar una lectura dos veces sea inofensivo: es una sola fila. La puesta al día de abajo se apoya en eso.

## Qué pasa con las lecturas cuando un destino está caído

Esto es exactamente lo que ocurre cuando un destino está caído, porque esta es la parte que importa.

**El sondeo nunca espera a un destino.** Las lecturas van a un destino por una cola en memoria, dimensionada como la del historiador integrado (`HOTLOOP_HISTORIAN_QUEUE_SIZE`). Entregar una lectura nunca bloquea. Una cola llena descarta su lectura más antigua para hacer sitio. El historiador integrado sigue la misma regla por la misma razón. Una cola sin límite en un pod con límite de memoria es un OOM kill. Se pierde la acumulación, los datos en vivo y el proceso. Un destino detrás de un cortafuegos que se traga todos los paquetes está probado para no retener nada. El sondeo, el historiador integrado y un apagado siguen adelante.

**Se pone al día cuando vuelve.** Lo que esperaba en la cola sale primero. Después vienen las lecturas que la cola tuvo que descartar, tomadas del propio historial de HotLoop, que guarda todas. Usted no dimensiona ninguna segunda copia en disco ni rellena ninguna. La puesta al día funciona mientras HotLoop conserve su historial (`HOTLOOP_HISTORIAN_RETENTION_DAYS`, 90 días por defecto).

**Un reinicio a mitad no se olvida.** Lo que se le debe a un destino es un intervalo de tiempo escrito en su fila. No es un montón de lecturas en memoria. Una parada limpia anota exactamente lo que se debe. Un fallo no puede, así que HotLoop anota dónde empezó el problema, sin fin. Lo hace en el momento en que un destino se cae o empieza a descartar. El siguiente arranque envía todo desde ahí.

**Dice en voz alta lo que no puede enviar.** Hay dos cosas que no se pueden poner al día, y ambas van al registro del sistema, con cuántas y cuándo:

- Lecturas más antiguas que la propia retención de HotLoop cuando el destino vuelve. También han desaparecido de HotLoop, y el registro nombra el intervalo exacto.
- Lecturas que la base de datos del destino rechaza de plano. Un ejemplo es un valor que su columna no admite, o una restricción de comprobación que alguien puso en la tabla. HotLoop divide el lote hasta encontrar las lecturas que la base de datos no acepta. Una lectura mala nunca retiene a las demás, y HotLoop las cuenta como rechazadas. Lo dice como máximo una vez por minuto, porque un tag que la base de datos no admite se rechaza en cada sondeo.

Una base de datos que no deja entrar a HotLoop en absoluto está **caída**, y nunca «rechazando». Eso abarca una contraseña incorrecta, la falta de permiso de inserción y una tabla a la que le falta una columna. Las lecturas esperan, y en cuanto alguien lo arregla, llegan. HotLoop solo renuncia a una lectura cuando el rechazo es sobre la propia lectura.

Una base de datos que acepta la conexión y nunca responde también está **caída**, y HotLoop mantiene como máximo tres intentos en espera sobre ella. El estado dice por qué, y el siguiente intento empieza en el momento en que termina uno de los tres. Una caja de planta con una base de datos que se cuelga durante un día mantiene tres conexiones abiertas constantes y ninguna pila que crece.

Cada paso queda en el registro del sistema, bajo el asunto `historian/<id>`:

```
warning  Historian target plant-pg (Plant historian) is down: dial tcp 10.20.0.9:5432: connect: connection refused.
         Readings wait in memory, up to 50000 of them; past that they're sent from HotLoop's own history when it's back.
info     Historian target plant-pg is back after 41m12s down. What waited in memory goes first.
warning  Historian target plant-pg couldn't keep up, and its queue dropped readings taken between
         2026-10-03T10:12:40Z and 2026-10-03T10:43:19Z (182211 readings dropped since HotLoop started).
         They go out from HotLoop's own history next.
info     Historian target plant-pg caught up: 182211 readings taken between 2026-10-03T10:12:40Z and
         2026-10-03T10:43:19Z went out from HotLoop's own history.
```

La tarjeta de Ajustes muestra lo mismo en vivo. Muestra el estado (`writing`, `catching up`, `down`, `off`) y por qué está caído. Muestra cuánto está esperando y qué se debe todavía.

La puesta al día espera un minuto detrás de la lectura más reciente que se debe. También espera a que el historiador integrado se ponga al día. Una lectura que sigue en esa cola todavía no está en la base de datos. Leer más allá de ella la saltaría para siempre.

## Apague un destino, cámbielo o elimínelo

Un destino apagado no recibe nada y no se le debe nada por el tiempo que está apagado. Lo que ya se le debía sigue debiéndose. Un cambio (una contraseña nueva, una dirección nueva) reinicia el destino con los ajustes nuevos. Lo que se le debía se sigue debiendo. Eliminar un destino olvida lo que se le debía, y lo que ya contiene se queda en su base de datos.

Solo el HotLoop que sirve la interfaz escribe en los destinos. Un ayudante `--mcp-stdio` que se ejecuta a su lado no, porque todo saldría dos veces.

## PostgreSQL y TimescaleDB

```json
{"id":"plant-pg","name":"Plant historian","kind":"postgres","address":"db.plant.local","database":"plant",
 "username":"hotloop","password":"...","useTls":true}
```

- El puerto es 5432 por defecto, y la tabla `hotloop_history`. La tabla puede llevar un esquema (`history.hotloop`), que tiene que existir.
- Si la base de datos tiene la extensión TimescaleDB, la tabla que crea HotLoop es una hypertable sobre `ts`. Si no consigue convertirla, la tabla queda normal y sigue admitiendo todas las lecturas, y el registro del sistema dice por qué.
- El acceso necesita conectar, crear la tabla la primera vez e insertar en ella. Puede crear usted mismo la tabla, con las seis columnas de arriba. El acceso no necesita nada más. Un acceso que puede leer la tabla pero no insertar es un destino caído. No es uno que rechaza lecturas.
- `useTls` comprueba el certificado del servidor (`sslmode=verify-full`), mientras que `insecureSkipVerify` cifra sin comprobarlo (`sslmode=require`). Sin `useTls` la conexión no está cifrada (`sslmode=disable`).
- NaN y los infinitos entran tal cual, porque `double precision` los admite.
- Las sentencias no se preparan, así que un PgBouncer en modo transacción delante de la base de datos no da problemas.

Esta es la tabla, si prefiere crearla usted:

```sql
CREATE TABLE hotloop_history (
    ts         timestamptz      NOT NULL,
    device_id  text             NOT NULL,
    tag_name   text             NOT NULL,
    value      double precision,
    string_val text,
    quality    text             NOT NULL,
    PRIMARY KEY (device_id, tag_name, ts)
);
```

## Microsoft SQL Server

```json
{"id":"plant-sql","name":"Plant historian","kind":"sqlserver","address":"sql.plant.local","database":"plant",
 "username":"hotloop","password":"...","useTls":true}
```

- El puerto es 1433 por defecto, y la tabla `hotloop_history` en el esquema `dbo`. Un esquema delante (`history.hotloop`) se usa tal cual, y tiene que existir.
- La base de datos tiene que existir, porque HotLoop crea la tabla y no la base de datos.
- La tabla que crea HotLoop tiene `ts` como `datetime2(6)` y los nombres como `nvarchar`. Tiene `value` como `float` y `string_val` como `nvarchar(max)`. La clave primaria es `(device_id, tag_name, ts)`. Esa clave es la razón de que un nombre de tag pueda tener 380 caracteres como máximo. HotLoop rechaza uno más largo como lectura y lo dice, porque una clave agrupada puede ser de 900 bytes.
- El acceso necesita conectar, crear la tabla la primera vez e insertar en ella. Puede crear usted mismo la tabla, con esas seis columnas. Un acceso que puede leer la tabla pero no insertar es un destino caído. No es uno que rechaza lecturas.
- **NaN y los infinitos entran con su hora y su calidad y sin número.** El `float` de SQL Server no los admite, así que la lectura está y `value` es NULL.
- SQL Server cifra el propio acceso, así que la contraseña nunca viaja en claro. `useTls` cifra también las lecturas y comprueba el certificado del servidor. `insecureSkipVerify` cifra sin comprobarlo.
- Una lectura que ya está se omite, así que enviarla dos veces es una sola fila.

Esta es la tabla, si prefiere crearla usted:

```sql
CREATE TABLE dbo.hotloop_history (
    ts         datetime2(6)  NOT NULL,
    device_id  nvarchar(64)  NOT NULL,
    tag_name   nvarchar(380) NOT NULL,
    value      float         NULL,
    string_val nvarchar(max) NULL,
    quality    varchar(16)   NOT NULL,
    CONSTRAINT PK_hotloop_history PRIMARY KEY CLUSTERED (device_id, tag_name, ts)
);
```

## MySQL y MariaDB

```json
{"id":"plant-mysql","name":"Plant historian","kind":"mysql","address":"mysql.plant.local","database":"plant",
 "username":"hotloop","password":"...","useTls":true}
```

Un tipo cubre los dos. Hablan el mismo protocolo y admiten aquí las mismas sentencias, y los dos se ejecutan en la suite de pruebas.

- El puerto es 3306 por defecto, y la tabla `hotloop_history`. Un nombre con la base de datos delante (`other.hotloop`) se usa tal cual. La base de datos tiene que existir, porque HotLoop crea la tabla y no la base de datos.
- La tabla que crea HotLoop es InnoDB. Su `ts` es `DATETIME(6)` en UTC, su `value` es `DOUBLE` y su `string_val` es `LONGTEXT`. La clave primaria es `(device_id, tag_name, ts)`. Los nombres son `utf8mb4_bin`. Los nombres de tag de HotLoop distinguen mayúsculas y la ordenación por defecto de los servidores no, así que `Temp` y `TEMP` serían una sola clave. Esa clave es la razón de que un nombre de tag pueda tener 512 caracteres como máximo. HotLoop rechaza uno más largo como lectura y lo dice.
- **INSERT es el único privilegio que necesita** una vez que la tabla existe. Añada CREATE la primera vez si prefiere que HotLoop cree la tabla. HotLoop no lee la tabla, y no usa `ON DUPLICATE KEY UPDATE`, que pediría también UPDATE. Una lectura que ya está es un duplicado de la clave primaria, y HotLoop la omite.
- **NaN y los infinitos entran con su hora y su calidad y sin número.** `DOUBLE` no los admite, así que `value` es NULL.
- Un duplicado en algún otro índice único que alguien añadió no es la misma lectura. HotLoop la rechaza y lo dice, como una restricción de comprobación.
- `useTls` cifra y comprueba el certificado del servidor, mientras que `insecureSkipVerify` cifra sin comprobarlo. Sin `useTls` la contraseña tampoco viaja en claro. El acceso por defecto de MySQL 8 la envía cifrada con la clave del servidor. Aun así, cualquiera en medio puede cambiar esa clave. Indique `useTls` para todo lo que no esté en la propia red de la planta.

Esta es la tabla, si prefiere crearla usted:

```sql
CREATE TABLE hotloop_history (
    ts         DATETIME(6)  NOT NULL,
    device_id  VARCHAR(64)  CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
    tag_name   VARCHAR(512) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
    value      DOUBLE       NULL,
    string_val LONGTEXT     CHARACTER SET utf8mb4 NULL,
    quality    VARCHAR(16)  NOT NULL,
    PRIMARY KEY (device_id, tag_name, ts)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

## InfluxDB 2 y 3

```json
{"id":"plant-influx","name":"Plant historian","kind":"influxdb","address":"influx.plant.local:8086",
 "org":"plant","database":"hotloop","password":"<an API token>","useTls":true}
```

Un destino habla con InfluxDB 2 y con InfluxDB 3, por HTTP sencillo (`/api/v2/write`, protocolo de línea, marcas de tiempo en microsegundos). Los dos lo responden, así que no hay ningún driver que fijar y nada que elegir.

- El puerto es 8086 por defecto, el de InfluxDB 2. InfluxDB 3 escucha en el 8181 salvo que lo haya cambiado, así que indique el puerto.
- `database` es el bucket. `org` es la organización de InfluxDB 2, y InfluxDB 2 exige una. Sin ella cada escritura es un 400 que lo dice, y el destino está caído con ese mensaje. InfluxDB 3 no tiene organizaciones, así que omítala.
- `password` es el token de la API, y necesita escritura en el bucket (InfluxDB 2) o en la base de datos (InfluxDB 3). HotLoop no crea el bucket. Un bucket que no está es un 404, que es el destino caído y no lecturas rechazadas. InfluxDB 3 crea una base de datos cuando se escribe en ella.
- `table` es la medición, `hotloop_history` salvo que diga otra cosa.
- Una lectura es un punto. El dispositivo y el tag son tags, así que cada tag de HotLoop es una serie. El número (`value`) o el texto (`string_val`) y la calidad (`quality`) son campos. Enviar una lectura dos veces la sobrescribe.
- **NaN y los infinitos entran con su hora y su calidad y sin el campo `value`.** El protocolo de línea no puede escribirlos.
- InfluxDB fija el tipo de un campo para siempre (por shard en la 2, por columna en la 3). Suponga que otra cosa ya escribió un número en `string_val` o texto en `value`. Entonces las lecturas de HotLoop del otro tipo se rechazan, se cuentan y se nombran en el registro del sistema. El resto entra.
- Un 401 o un 403 es el destino caído y no un rechazo. Significa un token que HotLoop no conoce, o uno que no puede escribir. HotLoop no tira nada, y las lecturas entran en el momento en que el token es correcto.
- `useTls` cambia a `https` y comprueba el certificado, y `insecureSkipVerify` no lo comprueba.

### Desde el chart

Un despliegue puede nombrar su InfluxDB, para que nadie tenga que añadirlo en Ajustes. En el chart es `historian.influx`: `address` (host:port), `database` (el bucket), `org` y `existingSecret` con el token de la API. Está activado por defecto y espera una dirección, igual que el publicador de Edge espera un broker. Al arrancar, HotLoop crea un destino llamado según `historian.influx.id`. Es `influxdb` salvo que lo cambie. Si el destino ya existe, HotLoop lo actualiza.

El chart es dueño de lo que nombra: la dirección, el bucket, la organización y el token. Un destino que alguien apagó en Ajustes sigue apagado. El Unified namespace starter de la App Store de EmberNET los rellena. Usa el InfluxDB que instala junto a HotLoop y Grafana, así que el historial llega donde lee Grafana.

## API de Kafka (flujo de eventos)

Un destino Kafka es un flujo y no una base de datos. Cada lectura que guarda el historiador va a un tema de Kafka. Dele un segundo tema, y cada línea que HotLoop escribe en su propio registro del sistema va también allí. Eso abarca alarmas, dispositivos que se conectan y se caen, y cambios de configuración. Habla la API de Kafka, así que Apache Kafka, Redpanda y cualquier otra cosa que responda a ese protocolo lo admiten. Usa la misma cola y la misma puesta al día desde el historial propio de HotLoop que todo otro destino. Hace también la misma promesa: un broker caído no frena nada.

```json
{"id":"plant-stream","name":"Plant event stream","kind":"kafka","address":"kafka1.plant.local:9093,kafka2.plant.local:9093",
 "table":"hotloop.tags","username":"hotloop","password":"...","useTls":true,
 "options":{"sasl":"scram-sha-512","caCert":"-----BEGIN CERTIFICATE-----...","eventsTopic":"hotloop.events"}}
```

- `address` es una lista de brokers, separados por comas, puerto 9092 salvo que se indique. Uno basta para empezar, porque el broker dice dónde están los demás.
- `table` es el tema de las lecturas (`hotloop.tags` salvo que diga otra cosa). `options.eventsTopic` es el tema de los eventos. Es `hotloop.events` cuando añade el destino desde el formulario o lo omite en la llamada a la API. Está vacío si no quiere eventos. Los dos no pueden ser el mismo tema.
- HotLoop crea los temas si no están, con las particiones y la replicación por defecto del propio broker. Un acceso que no puede crearlos es un destino caído con el motivo del broker. Cree primero los temas si el suyo no puede.
- `options.sasl` es `scram-sha-512`, `scram-sha-256` o `plain`, con el `username` y el `password`. PLAIN envía la contraseña tal cual, así que HotLoop lo rechaza sin `useTls`. Un acceso que el broker rechaza está **caído**, con «the broker refused the login» en el estado. Nunca es «rechaza lecturas».
- `useTls` comprueba el certificado del broker, y un certificado de su propia CA va en `options.caCert` como PEM. `insecureSkipVerify` cifra sin comprobar.
- TLS mutuo, Kerberos, OAuth y un registro de esquemas se configuran del mismo modo, en las secciones de abajo.

### Iniciar sesión

Todo lo de aquí está en el mismo formulario que el resto (Ajustes, Destinos del historiador), y en el mismo cuerpo de la API. HotLoop escribe los secretos y nunca los lee de vuelta, y la API dice cuáles están guardados (`secretsSet`). Un secreto omitido en una actualización se queda como está, y `""` lo borra. HotLoop los sella con la clave de `HOTLOOP_SECRET_KEY_FILE`, igual que la contraseña.

**TLS mutuo.** Úselo para un broker que pide un certificado a cada cliente (`ssl.client.auth=required`). Ponga el certificado de cliente, y toda cadena detrás, en `options.clientCert` como PEM. Ponga su clave en `secrets.clientKey`. Funciona con o sin un acceso SASL encima, y necesita `useTls`. Un broker que quiere un certificado y no recibe ninguno está **caído**, con sus propias palabras (`tls: certificate required`).

```json
{"kind":"kafka","address":"kafka.plant.local:9095","useTls":true,
 "options":{"caCert":"-----BEGIN CERTIFICATE-----...","clientCert":"-----BEGIN CERTIFICATE-----..."},
 "secrets":{"clientKey":"-----BEGIN PRIVATE KEY-----..."}}
```

**Kerberos (SASL/GSSAPI).** `options.sasl` es `gssapi`. `username` es el principal, `user` o `user@REALM`. Indique el realm en `options.kerberosRealm` (o escríbalo en el principal) y el KDC en `options.kerberosKdc`, `host` o `host:port` (88 si no se indica), y HotLoop escribe el `krb5.conf`; o pegue un `krb5.conf` completo propio en `options.kerberosConfig`, que prevalece. El nombre de servicio del broker es `kafka` salvo que `options.kerberosService` diga otra cosa, y el ticket que pide HotLoop es `service/broker-host`, con el host exactamente como lo anuncia el broker. Inicie sesión con la `password`, o con un keytab en `secrets.keytab` (el archivo keytab, en base64). Funciona sobre TLS (`SASL_SSL`) y sin él (`SASL_PLAINTEXT`). Un KDC que rechaza el principal deja el destino **down**, con el motivo del KDC.

```json
{"kind":"kafka","address":"kafka.plant.local:9093","username":"hotloop","useTls":true,
 "options":{"sasl":"gssapi","kerberosRealm":"PLANT.EXAMPLE","kerberosKdc":"kdc.plant.local"},
 "secrets":{"keytab":"BQIAAAA..."}}
```

**OAuth (SASL/OAUTHBEARER).** Defina `options.sasl` como `oauthbearer`. HotLoop es un cliente de su proveedor de identidad, y sirve cualquiera que admita la concesión de credenciales de cliente (Keycloak, Entra ID, Okta). `username` es el id de cliente y `options.oauthTokenUrl` es el endpoint del token. `secrets.oauthSecret` es el secreto del cliente, y `options.oauthScope` es un ámbito opcional. HotLoop toma un token cuando una conexión inicia sesión y lo conserva hasta que está a punto de terminar. Necesita `useTls`, porque un token bearer vale tanto como una contraseña para quien lo lea. Un secreto que el proveedor de identidad rechaza está **caído** con su respuesta. Un token que el broker no acepta es cosa del broker.

```json
{"kind":"kafka","address":"kafka.plant.local:9096","username":"hotloop-kafka","useTls":true,
 "options":{"sasl":"oauthbearer","oauthTokenUrl":"https://idp.plant.local/realms/plant/protocol/openid-connect/token"},
 "secrets":{"oauthSecret":"..."}}
```

### Escribir a través de un registro de esquemas

Indique `options.registryUrl` y los registros llevan su esquema por número, como los escriben los serializadores de Confluent, así que los consumidores propios de Confluent, ksqlDB, Flink, Spark y kcat los leen sin código nuestro. Funciona con cualquier registro que hable la API REST de Confluent: Confluent Schema Registry, Apicurio Registry (su dirección `/apis/ccompat/v7`), Karapace, el de Redpanda.

- `options.registryFormat` es `avro` (el valor por defecto cuando hay una URL de registro), `json` (JSON Schema) o `protobuf`.
- `options.registryUser` y `secrets.registryPassword` son el acceso básico del registro, cuando lo tiene.
- HotLoop registra sus esquemas bajo `<topic>-value` (el nombre de asunto por defecto del registro) cada vez que el destino conecta. Registrar lo que el registro ya tiene no hace nada. Si el asunto tiene un esquema con el que este choca, el destino está **caído** con las palabras del registro. No escribe registros que nadie pueda leer.
- Con `https`, el `caCert` y el `insecureSkipVerify` del destino se aplican también al registro.

El valor de cada registro es el formato de cable: el byte `0`, el id de esquema de 4 bytes del registro (big endian), para Protobuf el índice de mensaje `0`, y luego la carga: Avro binario, Protobuf o, para JSON Schema, el mismo JSON de arriba. La clave sigue siendo `deviceId/tag`. `content-type` dice `application/avro`, `application/x-protobuf` o `application/json`.

Los esquemas dicen lo mismo que el JSON, campo por campo. Una lectura es `ts` (`timestamp-micros` en Avro, `ts_micros` en Protobuf, una cadena de fecha y hora en JSON Schema), `deviceId`, `tag`, `value` (anulable), `text` (anulable), `nonFinite`, `quality` y `unit`; un evento es `at`, `severity`, `category`, `subject`, `actor`, `message` y `detail`, que es el JSON que la línea llevaba como texto en Avro y Protobuf. Un campo solo se añade, con un valor por defecto, así que un registro configurado con compatibilidad hacia atrás sigue aceptándolos.

Avro es el codificador propio de HotLoop sobre [hamba/avro](https://github.com/hamba/avro) (MIT); Protobuf se escribe con la codificación de cable de la biblioteca protobuf de Go.

**Lo que llega al tema de lecturas.** HotLoop escribe un objeto JSON por lectura. La clave es `deviceId/tag`, así que las lecturas de un tag se mantienen en orden en una partición:

```json
{"ts":"2026-10-31T12:00:00.123456Z","deviceId":"press-01","tag":"Zone1_Temp","value":21.5,"quality":"good","unit":"°C"}
{"ts":"2026-10-31T12:00:00Z","deviceId":"press-01","tag":"Program","value":null,"text":"Grade A","quality":"good"}
{"ts":"2026-10-31T12:00:00Z","deviceId":"press-01","tag":"Speed","value":null,"nonFinite":"NaN","quality":"bad"}
```

Un número es `value`, y el texto es `text` con `value` nulo. JSON no puede llevar NaN ni un infinito, así que esos dicen `nonFinite` (`NaN`, `+Inf`, `-Inf`) y `value` es nulo. HotLoop solo añade un campo a esto y nunca cambia uno. Las cabeceras son `hotloop-type: reading` y `content-type: application/json`. La marca de tiempo propia del registro es cuando se produjo, y la hora de la lectura es `ts`.

**Lo que llega al tema de eventos.** HotLoop escribe un objeto JSON por línea del registro del sistema. La clave es su sujeto, o su categoría cuando no tiene, y la cabecera es `hotloop-type: event`:

```json
{"at":"2026-10-31T12:00:00.456Z","severity":"warning","category":"alarm","subject":"press-01/Zone1_Temp",
 "actor":"system","message":"Zone 1 is over 250","detail":{"limit":250,"value":251.5}}
```

`detail` es el JSON que llevaba la línea, como JSON, o texto cuando no era JSON. HotLoop deja fuera las líneas sobre los propios destinos del historiador, porque un broker caído se informaría de su caída a sí mismo.

**Las lecturas son al menos una vez, y los eventos son de mejor esfuerzo.**

- Lecturas: todas las réplicas sincronizadas del broker confirman la entrega. La puesta al día tras una caída se solapa con lo que salió antes, así que una lectura puede llegar dos veces. `deviceId`, `tag` y `ts` nombran un duplicado, y un consumidor al que le importe descarta la repetición. Una lectura que nunca llega al broker se debe y se envía desde el propio historial de HotLoop, como en una base de datos.
- Los eventos son el flujo en vivo, sin historial con el que ponerse al día. Uno producido mientras el broker está ausente, o pasado un búfer lleno, se pierde. El estado del destino lo cuenta (`eventsLost`), y la tarjeta de Ajustes lo dice.
- Un broker que desaparece en mitad de una escritura deja el destino **caído** en 25 segundos. Las lecturas de esa escritura se deben. De otro modo franz-go esperaría indefinidamente una escritura de la que no puede demostrar que no llegó. HotLoop le deja rendirse, y por eso es posible un duplicado.
- Una lectura mayor de lo que puede ser un mensaje es una que el broker nunca aceptará. HotLoop la rechaza por sí mismo, la cuenta y la nombra en el registro del sistema. El resto de su lote sigue saliendo.

## Azure Event Hubs y Microsoft Fabric

Envíe lecturas a Azure Event Hubs, o a un Eventstream de Microsoft Fabric por su endpoint personalizado. Los dos responden con la API de Kafka en el puerto 9093. Son dos tipos, `eventhubs` y `fabric`. Todo lo anterior vale para ellos. El JSON del tema, la cola, la puesta al día y la promesa de al menos una vez son iguales. Lo que le resuelven es el acceso.

```json
{"id":"cloud","name":"Plant to Azure","kind":"eventhubs",
 "password":"Endpoint=sb://plant.servicebus.windows.net/;SharedAccessKeyName=send;SharedAccessKey=...;EntityPath=press-line"}
```

- La contraseña es la **cadena de conexión** que da Azure para el event hub. Está en Ajustes, Políticas de acceso compartido. Para Fabric, es el endpoint personalizado del Eventstream, pestaña Kafka. HotLoop lee el espacio de nombres de `Endpoint=` y el hub de `EntityPath=`, así que la cadena sola es un destino completo. Indique también `address` (`name.servicebus.windows.net`) y `table` (el hub) cuando la cadena es la del espacio de nombres. No tiene `EntityPath`.
- TLS está activado, el acceso es SASL PLAIN con el usuario `$ConnectionString`, y el puerto es el 9093. Nada de eso se puede cambiar en estos tipos, y `insecureSkipVerify` se ignora.
- **El event hub tiene que existir.** Azure no crea uno cuando un cliente Kafka lo pide, así que HotLoop no lo intenta. Un hub que no está es el destino caído, con «there is no event hub named ...». Conecta solo en cuanto se crea el hub.
- El flujo del registro del sistema (`eventsTopic`) está desactivado salvo que lo defina por la API con un segundo hub que haya creado.
- El productor pide a todas las réplicas que confirmen. No pide una escritura idempotente. Un reintento puede llegar dos veces, lo que el flujo ya dice: `deviceId`, `tag` y `ts` lo nombran.
- Basta una política de acceso compartido con **Send**. Un espacio de nombres del nivel Basic no tiene endpoint Kafka en absoluto (límite de Azure), así que use Standard o superior.

**Verificado:** el acceso, la cadena de conexión, el hub que falta y el contrato del destino, contra Apache Kafka 4.4.0. El contrato abarca caída, reinicio, broker colgado y retención. El broker funcionó con TLS, el acceso `$ConnectionString` y la creación automática de temas desactivada. **Siguiente:** el mismo contrato contra un espacio de nombres de Azure Event Hubs y un Eventstream de Fabric.

## Amazon S3 y almacenes compatibles con S3

Puede escribir lecturas como objetos en Amazon S3 o en cualquier cosa que hable su API. Eso abarca Garage (el almacén que ejecuta la propia EmberNET), MinIO, Ceph, Wasabi y Cloudflare R2. Cada lote es un objeto de JSON delimitado por saltos de línea, con una lectura por línea. Es el mismo JSON que el tipo Kafka pone en un tema (vea más arriba). Así que lo que lee uno lee el otro, y Athena, Fabric, Spark y DuckDB lo leen tal como está.

```json
{"id":"archive","name":"Plant archive","kind":"s3","address":"","database":"plant-archive","table":"hotloop",
 "username":"AKIA...","password":"<secret access key>","options":{"region":"us-east-2"}}
```

- `address` es el endpoint. Vacío significa Amazon S3 en `options.region` (`s3.us-east-2.amazonaws.com`, por TLS). Un almacén propio es `host:port`, con `useTls` activado o no según esté configurado. Los endpoints propios de Amazon ponen el bucket en el nombre del host. Todos los demás endpoints lo ponen en la ruta, que es lo que quieren Garage y MinIO.
- `database` es el bucket y `table` es la carpeta dentro de él (`hotloop` salvo que diga otra cosa). El bucket tiene que existir, porque HotLoop no crea ninguno.
- `username` es el id de la clave de acceso y `password` la clave de acceso secreta. La clave necesita `s3:PutObject` y `s3:ListBucket`, porque HotLoop mira el bucket al conectar, y escribe.
- `options.region` es la región para la que se firma la petición, `us-east-1` salvo que diga otra cosa. Garage responde solo a la región con la que se configuró, y lo dice.
- La CA de un almacén con un certificado propio va en `options.caCert`, como para Kafka.

**Qué aspecto tienen las claves:** `hotloop/dt=2026-12-06/hh=14/20261206T143000.123456Z-1a2b3c4d.jsonl`. La carpeta y la hora son las de la primera lectura del lote (UTC). La cola son ocho dígitos hexadecimales del hash del propio lote. El mismo lote enviado dos veces es la misma clave y se sustituye a sí mismo. La puesta al día tras una caída se solapa con lo que salió en vivo. Un lote que solo se solapa es otro objeto, así que el flujo es al menos una vez, como el del tipo Kafka. `deviceId`, `tag` y `ts` nombran un duplicado. Las carpetas `dt=` y `hh=` son lo que Athena y Spark leen como particiones.

Una clave incorrecta es el destino caído. También lo es un secreto incorrecto, una región incorrecta y un bucket que no está. El estado dice lo que dijo S3. HotLoop no lleva ningún SDK de Amazon. HotLoop firma las peticiones con Signature Version 4 por sí mismo, y su prueba somete al firmante a los ejemplos resueltos del propio Amazon.

**Verificado:** el contrato completo del destino, los rechazos de acceso y de región, y cada objeto leído de vuelta, contra Garage 2.4.1. El contrato abarca caída, reinicio, almacén colgado y retención. El firmante se comprobó contra dos ejemplos de la documentación de Amazon. **Siguiente:** el mismo contrato contra el propio Amazon S3.

HotLoop habla la API de Kafka a través de [franz-go](https://github.com/twmb/franz-go) (BSD-3-Clause), con su paquete de Kerberos sobre [gokrb5](https://github.com/jcmturner/gokrb5) (con licencia permisiva) y golang.org/x/oauth2 (BSD-3-Clause) para el token de OAuth, todo citado en `NOTICE`. Añadió unos 5 MiB al binario.

## Contra qué se ha probado

Cada tipo de destino se ha ejecutado contra la base de datos o el broker reales, con una caída cortada y restaurada de verdad: el destino acaba con exactamente lo que tiene HotLoop, un reinicio mientras está caído se pone al día en el siguiente arranque, y un destino que se cuelga no retiene ni el sondeo ni el historiador integrado.
