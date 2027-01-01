---
title: "Gobernar una instancia de Cascade"
description: "Variables, carpetas, ejecuciones anotadas, redacción, insights, secretos externos y envío de logs, para una planta con muchos flujos de trabajo."
---

Mantenga bajo control una pila creciente de workflows. Esta página cubre ajustes compartidos, carpetas, ejecuciones con anotaciones, redacción, números a lo largo del tiempo, secretos externos, envío de registros y un lugar para datos grandes. Todo lo de aquí es gratuito y está en cada versión.

Cada endpoint nombrado abajo está en el documento OpenAPI de `/api/v1/openapi.json`. Cada uno tiene una prueba que lo llama, en SQLite y en Postgres.

## Variables

En el editor, busque Variables en la barra superior. Las de toda la instancia están arriba y las de cada proyecto bajo su nombre, y el editor ofrece solo lo que permite su rol.

Una variable es un valor con nombre que un workflow lee como `vars.NAME`. Ejemplos son un techo de consigna, el nombre de una planta o una URL base que difiere entre la línea piloto y la real.

```yaml
- name: Check limit
  type: core.if
  version: 1
  params:
    condition: "{{ item.json.temp > toNumber(vars.TEMP_LIMIT) }}"
```

- Una variable es **de toda la instancia** o pertenece a **un proyecto**. Cuando las dos tienen un nombre, gana la del proyecto, y solo para los flujos de trabajo de ese proyecto.
- Un valor es texto, de hasta 8 KiB. Use `toNumber(vars.X)` cuando necesite un número.
- Un nombre son letras, dígitos y guiones bajos, de hasta 64 caracteres, y empieza con una letra o un guion bajo, porque tiene que leerse como `vars.NAME`.
- **Las variables no son secretos.** Cualquiera que pueda leer el proyecto lee sus variables, y el valor queda en los datos de la ejecución. Una contraseña, un token o una clave van en la Credential vault, o en un almacén de secretos externo (abajo).
- Una ejecución lee sus variables cuando empieza, y otra vez si se reanuda tras una espera o un reinicio. Un cambio llega a la siguiente ejecución, no a una que ya está en medio de un paso. Un nombre que no existe se lee como nada, no como un error.

| Llamada | Qué hace |
|---|---|
| `GET /api/v1/variables` | Las variables de la instancia y las de los proyectos que puede leer; `?project=` limita a un proyecto. |
| `POST /api/v1/variables` | Crea una. Con `projectId` es del proyecto, sin él es de toda la instancia. |
| `PUT /api/v1/variables/{variable}` | Cambia su nombre y su valor. |
| `DELETE /api/v1/variables/{variable}` | La elimina. |

Quién puede usarlas: en un proyecto, el permiso `variable.read` las lista y `variable.create`, `variable.update` y `variable.delete` las cambian. Los lectores y operadores leen, los editores y administradores cambian. Cualquiera con sesión iniciada puede leer las variables de toda la instancia, porque el workflow de cualquier proyecto puede leerlas. Solo un propietario o administrador de la instancia las cambia. Un rol personalizado puede llevar cualquiera de esos cuatro permisos. Los cambios quedan en el registro de auditoría como `variable.created`, `variable.updated` y `variable.deleted`, con el nombre y nunca el valor.

## Carpetas

En el editor: la lista de workflows son las carpetas. Cree una con New folder y anídela con Add subfolder, y mueva un workflow desde la lista, en su propia fila. Elegir una carpeta al crear un workflow lo pone allí.

Las carpetas agrupan los flujos de trabajo de un proyecto y se anidan, como se organiza una planta: área, línea, celda.

- Una carpeta está en un proyecto. Los nombres son únicos entre las carpetas contiguas, y un nombre tiene hasta 100 caracteres.
- Las carpetas se anidan hasta 10 niveles.
- Un flujo de trabajo está en una carpeta o en la raíz de su proyecto. Guardar una versión nueva no lo mueve.
- Una carpeta con workflows o carpetas dentro no se puede borrar (409), así que ningún workflow desaparece con una carpeta. Una carpeta no se puede mover dentro de sí misma ni de una de sus subcarpetas, y no se puede mover a otro proyecto.

| Llamada | Qué hace |
|---|---|
| `GET /api/v1/folders` | Las carpetas de los proyectos que puede leer, en plano, cada una con su `parentId`; `?project=` limita. |
| `POST /api/v1/folders` | Crea una en `projectId`, dentro de `parentId` o en la raíz. |
| `PATCH /api/v1/folders/{folder}` | La renombra, o la mueve con `parentId` (cadena vacía para la raíz). |
| `DELETE /api/v1/folders/{folder}` | Elimina una carpeta vacía. |
| `PUT /api/v1/workflows/{workflow}/folder` | Pone un flujo de trabajo en una carpeta, o en la raíz con un `folderId` vacío. |
| `GET /api/v1/workflows?folder=` | Los flujos de trabajo de una carpeta, o `folder=none` para la raíz de cada proyecto. |

Cada flujo de trabajo que devuelve la API indica su `folderId`. Los permisos `folder.read`, `folder.create`, `folder.update` y `folder.delete` funcionan como los de las variables, y mover un flujo de trabajo requiere `workflow.update`. Los cambios de carpeta están en el registro de auditoría, y los movimientos como `workflow.moved`.

## Anotaciones de ejecuciones

En el editor, la página de cada ejecución tiene un cuadro Annotation con un pulgar arriba o abajo, una nota y etiquetas. La lista de ejecuciones filtra por etiqueta y por voto.

Una persona puede decir algo sobre una ejecución después de que ocurra, con un pulgar arriba o abajo, una nota y etiquetas para encontrarla. Aquí van notas como "Primer lote bueno tras el cambio de matriz" y etiquetas como `scrap`.

```sh
curl -X PUT $CASCADE/api/v1/executions/$RUN/annotation -H "Authorization: Bearer $KEY" \
  -d '{"vote":"up","note":"first good batch after the die change","tags":["die-change","first-shift"]}'
```

- Un voto es `up`, `down` o vacío. Una nota tiene hasta 2000 caracteres. Una ejecución tiene hasta 20 etiquetas, de 1 a 40 caracteres cada una, sin caracteres de control, listadas una sola vez.
- `PUT` reemplaza toda la anotación, así que envíe todo lo que quiera conservar. Una anotación que no dice nada equivale a ninguna. `DELETE /api/v1/executions/{execution}/annotation` la borra.
- Cada ejecución que devuelve la API lleva su anotación, y el listado la lleva en cada fila. `GET /api/v1/executions?tag=scrap` y `?vote=down` filtran, y se combinan con los demás filtros.
- La anotación registra quién la dejó y cuándo, a partir de la misma identidad que usa el registro de auditoría.
- Anotar requiere el permiso `execution.annotate`, que tienen los operators, editors y admins y no los viewers. Los viewers leen las anotaciones.
- Una anotación desaparece cuando se borra su ejecución. El registro de auditoría conserva `execution.annotated` y `execution.annotation_cleared` con el voto y las etiquetas. Registra que se dejó una nota, y deja fuera las palabras de la nota.

## Conservar las ejecuciones terminadas

En el editor: Ajustes, Conservar las ejecuciones terminadas durante (días). Por la API: `PATCH /api/v1/settings` con `{"retentionDays": 90}`, que requiere el permiso `instance.settings` como el resto de los ajustes.

Por defecto, cada ejecución terminada se conserva para siempre, como siempre. Introduzca un número de días y un principal borra las ejecuciones terminadas (con éxito, con error o canceladas) que terminaron hace más tiempo que eso. Borra también sus datos de pasos, una vez por hora. 0 lo desactiva otra vez.

- Una ejecución en cola, en curso o en espera nunca se toca. Tampoco una ejecución cuyo padre sigue en marcha, porque el padre va a preguntar qué hizo.
- Cada lote de hasta 500 ejecuciones es su propia transacción. Escribe una fila `execution.pruned` en el registro de auditoría, con cuántas se fueron y la fecha de corte. Cambiar el ajuste escribe `instance.retention`.
- Todos los mains ejecutan la pasada, y dos a la vez solo encuentran menos que hacer.
- La limpieza de blobs sigue en la misma pasada. Se ejecuta una vez por hora tenga o no activada la retención, así que también se limpia una ejecución borrada a mano. Vea "Blob cleanup" más abajo.

## Limitar una clave de API

En el editor: Ajustes, Peticiones de API por clave por minuto. Por la API: `PATCH /api/v1/settings` con `{"apiRateLimit": 120}`, con el permiso `instance.settings`.

Por defecto una clave puede llamar tan a menudo como quiera. Fije un número y cada clave de API hace ese número de peticiones por minuto. Cada agente que inicia sesión por MCP con una clave hace el mismo número. Una llamada por encima del límite recibe `429` con una cabecera `Retry-After` que dice cuántos segundos esperar. Cada clave tiene su propia cuenta, así que un script desbocado no puede agotar la de otra. Las personas con sesión en el editor no están sujetas a él.

La cuenta es la de cada proceso, porque eso es lo que protege al proceso. Con tres principales, una clave hace hasta el triple de ese número, repartido entre ellos. Un cambio del ajuste llega a cada principal en cinco segundos. Cambiarlo escribe `instance.api_rate_limit` en el registro de auditoría, con el número antiguo y el nuevo.

Un webhook tiene su propio límite, definido en el disparador, y una cuenta se bloquea tras contraseñas incorrectas repetidas; ninguno de los dos cambia.

## Copia de seguridad y restauración

```
hotloop-cascade backup /backups/2026-11-20
hotloop-cascade restore /backups/2026-11-20
```

`backup` escribe un directorio nuevo. Contiene una copia coherente de la base de datos SQLite, tomada mientras el servidor funciona, con `VACUUM INTO`. Contiene también el archivo de clave que sella cada credencial guardada, los archivos de blobs y `manifest.json` con el SHA-256 de cada uno. Toma los mismos ajustes `--database`, `--key-file` y `--blob-dir` que el servidor, de las mismas variables de entorno. El directorio no debe existir todavía, o debe estar vacío; una copia de seguridad nunca se mezcla con una antigua. Sin archivo de clave no hay copia, porque una base de datos sin su clave tiene credenciales que nadie puede leer.

`restore` los devuelve, y primero hay que detener el servidor. Comprueba cada archivo contra el manifiesto antes de escribir nada, así que una copia dañada o incompleta no cambia nada. Deja intacta una base de datos, o un archivo de clave distinto, que ya esté allí. `--replace` indica que usted quiere sobrescribir. Arranque el servidor después y pondrá el esquema al día. Rechaza una copia hecha por una versión más nueva que la suya.

PostgreSQL: `backup` escribe la clave, los blobs y el manifiesto. Imprime el comando `pg_dump --format=custom` que hace la mitad de la base de datos, porque ese programa es de PostgreSQL y la imagen de Cascade no lo incluye. `restore` devuelve la clave y los blobs e imprime el comando `pg_restore`. Los blobs guardados en S3 o Azure no se copian; haga la copia del bucket allí.

Antes de actualizar a una versión que migra, haga una. Las migraciones solo avanzan, así que volver a la imagen antigua necesita la copia de seguridad.

## Políticas de redacción de ejecuciones

En el editor: Ajustes, Redacción crea las políticas. Un flujo de trabajo elige una en el panel lateral del editor sin nada seleccionado, en Ajustes del flujo de trabajo.

La Credential vault ya mantiene los secretos fuera de todo lo que guarda una ejecución. Una política de redacción cubre datos que no son una credencial pero no pertenecen al historial de ejecuciones. Ejemplos son un número de credencial, el nombre de un operador o un número de tarjeta que llegó en un webhook.

Una política es un nombre y unas reglas:

- **fields**: nombres de clave de los elementos. Una clave que nombra una política tiene todo su valor sustituido por `[redacted]`, a cualquier profundidad, sea cual sea el tipo del valor. La coincidencia ignora mayúsculas y minúsculas, y `*` y `?` funcionan como comodines, así que `*secret*` toma `plant_secret` y `SecretKey`.
- **patterns**: expresiones regulares, en la sintaxis RE2 de Go. Cada coincidencia dentro de cualquier texto se sustituye por `[redacted]`. Un patrón que coincide con el texto vacío se rechaza.
- **steps**: opcional. La política cubre solo los pasos listados, y vacío significa todos los pasos.
- **appliesToAll**: opcional. La política cubre todos los flujos de trabajo, la nombren o no.

Un flujo de trabajo elige una por su nombre en sus ajustes:

```yaml
settings:
  redaction: Badges
```

Qué hace y cuándo:

- Se ejecuta **cuando termina la ejecución**, en la misma transacción que la marca como terminada: correcta, fallida o detenida. Hasta entonces la ejecución tiene sus datos reales, porque el siguiente paso los necesita y un reinicio se reanuda desde ellos. Una ejecución en espera sigue teniendo sus datos reales.
- Depura la salida almacenada de cada paso, el mensaje de error almacenado de cada paso, el error propio de la ejecución y una respuesta de webhook almacenada. No toca el contenido de los archivos: una política lee datos de elementos, y un archivo es una referencia a bytes.
- Una repetición o un reintento desde la mitad de esa ejecución parte de lo almacenado, así que una repetición ve los valores depurados. Los elementos del disparador del workflow están en la salida del primer paso, y también se depuran.
- Lee el workflow tal como lo tenía esa ejecución. Editar un workflow, o la política, nunca cambia una ejecución que ya terminó.
- Un workflow que nombra una política que no existe **falla cerrado**. Sus ejecuciones no guardan ningún dato de elementos, igual que el ajuste de guardado `metadata`. Los `problems` del workflow lo dicen. Una política ausente nunca debe significar datos conservados que alguien quería depurar.
- Una política que nombran flujos de trabajo no se puede eliminar (409), y su nombre no puede cambiar. Las reglas sí.

| Llamada | Qué hace |
|---|---|
| `GET /api/v1/redaction-policies` | Todas las políticas. Cualquier persona con sesión iniciada puede leerlas, porque quienes escriben flujos de trabajo necesitan los nombres. |
| `POST /api/v1/redaction-policies` | Crea una. |
| `PUT /api/v1/redaction-policies/{policy}` | Reemplaza su descripción y sus reglas. |
| `DELETE /api/v1/redaction-policies/{policy}` | Elimina una que ningún flujo de trabajo nombre. |

Crear, cambiar y eliminar una política requiere el permiso de instancia `redaction.manage`, que tienen los propietarios y los administradores. Cada una está en el registro de auditoría como `redaction.created`, `redaction.updated` y `redaction.deleted`.

## Insights

En el editor: Insights, en la barra superior. Elija una ventana, un proyecto y un workflow. La página muestra los totales, una gráfica y una tabla por día, y una tabla por workflow.

`GET /api/v1/insights` suma las ejecuciones de una ventana, por día y por workflow. Informa de cómo terminaron y cuánto tardaron.

```sh
curl "$CASCADE/api/v1/insights?from=2026-10-10&to=2026-10-14&project=$PROJECT" -H "Authorization: Bearer $KEY"
```

- `from` y `to` son una hora RFC 3339 o una fecha (medianoche UTC). Sin ninguno, son los últimos siete días hasta ahora. Lo máximo que responde son 366 días.
- `project` y `workflow` lo acotan. Sin ellos cuenta todos los proyectos en los que quien llama puede leer ejecuciones, así que los números de cada persona son los suyos.
- Una ejecución cuenta en el día UTC en que se creó.
- `totals` y cada fila de `days` y `workflows` llevan `total`, `succeeded`, `failed`, `canceled` y `unfinished` (en cola, en curso o en espera). También llevan `failureRate`, y el tiempo medio y el más largo de ejecución en milisegundos sobre las ejecuciones que tienen inicio y fin.
- `failureRate` es fallidas entre correctas más fallidas. Una ejecución cancelada no es un fallo y una sin terminar todavía no se ha decidido, así que ninguna entra. Es 0 cuando nada ha terminado en un sentido ni en otro.
- `days` lista cada día UTC de la ventana, con ceros para un día en que no se ejecutó nada, así que una gráfica no tiene huecos. `workflows` contiene los 50 más ocupados, el más ocupado primero.

Lee las mismas filas de ejecución que la lista de ejecuciones. Por eso necesita el permiso `execution.read` y una clave con ese alcance.

## Secretos externos

En el editor: Settings, External secrets. Añada un proveedor y pruébelo con una ruta de la misma tarjeta. La tarjeta también muestra el aspecto de la referencia.

El campo secreto de una credencial puede apuntar a un secreto guardado en HashiCorp Vault u OpenBao. Entonces la credencial no guarda ningún secreto. Rote la contraseña en el almacén y cada workflow usa la nueva en su siguiente ejecución. Nadie edita una credencial. Una copia de su base de datos nunca contiene la contraseña.

Una referencia se ve así, en cualquier campo secreto de una credencial:

```
secret://bao/plant/line-3/db#password
```

Ese es el proveedor llamado `bao`, el secreto en `plant/line-3/db` y su clave `password`. La credencial guarda ese texto, sellado como cualquier secreto. Nada de lo que señala se guarda aquí. El valor se lee cuando una ejecución abre la credencial y se mantiene en memoria durante el tiempo de caché del proveedor. Se depura de todo lo que guarda la ejecución, igual que una contraseña de la Credential vault. Solo los campos secretos admiten referencias. Una referencia escrita en un campo que no es secreto es solo texto.

### Configurar un proveedor

Un proveedor es el servidor, cómo inicia sesión Cascade en él y dónde puede leer. Un propietario o administrador de la instancia crea, cambia y elimina uno, con el permiso `secrets.manage`. Requiere una persona con sesión iniciada, no una clave de API.

```sh
curl -X POST $CASCADE/api/v1/secret-providers -H "X-CSRF-Token: ..." -d '{
  "name": "bao",
  "address": "https://bao.plant.example:8200",
  "authMethod": "approle", "roleId": "...", "secretId": "...",
  "allowedPaths": ["plant"]
}'
```

| Campo | Qué hace |
|---|---|
| `name` | De 1 a 40 letras minúsculas, dígitos y guiones. Está en cada referencia, así que no puede cambiar después. |
| `address` | La URL del servidor. |
| `mount`, `kvVersion` | Dónde está montado el motor KV (`secret` de forma predeterminada) y si es la versión 1 o 2 (2 de forma predeterminada). |
| `namespace` | Se envía como `X-Vault-Namespace`, para un espacio de nombres del servidor. |
| `authMethod` | `token` con `token`, o `approle` con `roleId` y `secretId`. `authMount` es donde está montado AppRole (`approle` de forma predeterminada). AppRole inicia sesión por sí mismo y otra vez cuando se agota su token. |
| `caCert` | Una autoridad certificadora PEM en la que confiar para el servidor, cuando su certificado no es de una en la que confíe el sistema. |
| `allowedPaths` | **Obligatorio.** Los únicos lugares desde los que puede leer una referencia. `plant` permite `plant` y todo lo que hay bajo él, y no `plantation`. |
| `projects` | Opcional. Los únicos proyectos que pueden usar el proveedor. Si se deja vacío, puede cualquier proyecto. |
| `cacheSeconds` | Cuánto tiempo se mantiene en memoria un secreto leído, de 0 a 3600. 30 de forma predeterminada. 0 lee cada vez. |

La forma en que Cascade inicia sesión (el token, o el id y secreto de AppRole) se sella bajo la clave de la instancia. Una rotación de clave lo vuelve a envolver con todo lo demás, y ninguna llamada lo muestra nunca. Si lo omite en un cambio, se conserva el almacenado.

`POST /api/v1/secret-providers/{provider}/test` inicia sesión y, con un `path`, lo lee, y dice si funcionó. Nunca devuelve un valor. `GET /api/v1/secret-providers` lista los proveedores para cualquier persona con sesión iniciada, porque quienes crean credenciales necesitan los nombres. Las llamadas están en el registro de auditoría como `secrets.provider_created`, `_updated` y `_deleted`.

### Lo que no hará

- **Un proveedor necesita rutas permitidas.** Un token de Vault suele leer mucho más de lo que debería nombrar quien edita credenciales. La lista de rutas permitidas impide que una credencial apunte a cualquier secreto que alcance el token y que un workflow lo envíe a otra parte. Dé al proveedor las rutas que necesitan sus credenciales y a su política las mismas.
- **Una referencia se comprueba al guardar la credencial**, y de nuevo cuando la usa una ejecución. El proveedor tiene que existir, estar abierto al proyecto de la credencial y permitir la ruta. Una ruta con una parte vacía, un punto o un `..` se rechaza.
- **Una ejecución que no puede leer el secreto falla y dice por qué.** Nombra el proveedor, la ruta y la clave, y nunca un valor. Los motivos son: no existe tal proveedor, una ruta que el proveedor no permite, no hay secreto ahí, no existe tal clave, o el propio rechazo del servidor. Una política que no permite la lectura da "permission denied".
- **Borrar un proveedor deja las credenciales como están.** Las que apuntan a él fallan cuando una ejecución las abre, y dicen que el proveedor ya no existe.
- Un valor secreto que de verdad empieza por `secret://` no se puede almacenar como secreto, porque se lee como una referencia.
- Los valores que son números o verdadero o falso se leen como texto. Un valor que es un objeto entero o una lista se rechaza.
## Envío de logs

En el editor: Settings, Log streaming (propietarios y administradores). Cada destino muestra cuánto ha enviado, cuándo entregó por última vez y su último error. Un botón envía un evento de prueba.

Envíe el registro de auditoría, y una línea por cada ejecución que termina, a los sitios donde su planta ya guarda sus registros. Eso significa un servidor syslog, o cualquier cosa que acepte registros OTLP por HTTP, como un colector de OpenTelemetry, Loki o una plataforma de registros. Los eventos salen según ocurren, así que un SIEM ve un inicio de sesión fallido en segundos. El rastro de auditoría existe además en un lugar que un administrador de esta instancia no puede reescribir.

Un destino es un lugar. Cree tantos como necesite:

```sh
curl -X POST $CASCADE/api/v1/log-destinations -H "X-CSRF-Token: ..." -d '{
  "name": "plant syslog", "kind": "syslog",
  "address": "syslog.plant.example:6514", "network": "tls",
  "caCert": "-----BEGIN CERTIFICATE-----..."
}'
curl -X POST $CASCADE/api/v1/log-destinations -H "X-CSRF-Token: ..." -d '{
  "name": "collector", "kind": "otlp", "endpoint": "https://otel.plant.example/v1/logs",
  "headers": {"Authorization": "Bearer ..."}
}'
```

Los propietarios y administradores de la instancia (`logstream.manage`) crean, cambian y eliminan destinos. Lo hace una persona con sesión iniciada, no una clave de API, porque un destino es adonde va el registro de auditoría. Las llamadas quedan en el registro de auditoría como `logstream.destination_created`, `_updated` y `_deleted`.

### Qué se envía

- **Eventos de auditoría**: cada fila del registro de auditoría, con su número de secuencia y su hash. El número de secuencia y el hash son cómo un receptor detecta una repetición. El hash es el de la propia fila, así que la cadena puede comprobarse con lo que llegó. Un inicio de sesión fallido o rechazado es una advertencia, todo lo demás un aviso.
- **Eventos de ejecución**: uno por cada ejecución que termina, sea como sea. Un evento contiene el id de la ejecución, el id y el nombre del workflow, su proyecto, estado y modo, y cuándo se creó, empezó y terminó. También contiene cuánto duró, y su error y el paso en el que falló. Una ejecución fallida es un error, una detenida un aviso y una buena informativa. Se envían un par de segundos después de que termina la ejecución.
- **Nunca datos de elementos.** Lo que vieron y generaron los pasos de una ejecución se queda en la ejecución, donde lo protegen las políticas de redacción. El registro de auditoría nunca contiene un secreto.

`events` elige uno o ambos (`["audit"]`, `["execution"]`, por defecto ambos). `start` dice dónde empieza un destino nuevo: `now`, el valor por defecto, envía lo que ocurre después de crearlo, y `beginning` envía primero todo el registro de auditoría y cada ejecución terminada.

### Syslog

Un mensaje sigue RFC 5424, como `<priority>1 time host hotloop-cascade pid msgid - {json}`, con el evento como una línea de JSON. La prioridad es la facilidad por ocho más la severidad. El msgid es la acción de auditoría (`workflow.saved`) o el estado de la ejecución.

| Campo | Qué hace |
|---|---|
| `address` | `host:port`. |
| `network` | `tcp` (el valor predeterminado), `udp` o `tls`. |
| `framing` | Para `tcp` y `tls`: `octet` (el conteo de octetos de RFC 6587, el valor predeterminado) o `newline`. UDP es un datagrama cada uno. |
| `facility` | `local0` de forma predeterminada; cualquier nombre de facility de syslog. |
| `appName` | El APP-NAME de la cabecera, `hotloop-cascade` de forma predeterminada. |
| `caCert`, `serverName` | Para `tls`: la autoridad en la que confiar, y el nombre para el que tiene que ser el certificado cuando no es el host. No existe ningún ajuste que se salte la comprobación. |

### OTLP

Los registros van a `endpoint` como OTLP sobre HTTP con un cuerpo JSON. Cada evento es un registro de log cuyo cuerpo es el evento en JSON. Sus partes son atributos (`cascade.event`, `cascade.action`, `cascade.status`, `cascade.project`, `cascade.actor.name` y el resto), así que un receptor puede filtrar sin analizar. El recurso dice `service.name=hotloop-cascade`, su versión y el host. `headers` se envían con cada petición, para un token o un tenant. Se sellan bajo la clave de la instancia y una rotación de clave los vuelve a envolver, y la lista muestra solo sus nombres. `caCert` y `serverName` funcionan como en syslog.

### Cómo se comporta la entrega

- **Al menos una vez, en orden.** Un destino recuerda la última fila de auditoría y la última ejecución terminada que envió. Uno que está caído recibe todo lo que se perdió cuando vuelve, en orden. Un reinicio continúa donde se detuvo. Si el emisor se corta entre enviar y anotarlo, esos eventos se envían de nuevo, para lo cual sirven los números de secuencia.
- **Un destino que falla espera cada vez más**, empezando en un segundo y duplicando hasta cinco minutos. Su estado dice qué falló y cuándo, en `lastError` y `lastErrorAt`. Un éxito lo borra. No se descarta nada mientras está caído, así que el límite es el registro de auditoría, no una cola.
- **Un emisor a la vez.** Con varios principales, el que tiene el arrendamiento de un destino le envía. Los demás esperan y toman el relevo si se detiene.
- **Cambiar un destino conserva su posición.** Moverlo a otra dirección nunca reenvía ni omite nada. Las cabeceras que se dejan fuera de un cambio se conservan, y un objeto vacío las borra. El nombre y el tipo no pueden cambiar.
- `POST /api/v1/log-destinations/{destination}/test` envía un evento inventado por la misma ruta. Dice si el evento llegó, con el motivo cuando no. No mueve nada.
- `GET /api/v1/log-destinations` muestra el estado de cada uno. Eso incluye cuántos eventos ha enviado, el último número de secuencia de auditoría entregado, cuándo tuvo éxito por última vez y su último error.

## Dónde viven los datos grandes

Una ejecución guarda los archivos y las cargas grandes que lleva como blobs, aparte de la base de datos. Un PDF descargado, un fotograma de cámara y una hoja de cálculo son ejemplos. Por defecto están en el disco de la instancia. Defina `HOTLOOP_CASCADE_BLOB_STORE` para ponerlos en un bucket de S3 o en un contenedor de blobs de Azure. El principal puede entonces reconstruirse sin llevarlos consigo, y varios principales comparten una sola copia.

| Ajuste | Significado |
| --- | --- |
| `HOTLOOP_CASCADE_BLOB_STORE` | `fs` (el valor predeterminado), `s3` o `azure`. |
| `HOTLOOP_CASCADE_BLOB_SPOOL_DIR` | Dónde espera un blob mientras se calcula su hash antes de subirlo. Por defecto `blob-spool` en el directorio de datos. |
| `HOTLOOP_CASCADE_BLOB_S3_BUCKET`, `_ACCESS_KEY`, `_SECRET_KEY` | Obligatorios para `s3`. El secreto también lee `_SECRET_KEY_FILE`. |
| `HOTLOOP_CASCADE_BLOB_S3_ENDPOINT`, `_REGION` | Omita el endpoint para AWS. Defínalo para Garage, MinIO o Ceph. |
| `HOTLOOP_CASCADE_BLOB_S3_PATH_STYLE` | `true` o `false`. El estilo de ruta es el predeterminado siempre que se define un endpoint. |
| `HOTLOOP_CASCADE_BLOB_S3_CA_FILE` | Un paquete de CA para un endpoint con certificado privado. |
| `HOTLOOP_CASCADE_BLOB_S3_PREFIX` | Una carpeta dentro del bucket, para que un bucket pueda contener más de una instancia. |
| `HOTLOOP_CASCADE_BLOB_AZURE_CONTAINER` | Obligatorio para `azure`. |
| `HOTLOOP_CASCADE_BLOB_AZURE_CONNECTION_STRING`, o `_ACCOUNT` con `_KEY`, o `_SAS` | Una forma de iniciar sesión. Los secretos también leen una forma `_FILE`. |
| `HOTLOOP_CASCADE_BLOB_AZURE_ENDPOINT`, `_PREFIX` | Un endpoint para Azurite o una nube privada, y una carpeta dentro del contenedor. |

En el chart, defínalos mediante `env` y `extraEnv`, con los secretos procedentes de un Secret de Kubernetes.

- **Direccionado por contenido.** Un blob se guarda bajo su SHA-256 (`sha256/ab/cdef...`), así que el mismo archivo se guarda una vez, por muchas ejecuciones que lo lleven. Volver a ponerlo no hace nada, incluso cuando dos ejecuciones lo hacen a la vez.
- **Con hash antes de subir.** Los datos se leen una vez en el archivo de cola y se les calcula el hash. Luego se envían, así que la memoria se mantiene plana para cualquier tamaño. Un blob por encima del límite de tamaño se rechaza, y una subida cancelada no deja nada en el bucket.
- **Comprobado al salir.** Una lectura se verifica contra su hash mientras se transmite. Un objeto corrupto falla con claridad en lugar de entregar datos malos a una ejecución.
- **Tamaño.** Una sola subida va como transferencia multiparte en S3 y en bloques en Azure, así que no se aplica el límite habitual de 5 GiB por petición única.
- **Limpieza de blobs.** Una vez por hora una pasada elimina los blobs a los que no apunta ninguna fila. Son la salida de un paso guardada como archivo porque era demasiado grande para la base de datos, y los adjuntos que llevan los elementos. Un blob se conserva mientras cualquier ejecución de paso, salida parcial, respuesta guardada o workflow lo nombre. Puede nombrarlo directamente, o mediante una salida almacenada que contiene el adjunto. Un archivo compartido por dos ejecuciones con salida idéntica permanece, por tanto, hasta que desaparece la última. Solo se examinan los blobs escritos por última vez hace más de 24 horas. Poner bytes que ya están guardados cuenta como escribirlos de nuevo tras la primera hora. Un archivo que un paso acaba de guardar y aún no ha registrado nunca se elimina. Una pasada que no puede leer una salida almacenada no elimina nada. Escribe una fila `blobs.collected` en el registro de auditoría con cuántos archivos y bytes se fueron. La pasada asume que el almacén de blobs pertenece a una sola instancia, es decir, que los workers y el principal de una instalación lo comparten. Dos instalaciones apuntadas al mismo bucket o carpeta se eliminarían mutuamente los archivos. Dé a cada una el suyo, y use `HOTLOOP_CASCADE_BLOB_S3_PREFIX` para esto.
- **Cambiar de almacén más tarde.** Los blobs existentes se quedan donde se escribieron. Muévalos al almacén nuevo antes de cambiar, porque una referencia a un blob que el almacén nuevo no tiene es un archivo que falta.

Estos dos backends se prueban contra Garage y Azurite en la pila de pruebas, con la misma batería de conformidad que el almacén en disco. Cubre guardar y leer, blobs vacíos, deduplicación bajo concurrencia, corrupción, el límite, ids incorrectos, borrar, listar y un guardado cancelado. También cubre una subida en streaming de 192 MiB con una comprobación del heap.

Lo que significa para usted: un main reconstruido o sustituido encuentra todos los archivos que llevaban sus ejecuciones, sin copiar nada.
