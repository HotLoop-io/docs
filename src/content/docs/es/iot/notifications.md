---
title: "Notificaciones de alarmas"
description: "Envíe alarmas a ntfy, Gotify, Discord, webhooks y correo, y reconózcalas desde su teléfono con un enlace firmado de un solo uso."
---

Nadie mira una pantalla a las 03:00, así que HotLoop avisa a la persona que puede actuar. Cuando una alarma se **activa**, envía una notificación por todo canal habilitado cuyo umbral de prioridad cumpla la alarma. El aviso de alarmas existe desde la 4.10.0 y está activado en el chart de Helm desde la 4.23.6 (`HOTLOOP_NOTIFY_ENABLED`). No envía nada hasta que usted da a un canal su destino. Un despliegue sin nadie a quien avisar no tiene nada que configurar.

## Por qué solo «activada» avisa a un teléfono

El motor de alarmas se dispara en cada transición ISA-18.2: activada, borrada, reconocida, aplazada y reanudada. Este paquete las escucha todas y actúa exactamente sobre una. Un aviso en cada transición haría sonar el teléfono de un operador cuando reconoce su propia alarma. Volvería a sonar cuando la alarma se borra y cuando alguien la aplaza. Eso enseña a la gente a descartar los avisos sin leerlos, igual que una alarma que vibra les enseña a ignorar las alarmas. Activada es el único evento que necesita a una persona que no está delante de una pantalla. Por eso es el único que avisa.

El otro único aviso es un escalado. Nadie reconoció la alarma, y la política dice que hay que avisar a la siguiente persona, así que la misma alarma llega a otra. Consulte «Escalado».

Un caso que parece una reanudación es en realidad una activación. Si la condición aparece mientras una alarma está aplazada, nadie ha sido avisado. Cuando termina el aplazamiento, por tiempo o a mano, el motor registra la reanudación y después una activación. La activación avisa. Una alarma que estaba en alarma al aplazarla, y lo sigue estando, vuelve sin reconocer y sin un segundo aviso. Ya avisó la primera vez.

## Seis canales avisan a un teléfono sin ningún SDK de proveedor ni cuenta de pago

Se incluyen seis canales, y esa es toda la lista. Consulte «Notificaciones» en la [hoja de ruta de HotLoop](/es/roadmap/) para saber qué no hacemos y por qué. Ninguno necesita un SDK de proveedor ni una cuenta de pago. Las integraciones en la nube son conexiones salientes opcionales que configura un operador, y la app nunca necesita una para funcionar.

- **ntfy**: un aviso push a un teléfono con un botón **Reconocer** que reconoce la alarma directamente en HotLoop. Es gratis, y el servidor puede funcionar en la red de la planta sin ninguna conexión a internet. Consulte «Configure avisos push de ntfy con un botón Reconocer».
- **Gotify**: un aviso push gratuito y autoalojado que funciona sin internet. No tiene botones ni app para iPhone, así que avisa y no admite respuesta. Consulte «Configure avisos push de Gotify en una planta sin internet».
- **Mensaje de texto**: un SMS a través del sistema telefónico de EmberNET (Rung). Cada número que lista recibe un texto corto con la prioridad, el nombre, el mensaje y el origen de la alarma. No tiene botones, así que solo avisa. Consulte «Envíe textos de alarma por el sistema telefónico que ya tiene».
- **Webhook de Discord**: un embed en un canal de Discord, coloreado por prioridad, con el tag, el valor, el límite, el área y la línea. Pegue una URL y funciona, y las alarmas Críticas pueden avisar a un rol. No tiene botones. Consulte «Discord avisa a un canal y admite pulsaciones de Reconocer y Aplazar».
- **Bot de Discord**: el mismo mensaje con botones **Reconocer** y **Aplazar** que actúan sobre la alarma y registran quién los pulsó. Las pulsaciones vuelven por una conexión que HotLoop abre a Discord, así que la planta no necesita dirección pública. Consulte «Discord avisa a un canal y admite pulsaciones de Reconocer y Aplazar».
- **Webhook**: un POST con el propio cuerpo JSON de HotLoop a una URL configurada. Los campos son `alarmId`, `name`, `priority`, `priorityLabel`, `message`, `deviceId`, `tagName`, `raisedAt` y `event`. El `event` es `raised`, o `escalated` para un escalado. Funciona con cualquier cosa que acepte el JSON que se le envía, como su propio script detrás de un pequeño oyente HTTP, Node-RED, o un disparador «catch any webhook» en una herramienta de flujos de trabajo. Apuntado a un tema de ntfy avisa con el JSON sin procesar como texto, así que use en su lugar el canal de ntfy. Un resumen (consulte «Límites de frecuencia y resúmenes») tiene `event` `summary` y una lista `alarms` que nombra cada alarma que contiene.

El webhook no encaja con servicios que quieren el cuerpo con su propia forma. Discord responde 400 porque no hay `content` ni `embeds`. Slack, Teams y Google Chat quieren su propio campo de texto. Pushover quiere sus campos `token`, `user` y `message`, y la Events API de PagerDuty quiere un `routing_key`, un `event_action` y un `payload`. Para Discord, use los canales de Discord, que construyen el cuerpo que espera Discord.

- **Correo por SMTP**: enviado por el relé que ya tiene, sea un servidor de correo corporativo, el endpoint SMTP de un proveedor o un relé autoalojado. No necesita clave de API ni biblioteca de proveedor, solo un mensaje de texto plano que construye el propio HotLoop. Muchos teléfonos muestran el correo como un aviso push por sí solos. Muchas herramientas de aviso aceptan también una dirección de puente de correo a SMS como método de contacto, así que este único canal cubre casi todo «avisar a un teléfono» sin comprar nada.

## Adónde van las alarmas: Ajustes

Todo canal está activado por defecto e inactivo hasta que tiene adónde enviar. Un canal habilitado sin destino nunca impide que HotLoop arranque, así que espera y lo dice. Un administrador da a cada canal su destino en Ajustes, «Adónde van las alarmas y las lecturas»:

- la URL del webhook
- el relé de correo y los destinatarios
- el servidor y el tema de ntfy
- el servidor y el token de Gotify
- la URL del webhook de Discord
- el token y el canal del bot de Discord
- el broker y el grupo Sparkplug del publicador de Edge

Cada canal muestra lo que está haciendo (enviando, esperando un destino, apagado) y lo que le falta.

- Los canales de alarma se aplican en el instante en que se guarda el ajuste: el despachador se reconstruye en su sitio, lo que los canales anteriores retenían sale primero, y la conexión del bot de Discord se cierra antes de abrir una nueva. **Enviar una prueba** (`POST /api/notify/test`) llega entonces al canal que se acaba de guardar.
- El publicador del edge es dueño de un archivo de cola y de un nodo Sparkplug, así que su destino se lee cuando HotLoop arranca. La pantalla dice "Saved, applies when HotLoop restarts".
- Lo que se guarda ahí prevalece sobre el chart o el entorno, que solo lo inicializan. Un valor dejado en blanco conserva lo almacenado; Borrar lo quita. Un secreto (una URL de webhook, un tema de ntfy, un token, una contraseña) no se vuelve a mostrar nunca, solo si está definido, y se sella en la base de datos cuando HotLoop tiene una clave secreta.
- Un destino se comprueba como se comprueba el entorno al arrancar, antes de almacenar nada, y uno incorrecto se rechaza diciendo qué está mal (nunca el valor).
- Un interruptor por canal lo desactiva del todo: desactivado significa sin canal, sin envío.
- `GET /api/destinations` y `PUT /api/destinations/{kind}` son las rutas; el PUT necesita `settings.write`. Vea [la API HTTP](/es/iot/api/).

## Mantenga la URL del webhook fuera de todo registro

Para muchos receptores la URL es la contraseña. Discord pone el token en la ruta (`/api/webhooks/{id}/{token}`), ntfy lo toma como `?auth=`, y Google Chat como `?key=` y `?token=`. Quien tenga la URL puede publicar en su canal. Por eso, cuando falla un envío, el error nombra el esquema y el host y nada más:

```
webhook request to https://discord.com failed: context deadline exceeded
webhook https://ntfy.example.com returned 401 Unauthorized
```

El mismo texto aparece en el registro, en el evento de auditoría y en la respuesta de `POST /api/notify/test`. El host basta para saber qué receptor falló, y la ruta y la consulta nunca salen del proceso. Una URL que no supera la validación al arrancar tampoco se repite en ese error. Para ver la URL, léala en `HOTLOOP_NOTIFY_WEBHOOK_URL`, donde la definió.

## Configure avisos push de ntfy con un botón Reconocer

[ntfy](https://ntfy.sh) es un servidor push de publicación y suscripción. HotLoop publica cada alarma en un tema, y la app ntfy del teléfono se suscribe a él.

1. Ejecute un servidor, o use ntfy.sh. En una red de planta, ejecute el suyo (`binwiederhier/ntfy`, un contenedor) y bloquéelo. Defina `auth-default-access: deny-all`, cree un usuario para HotLoop que pueda escribir en el tema, y un usuario por persona que pueda leerlo. En ntfy.sh, o en cualquier servidor al que cualquiera pueda llegar, **el nombre del tema es la contraseña**, porque quien lo adivine lee sus alarmas. Hágalo largo y aleatorio.
2. Dé a HotLoop un token de acceso (`ntfy token add hotloop`) o un usuario y una contraseña para ese usuario.
3. Defina `HOTLOOP_PUBLIC_URL` como la dirección a la que un teléfono llega a HotLoop, por ejemplo `https://hotloop.plant.example`. Sin ella la notificación sigue llegando, pero sin botón Reconocer ni toque para abrir, porque el teléfono no tiene adónde enviar ninguna de las dos cosas.
4. Configúrelo y reinicie:

```
HOTLOOP_NOTIFY_ENABLED=true
HOTLOOP_NOTIFY_NTFY_ENABLED=true
HOTLOOP_NOTIFY_NTFY_URL=https://ntfy.plant.example
HOTLOOP_NOTIFY_NTFY_TOPIC=boiler-house-alarms
HOTLOOP_NOTIFY_NTFY_TOKEN=tk_...
HOTLOOP_PUBLIC_URL=https://hotloop.plant.example
```

5. `POST /api/notify/test` envía una notificación de prueba. No tiene botón Reconocer, porque no hay ninguna alarma detrás que reconocer.

La URL es solo el servidor. El tema va en su propio ajuste y nunca en la URL. Así HotLoop sabe qué parte es el secreto, y se queda fuera de todo error, línea de registro y evento de auditoría.

Lo que llega:

| <span class="sr-only">Detalles</span> | <span class="sr-only">Detalles</span> |
|---|---|
| Título | El nombre de la alarma |
| Cuerpo | El mensaje de la alarma, su prioridad, de dónde viene (`device/tag`) y cuándo se activó |
| Prioridad | Crítica 5 (máx.: en Android puede saltarse el modo No molestar, si usted lo permite), Alta 4, Media 3, Baja 2 |
| Etiquetas | Un emoji según la gravedad y la prioridad en palabras, para poder recorrer la lista en el teléfono |
| Toque | Abre la lista de alarmas de HotLoop, cuando `HOTLOOP_PUBLIC_URL` está configurada |
| Botón | **Reconocer**, cuando `HOTLOOP_PUBLIC_URL` está configurada. Consulte "Enlaces de reconocimiento" |

### iPhone y ntfy en una planta sin internet

Android funciona sin ninguna conexión a internet. La app ntfy mantiene su propia conexión con su servidor y recibe cada mensaje al instante por el Wi-Fi de la planta.

Los iPhone necesitan un paso más. Apple solo deja pasar un aviso push por sus propios servidores (APNs), y solo ntfy.sh puede hablar con APNs. Configure un servidor autoalojado con `upstream-base-url: https://ntfy.sh`. Entonces reenvía una petición de sondeo a ntfy.sh sin contenido del mensaje, solo «algo llegó a este tema». ntfy.sh despierta el teléfono. El teléfono obtiene el mensaje de su servidor. En una planta sin internet, los iPhone ven los mensajes de un ntfy autoalojado cuando se abre la app. ¿Lleva su gente iPhone en una planta aislada de internet? Avise por correo a través de un relé, o por Discord si la planta puede llegar a él. Gotify no tiene app para iPhone en absoluto.

El botón Reconocer es una petición del teléfono a `HOTLOOP_PUBLIC_URL`. El teléfono necesita una ruta a esa dirección, por el Wi-Fi de la planta o por su VPN. Funciona igual en las dos plataformas.

## Configure avisos push de Gotify en una planta sin internet

[Gotify](https://gotify.net) es un pequeño servidor push autoalojado con una app para Android. No necesita internet ni cuenta en ningún sitio.

1. Ejecute `gotify/server` e inicie sesión en su interfaz web.
2. En **Apps**, cree una aplicación llamada HotLoop. Copie su token.
3. Configúrelo y reinicie:

```
HOTLOOP_NOTIFY_ENABLED=true
HOTLOOP_NOTIFY_GOTIFY_ENABLED=true
HOTLOOP_NOTIFY_GOTIFY_URL=https://gotify.plant.example
HOTLOOP_NOTIFY_GOTIFY_TOKEN=A...
HOTLOOP_PUBLIC_URL=https://hotloop.plant.example
```

El token va en la cabecera `X-Gotify-Key`. Nunca va en la URL como `?token=`, donde acabaría en el registro de acceso de todos los proxies.

Las prioridades se corresponden con lo que hace la app de Android con ellas. Crítica 10 y Alta 8 son de importancia alta, con sonido y una ventana emergente destacada. Media 5 es una notificación normal con sonido, y Baja 2 es silenciosa. El mensaje es Markdown, con el nombre de la alarma en negrita y los detalles como lista. El texto propio de la alarma se escapa, así que un nombre con un asterisco dentro se lee como ese nombre. Tocarlo abre la lista de alarmas de HotLoop cuando `HOTLOOP_PUBLIC_URL` está definido.

**Reconocer en HotLoop.** Las notificaciones de Gotify no tienen botones de acción, y no fingimos uno con un enlace que reconoce con un simple GET. Los previsualizadores de enlaces y los escáneres de seguridad abren enlaces por su cuenta. Un robot nunca debe reconocer una alarma. Gotify tampoco tiene **ninguna app para iPhone**.

## Envíe textos de alarma por el sistema telefónico que ya tiene

HotLoop envía un texto a través de Rung, el sistema telefónico que ya tiene, y nunca habla con un operador por sí mismo. En **Ajustes > Adónde van las alarmas y las lecturas**, abra **Mensaje de texto** e introduzca tres cosas:

- **Endpoint del sistema telefónico**: el endpoint de textos de su Rung. En EmberNET un pod no tiene DNS para los nombres de Flux, así que HotLoop ejecuta el túnel Flux de EmberNET junto a la app (el sidecar de Flux del chart, activado por defecto, que arranca cuando la Store ha creado la identidad Flux de la release). Una instalación sin la identidad arranca y funciona como siempre, sin túnel y sin textos.
- **Token**: el token que Rung generó para este despliegue. Es un secreto y no se vuelve a mostrar.
- **Números de teléfono**: separados por comas, de EE. UU. o Canadá, escritos de cualquier forma (`216-555-0100`, `+1 216 555 0100`).

Cada alarma con la prioridad del canal o superior (Alta por defecto) se convierte en un texto a cada número. Un ejemplo es `Critical: Battery voltage very low, Battery at 41.20 V, below 42 V (shunt/battery_voltage)`. Un texto se corta a 450 caracteres, y un resumen nombra las tres primeras alarmas y cuenta el resto. Un número que Rung rechaza no retiene a los demás. El error dice cuántos fallaron y nunca cuál. El chart toma los mismos ajustes en `notify.sms` (`url`, `token` o `existingSecret`, `to`, `minPriority`). El entorno los toma como `HOTLOOP_NOTIFY_SMS_URL`, `_TOKEN`, `_TO`, `_MIN_PRIORITY` y `_ENABLED`.

## Discord avisa a un canal y admite pulsaciones de Reconocer y Aplazar

Discord viene de dos formas. El webhook es un buscapersonas: usted pega una URL y las alarmas caen en un canal. El bot es bidireccional y envía los mismos mensajes más botones **Reconocer** y **Aplazar**, y la auditoría dice qué persona los pulsó. Los dos necesitan que la planta llegue a Discord por internet. Eso significa HTTPS saliente a `discord.com` y, para el bot, un WebSocket a `*.discord.gg`. Ninguno necesita que Discord llegue a la planta.

### Lo que llega al canal de Discord

| <span class="sr-only">Detalles</span> | <span class="sr-only">Detalles</span> |
|---|---|
| Texto | `[Critical] Boiler Trip`, que es lo que muestra la notificación push de un teléfono. En una alarma crítica, delante va una mención del rol configurado |
| Título del mensaje incrustado | El mismo, con un enlace a la lista de alarmas de HotLoop cuando `HOTLOOP_PUBLIC_URL` está configurada |
| Color | Crítica en rojo, alta en naranja, media en amarillo, baja en azul |
| Descripción | El mensaje de la alarma |
| Campos | Tag (`device/tag`), Valor (la lectura que la activó), Límite (`hi 90`, de la definición), Área / Línea (del dispositivo), Activada (en la zona horaria de cada lector) |
| Pie | `HotLoop | <HOTLOOP_PLANT_NAME>`, para que un servidor con varias plantas pueda distinguirlas (solo `HotLoop` cuando no se ha configurado el nombre de la planta) |
| Botones (solo bot) | Reconocer, Posponer 1 h, Abrir en HotLoop |

Una avalancha se convierte en un resumen, igual que en todos los demás canales. Salen las cinco primeras. Después un mensaje lista el resto, con un recuento de los demás para que el recuento nunca quede cortado.

Discord rechaza un mensaje demasiado largo: 2000 caracteres de texto, 256 de título, 4096 de descripción, 25 campos y 6000 en total. Un mensaje rechazado es un aviso que nunca salió. Por eso HotLoop corta para que quepa en un límite de carácter y marca el corte con `...`.

### Nadie recibe una mención por accidente

Todo mensaje sale con `allowed_mentions: {"parse": []}`. Sin ello Discord avisa a lo que mencione el texto, así que una alarma a la que alguien llamó «@everyone tank overflow» despertaría a todo el servidor. Con ello, nada del texto avisa a nadie. La única excepción es el rol que configure para Crítica (`..._CRITICAL_ROLE`). Es la única mención permitida, y solo en una alarma Crítica o en un resumen que contenga una. Una notificación de prueba nunca avisa. El texto propio de la alarma también se escapa como Markdown. Un nombre con `*` se lee como ese nombre, y un `<@&role>` en un nombre se muestra y nunca se usa.

Para que el aviso funcione, el rol tiene que poder mencionarse. En los ajustes de roles del servidor, active **Permitir que cualquiera mencione a este rol**. O dé al bot el permiso **Mencionar @everyone, @here y todos los roles**.

### Límites de frecuencia y bloqueos de Discord

Discord responde «demasiado rápido» con un 429 y dice cuánto esperar. Da el tiempo en el cuerpo (`retry_after`, al milisegundo) y en `X-RateLimit-Reset-After`. HotLoop espera ese tiempo antes del reintento, dentro de los tres intentos habituales y los 30 segundos (consulte «Reintentos»). Cuando Discord dice que el presupuesto está gastado antes de rechazar (`X-RateLimit-Remaining: 0`), el siguiente envío espera al reinicio y nunca provoca un 429.

Discord bloquea la dirección de cualquier cosa que acumule 10 000 peticiones rechazadas (401, 403, 429) en diez minutos. El bloqueo arrastra consigo a todas las integraciones de Discord de esa dirección. Por eso, cuando Discord responde **401, 403 o 404**, HotLoop **apaga ese canal** tras esa única petición. Esas respuestas significan un webhook incorrecto o borrado, un token de bot erróneo o un canal que el bot no ve. HotLoop lo registra una vez. Toda alarma posterior se rechaza sin petición y se audita como no enviada. Así «¿se avisó a alguien?» sigue teniendo respuesta. El canal aparece en `GET /api/diagnostics` bajo `notify.channels`, con el motivo y la hora:

```json
{"channel": "discord-webhook", "broken": true,
 "reason": "discord webhook https://discord.com returned 404 Not Found: Unknown Webhook (Discord error 10015)",
 "since": "2026-09-27T03:00:01Z"}
```

Corrija el ajuste y reinicie HotLoop. Un 500 o ninguna respuesta no apaga nada, y HotLoop los reintenta como los de cualquier otro canal.

### Configure el webhook de Discord

1. En Discord, abra los ajustes del canal (el engranaje), luego **Integraciones**, **Webhooks**, **Nuevo webhook**. Llámelo HotLoop y elija **Copiar URL del webhook**.
2. Opcional: elija un rol al que avisar en Crítica. Active el **Modo desarrollador** (Ajustes de usuario, Avanzado), luego haga clic derecho en el rol en Ajustes del servidor, Roles, y elija **Copiar ID del rol**. Es un número, no un nombre.
3. Configúrelo y reinicie:

```
HOTLOOP_NOTIFY_ENABLED=true
HOTLOOP_NOTIFY_DISCORD_WEBHOOK_ENABLED=true
HOTLOOP_NOTIFY_DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/1234.../AbCd...
HOTLOOP_NOTIFY_DISCORD_WEBHOOK_CRITICAL_ROLE=123456789012345678
HOTLOOP_PUBLIC_URL=https://hotloop.plant.example
```

4. `POST /api/notify/test` envía un mensaje de prueba.

**Toda la URL es la contraseña.** Quien la tenga puede publicar en su canal como el webhook. HotLoop nunca la imprime, así que se queda fuera del registro, de todo error, de todo evento de auditoría y de toda respuesta de la API. Una URL que no supera la validación al arrancar tampoco se repite en ese error. En el chart de Helm va a un Secret. Si se filtra, borre el webhook en Discord y cree uno nuevo.

Un webhook no puede llevar un botón que haga nada, así que no tiene Reconocer. El título enlaza con la lista de alarmas de HotLoop. Para tener botones, use el bot.

### Configure el bot de Discord para los botones Reconocer y Aplazar

1. Vaya al [portal de desarrolladores de Discord](https://discord.com/developers/applications), elija **New Application** y llámela HotLoop. El **Application ID** de la página General Information es lo que necesita el enlace de invitación.
2. En la pestaña **Bot**, elija **Reset Token** y cópielo, porque Discord lo muestra una sola vez. Ese es `HOTLOOP_NOTIFY_DISCORD_BOT_TOKEN`. En la misma página desactive **Public Bot**, para que solo usted pueda añadirlo a un servidor, y deje desactivados los tres **Privileged Gateway Intents**. HotLoop no pide a Discord ningún evento (intents 0), y las pulsaciones de botón llegan igualmente.
3. Invítelo a su servidor con lo mínimo que necesita: View Channels, Send Messages y Embed Links (permisos `19456`), y ningún otro ámbito que `bot`:

```
https://discord.com/oauth2/authorize?client_id=<APPLICATION ID>&scope=bot&permissions=19456
```

   Añada **Mention @everyone, @here, and All Roles** (`permissions=150528`) cuando el rol Crítica no se pueda mencionar y prefiera dejarlo así. Editar su propio mensaje tras una pulsación no necesita ningún permiso, porque pasa por la propia pulsación.
4. Copie el id del canal. Con el Modo desarrollador activado, haga clic derecho en el canal y elija **Copiar ID del canal**. Si el canal es privado, añádale el rol del bot.
5. Nombre los roles que pueden pulsar los botones. Cree un rol, por ejemplo «Alarm ack», désele a las personas que pueden reconocer desde Discord y copie su id. Aplazar saca una alarma de la lista durante una hora, así que tiene su propio ajuste. Puede ser el mismo rol o uno más estrecho.
6. Configúrelo y reinicie:

```
HOTLOOP_NOTIFY_ENABLED=true
HOTLOOP_NOTIFY_DISCORD_BOT_ENABLED=true
HOTLOOP_NOTIFY_DISCORD_BOT_TOKEN=MTIz...
HOTLOOP_NOTIFY_DISCORD_BOT_CHANNEL=223456789012345678
HOTLOOP_NOTIFY_DISCORD_BOT_ACK_ROLES=323456789012345678
HOTLOOP_NOTIFY_DISCORD_BOT_SHELVE_ROLES=423456789012345678
HOTLOOP_NOTIFY_DISCORD_BOT_CRITICAL_ROLE=323456789012345678
HOTLOOP_PUBLIC_URL=https://hotloop.plant.example
```

7. El registro dice `connected to the Discord Gateway; Discord buttons work`, y `GET /api/diagnostics` muestra `"gateway": {"connected": true}` bajo el canal `discord`. `POST /api/notify/test` publica un mensaje de prueba sin botones, porque no hay ninguna alarma detrás.

**Hasta que defina los roles, nadie puede pulsar nada.** Con `HOTLOOP_NOTIFY_DISCORD_BOT_ACK_ROLES` o `_SHELVE_ROLES` vacíos, toda pulsación de ese botón se rechaza. A quien pulsa se le dice qué ajuste está vacío, y HotLoop lo dice al arrancar:

```
WARN NOBODY can acknowledge alarms from Discord, because HOTLOOP_NOTIFY_DISCORD_BOT_ACK_ROLES is empty...
```

Un botón que pueda pulsar cualquiera del servidor no es un valor por defecto que valga la pena enviar, porque los servidores acumulan gente.

**Quién lo pulsó.** Un reconocimiento desde Discord se registra bajo `discord:<username>#<user id>`, con la nota «acknowledged from Discord by alice (1010...)». Usa el id porque un nombre de usuario de Discord puede cambiar y el id no. Para registrarlo en cambio bajo el usuario de HotLoop, asígnelos: `HOTLOOP_NOTIFY_DISCORD_BOT_USERS=101010101010101010=alice,202020202020202020=bob`. La asignación solo nombra al actor. No comprueba los permisos del usuario de HotLoop, porque el rol de Discord decide quién puede pulsar.

**Aplazar** aplaza durante `HOTLOOP_NOTIFY_DISCORD_BOT_SHELVE`, una hora por defecto y 24 horas como máximo, como cualquier aplazamiento. Es un tiempo fijo y no un menú. A las 03:00 un botón que hace una cosa conocida es mejor que un desplegable. Rechaza una alarma que ha vuelto a normal, porque aplazarla ocultaría el siguiente disparo. También rechaza una que ya está aplazada.

Tras una pulsación, el mensaje dice quién hizo qué y cuándo, y los dos botones se ponen grises. La siguiente persona que abra el canal ve que está atendido. Una pulsación rechazada se responde solo a la persona que pulsó, con el motivo. HotLoop también la registra en el registro del sistema.

### Cómo se autoriza una pulsación de botón

Una pulsación usa la misma maquinaria que el enlace Reconocer de ntfy (consulte «Enlaces de reconocimiento»), más la palabra de Discord sobre quién pulsó:

- **El botón está firmado.** Cada botón lleva un token firmado con el mismo secreto que los enlaces de reconocimiento, para esa acción, en esa alarma, activada en ese momento. La acción (reconocer o aplazar) va firmada dentro, así que una no se puede repetir como la otra. Discord permite a un botón 100 caracteres de datos y un id de alarma puede llegar a 64, así que esta es una forma compacta de la misma afirmación: 8 bytes de hora de activación, 4 de caducidad y un HMAC de 96 bits. Falsificar uno significa adivinar 96 bits, una pulsación de Discord por intento, desde dentro del servidor con el rol adecuado.
- **La persona tiene un rol que usted nombró.** Discord dice al bot los roles de quien pulsa junto con la pulsación, por la conexión autenticada propia del bot. Quien pueda repartir roles en su servidor puede repartir este, así que trate esos roles como el permiso que son.
- **La ocurrencia sigue vigente.** El motor comprueba, bajo su propio bloqueo, que la activación actual de la alarma es la del botón, así que el mensaje de ayer no puede reconocer el disparo de hoy.
- **Una vez.** La primera acción sobre una ocurrencia desde cualquier notificación, ntfy o Discord, se registra y toda posterior se rechaza. Cuando dos personas pulsan a la vez, una gana y a la otra se le dice.
- **Caduca.** Pasados `HOTLOOP_NOTIFY_ACK_TTL` (12 horas) los botones dejan de funcionar, así que actúa en HotLoop.

El token del bot es una credencial de todo el bot. HotLoop nunca lo registra y nunca lo pone en un error ni en una respuesta de la API. En el chart de Helm va en un Secret. Lo mismo vale para el token de interacción propio de cada pulsación, que Discord da al bot durante quince minutos para responderla. Si se filtra el token del bot, restablézcalo en el portal de desarrolladores.

### La conexión con el Gateway de Discord que lleva las pulsaciones

Las pulsaciones llegan por el Gateway de Discord, un WebSocket que HotLoop abre a Discord y mantiene abierto. El cliente es propio de HotLoop, sobre [gorilla/websocket](https://github.com/gorilla/websocket) (v1.5.3, fijada). Ya estaba en el grafo de dependencias de este módulo, y es pequeña y la biblioteca WebSocket más usada de Go. Evitamos una biblioteca de Discord como discordgo, porque todo un SDK de Discord es mucho más que el único evento que necesitamos. Este proyecto no lleva SDK de proveedores. El cliente hace esto:

- Se identifica con intents 0, así que Discord no le envía nada salvo pulsaciones.
- Envía latidos al intervalo que da Discord y responde al instante a una petición de latido. Un latido que no se reconoce cuenta como una conexión muerta.
- Reanuda la sesión tras una caída, un Reconnect (op 7) o una Invalid Session reanudable (op 9). Una pulsación hecha mientras reconectaba se reproduce y nunca se pierde. Una sesión que no se puede reanudar espera de uno a cinco segundos y empieza una nueva.
- Se identifica como mucho una vez cada cinco segundos. Cuando Discord dice que los inicios de sesión del día están agotados, espera al reinicio.
- Reconecta con un retroceso que se duplica de un segundo a un minuto.
- Se detiene definitivamente ante un token o unos intents rechazados, apaga el canal y lo muestra en `/api/diagnostics`. Nunca reconecta para siempre.

Discord da al bot tres segundos para responder a una pulsación. HotLoop primero responde «recibido» (una actualización diferida) y después hace el trabajo. Esa respuesta también evita que dos réplicas de HotLoop actúen ambas sobre una pulsación. Las dos la reciben, Discord toma la primera respuesta y rechaza la segunda, y la réplica rechazada se detiene. Ejecutado como ayudante MCP (`--mcp-stdio`), HotLoop no abre ninguna conexión con el Gateway, y la real atiende las pulsaciones.

## Los límites de frecuencia y los resúmenes evitan que una avalancha entierre la única alarma que importa

Una caída de tensión o el reinicio de un PLC dispara cuarenta alarmas en un segundo. Un envío por alarma hace que bloqueen la IP de un webhook de Discord y supera el límite por IP de ntfy. También entierra la única alarma que importa bajo treinta y nueve que no. Por eso cada canal tiene un presupuesto, un cubo de tokens. Una ráfaga sale de una vez, y después una más en cada recarga.

| Canal | Ráfaga por defecto | Después una cada |
|---|---|---|
| ntfy | 10 | 5 s (bajo el límite propio de ntfy.sh de 60, y luego una cada 5 s, por IP) |
| Gotify | 10 | 5 s |
| Mensaje de texto | 5 | 30 s (un resumen sustituye a una ráfaga) |
| Webhook | 10 | 5 s |
| SMTP | 5 | 12 s |
| Webhook de Discord | 5 | 2 s (Discord permite a un webhook unas 5 solicitudes cada 2 s, y a un canal 30 mensajes por minuto) |
| Bot de Discord | 5 | 2 s |

Cámbielos por canal con `HOTLOOP_NOTIFY_<CHANNEL>_BURST` y `HOTLOOP_NOTIFY_<CHANNEL>_REFILL` (`WEBHOOK`, `SMTP`, `NTFY`, `GOTIFY`, `DISCORD_WEBHOOK`, `DISCORD_BOT`).

Lo que permite el presupuesto sale por sí solo, enseguida. HotLoop retiene el resto, y cuando toca el siguiente envío todo lo retenido sale como **un** resumen:

```
7 more alarms raised in the last 12 s:
- [High] Line 3 Stopped
- [Critical] Boiler Trip
...
```

No se descarta ninguna alarma. El resumen las nombra todas, hasta 25, y cuenta el resto («...y 13 más»). Es tan grave como la peor alarma que contiene. El evento de auditoría lista cada id de alarma que representaba. No tiene botón Reconocer, porque no existe ninguna alarma concreta que reconocer. Si solo se retuvo una alarma, sale como ella misma, con su botón y todo. Una vez que se están reteniendo alarmas, las nuevas se unen al lote aunque el presupuesto se haya recuperado. Un resumen nunca llega después de una alarma activada más tarde que todo lo que contiene. Al apagar, lo que siga retenido sale de golpe, por encima del presupuesto. Un envío de más es mejor que alarmas de las que nadie se entera.

El presupuesto es por canal, así que una avalancha que tiene al relé SMTP haciendo cola no retiene a ntfy. El umbral de cada canal sigue aplicándose. Una alarma Baja nunca acaba en el resumen de un canal configurado en Alta o superior.

## Los reintentos terminan en 30 segundos e informan del fallo

Un envío que recibe un 429, un 5xx o ninguna respuesta (rechazado, reiniciado, agotado) se intenta de nuevo. Tiene hasta tres intentos, todos dentro de los 30 segundos del primero. El receptor puede decir cuánto esperar (`Retry-After`, en segundos o como fecha). HotLoop espera exactamente ese tiempo. Si no, espera un segundo, y luego dos. HotLoop no espera a un receptor que pide más de los 30 segundos que quedan. Informa del fallo enseguida y dice por qué. Pasados 30 segundos, un aviso que no ha salido se informa como fallido en el registro y en la auditoría. Eso es mejor que reintentar en silencio durante minutos mientras la alarma sigue ahí.

Cualquier otro 4xx (un token incorrecto, un tema en el que el usuario no puede escribir, una petición mal formada) nunca se reintenta. Da la misma respuesta cada vez hasta que alguien corrige la configuración. Discord también bloquea una IP que sigue enviando peticiones que ya rechazó.

`POST /api/notify/test` hace exactamente un intento por canal. Una prueba pregunta qué hace el canal ahora mismo, y un reintento haría que un receptor inestable pareciera estar bien.

## Enlaces de reconocimiento

El botón Reconocer de una notificación de ntfy es una petición a `POST /api/notify/ack/{token}` en `HOTLOOP_PUBLIC_URL`. La persona que lo pulsa a las 03:00 no tiene sesión iniciada en nada, así que **el token es toda la autorización**. Eso funciona porque el token es infalsificable, estrecho, de un solo uso y de vida corta, y HotLoop hace cumplir cada una de esas cosas:

- **Infalsificable.** El token es una afirmación (qué alarma, cuándo se activó, qué canal, cuándo caduca el enlace) más un HMAC-SHA256 de ella con un secreto del servidor. Cambie un byte, o firme con cualquier otra clave, y se rechaza. El secreto es `HOTLOOP_NOTIFY_ACK_SECRET` si lo define (32 caracteres como mínimo; `openssl rand -hex 32`). Si no, HotLoop genera 32 bytes aleatorios la primera vez que los necesita y los guarda en su base de datos (la tabla `settings`, clave `notify.ackSecret`). Los enlaces siguen funcionando tras un reinicio, y todas las réplicas coinciden. Nunca se muestra en la pantalla de ajustes ni en ninguna respuesta de la API. Está en las copias de seguridad de la base de datos, como todo lo demás de la base de datos. Para mantenerlo fuera de la base de datos, defina la variable desde un Secret de Kubernetes (`notify.ackSecret.existingSecret` en el chart). Cambiar el secreto invalida todos los enlaces ya enviados, que es también como se revocan todos de una vez.
- **Estrecho.** La afirmación nombra una alarma **y el momento en que se activó**. Un botón del disparo de ayer de la misma alarma no puede reconocer el de hoy, que nadie ha visto aún. El motor comprueba, bajo el mismo bloqueo que el reconocimiento, que la activación actual de la alarma es la de la afirmación (`alarm.Engine.AckOccurrence`). El enlace puede reconocer y nada más. No puede aplazar, borrar, escribir un tag ni leer nada, así que un enlace filtrado puede hacer exactamente lo que habría hecho pulsar el botón.
- **De un solo uso.** El primer uso de un enlace para una ocurrencia se registra en la base de datos (`notify_ack_links`), y todo uso posterior se rechaza. Eso vale incluso cuando la alarma necesita reconocerse otra vez sin una nueva activación. Ocurre cuando una alarma se aplaza mientras sigue en alarma, luego se reanuda y vuelve sin reconocer. El estado propio de la alarma no basta para esto, así que decide el registro.
- **De vida corta.** Caduca 12 horas después de enviarse por defecto (`HOTLOOP_NOTIFY_ACK_TTL`, como máximo 168 h). Es lo bastante largo para «lo miro cuando llegue» y lo bastante corto para que una captura de pantalla no sea una credencial permanente.

Una pulsación correcta es un reconocimiento ISA-18.2 corriente a través del motor de alarmas. Se audita exactamente como uno de la pantalla de alarmas, con un evento de alarma y una entrada del registro del sistema. El actor es `notify:ntfy` y la nota dice «acknowledged from the ntfy notification». ntfy no dice qué teléfono pulsó el botón. Cuando varias personas comparten un tema, la auditoría nombra al teléfono y no a la persona. El bot de Discord conoce al usuario y registra a la persona (consulte «Discord avisa a un canal y admite pulsaciones de Reconocer y Aplazar»).

Todo rechazo se responde con lo que salió mal. También se registra en el registro del sistema bajo `notify:<channel>`, o `notify:ack-link` para un token demasiado roto para decir qué canal lo envió. Un botón que no hizo nada en silencio se ve igual que uno que nadie pulsó, así que cada rechazo dice por qué:

| Respuesta | Motivo |
|---|---|
| 403 | Falsificado, alterado o firmado con otro secreto |
| 410 | Auténtico pero caducado |
| 409 | Ya usado, o la alarma se activó de nuevo desde entonces, o no queda nada por reconocer |
| 404 | La alarma ya no existe, o los enlaces de reconocimiento están desactivados |

El token es una credencial mientras sea válido. HotLoop nunca lo registra, nunca lo pone en un evento de auditoría y nunca lo devuelve por ninguna API. Sí está en el mensaje de ntfy, necesariamente, así que quien pueda leer su tema de ntfy puede pulsar el botón. Bloquee el tema.

El endpoint responde con `Access-Control-Allow-Origin: *`. Eso hace que el botón funcione también desde la app web de ntfy, que lo pulsa desde su propio origen. No regala nada, porque nada en esta ruta lee una cookie ni una sesión.

## Escalado

Cuando nadie reconoce la alarma en N minutos, la recibe la siguiente persona. El primer aviso sale exactamente como siempre, a todo canal cuyo umbral cumpla la alarma. El escalado es lo que ocurre después, mientras la alarma sigue ahí sin reconocer. Un aviso que fue a un teléfono que nadie tenía en la mano es el fallo para el que existe. A las 03:00 la persona de guardia duerme, y la alarma no la espera.

Se configura en **Ajustes, Escalado de alarmas**, o por la API (`GET` y `PUT /api/notify/escalation`). Es solo de administrador, porque contiene los temas de ntfy de las personas y decide a quién se despierta. HotLoop lee los canales del entorno al arrancar. La política son datos que usted edita, y surte efecto al guardarla. Usa los canales que el despliegue ya configuró, que son los cuatro canales push más el webhook y el correo.

### La política

| Campo | <span class="sr-only">Detalles</span> |
|---|---|
| `enabled` | Desactivada hasta que la active. Una política desactivada no escala nada |
| `minPriority` | La alarma menos grave que escala: `critical`, `high`, `medium` o `low`. Por defecto `high`. Una alarma Media que lleva una hora parada es una orden de trabajo, no una llamada a las 03:00 |
| `contacts` | Las personas. Cada una tiene un `name` y un `ntfyTopic`, `emails`, o ambos. Hasta 50 |
| `steps` | Hasta 10. Cada uno tiene `afterMinutes` (de 1 a 1440) y a quién avisar: `contacts` por nombre, `channels` por nombre, o ambos |
| `repeatEveryMinutes`, `repeatTimes` | Tras el último paso, volver a enviarlo con esta frecuencia, tantas veces más (como máximo 20). Ambos en cero para no repetir |

Una **persona** recibe una notificación propia. Su `ntfyTopic` es un tema del servidor ntfy en el que este HotLoop ya publica, con el mismo acceso. Su teléfono se suscribe a un tema que es solo suyo. Sus `emails` pasan por el relé SMTP que HotLoop ya tiene. Una persona con un tema necesita ntfy configurado, y una con una dirección necesita el correo configurado. HotLoop rechaza la política y lo dice cuando falta cualquiera de los dos. En un servidor al que cualquiera puede llegar, un tema es una contraseña, así que hágalo largo y aleatorio. La API muestra los temas a los administradores y a nadie más. Nunca aparecen en el registro de actividad, en el registro del sistema ni en un error.

Un **canal** en un paso es uno de los propios del despliegue (`ntfy`, `gotify`, `smtp`, `webhook`, `discord-webhook`, `discord`). Llega a quien esté en él. Ejemplos son el canal compartido de Discord, una app de Gotify que comparte un equipo, o un webhook hacia algo que avisa. HotLoop rechaza la política cuando un paso nombra un canal que no ha configurado. La respuesta lista los que tiene.

### Cuándo sale cada paso del escalado

Un paso vence `afterMinutes` después del anterior. El primer paso vence `afterMinutes` después de que se activó la alarma. Es una suma desde la activación y no desde que terminó el último envío. Un relé lento o un reinicio nunca alarga el calendario que usted escribió. Con pasos de 5 y 10 y una repetición de 15 minutos, dos veces:

```
 0 min  alarm raised: the first page, as always
 5 min  step 1
15 min  step 2
30 min  step 2 again (repeat 1)
45 min  step 2 again (repeat 2), and that is the last
```

### Qué detiene un escalado

La cadena cubre una ocurrencia de una alarma. Se detiene, con una fila que dice por qué, cuando ocurre cualquiera de estas cosas:

- **Alguien la reconoce.** Desde cualquier sitio: la pantalla de alarmas, el botón Reconocer de ntfy o Discord, la API o una automatización. Todos acaban en el motor de alarmas, y antes de que salga cada paso el escalador pregunta al motor si esta ocurrencia sigue sin reconocer. Un gancho que llega tarde no puede avisar de una alarma que alguien ya atendió.
- **Vuelve a normal.** La alarma se queda en la lista de alarmas hasta que alguien la reconoce, y nadie se despierta por algo que se arregló solo. Tomamos esa decisión, y usted cambia el umbral o los pasos para tomar otra.
- **Se aplaza.**
- **Vuelve a dispararse.** Eso es una ocurrencia nueva con su propia cadena, contada desde su propia activación, así que la cadena de ayer nunca avisa de la alarma de hoy.

Una alarma que alguien atiende antes de que venza el paso 1 no deja ningún rastro en el historial de escalado. Eso significa que el sistema funciona.

### Qué aspecto tiene un escalado en el teléfono

Un escalado es la propia notificación de la alarma con el título cambiado y una línea añadida:

```
NOT ACKNOWLEDGED 15 min: Boiler Trip
Nobody has acknowledged this alarm in 15 minutes (step 2 of 4). boiler/Pressure hi 90 (now 95)
```

Conserva la prioridad de la alarma, así que una Crítica sigue siendo prioridad máxima en Android. En ntfy y Discord lleva el mismo botón Reconocer firmado que el primer aviso (consulte «Enlaces de reconocimiento»). La persona a la que despierta reconoce desde donde se le avisó. Gotify y el correo no tienen botón. Un webhook recibe el JSON habitual de HotLoop con `event` definido como `escalated`.

Un canal compartido se dosifica como cualquier otro (consulte «Límites de frecuencia y resúmenes»). Una caída de tensión que deja cuarenta alarmas sin reconocer escala como un solo resumen, «40 alarmas que nadie ha reconocido». Nunca se convierte en cuarenta avisos y un bloqueo. La notificación propia de una persona es un envío aparte.

### La auditoría de cada escalado

Cada escalado es una fila del propio historial de la alarma, que es lo que lee el [registro de actividad](/es/iot/logbook/). Aparece allí sin ninguna configuración adicional, archivado bajo la alarma con el actor `escalation`:

```
alarm Boiler Trip escalated: boiler/Pressure hi 90 (now 95) (note: step 1 of 2: nobody acknowledged it in 5 min; notified Ana (email), Ana (ntfy))
alarm Boiler Trip escalation-ended: boiler/Pressure hi 90 (now 95) (note: escalation stopped after 1 sent: acknowledged by notify:ntfy)
```

`GET /api/alarms/events` y el tipo `alarm` del registro de actividad llevan las mismas filas como tipos `escalated` y `escalation-ended`. Un paso que no llegó a nadie lo dice en mayúsculas (`NOBODY WAS REACHED`) con cada fallo a continuación. La cadena sigue de todos modos con el siguiente paso. Un relé muerto nunca detiene el aviso que sale por otro camino. Guardar la política queda en el registro del sistema sin los temas.

### El escalado sobrevive a un reinicio

Las cadenas viven en memoria, y un reinicio a las 03:00 en mitad de una no debe perderla. Cuando HotLoop arranca mira cada alarma que sigue sin reconocer. Lee cuántos pasos dicen las filas de auditoría que salieron para esa ocurrencia. Sigue desde ahí, así que nunca vuelve a enviar el paso 1 y nunca se salta el paso 2. Un paso que venció mientras HotLoop estaba caído sale en los primeros segundos tras su vuelta. Un paso en curso cuando se mató el proceso puede salir dos veces. Es la forma correcta de equivocarse con una alarma.

Una política guardada se aplica a las alarmas activadas después de guardarla. Un reinicio recoge todas las alarmas aún sin reconocer, se activaran cuando se activaran.

El Gateway ejecuta el escalado. Un ayudante `--mcp-stdio` no, así que dos procesos nunca escalan una alarma.

## El correo por SMTP pasa a TLS por sí solo

El canal pasa a TLS mediante STARTTLS automáticamente siempre que el relé anuncia la extensión, digan lo que digan los ajustes de abajo. La propia biblioteca de correo de Go se niega a enviar un usuario y una contraseña por una conexión que no es ya TLS. También se niega a usar un servidor llamado literalmente `localhost`. Prácticamente todo proveedor real que exige autenticación exige STARTTLS en el puerto 587 o TLS implícito en el 465 (vea más abajo). Eso incluye Gmail, SendGrid, Mailgun y el relé de un ISP. Un relé sin autenticación en una red aislada puede omitir STARTTLS, y este canal no lo exige allí.

`HOTLOOP_NOTIFY_SMTP_TLS` no activa el paso a TLS. Convierte la *ausencia* de ese paso en un fallo grave. Con él definido y sin STARTTLS anunciado, `Send` se niega antes de intentar `AUTH`. HotLoop nunca se autentica en texto plano contra un relé que casualmente responde como `localhost`. `HOTLOOP_NOTIFY_SMTP_TLS_SKIP_VERIFY` omite la verificación del certificado en el paso a TLS, para un relé que presenta un certificado autofirmado. `HOTLOOP_EDGE_PUBLISH_TLS_SKIP_VERIFY` y `HOTLOOP_FLEET_TLS_SKIP_VERIFY` hacen lo mismo para sus propias conexiones MQTT.

### TLS implícito, puerto 465

Un relé en el puerto 465 espera TLS desde el primer byte (RFC 8314), sin saludo en texto plano ni paso posterior. HotLoop solía hacer solo el paso. En el 465 hablaba texto plano a un relé que esperaba un apretón de manos TLS, y el envío moría. Ahora **el puerto 465 es TLS implícito** y todos los demás puertos son STARTTLS como antes, sin ningún ajuste que tocar:

```
HOTLOOP_NOTIFY_SMTP_PORT=465
```

Un relé que hace TLS implícito en un puerto propio, o que habla STARTTLS en el 465, admite `HOTLOOP_NOTIFY_SMTP_IMPLICIT_TLS`. Defina `true` o `false` ahí y gana al puerto. En el chart de Helm, defínalo bajo `extraEnv`. Todo lo demás es igual en ambos. El usuario y la contraseña van por la conexión cifrada. `HOTLOOP_NOTIFY_SMTP_TLS` se cumple con ello, así que no hay nada que exigir. `HOTLOOP_NOTIFY_SMTP_TLS_SKIP_VERIFY` omite la comprobación del certificado en su apretón de manos, y el certificado del relé se comprueba salvo que lo desactive. Los informes programados usan los mismos ajustes de relé y la misma regla.

Si falla el apretón de manos, el error lo dice y nombra `HOTLOOP_NOTIFY_SMTP_IMPLICIT_TLS=false`. Un relé que empieza en texto plano necesita ese ajuste.

Probado contra una biblioteca de servidor SMTP real con un oyente solo TLS. También probado contra Mailpit ejecutado con `--smtp-require-tls`, la versión fijada del laboratorio v1.31.2. No verificado contra el endpoint 465 de un proveedor comercial.

## El correo de alarmas y los informes programados comparten un mismo código SMTP

Desde la 4.14.0 el canal de alarmas envía por una función de correo compartida. Envía un mensaje, con adjuntos opcionales, a una lista de destinatarios. Los informes programados (consulte [Informes programados](/es/gateway/reports/)) envían sus archivos CSV y HTML por la misma función. Usan los mismos ajustes de relé (`HOTLOOP_NOTIFY_SMTP_HOST`, `_PORT`, `_USERNAME`, `_PASSWORD`, `_FROM`, `_TLS`, `_TLS_SKIP_VERIFY`). Un solo sitio marca, pasa a STARTTLS, se autentica y decide qué puede contener una cabecera. Solo se comparte el relé. `HOTLOOP_NOTIFY_ENABLED`, `HOTLOOP_NOTIFY_SMTP_ENABLED` y `HOTLOOP_NOTIFY_SMTP_TO` son de las alarmas, y un relé configurado para informes no activa el canal de alarmas.

Dos comportamientos del correo de alarmas cambiaron, ambos hacia la seguridad. HotLoop valida el remitente y cada destinatario como direcciones simples antes de marcar nada. Una mal formada solía fallar en el relé. Un asunto con caracteres no ASCII se envía como una palabra codificada RFC 2047 y ya no como UTF-8 sin procesar. Un nombre de alarma con un carácter de control se aplana a espacios y nunca se rechaza. Un aviso tiene que salir se llame como se llame la alarma.

## Los umbrales de prioridad dejan que cada canal vigile un conjunto distinto de alarmas

Cada canal tiene su propio `MinPriority`. Es la prioridad menos grave para la que el canal sigue disparándose. La prioridad de una alarma va de 1 (Crítica, la más grave) a 4 (Baja), así que «Alta y superior» es `MinPriority = 2`. Una alarma cumple el umbral de un canal cuando su propio número de prioridad es menor o igual que el umbral. Un webhook configurado solo en Crítica y un relé SMTP configurado en Media y superior vigilan el mismo motor de alarmas. Se disparan con conjuntos distintos de alarmas, y nada hace que coincidan.

## Lo que el aviso de alarmas le deja a usted

**Los canales guardados en Ajustes se aplican al instante.** Un administrador que guarda un destino en Ajustes reconstruye los canales de alarmas en el sitio. La siguiente alarma usa el destino nuevo sin reiniciar. `HOTLOOP_NOTIFY_*` siembra esos canales al arrancar, y lo que se guarda en Ajustes gana. Cambiar una variable de entorno sigue necesitando un reinicio. Activar las notificaciones tras un arranque con `HOTLOOP_NOTIFY_ENABLED` en false también necesita un reinicio. HotLoop construye el despachador solo cuando las notificaciones estaban activadas al arrancar. El destino del publicador de Edge se aplica al reiniciar, porque es dueño de un archivo de cola y de un nodo Sparkplug. La política de escalado son datos que usted edita, y surte efecto al guardarla (consulte «Escalado»).

**Sin tabla propia.** HotLoop escribe cada intento de notificación, con éxito o con fallo, como un evento de auditoría. Es el mismo mecanismo por el que ya se registran todas las alarmas y todas las acciones de la flota. Una función de este tamaño no necesita una tabla `notifications` dedicada. El registro del sistema ya responde a «¿se envió una notificación, y funcionó?».

**Sin cola duradera.** Los reintentos están acotados (tres intentos, 30 segundos, consulte «Reintentos») y las alarmas retenidas viven en memoria hasta que sale su resumen. Un aviso que sigue fallando se registra y se audita, y el despachador sigue adelante. Una alarma que nadie reconoció sigue visible en la pantalla de alarmas y en el historial de eventos de alarmas, haya llegado o no algún aviso. La notificación es una comodidad encima del sistema de alarmas y nunca un sustituto.

## Configuración

| Variable | Por defecto | <span class="sr-only">Detalles</span> |
|---|---|---|
| `HOTLOOP_NOTIFY_ENABLED` | `false` | La función está desactivada hasta que se configure esto |
| `HOTLOOP_NOTIFY_WEBHOOK_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_WEBHOOK_URL` | n/a | Obligatoria cuando el canal de webhook está habilitado. Debe ser `http://` o `https://` |
| `HOTLOOP_NOTIFY_WEBHOOK_MIN_PRIORITY` | `high` | `critical`, `high`, `medium`, `low` o `1`-`4` |
| `HOTLOOP_NOTIFY_SMTP_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_SMTP_HOST` | n/a | Obligatoria cuando el canal SMTP está habilitado |
| `HOTLOOP_NOTIFY_SMTP_PORT` | `25` | |
| `HOTLOOP_NOTIFY_SMTP_USERNAME` / `_PASSWORD` | n/a | Opcional. Omita ambas para un relé anónimo |
| `HOTLOOP_NOTIFY_SMTP_FROM` | n/a | Obligatoria cuando el canal SMTP está habilitado |
| `HOTLOOP_NOTIFY_SMTP_TO` | n/a | Obligatoria cuando el canal SMTP está habilitado. Direcciones separadas por comas |
| `HOTLOOP_NOTIFY_SMTP_TLS` | `false` | Exige que el relé ofrezca STARTTLS; consulte "El correo por SMTP pasa a TLS por sí solo" arriba, STARTTLS se usa automáticamente siempre que se ofrece, sin importar este ajuste |
| `HOTLOOP_NOTIFY_SMTP_TLS_SKIP_VERIFY` | `false` | Omite la verificación del certificado en la mejora STARTTLS, o en el acuerdo de TLS implícito. Opción por instalación; nunca la active por defecto |
| `HOTLOOP_NOTIFY_SMTP_IMPLICIT_TLS` | `true` en el puerto 465, si no `false` | TLS desde el primer byte en lugar de STARTTLS; consulte "TLS implícito, puerto 465". Configúrelo para anular el puerto |
| `HOTLOOP_NOTIFY_SMTP_MIN_PRIORITY` | `high` | Los mismos valores que los del webhook |
| `HOTLOOP_NOTIFY_SMS_ENABLED` | `true` | El canal está inactivo hasta que tiene una URL, un token y un número |
| `HOTLOOP_NOTIFY_SMS_URL` | ninguno | Obligatorio. El punto final de texto del sistema telefónico, `http://` o `https://` |
| `HOTLOOP_NOTIFY_SMS_TOKEN` | ninguno | Obligatorio. El token de portador que el sistema telefónico generó para este despliegue |
| `HOTLOOP_NOTIFY_SMS_TO` | ninguno | Obligatorio. Números de teléfono separados por comas |
| `HOTLOOP_NOTIFY_SMS_MIN_PRIORITY` | `high` | Los mismos valores que los del webhook |
| `HOTLOOP_NOTIFY_NTFY_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_NTFY_URL` | none | Obligatoria. Solo el servidor, `https://ntfy.example.com`, sin ruta |
| `HOTLOOP_NOTIFY_NTFY_TOPIC` | none | Obligatoria. De 1 a 64 letras, dígitos, `-` y `_`. En un servidor público es la contraseña |
| `HOTLOOP_NOTIFY_NTFY_TOKEN` | none | Un token de acceso de ntfy (`tk_...`), enviado como token bearer |
| `HOTLOOP_NOTIFY_NTFY_USERNAME` / `_PASSWORD` | none | Autenticación básica en lugar de un token. No ambos |
| `HOTLOOP_NOTIFY_NTFY_ACK` | `true` | Pone un botón Reconocer en cada alarma (necesita `HOTLOOP_PUBLIC_URL`) |
| `HOTLOOP_NOTIFY_NTFY_MIN_PRIORITY` | `high` | Los mismos valores que los del webhook |
| `HOTLOOP_NOTIFY_GOTIFY_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_GOTIFY_URL` | none | Obligatoria. `https://gotify.example.com` |
| `HOTLOOP_NOTIFY_GOTIFY_TOKEN` | none | Obligatoria. El token de aplicación que Gotify le dio para HotLoop |
| `HOTLOOP_NOTIFY_GOTIFY_MIN_PRIORITY` | `high` | Los mismos valores que los del webhook |
| `HOTLOOP_NOTIFY_DISCORD_WEBHOOK_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_DISCORD_WEBHOOK_URL` | none | Obligatoria. La URL que da Copiar URL del webhook de Discord. Toda ella es la contraseña |
| `HOTLOOP_NOTIFY_DISCORD_WEBHOOK_CRITICAL_ROLE` | none | Un id de rol al que mencionar en alarmas críticas |
| `HOTLOOP_NOTIFY_DISCORD_WEBHOOK_MIN_PRIORITY` | `high` | Los mismos valores que los del webhook |
| `HOTLOOP_NOTIFY_DISCORD_BOT_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_DISCORD_BOT_TOKEN` | none | Obligatoria. El token del bot, solo, sin `Bot ` delante |
| `HOTLOOP_NOTIFY_DISCORD_BOT_CHANNEL` | none | Obligatoria. El id del canal en el que publicar |
| `HOTLOOP_NOTIFY_DISCORD_BOT_ACK_ROLES` | none | Ids de rol separados por comas cuyos miembros pueden pulsar Reconocer. **Vacío es nadie** |
| `HOTLOOP_NOTIFY_DISCORD_BOT_SHELVE_ROLES` | none | Lo mismo para Posponer. **Vacío es nadie** |
| `HOTLOOP_NOTIFY_DISCORD_BOT_USERS` | none | `discordUserId=hotloopUser`, separados por comas: cuyas acciones se registran con su nombre de HotLoop |
| `HOTLOOP_NOTIFY_DISCORD_BOT_SHELVE` | `1h` | Cuánto pospone Posponer. Como máximo `24h` |
| `HOTLOOP_NOTIFY_DISCORD_BOT_CRITICAL_ROLE` | none | Un id de rol al que mencionar en alarmas críticas |
| `HOTLOOP_NOTIFY_DISCORD_BOT_MIN_PRIORITY` | `high` | Los mismos valores que los del webhook |
| `HOTLOOP_NOTIFY_DISCORD_API_URL` | `https://discord.com/api/v10` | Solo para enviar las solicitudes del bot por un proxy |
| `HOTLOOP_NOTIFY_<CHANNEL>_BURST` / `_REFILL` | por canal | El límite de frecuencia; consulte "Límites de frecuencia y resúmenes". `<CHANNEL>` es `WEBHOOK`, `SMTP`, `NTFY`, `GOTIFY`, `DISCORD_WEBHOOK` o `DISCORD_BOT` |
| `HOTLOOP_PUBLIC_URL` | none | La dirección a la que un teléfono llega a HotLoop, con la ruta base incluida. Necesaria para tocar para abrir y para el botón Reconocer |
| `HOTLOOP_NOTIFY_ACK_SECRET` | generado | Firma los enlaces de reconocimiento. Al menos 32 caracteres. Sin configurar: se genera una vez y se guarda en la base de datos |
| `HOTLOOP_NOTIFY_ACK_TTL` | `12h` | Cuánto tiempo funciona un enlace de reconocimiento. Como máximo `168h` |

En el chart de Helm estos están bajo `notify.ntfy`, `notify.gotify`, `notify.discordWebhook`, `notify.discordBot`, `notify.ackSecret`, `notify.ackTtl` y el `publicUrl` de nivel superior. Los tokens, las contraseñas y la URL del webhook de Discord van a un Secret que gestiona el chart, o usted nombra el suyo con `existingSecret`.

## API

| Ruta | Permiso | <span class="sr-only">Detalles</span> |
|---|---|---|
| `POST /api/notify/test` | `notify.test` | Envía ahora mismo una notificación de prueba sintética por cada canal configurado |
| `POST /api/notify/ack/{token}` | ninguno; el token es la autorización | Reconoce la ocurrencia de alarma para la que se emitió el token. Consulte "Enlaces de reconocimiento" |
| `GET /api/notify/escalation` | `notify.escalation` | La política de escalado, los canales que un paso puede nombrar y las cadenas abiertas ahora mismo. Consulte "Escalado" |
| `PUT /api/notify/escalation` | `notify.escalation` | Sustituye toda la política. Se rechaza con el motivo si un paso no nombra a nadie o nombra un canal que no está configurado |
| `GET /api/diagnostics` | `status.read` | Bajo `notify.channels`, el estado de cada canal: si Discord lo ha rechazado (y por qué, y desde cuándo), y la conexión Gateway del bot de Discord |

`notify.escalation` es solo de administrador del mismo modo, y leer la política también lo necesita, porque la política contiene los temas de ntfy de las personas.

`notify.test` es solo de administrador. El comodín que el rol de administrador ya lleva lo concede, y está ausente a propósito de la lista de permisos del rol de operador. Enviar un mensaje externo real gasta la cuota que permita un proveedor de avisos o un relé SMTP. Eso lo acerca más a `fleet.restart` y `fleet.config` que a una lectura. Esos dos también son solo de administrador, y ambos hacen algo al mundo exterior ahora mismo.

La respuesta informa del resultado propio de cada canal y no de un único éxito o fallo de la petición:

```json
{
  "results": [
    {"channel": "webhook", "success": true},
    {"channel": "smtp", "success": false, "error": "dial smtp server mail.example.com:587: i/o timeout"}
  ]
}
```

## Contra qué se ha ejecutado

HotLoop se ha ejecutado contra equipos y servidores reales, y en bare metal el 2026-11-17.
