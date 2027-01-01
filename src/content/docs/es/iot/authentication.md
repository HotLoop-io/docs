---
title: "Autenticación, roles y usuarios"
description: "Configure inicios de sesión, roles, tokens y la pantalla de usuarios, y vea qué debe declarar un despliegue tras un proxy de confianza para saltárselos."
sidebar:
  label: "Autenticación y usuarios"
---

:::note[Incluye lo que está por llegar]
Esta página también cubre algunas cosas más nuevas que HotLoop core 4.33.1, la última versión. Puede que partes de ella no estén en lo que usted tiene instalado. Las [notas de versión](/es/releases/) dicen qué se movió.
:::

Cada escritura en su planta debería llevar el nombre de una persona, y los inicios de sesión, roles y tokens propios de HotLoop lo consiguen. Forman parte de HotLoop desde la 4.4.0, y todos los productos exigen ahora un inicio de sesión por defecto. Antes de la 4.4.0, el proxy inverso del dashboard de EmberNET y una NetworkPolicy eran todo el perímetro. El actor registrado en una escritura venía de una cabecera que ponía el proxy. Cualquier otra cosa del mismo segmento que alcance el puerto puede falsificarla.

Un simple `helm install` o una unidad Podman Quadlet arranca ahora exigiendo un inicio de sesión. Funcionar sin él sigue siendo posible, deliberadamente, para un despliegue aislado tras el dashboard: vea [Funcionar sin inicio de sesión](#funcionar-sin-inicio-de-sesión).

## La versión corta: quién puede entrar y qué puede hacer

- **Usuarios locales, contraseñas bcrypt, sesiones en el servidor.** Todavía no hay un proveedor de identidad externo. Vea [Acceso de agentes](/es/iot/mcp/) para el perímetro aparte de bearer token que protege la interfaz de agentes, y que esto no reemplaza.
- **Tres roles de planta, admin, operador y viewer, y tres roles de hogar, adulto, niño e invitado.** Admin puede hacer todo, incluida la gestión de usuarios. Operador puede leerlo todo y escribir tags, reconocer alarmas y disparar automatizaciones, mientras que viewer puede leerlo todo y nada más. A un usuario también se le puede dar una lista explícita de permisos en lugar de un rol, para todo lo más estrecho. Los roles de hogar están en [Roles de hogar](#roles-de-hogar).
- **Una sesión es una cookie o un token bearer**, el que le resulte más cómodo al cliente. La interfaz del navegador usa la cookie; un script u otro servicio usa `Authorization: Bearer <token>`.
- **Un panel compartido registra a las personas con un PIN o una credencial** y las desconecta cuando nadie lo toca. Cada escritura allí lleva el nombre de una persona. Vea [Paneles de quiosco](#paneles-de-quiosco-pin-o-credencial-y-cierre-de-sesión-por-inactividad).
- **Las sesiones caducan.** `HOTLOOP_AUTH_SESSION_TTL`, 12 horas por defecto. No existe "recordarme": una sesión que dura más que un turno de trabajo es una sesión que nadie vigila.

## Cree la primera cuenta

El chart genera una en la primera instalación y la muestra una sola vez, en la salida NOTES de `helm install`:

```
helm install hotloop ./charts/hotloop \
  --namespace hotloop --create-namespace
```

Si ejecuta el binario directamente, genere un hash y defina dos variables:

```sh
hotloop hash-password
# Password: ********
# Confirm password: ********
# $2a$10$....................................................

export HOTLOOP_AUTH_ENABLED=true
export HOTLOOP_ADMIN_USER=admin
export HOTLOOP_ADMIN_PASSWORD_HASH='$2a$10$....................................................'
```

`hash-password` también acepta `-password` directamente, para un script que ya tiene una:

```sh
hotloop hash-password -password 'something-long'
```

La cuenta de admin que esto crea es un **bootstrap**, no un interruptor de reinicio. Una vez que existe, cambiar `HOTLOOP_ADMIN_PASSWORD_HASH` y reiniciar no hace nada. `EnsureAdminUser` solo crea la cuenta cuando ese nombre de usuario no existe. Así, un valor aquí nunca sobrescribe una contraseña que un operador cambió en la interfaz. Esto importa sobre todo en una actualización de Helm: volver a aplicar el mismo `values.yaml` no debe revertir en silencio la contraseña de alguien.

## Los roles deciden lo que cada persona puede hacer

| Rol | Qué puede hacer |
|---|---|
| **admin** | Todo: `*`. Incluido crear, desactivar y eliminar usuarios. |
| **operator** | Leer todas las pantallas. Escribir tags (`POST /api/write`) y dar órdenes a entidades (`POST /api/services/...`), definir helpers (`helpers.write`, véase [Helpers](/es/iot/helpers/)), ejecutar y detener scripts (`scripts.run`, véase [Scripts](/es/iot/scripts/)), aplicar recetas (`recipes.apply`, véase [Recetas de consignas](/es/iot/recipes/)), crear una regla a partir de un blueprint y actualizarla (`blueprints.apply`, véase [Blueprints](/es/iot/blueprints/)), ver las pantallas Glass que se ofrecen al rol (`dashboards.read`, véase [HotLoop Glass](/es/iot/dashboards/)), leer la energía consumida y lo que costó (`energy.read`, véase [Energía](/es/iot/energy/); crear un contador o una tarifa es `energy.write`, propio de un admin), reorganizar el tablero, reconocer, aplazar y reactivar alarmas, activar automatizaciones. No puede editar las *definiciones* de dispositivos, tags, alarmas, automatizaciones, scripts, recetas, blueprints ni pantallas Glass, y no puede gestionar usuarios. |
| **viewer** | Leer todas las pantallas. Nada más. |
| **adult** | Lo que hace un operator, y dónde está el hogar (`presence.read`, `presence.report`, véase [Presencia y el hogar](/es/iot/presence/)). No puede gestionar usuarios. |
| **kid** | Lee las habitaciones, las entidades y los paneles. Manda luces, ventiladores e interruptores y nada más: ni cerraduras, persianas, válvulas, clima, números, escenas o scripts, ni escritura directa de tags, ni libro de registro, ni usuarios. Informa del lugar de su propio teléfono. |
| **guest** | Lee las habitaciones y los paneles, y manda luces. Nada más: ni libro de registro, ni presencia, ni usuarios. |

A un usuario se le puede dar una lista `permissions` explícita en lugar de un rol. La lista **reemplaza** el rol por completo y nunca suma. Un usuario es "el rol de operador" o "exactamente estos permisos". Así, un solo lugar muestra lo que alguien puede hacer.

Los permisos tienen la forma `resource.action`, `tags.write`, `alarms.ack`, o un comodín de recurso, `tags.*`, o el comodín global `*`. Así no puede desviarse de lo que comprueba el código.

## Roles de hogar

Un hogar tiene tres tipos de personas, y el operador y el viewer de la planta no son ninguno de ellos. La diferencia es qué tipos de entidad puede comandar una persona, una forma acotada de `values.write`:

| Permiso | Qué permite mandar a una persona |
|---|---|
| `values.write` | Todo tipo de entidad y una escritura directa de tag. Toda cuenta que existía antes de los roles de hogar la tiene. |
| `values.write.<domain>` | Solo las entidades de ese dominio: `values.write.light`, `values.write.fan`, `values.write.switch`. |
| `values.write.*` | Todos los dominios, pero no una escritura directa de tag. |

Un kid tiene `light`, `fan` y `switch`; un guest tiene `light`. Una llamada sobre una cerradura, una persiana, una válvula o un número de cualquiera de los dos responde `403` y nombra el permiso. El rechazo queda en el registro de la entidad como cualquier otro.

### Llamar como la persona que habló

El asistente de voz oye a una persona y actúa por ella. Inicia sesión como una cuenta de servicio cuya lista de permisos es exactamente `users.actas`. Envía el nombre de cuenta de la persona en cada llamada:

```
Authorization: Bearer <the assistant's token>
X-HotLoop-Act-As: ben
```

La llamada es entonces de Ben. Sus permisos deciden. Su nombre es el actor en la auditoría de escrituras y el diario, y el origen de la escritura es `voice`. El nombre propio de la cuenta de servicio es solo la puerta y se registra. Nada de la cuenta amplía lo que Ben puede hacer.

`users.actas` nunca forma parte de un rol, y un comodín no la incluye. Así, una sesión de admin no se puede convertir en otra persona con una cabecera. Cualquier otra cuenta que envíe `X-HotLoop-Act-As` se rechaza con `403`. También un nombre que no es una cuenta activa. Una llamada nunca se hace en silencio como la persona equivocada. No dé a la cuenta del asistente ningún otro permiso.

## Elija un nivel de seguridad

Un rol dice lo que una persona puede hacer en HotLoop. Un **nivel de seguridad** dice qué escrituras de equipo puede hacer una persona, como lo hace Ignition. Un nivel se nombra con una ruta, `Authenticated/Roles/Maintenance`, y una persona tiene una lista de ellos junto al rol. Configúrelos en **Ajustes, Usuarios** (Editar, Niveles de seguridad), o con `securityLevels` en `POST /api/users` y `PUT /api/users/{username}`. Un `PUT` que omite el campo conserva los niveles de la persona; una lista vacía se los quita.

Un tag puede exigir niveles (`writeLevels` en el tag). El servidor rechaza una escritura en él cuando la persona no tiene ninguno, sea cual sea la pantalla, el cliente o el token que la hizo. La respuesta es `403`, y dice qué niveles hacen falta. Un nivel que se tiene cumple uno exigido cuando es ese nivel o queda por debajo en su ruta. Así, quien tiene `Authenticated/Roles/Engineer` cumple una comprobación de `Authenticated/Roles`. Una cuenta con el permiso `*` (el rol de admin) cumple todos los niveles, así que ningún admin pierde nada. Un técnico de mantenimiento recibe exactamente las escrituras de mantenimiento.

Un tag guardado sin `writeLevels` conserva los que tiene; una lista vacía los borra. La importación de Perspective los fija a partir de las guardas que tenían las pantallas antiguas ([Importación de Perspective](/es/iot/perspective-import/#niveles-de-seguridad)). Los niveles están en la respuesta de inicio de sesión y en `GET /api/auth/session`, así que una pantalla puede mostrar u ocultar un control. Quien rechaza es el servidor.

## Paneles de quiosco: PIN o credencial, y cierre de sesión por inactividad

Un panel compartido nunca debería escribir como sí mismo. En su propio ordenador escribió su contraseña una vez. Una escritura pasa directamente por Safe writes y le registra a usted, como siempre. Un panel en la pared no es el ordenador de nadie. Con la sesión iniciada como `panel-3`, el rastro de auditoría dice "panel-3 abrió la válvula", lo que no le dice nada. Por eso un panel registra a una persona con un PIN o una credencial. Cada escritura es de esa persona, y el panel la desconecta cuando nadie lo toca.

### Lo que ve el operador

Un panel es una pantalla física: HotLoop abierto en `/?screen=<name>` (vea [HotLoop Glass](/es/iot/dashboards/#roles-y-pantallas)). Sin nadie conectado, muestra un solo campo, "PIN o credencial", y nada de la planta. Escriba el PIN y pulse Enter, o escanee la credencial. El panel abre entonces su pantalla Glass con quién ha iniciado sesión y un botón **Cerrar sesión** en la esquina. Un botón de escritura pide la confirmación y el motivo como en cualquier otro sitio. La escritura queda registrada a nombre de esa persona.

Un panel no tiene teclado para el PIN, porque su navegador (Firefox en modo quiosco en Linux) no dibuja ninguno. Por eso el inicio de sesión muestra un **teclado de PIN** en la parte inferior de la pantalla en cuanto el panel lo pide. El teclado muestra el PIN como puntos y conserva cada dígito. Un PIN que empieza por cero no es el mismo PIN sin él. Su tecla Enter inicia la sesión. Un lector de credenciales que teclea sigue tecleando en el campo. Un valor de credencial que no son dígitos tiene una tecla **abc** que convierte el teclado en un teclado de letras. Un PIN incorrecto vacía el campo y vuelve a poner el teclado. El teclado se puede desactivar para un panel con `keys=off` en su dirección; vea [Teclado en pantalla](/es/iot/dashboards/#roles-y-pantallas).

Pasado el límite de inactividad, el panel cierra la sesión de la persona y vuelve al campo de PIN. El servidor impone el límite igual que la página. Borra una sesión de quiosco inactiva durante ese tiempo. Una escritura enviada después con su cookie se rechaza con un `401`, así que una página cerrada o colgada nunca deja a alguien con la sesión abierta. Para usar el panel con una contraseña, use "Use a password" bajo el campo. Es el inicio de sesión ordinario, con las 12 horas ordinarias y sin límite de inactividad, porque es el acceso propio de alguien.

Tocar significa un toque, un clic, una tecla o una escritura. Que la pantalla Glass actualice sus números y que el flujo en vivo siga no cuentan, porque funcionan con o sin nadie delante.

### Configuración

Un admin da a cada persona un código en **Ajustes, Usuarios**: **PIN o credencial** en su fila, el código dos veces, **Guardar**. O por la API, que es lo que usaría un script que emita credenciales:

```sh
curl -X PUT -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"code":"482913"}' https://gateway/api/users/olga/pin

# Take it away (also signs them out of every panel)
curl -X DELETE -H "Authorization: Bearer $TOKEN" https://gateway/api/users/olga/pin
```

- **Un PIN es una credencial.** Se guarda como un hash bcrypt con el mismo coste que una contraseña. Nunca aparece en claro, ni en el registro del sistema ni en una respuesta. La lista de usuarios solo dice `hasPin`. Una copia de seguridad guarda los hashes igual que los de las contraseñas ([Copias de seguridad y restauración](/es/iot/backup/)).
- **Una credencial es un valor que teclea un lector que emula un teclado.** No hay driver de hardware. Un lector que actúa como teclado escribe el número de la credencial en el único campo del panel y pulsa Enter. Así, una credencial es un código como un PIN. Es lo que teclee el lector, de 6 a 72 caracteres sin espacios, fijado en la cuenta.
- **Un código, una cuenta.** El panel encuentra a la persona solo por el código, porque un lector de credenciales no teclea un nombre de usuario. Por eso se rechaza fijar un código que ya tiene otra cuenta.
- El código se comprueba contra cada cuenta que tiene uno, con el mismo bcrypt que cuesta una contraseña. Un hash con sal no se puede buscar por valor. Eso tarda un par de segundos como mucho con decenas de cuentas con código. Tarda lo mismo si el código es correcto o no.
- **Un código inicia sesión con el rol de la cuenta.** Dénselo a alguien cuyo rol sea el que debe tener en un panel. Una sesión de quiosco tiene los permisos propios de la cuenta y nada más estrecho. El código de un viewer inicia sesión como viewer, cuyas escrituras la puerta rechaza como siempre.
- **Desactivar una cuenta** termina sus sesiones de panel junto con las demás, y el código de una cuenta desactivada no inicia sesión. Quitar el código cierra la sesión de la cuenta en los paneles. Su contraseña y la sesión en su propio ordenador se quedan.

### El tiempo de cierre por inactividad

Quince minutos por defecto. Es lo bastante largo para trabajar un cambio de turno con una carpeta en la mano, o para caminar hasta la válvula y ver cómo se mueve. Es lo bastante corto para que un panel abandonado al final de un trabajo no siga siendo el nombre de alguien cuando llegue la siguiente persona. Es mi criterio, no un número que fije el código ni un estándar. Cámbielo en **Ajustes, Planta, Cierre de sesión del quiosco por inactividad (segundos)**, de 10 segundos a 12 horas, sin volver a desplegar. O fije un valor por defecto con `HOTLOOP_AUTH_KIOSK_IDLE` (una duración, `15m`). Lo definido en Ajustes prevalece sobre la variable. La sesión también termina en `HOTLOOP_AUTH_SESSION_TTL`, como cualquier sesión.

### El bloqueo tras contraseñas y PIN incorrectos

Una contraseña o un PIN incorrecto se cuenta contra la **cuenta** en la que se probó. Diez errores seguidos bloquean esa cuenta durante cinco minutos, y la de nadie más. Una contraseña o un PIN correcto antes del décimo reinicia la cuenta. Un bloqueo que ha terminado da diez nuevos. Una cuenta bloqueada rechaza cualquier inicio de sesión, se escriba lo que se escriba, con un `429` que dice cuánto esperar. Un bloqueo detiene los inicios de sesión nuevos y nada más. Una sesión que la cuenta ya tiene sigue, con sus peticiones y su flujo en vivo. Así, diez intentos fallidos de otra persona no pueden dejar en blanco la pantalla de un operador en la línea. El bloqueo se aplica por igual a los inicios con contraseña y con PIN. Cada bloqueo queda en el registro del sistema (categoría `auth`).

- **De dónde salen los números.** NIST SP 800-63B dice que un verificador limita los intentos fallidos consecutivos en una sola cuenta. La revisión 3, sección 5.2.2, y la revisión 4, sección 3.2.2, ponen ambas un máximo de 100. Ambas dicen que un operador puede fijarlo más bajo, y la revisión 4 también permite hacer esperar al solicitante tras los fallos. Esto es esa espera, no una desactivación permanente. Diez es una décima parte del techo de NIST, y más de lo que nadie se equivoca por accidente. A diez intentos cada cinco minutos, el millón de posibilidades de un PIN de seis caracteres tarda unos 350 días en probarse. También es lo bastante corto para que un operador que se equivocó de contraseña vuelva tras un café. Seis caracteres como mínimo para un PIN es el suelo de la sección 5.1.1.2 de la revisión 3 para un secreto asignado. Un admin que entrega un PIN asigna uno. Diez y cinco son mi elección dentro del límite de NIST, no números de NIST.
- **Ambos son ajustes.** **Ajustes, Planta**: "Bloquear una cuenta tras este número de contraseñas o PIN incorrectos" (por defecto 10, de 1 a 100, y 0 lo desactiva) y "Cuánto tiempo permanece bloqueada una cuenta" (por defecto 5 minutos, de 10 segundos a un día). Las variables son `HOTLOOP_AUTH_LOCKOUT_ATTEMPTS` y `HOTLOOP_AUTH_LOCKOUT_DURATION` (una duración, `5m`). Lo definido en Ajustes prevalece sobre la variable.
- **Un admin puede desbloquear una cuenta.** **Ajustes, Usuarios** muestra una cuenta bloqueada como `locked` con un botón **Desbloquear**, o `DELETE /api/users/{username}/lockout`. El recuento vuelve a empezar desde cero.
- **Nunca el panel.** Un código incorrecto escrito en un panel nunca se cuenta contra el panel, así que los errores de una persona nunca detienen a la siguiente.
- **Un código solo no se puede contar, así que se frena el panel.** Un lector de credenciales solo teclea la credencial, y un PIN incorrecto tecleado solo no coincide con ninguna cuenta, así que no hay cuenta contra la que contarlo. Contarlo contra el panel dejaría fuera al siguiente trabajador por los errores del anterior, por lo que el panel nunca se bloquea. En cambio, cada código incorrecto consecutivo hace que ese panel espere medio segundo más antes de comprobar el siguiente: la espera es de 0,5 segundos tras el primer fallo y de 1 tras el segundo, hasta el tope por defecto de 3 segundos. Uno correcto la reinicia. Así el siguiente trabajador entra como mucho tras el tope. Quien adivina tiene un intento por tope y panel, así que un millón de PIN de seis dígitos llevaría más de un mes. Los intentos enviados a la vez hacen cola y cada uno espera su turno. Un PIN tecleado con su nombre de usuario no se frena. Es de la cuenta, y bloquea la cuenta como una contraseña incorrecta. Fije la espera máxima en **Ajustes, Planta, Espera máxima de un panel tras PIN incorrectos (segundos)**, de 0 a 30. `HOTLOOP_AUTH_PANEL_DELAY_CAP` fija el valor por defecto (una duración, `3s`), y 0 lo desactiva. Tres segundos son una pausa que un trabajador que se equivocó puede soportar. Es lo bastante lento para importar a quien prueba cada código. El paso de medio segundo es fijo.
- **Qué panel es cuál.** Es la dirección del cliente: el primer salto de `X-Forwarded-For` cuando un proxy puso uno, y si no la propia de la conexión. La lista de sesiones registra la misma dirección. No se conoce nada mejor antes de iniciar sesión. Todavía no hay sesión, y un cliente puede tirar una cookie para reiniciar la espera. Así, tras un proxy que pone `X-Forwarded-For`, cada panel espera por su cuenta. Tras uno que no lo hace, todos los paneles comparten la dirección del proxy y se frenan entre sí, como mucho por el tope. Y un cliente que puede alcanzar el puerto directamente puede enviar su propio `X-Forwarded-For` y esquivar la espera. Por eso esto es un freno, y el bloqueo de la cuenta es el control. Donde importe adivinar, use la forma con nombre de usuario, o valores de credencial largos y aleatorios.
- **Dice que la cuenta existe.** El `429` es para una cuenta que existe, así que le dice a quien prueba nombres cuáles son. Eso es lo que es un bloqueo.

### Lo que hace el panel

- **El bloqueo sigue a la cuenta.** Una contraseña, o un PIN con su nombre de usuario, se bloquea como describe [El bloqueo](#el-bloqueo-tras-contraseñas-y-pin-incorrectos).
- **Cierra la sesión cuando se acaba el tiempo.** El panel vuelve al campo del PIN.
- **Un panel con sesión iniciada con contraseña** (como había que manejarlo antes) sigue funcionando igual y sigue escribiendo como esa cuenta. Para un panel compartido, dé PIN a las personas que lo usan y ningún inicio de sesión fijo de operador.
- **Un lector tipo teclado es el lector de tarjetas.** Los permisos son los propios de la persona que inició sesión.

## Gestione usuarios desde la pantalla de usuarios

Solo admin. En la interfaz es **Ajustes, Usuarios**. Lista cada cuenta con su rol, si está activada y cuándo inició sesión por última vez. Ofrece Añadir un usuario, Editar (rol, y desactivarlo), Nueva contraseña y Eliminar. No se dibuja nada para quien no tenga `users.manage`, ni cuando la autenticación está desactivada. Una cuenta cuyos permisos se enumeraron uno a uno aparece como `custom` con cuántos. Editar conserva la lista salvo que elija un rol, que la reemplaza. Lo mismo por la API REST:

Una contraseña tiene de 8 a 72 bytes: 72 es el límite propio de bcrypt, y una más larga se rechaza diciéndolo. Funciona igual por OPC UA (vea [Servidor OPC UA](/es/edge/opc-ua-server/#quién-puede-iniciar-sesión)). En versiones anteriores, una contraseña de más de 64 bytes podía iniciar sesión aquí y allí no.

```sh
# List
curl -H "Authorization: Bearer $TOKEN" https://gateway/api/users

# Create
curl -X POST -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"username":"j.smith","password":"something-long","role":"operator"}' \
  https://gateway/api/users

# Disable (does not delete; also revokes every session that account holds)
curl -X PUT -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"role":"operator","disabled":true}' \
  https://gateway/api/users/j.smith

# Reset a password an operator forgot
curl -X POST -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"password":"a-new-one"}' \
  https://gateway/api/users/j.smith/password
```

Conviene conocer dos rechazos antes de que sorprendan a alguien:

- **No puede eliminar su propia cuenta mientras está conectado con ella.** Cambie antes a otra cuenta admin.
- **No puede desactivar ni eliminar la última cuenta de admin activa.** Promueva una segunda cuenta a admin, o deje una en paz, antes de quitar la primera. Sin esta comprobación, un error en un script de sincronización de usuarios deja fuera a todos, sin una sesión de admin que lo deshaga.

Cualquier usuario con sesión iniciada puede cambiar su propia contraseña sin ninguna de las dos restricciones:

```sh
curl -X POST -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"currentPassword":"old","newPassword":"new"}' \
  https://gateway/api/auth/password
```

Un cambio de contraseña revoca todas las sesiones de esa cuenta, incluida la que hizo la petición. Se espera que el cliente vuelva a iniciar sesión.

## Las credenciales de dispositivo son de solo escritura

Añadido en la 4.15.1. Antes, `GET /api/devices` y `GET /api/devices/{id}` devolvían la `config` y la `address` de un dispositivo exactamente como estaban guardadas, así que cualquier usuario con sesión, viewers incluidos, podía leer la contraseña del broker MQTT, las credenciales HTTP y MTConnect y cualquier otra cosa guardada en un dispositivo. La 4.15.0 ocultaba solo la contraseña de OPC UA. Desde la 4.15.1, las credenciales de un dispositivo no se pueden leer de vuelta por la API con ningún rol, **ni siquiera admin**. Para cambiar una, envíe un valor nuevo.

### Qué cuenta como credencial

| Protocolo | Oculto en la configuración | También oculto |
|---|---|---|
| MQTT | `password` | la información de usuario y los valores secretos de la consulta en la dirección (`mqtt://user:pass@broker`) |
| HTTP | `password`; cada valor de `headers` salvo unos pocos sencillos (`Accept`, `Accept-Encoding`, `Accept-Language`, `Cache-Control`, `Content-Type`, `User-Agent`); `body` y `writeBody` cuando mencionan una credencial (`password`, `token`, `apiKey`, y similares); un valor de consulta con aspecto de secreto en `writeUrl` | la información de usuario y los valores secretos de la consulta en la dirección y en `writeUrl` |
| MTConnect | `password`; cada valor de `headers`, con las mismas excepciones | la información de usuario y los valores secretos de la consulta en la dirección |
| OPC UA | `password` | la información de usuario en la dirección también se oculta, y el controlador la ignora, ya que una URL de endpoint OPC UA no lleva credenciales |
| Modbus, S7comm, EtherNet/IP | ninguna de sus opciones es una credencial | la información de usuario en la dirección se oculta y el controlador la ignora, por la misma razón |

Una ruta a un archivo de clave (`keyFile`) no es material de clave y se muestra. Tampoco lo es un indicador como `allowInsecureCredentials`.

Las listas de arriba se comprueban en el código. Una prueba lee la estructura de opciones de cada driver. Falla cuando una opción no está ni en la lista de credenciales ni en la lista de opciones que se sabe que no lo son (`plainConfigKeys`). También falla cuando un mapa de entradas libres o un campo de texto libre no está en la lista de credenciales, y cuando cualquiera de las listas nombra algo que ningún driver lee. Así, una opción nueva no puede publicarse hasta que alguien decida de qué tipo es.

Como red de seguridad bajo las listas, cualquier clave a cualquier profundidad de la configuración de un dispositivo se oculta por nombre, en cualquier protocolo. Una clave se oculta cuando contiene `password`, `passwd`, `passphrase`, `pwd`, `secret`, `token`, `apikey`, `authorization`, `credential`, `private`, `bearer`, `cookie`, `basicauth`, `signature`, `jwt`, `oauth`, `sessionid` o `connectionstring`, o termina en `key`, o tiene como palabra completa una de `pass`, `pw`, `pwd`, `passwd`, `auth`, `cred`, `creds`, `sig`, `signature`, `sas`, `jwt`, `otp`, `pin` o `psk`. Las palabras se separan en signos de puntuación y en cambios de minúscula a mayúscula, así que `db_pass`, `smtp_pw`, `apiAuth` y `sasToken` cuentan y `bypass`, `compass`, `passive`, `authority` y `pinned` no. Se ignoran las mayúsculas y la puntuación, y también las grafías que `encoding/json` seguiría leyendo como la misma clave (una s larga por s, el signo Kelvin por k). La regla de las palabras cortas es tosca: una clave que nadie ha revisado, como `authMode`, se oculta hasta que se añade a `plainConfigKeys`.

Un valor oculto por su nombre, y todo lo que hay bajo una clave así, se sustituye sea cual sea su tipo (un número se oculta igual que una cadena), salvo un booleano, que no puede ser una credencial. Una cadena que lleva una credencial en su texto se oculta entera dondequiera que esté: una línea de comandos con `--password hunter2`, un par `password=...` o una cadena de conexión, `Authorization: Bearer ...`. Un dispositivo sin credencial definida no muestra ninguna, de modo que se distingue "sin contraseña" de "una contraseña que no puedo ver". Una configuración que no se puede leer como JSON se muestra como `{}` en lugar de tal cual.

Un valor oculto se muestra como `[redacted]`. En una dirección sustituye a la contraseña y conserva el nombre de usuario (`http://svc:[redacted]@meter/api`), o toda la información de usuario cuando no hay dos puntos, y el valor de cada parámetro con aspecto de secreto de la consulta y del fragmento (`?fmt=json&token=[redacted]`, `#access_token=[redacted]`). Los parámetros se separan por `&` o `;`, o por sus formas con porcentaje `%26` y `%3B`, y cada uno se juzga por separado, así que `?fmt=json` sigue legible. Un parámetro llamado `code` cuenta como secreto en una dirección, por la clave de Azure Functions en `?code=`, y en ningún otro sitio. Una consulta que no se puede leer limpiamente (un escape de porcentaje no válido, un carácter de control) se oculta entera en lugar de adivinarla.

### Guardar un dispositivo

`POST /api/devices` crea un dispositivo cuando el id es nuevo y lo sustituye cuando el id existe. No hay un `PUT` aparte. Para cada credencial de la dirección y de la configuración:

| Lo que envía la petición | Resultado |
|---|---|
| Un dispositivo nuevo con un valor real | El valor se guarda tal como se da. |
| Un dispositivo nuevo con `[redacted]` | Se rechaza con un 400. El marcador nunca se guarda como credencial. |
| Un dispositivo existente, `[redacted]` | Se conserva el valor guardado. |
| Un dispositivo existente, con la clave omitida | Se conserva el valor guardado. Un cliente que no sabe de secretos no puede borrar uno por accidente. |
| Un dispositivo existente, una cadena o un número nuevos | Sustituye al valor guardado. |
| Un dispositivo existente, una cadena vacía o `null` | Borra el valor guardado. Esta es la única forma de eliminar una credencial. |
| `[redacted]`, sin nada guardado que conservar | Se rechaza con un 400. |

El marcador nunca se guarda, aparezca donde aparezca en una configuración o una dirección: se sustituye por el valor guardado en el mismo lugar, o se rechaza cuando no hay ninguno.

Dos detalles. Dentro de `headers` (un mapa cuyas entradas eligió la persona) la unidad es el mapa: una entrada omitida se elimina, `{}` las borra todas, y omitir la clave `headers` entera las conserva. Una clave se compara sin distinguir mayúsculas, como la comparan los controladores. Y todo lo que no es una credencial se sustituye como siempre: un dispositivo guardado sin ningún `config` conserva sus credenciales y nada más.

El editor de dispositivos de la interfaz web muestra la configuración de un dispositivo tal como la devuelve la API, marcadores incluidos, y guarda lo que muestra. Por tanto, editar un dispositivo sin tocar una credencial la conserva. **Para cambiar un secreto en la interfaz, sustituya el `[redacted]` de la configuración (o de la dirección) por el valor nuevo.** No se rellena nada con el valor anterior, así que quien cambia un dispositivo debe conocer la credencial para cambiarla.

### Mover un dispositivo no arrastra sus secretos

Las credenciales guardadas se envían a lo que el dispositivo señale. Si se conservaban al mover un dispositivo, cualquiera con permiso para guardar un dispositivo podía leer una credencial guardada apuntándolo a un oyente propio y dejando que el gateway la presentara. Por eso, cuando un guardado cambia el host o el puerto de la dirección, o de `writeUrl`, y conservaría una credencial guardada (por marcador o por omisión), se rechaza con un 400 que nombra las credenciales. Escríbalas de nuevo, o envíe una cadena vacía para borrarlas. Cambiar la ruta, el esquema o cualquier otra cosa del dispositivo no cuenta como un traslado, y un dispositivo sin credencial guardada se puede mover libremente.

### Dónde no aparece una credencial

Para un dispositivo de cada protocolo, con una credencial en cada lugar donde puede estar, las pruebas la buscan en estos sitios: cada endpoint de dispositivos (respuestas de lista, consulta, creación y actualización) para un viewer, un operador y un admin; cada otro endpoint de lectura; `/api/diagnostics` y `/api/status`; `/api/sites` y los servidores MCP salientes que lista; el flujo de eventos en vivo; el registro del sistema y la auditoría de escrituras; las respuestas de error; cada herramienta y recurso MCP; y el registro del proceso en nivel debug, del runtime y de los drivers. El texto de error de un driver y los eventos y registros del runtime se limpian de las credenciales de un dispositivo, por valor y por forma, porque un error puede repetir una dirección o la respuesta de un servidor. Una credencial de uno o dos caracteres se sustituye solo donde aparece como palabra propia, ya que sustituirla en todas partes estropearía el mensaje.

### Dónde siguen las credenciales en claro

De solo escritura se trata en la API. El gateway necesita los valores reales para conectarse, y estos lugares los guardan tal como están almacenados:

- **La base de datos.** Las credenciales de dispositivo están en las columnas `config` y `address`. Con `HOTLOOP_SECRET_KEY_FILE` definido, las que tienen clave en `config` (cada `password`, los valores de cabeceras) se cifran con una clave guardada fuera de la base de datos, y también una dirección o una opción con una credencial escrita en su texto (`mqtt://user:pass@host`, `?token=`), selladas enteras. Véase [Copias de seguridad y restauración](/es/iot/backup/#credenciales-de-dispositivos-y-la-clave-secreta).
- **Copias de seguridad.** `devices.copy` en una copia de seguridad las guarda, cifradas o no exactamente como la base de datos (vea [Copias de seguridad y restauración](/es/iot/backup/#proteja-los-archivos-de-copia)).
- **Archivos de dispositivos del Relay.** El relay lee un archivo JSON que lleva las credenciales de sus dispositivos, descrito en la [referencia de Relay](/es/relay/reference/#credenciales-en-el-archivo-de-dispositivos-4150).
- **Envío de configuración de la flota.** Un archivo de dispositivos enviado a un relay se publica en un topic MQTT, retenido, tal como es. Véase [Gestión de flotas](/es/gateway/fleet/).

Proteja en consecuencia la base de datos, el volumen de copias, el archivo de dispositivos del relay y el broker. Ocultar datos en la API no cambia ninguno de ellos.

### Si usuarios no fiables pudieran llegar a la API

Antes de la 4.15.1, cualquier usuario con sesión podía leer las credenciales de dispositivo guardadas por la API. Un operador cuyo gateway era accesible para usuarios que no debían tenerlo (una cuenta viewer entregada a un contratista, por ejemplo) debería rotar las credenciales de los dispositivos que guarda: el broker MQTT, los endpoints HTTP y MTConnect y las cuentas OPC UA. No ha habido ninguna versión pública desde la 4.3.1, así que la exposición se limita a despliegues de compilaciones no publicadas.

## Qué registra la auditoría

Cada escritura ya pasaba por `write_audit` con una columna `actor`, vea Safe writes en el README principal. Esa columna ahora sale de la sesión, no de una cabecera, y en un panel de quiosco la sesión es la persona que inició sesión con su PIN o credencial:

```
> write_tag tag=press-01/Zone1_Temp value=99 reason="testing"
```

Lo que se registra es `j.smith`, el nombre de usuario de la sesión que hizo la llamada, no lo que `X-Forwarded-User` dijera. El registro del sistema (`GET /api/events`, categoría `auth`) registra inicios de sesión, inicios en quiosco, cierres de sesión, cambios de contraseña y cada acción de gestión de usuarios, incluido fijar o borrar un PIN (nunca el PIN en sí). Existe por la misma razón que la auditoría de escrituras: un cambio dentro de seis meses debería poder explicarse, no solo verse.

## Funcionar sin inicio de sesión

Defina `HOTLOOP_AUTH_INSECURE=true` (o `auth.insecure: true` en el chart) para funcionar exactamente como todas las versiones anteriores a la 4.4.0: sin sesión obligatoria, el actor que se registra en una escritura sale de `X-EmberNET-User` u otras cabeceras de proxy similares, y vuelve a `"operator"` si no hay ninguna.

Es una elección real y defendible para un despliegue donde la NetworkPolicy del dashboard de EmberNET es el perímetro de verdad y nada más puede alcanzar el pod. Ya no es el valor por defecto. Esa condición es fácil de creer y difícil de verificar desde dentro del propio pod. Todo el sentido de la 4.4.0 es que un error en una NetworkPolicy, o un despliegue que resulta no estar detrás del dashboard después de todo, nunca signifique que `actor(r)` devuelva algo que eligió un atacante.

`config.Validate` se niega a arrancar con la autenticación ni activada ni reconocida de esta forma, precisamente para que "sin autenticación" sea siempre una decisión que alguien tomó escrita en la propia configuración del despliegue, y no un valor por defecto que nadie eligió.

## Iniciar sesión desde el dashboard de EmberNET

Un tenant que instala HotLoop desde la App Store de EmberNET entra con LAUNCH en la aplicación ya conectado como él mismo, sin que se reparta ninguna contraseña. El host de aplicaciones del dashboard añade `X-Embernet-Assertion` a cada petición que lleva a este pod: un token ES256, válido durante aproximadamente un minuto, firmado con una clave privada que solo tiene el dashboard. Nombra a la persona (`email`), el tenant, la única aplicación para la que se hizo (`aud`, `<tenant>/<Service name>`) y el rol de HotLoop al que el tenant asigna el rol de dashboard de esa persona (`role`: `admin`, `operator` o `viewer`).

Está desactivado salvo que se configure una clave pública, y entonces todo lo demás funciona como antes: cuentas locales, la cookie, el token bearer, el panel de quiosco.

| Variable | Valor del chart | Función |
|---|---|---|
| `HOTLOOP_AUTH_ASSERTION_PUBLIC_KEY` | `embernetSignin.publicKey` | la clave PÚBLICA del dashboard, PEM PKIX, ECDSA P-256. La tienda la rellena en un despliegue. |
| `HOTLOOP_AUTH_ASSERTION_AUDIENCE` | calculado a partir del namespace y del nombre de la release | `<tenant>/<Service name>`. Obligatorio con la clave; se rechaza un token hecho para otra aplicación o tenant. |
| `HOTLOOP_AUTH_ASSERTION_ISSUER` | `embernetSignin.issuer` | `embernet-dashboard` |
| `HOTLOOP_AUTH_ASSERTION_HEADER` | `embernetSignin.header` | `X-Embernet-Assertion` |

Lo que hace una aserción válida: la persona obtiene un usuario aquí la primera vez que el dashboard responde por ella (con nombre según su dirección, sin contraseña, de modo que no hay nada que adivinar), el rol del usuario sigue lo que envió el dashboard en cada petición, y la auditoría la nombra. Lo que hace una no válida: 401, y no se deja de lado en silencio a favor de una cookie de sesión que casualmente esté ahí. Se rechazan una firma incorrecta, cualquier algoritmo que no sea ES256, un token caducado o aún no válido, uno que dure más de diez minutos, un emisor incorrecto, la audiencia de otra aplicación o tenant, una declaración de tenant que no coincide con la audiencia, un rol que no es de los nuestros y un nombre sin dirección.

Un admin local tiene la última palabra sobre alguien a quien el dashboard dejó entrar: desactive al usuario y se queda fuera, y désele una lista de permisos explícita y la conserva. Las escrituras siguen necesitando los propios interruptores de escritura del pod; una aserción nunca los amplía. Cerrar sesión en una sesión que creó el dashboard no la termina: el acceso termina en la siguiente petición que el dashboard deja de firmar.
