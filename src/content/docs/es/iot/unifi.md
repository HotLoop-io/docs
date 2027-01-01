---
title: "Red UniFi"
description: "Switches, puertos, PoE, failover de WAN y clientes de una consola UniFi como tags normales, con pantallas, eventos y comandos apagados hasta que se arman."
---

:::note[También cubre lo que viene]
Esta página también cubre algunas cosas más nuevas que HotLoop core 4.33.1, la última versión. Puede que partes de ella no estén en lo que usted tiene instalado. Las [notas de versión](/es/releases/) dicen qué se movió.
:::

La red de una planta también es equipo. Cuando un PLC se calla, la primera pregunta es si la falla está en el PLC o en su puerto del switch. Hasta ahora la respuesta vivía en la app de UniFi en el teléfono de alguien. Por eso HotLoop lee la propia consola UniFi. Cada switch, cada puerto, el consumo PoE, los enlaces WAN y el estado del sitio llegan como tags normales. Así, las alarmas, las tendencias, las entidades, las automatizaciones, OPC UA y MCP funcionan sobre ellos sin saber que UniFi existe.

Esta página cubre el driver y la vigilancia OT que va encima, además de las pantallas, el flujo de eventos y los primeros comandos (U1 a U5 en la [hoja de ruta](/es/roadmap/)). **Lee la red, y solo la cambia cuando una persona ha armado un tag para ello.** Todos los tags se crean de solo lectura. Los pocos puntos que son comandos (abajo, "Commands") pasan por Safe writes como cualquier tag. Nada envía uno hasta que alguien marca ese tag como escribible. La propia consola rechaza una cuenta que sea View Only. Para todo salvo los comandos, la cuenta que usa puede ser View Only.

## Agregue su consola UniFi

Un dispositivo de HotLoop es **un sitio en una consola**. El Cloud Gateway y el Express que tiene detrás son dos consolas. Son dos dispositivos con dos inicios de sesión, porque cada consola tiene sus propias cuentas locales.

1. **Cree una cuenta local en la consola.** Settings, Admins & Users, Add Admin, marque **Restrict to Local Access Only**, rol **View Only**. Una cuenta en la nube de Ubiquiti solo puede iniciar sesión desde la app. Exige MFA, y la consola responde 403 a un script. La nuestra se llama `hotloop-ro`.
2. **Agregue el dispositivo.** Use el protocolo `unifi` y la URL de la consola como dirección. Para una consola con UniFi OS (Cloud Gateway, Dream Machine, UniFi OS Server) es `https://host`. Para la Network Application autoalojada es `https://host:8443`. Un intervalo de sondeo de 15 s es razonable. El driver nunca lee una consola más de una vez cada 10 s, sea cual sea el valor del intervalo.
3. **Guarde sin huella.** La primera conexión falla y muestra la huella del certificado que presentó la consola. Compruebe que es su consola: la consola muestra su certificado, y también puede calcular la huella a mano. Pase `openssl s_client -connect host:443` por `openssl x509 -pubkey -noout`, luego por `openssl pkey -pubin -outform der` y luego por `sha256sum`. Pegue el resultado en `certFingerprint` y guarde.
4. Los tags se crean solos en el siguiente sondeo. Vea más abajo.

HotLoop guarda un dispositivo UniFi solo cuando tiene una clave con la que cifrar la contraseña. Esa clave es `HOTLOOP_SECRET_KEY_FILE`, que el chart configura por su cuenta. Vea [Copias de seguridad y restauración](/es/iot/backup/#credenciales-de-dispositivos-y-la-clave-secreta).

| Opción | Predeterminado | Qué hace |
|---|---|---|
| `site` | `default` | El nombre corto del sitio, el que aparece en las URL de la consola. `default` es el primer sitio de toda consola |
| `username`, `password` | obligatorios | La cuenta local. La contraseña es de solo escritura a través de la API y va cifrada en la base de datos |
| `certFingerprint` | ninguno | El SHA-256 de la clave pública del certificado de la consola, en hexadecimal. Los dos puntos, los espacios y las mayúsculas valen |
| `caFile` | ninguno | Confía en una CA en lugar de un pin, para consolas con certificados reales |
| `insecureSkipVerify` | `false` | Confía en cualquier certificado. Para un banco de pruebas, nunca para una planta |
| `clientTimeoutSec` | `90` | Cuánto tiempo después de que la consola viera por última vez a un cliente sigue contando como presente en la red. Mínimo 30. Vea [clientes](#clientes-redes-ot-y-dónde-está-conectado-un-plc) |

### Por qué se fija el certificado

Las consolas traen certificados autofirmados, y la respuesta perezosa es saltarse la verificación. Eso sirve para leer un medidor, pero no para un inicio de sesión que ve toda la red de la planta. Desde los PR de escritura en adelante, también puede reiniciar puertos. Una consola con pin que presenta otro certificado se rechaza en el handshake TLS. Eso ocurre **antes de enviar el usuario o la contraseña**. El error nombra las dos huellas. El pin está sobre la clave pública, así que una consola que vuelve a emitir su certificado con la misma clave sigue funcionando.

No hay un "trust on first use" silencioso. Confiar en un certificado solo significa algo cuando una persona lo está mirando, y por eso ocurre entonces.

## Inicios de sesión: una vez, y no más a menos que haga falta

Iniciar sesión en cada comprobación hizo que nuestro propio Cloud Gateway respondiera 429 y bloqueara la cuenta. Dos veces. Por eso:

- **Una sesión por consola y por proceso.** Cada sondeo, y cada sitio de la consola, viaja por el mismo inicio de sesión. Dos dispositivos para dos sitios de una misma consola con la misma cuenta son una sola sesión.
- **Solo vuelve a iniciar sesión cuando la consola dice que la sesión ya no existe** (401). Un solicitante lo hace a la vez, y **nunca más de una vez por minuto**. Una sesión que muere dos veces en un minuto deja el dispositivo con lectura mala hasta que pasa el minuto. Ese es el compromiso que queremos.
- **Un inicio de sesión rechazado no se reintenta.** Una contraseña equivocada, una cuenta en la nube o un bloqueo 429 esperan al menos cinco minutos. Esperan más si lo indica el `Retry-After` de la consola. El error del dispositivo dice cuál fue. Apagar y encender el dispositivo no da otro intento: el proceso lo recuerda.
- Cierra la sesión cuando se detiene el último dispositivo que usa una consola, para que los reinicios nunca acumulen sesiones.
- **Un ayudante `--mcp-stdio` nunca inicia sesión.** Corre junto al Gateway, que ya tiene la sesión. Un segundo inicio de sesión desde la misma caja es justo lo que provoca el 429. Sus dispositivos UniFi quedan caídos ahí mientras funcionan en el Gateway.

## Cada switch, puerto y enlace WAN llega como un tag

El driver crea cada tag, y es de solo lectura hasta que una persona lo arma. Los tags se nombran a partir de direcciones MAC y números de puerto, nunca de nombres para mostrar, así que cambiar un nombre en la app de UniFi no rompe nada. Aquí `<mac>` es la MAC del dispositivo en minúsculas y sin separadores, y `<nn>` es el número de puerto con dos dígitos.

| Tag | Tipo | Qué es |
|---|---|---|
| `d.<mac>.state` | texto | `connected`, `disconnected`, `pending`, `upgrading`, `provisioning`, `heartbeat_missed`, `adopting`, ... |
| `d.<mac>.online` | bool, connectivity | Conectado a la consola |
| `d.<mac>.uptime_s` | int, s | Tiempo de actividad |
| `d.<mac>.cpu_pct`, `.mem_pct` | float, % | CPU y memoria |
| `d.<mac>.temp_c` | float, °C | Temperatura, en los dispositivos que tienen sensor |
| `d.<mac>.clients` | int | Clientes conectados a través de él |
| `d.<mac>.fw` | texto | Versión de firmware |
| `d.<mac>.wan<N>.up` | bool, connectivity | La WAN N está **viva** según las comprobaciones de estado del propio gateway (`last_wan_interfaces`, luego `last_wan_status`). No el `up` del bloque WAN, que significa configurada. Una consola que no da ninguno de los dos lee mala, nunca activa |
| `d.<mac>.wan<N>.latency_ms` | float, ms | Su latencia, buena solo mientras la WAN está viva |
| `d.<mac>.wan<N>.rx_bps`, `.tx_bps` | float, bit/s | Lo que transporta ahora la WAN, descarga y subida, a partir de `rx_bytes-r` y `tx_bytes-r` del propio gateway en el bloque de la WAN. Válido solo mientras la WAN está activa. La vista general dibuja una traza para cada una |
| `d.<mac>.wan<N>.availability_pct` | float, % | Disponibilidad según los monitores del propio gateway en su ventana (un día), cuando la informa |
| `d.<mac>.wan.active` | texto | Qué WAN lleva el tráfico: la WAN del uplink si está viva, si no la primera viva, `none` si no hay ninguna |
| `d.<mac>.wan.failover` | bool, problem | El tráfico va por cualquier WAN que no sea la primera: la planta está en el respaldo |
| `p.<mac>.<nn>.up` | bool, connectivity | Enlace del puerto |
| `p.<mac>.<nn>.enabled` | bool | El puerto está encendido. Escribible: `false` apaga el puerto (vea Comandos) |
| `p.<mac>.<nn>.speed_mbps` | int, Mbit/s | Velocidad del enlace; 0, válido, en un puerto sin enlace |
| `p.<mac>.<nn>.rx_bps`, `.tx_bps` | float, bit/s | Tráfico |
| `p.<mac>.<nn>.errors` | int | Errores de recepción más transmisión |
| `p.<mac>.<nn>.poe_w` | float, W, power | Consumo PoE, en los puertos que pueden suministrar PoE |
| `p.<mac>.<nn>.poe_mode` | texto | `auto`, `off`, `pasv24`, `passthrough` |
| `site.<subsystem>.status` | texto | El estado del sitio: `wan`, `www`, `lan`, `wlan`, `vpn` |
| `site.www.latency_ms` | float, ms | Latencia de internet, cuando se informa |
| `site.network_version` | texto | La versión de Network que ejecuta la consola |
| `site.events_live` | bool, connectivity | El websocket de eventos de la consola está conectado. 0 significa que HotLoop solo sondea, lo que cuesta velocidad y nada más |
| `site.last_event` | texto | El evento más reciente que la consola informó sobre el sitio, con sus propias palabras |
| `d.<mac>.last_event` | texto | El evento más reciente sobre ese dispositivo. Vacío hasta que haya tenido uno |

Las clases de dispositivo pasan a las entidades, así que los enlaces se vuelven sensores de conectividad y el consumo PoE se vuelve sensores de potencia. Nadie tiene que configurar ninguno.

**Los tags se agregan solos y nunca desaparecen por su cuenta.** Un switch adoptado la semana que viene aparece como tags en el siguiente sondeo, en la misma sesión y sin reiniciar nada. Un switch desconectado lee `online` 0 y sus puertos pasan a calidad mala. Una alarma sobre él lo dice, en lugar de desaparecer con él. Borrar sus tags es decisión de una persona. Un tag que alguien apagó sigue apagado: el driver no tiene voto.

Solo los dispositivos adoptados reciben tags. Un switch que alguien conectó y nadie adoptó todavía no forma parte de la red de la planta. Un punto que la consola no informa lee malo, nunca un cero inventado. Un switch que no informa consumo PoE tiene sus tags `poe_w` con lectura mala.

El Relay también puede sondear una consola. Lee los tags que declara su archivo de dispositivo y no agrega ninguno, porque no tiene dónde guardarlos.

## Arme un comando antes de que HotLoop lo envíe

Ocho tipos de punto son comandos. Cada uno se crea de solo lectura como cualquier otro tag, y no hace nada hasta que alguien lo marca como escribible. La cuenta con la que HotLoop inicia sesión tiene que ser administrador local para estos. Con View Only, la consola responde HTTP 403 y HotLoop lo dice. No cambia nada.

| Tag | Escritura | Qué hace la consola |
|---|---|---|
| `d.<mac>.locate` | `true` o `false` | Hace parpadear el LED del dispositivo hasta que se apaga. Lee lo que dice la consola. |
| `d.<mac>.restart` | `true` | Reinicia el dispositivo la próxima vez que informe. `false` no hace nada. Lee 0. |
| `p.<mac>.<nn>.power_cycle` | `true` | Apaga y enciende el PoE del puerto. `false` no hace nada. Lee 0. |
| `p.<mac>.<nn>.poe_mode` | `auto`, `off`, `pasv24` o `passthrough` | Fija el modo PoE del puerto. Los demás ajustes del puerto del switch se leen primero y se devuelven con el cambio, así que no se pierde ninguno. `off` se rechaza en un puerto que lleva la red, igual que un ciclo de alimentación. |
| `p.<mac>.<nn>.enabled` | `false` o `true` | Apaga el puerto, o lo vuelve a encender. Un puerto que lleva la red (un enlace ascendente, o uno del que cuelga otro equipo) nunca se apaga, igual que con un ciclo de alimentación. Al volver a encenderlo se quita lo que añadió la consola, así que un puerto que no tenía ajustes vuelve a no tener ninguno, y un nombre o cualquier otro ajuste que alguien dio al puerto se queda. |
| `n.<network>.unknown_port_enabled` | `false` o `true` | `false` apaga el puerto del switch del dispositivo cableado desconocido más reciente de una red OT, de modo que un extraño enchufado al switch de SCADA queda fuera, no solo con nombre. Se rechaza cuando el extraño no está solo en el puerto, cuando está en un puerto que lleva la red y cuando el dispositivo no es cableado. `true` vuelve a encender cada puerto apagado así. Lee 1 mientras no haya ninguno apagado. |
| `w.<id>.enabled` | `true` o `false` | Enciende o apaga una red inalámbrica. Solo se envía ese campo, así que la contraseña y todos los demás ajustes se quedan. `<id>` es el id que la consola da a la red, y un cambio de nombre no lo altera. |
| `c.<mac>.blocked` | `true` o `false` | Bloquea a un cliente vigilado en la red, o lo deja volver a entrar. El punto existe para un cliente que la consola ha visto. |

No tiene locate, ni modo PoE, ni desactivar puerto, y sus acciones de cliente cubren solo la autorización de invitados. Una actualización del Wifi Broadcast reemplaza toda la red, y la API pide una clave, una segunda credencial. Por eso HotLoop envía todo esto por los comandos propios de la consola. Usa una sola sesión y un solo inicio de sesión para todo, como hace la interfaz web.

**Cómo se apaga un puerto.** El estado "Disabled" de un puerto en la consola es un port override con `port_security_enabled` activado. Su lista de direcciones MAC permitidas está vacía (`port_security_mac_address`). Ningún dispositivo pasa. Luego la consola escribe por sí misma `forward: "disabled"` y `tagged_vlan_mgmt: "block_all"`, y la tabla de puertos lee `enabled` false. Un port override de `forward: "disabled"` solo se guarda de vuelta como `all`. La consola no tiene un perfil de puerto Disabled integrado al que apuntar un puerto, porque `rest/portconf` está vacío. Por eso parecía que 10.6 no podía hacerlo. Es la misma forma a la que llegó el proveedor de Terraform mantenido para UniFi (<https://github.com/ubiquiti-community/terraform-provider-unifi/pull/470>). Quitar el override vuelve a encender el puerto.

Un ciclo de energía puede dañar una planta, porque una automatización que cicla un PLC cada dos minutos le quema la fuente. Por eso se aplican dos reglas, lo pida quien lo pida. Un puerto se cicla como máximo una vez cada 15 minutos. La hora del último ciclo se guarda en la base de datos, así que un reinicio no la olvida. HotLoop rechaza un ciclo cuya hora no puede comprobar. Un puerto que lleva la red nunca se cicla. Eso es un enlace ascendente y cualquier puerto del que cuelga otro equipo, según la topología de la propia consola. El puerto que alimenta un respaldo 5G es uno de ellos. Un rechazo dice qué regla fue. Un comando que la propia consola rechaza no gasta el tiempo de espera.

## Clientes, redes OT y dónde está conectado un PLC

Dos trabajos, ambos de solo lectura.

**Dónde está conectado.** Un PLC se calla y la primera pregunta es si la falla es del PLC o del puerto del switch. Vincule el dispositivo de HotLoop con su cliente en la red una sola vez. Su cajón dirá entonces "on USW Lite 8 PoE port 5, link down" antes de que nadie abra la app de UniFi. El vínculo también da al cliente tags en el dispositivo de la consola. Así, el estado del puerto genera tendencias y alarmas junto a los valores Modbus que dejaron de llegar.

**Qué hay en la red SCADA.** Marque una red como OT y acepte lo que pertenece a ella. Cualquier otra cosa que aparezca en ella dispara una alarma que la nombra. Si alguien conecta una laptop al switch SCADA a las 2 de la madrugada, usted lo sabe a las 2 de la madrugada.

### Nada se identifica por IP

Así que:

- **Un cliente es su MAC.** Al vincular se propone un cliente por IP, porque es lo que usted sabe de su PLC. Una persona lo confirma una vez y, desde entonces, la MAC es la clave. El tag de IP dice que es la opinión de la consola.
- **En línea no es "estar en la lista".** Un cliente está en línea cuando la consola lo vio dentro de `clientTimeoutSec` (90 s). Un cliente cableado necesita **además** un enlace en su puerto del switch. El puerto es la mitad rápida de eso. Desconecte el cable y el puerto lee caído en la siguiente lectura, mientras la lista aún se pone al día.

### Vincular un dispositivo

Abra el cajón de un dispositivo. Si una consola UniFi que HotLoop lee lista un cliente con la IP del dispositivo, la sección Network lo propone. Un admin hace clic en **Link**. Un dispositivo direccionado por nombre no tiene IP en la que basarse, así que vincúlelo por MAC. También puede vincularlo por la API, `PUT /api/devices/{id}/network`, vea [la API HTTP](/es/iot/api/#put-apidevicesidnetwork).

El cliente de un dispositivo vinculado recibe tags y una alarma, **"PLC-07 off the network"**, con prioridad 1. La alarma tiene 120 s de retardo de activación, así que un PLC que se reinicia no avisa a nadie.

### Redes OT y la lista de conocidos

Marque una red como OT (`PUT /api/unifi/{id}/networks/{network}` con `{"ot": true}`). Luego acepte lo que hay en ella, todo a la vez (`POST .../accept-all`) o un dispositivo cada vez. Al marcarla se crea la alarma **"Unknown device on SCADA"**, prioridad 1, sobre `n.<network>.unknown`. `n.<network>.unknown_last` nombra al desconocido más reciente. Da la MAC, su propio nombre, su IP y el puerto del switch o el SSID por el que entró.

Puede **vigilar** un dispositivo conocido (`"watch": true`). Recibe los mismos tags y la misma alarma de fuera de la red que uno vinculado. Un dispositivo vigilado por cable pertenece al puerto del switch donde estaba conectado cuando se aceptó. Una segunda alarma, **"PLC-07 on a different port"**, salta cuando aparece en cualquier otro sitio. Puede ser otro puerto, otro switch o el aire. Alguien movió el cable, o alguien está en el rack. ¿Lo movió a propósito? Acéptelo de nuevo tal como está, con `{"watch": true, "rehome": true}`, y ese puerto pasa a ser su casa. La consola no ha ubicado un dispositivo aceptado en sus primeros segundos en la red. Su casa es el primer puerto en el que la consola lo pone. Un PLC se vigila. Una laptop de mantenimiento que tiene permiso pero va y viene se deja como conocida y sin vigilar. Si no, avisa a alguien cada vez que se va.

Las alarmas son definiciones de alarma normales. Puede aplazarlas, reconocerlas, enviarlas a Discord y cambiar su retardo. Si quita la vigilancia, el vínculo o la marca OT, HotLoop quita la alarma que creó para ello. Un tag que nadie lee ya nunca mantiene una alarma abierta. Una que un admin escribió a mano no se toca nunca.

El registro es de HotLoop, en su propia base de datos (`unifi_networks`, `unifi_known`, `unifi_links`, todas en las copias de seguridad), nunca de la consola. Un cambio llega al driver en marcha en su siguiente lectura, en la sesión que ya tiene. No reinicia el dispositivo. Un reinicio cierra la sesión, y el presupuesto de un inicio de sesión por minuto lo dejaría fuera un minuto.

### Los tags

| Tag | Tipo | Qué es |
|---|---|---|
| `n.<network>.clients` | int | Clientes en la red ahora, en línea según la prueba anterior. Toda red LAN recibe uno |
| `n.<network>.unknown` | int | En una red OT: clientes en línea que no están en su lista de conocidos |
| `n.<network>.unknown_last` | texto | El más reciente de ellos, en palabras. Vacío cuando no hay ninguno |
| `n.<network>.unknown_port_enabled` | bool | En una red OT: 1 mientras ningún puerto se haya apagado por un dispositivo desconocido a través de ella. Escribible (vea Comandos) |
| `c.<mac>.online` | bool, connectivity | Cliente vigilado o vinculado en la red |
| `c.<mac>.ip` | texto | Su IP, como la vio la consola por última vez |
| `c.<mac>.sw_mac`, `.sw_port` | texto, int | El switch y el puerto en que está un cliente por cable. Se conserva tras sacar el cable: dónde *estaba* es lo importante |
| `c.<mac>.port_up` | bool, connectivity | El enlace de ese puerto. Malo cuando el propio switch se ha caído de la consola, porque entonces nadie lo sabe |
| `c.<mac>.last_seen_s` | int, s | Segundos desde que la consola lo vio por última vez |
| `c.<mac>.home` | text | El switch y el puerto a los que pertenece: donde estaba cuando se aceptó como vigilado (o se aceptó de nuevo con `"rehome": true`) |
| `c.<mac>.moved` | bool, problem | Está en la red desde cualquier puerto que no sea su casa, o desde el aire cuando pertenece a un cable. Estar fuera de la red no es moverse: eso es de la alarma de desconexión |

`<network>` es el ID de la red en la consola, así que cambiar el nombre de SCADA en la app no rompe nada. Una red marcada OT que la consola ha borrado después lee mala con ese motivo, nunca un cero silencioso. Un cliente que la consola nunca ha visto lee `online` 0 y el resto malo, y lo dice.

Solo los clientes vigilados y vinculados reciben tags `c.*`, así que una red de invitados con 300 teléfonos entrando y saliendo no genera 300 juegos de tags.

### Leer sin preguntar a la consola

`GET /api/unifi/{id}/networks`, `/clients` y `/known`, el cajón y la herramienta MCP `find_network_client` leen la última lectura del driver. Ninguno hace una petición propia, así que nunca tocan la consola. Una pantalla que se queda abierta, o un agente que pregunta en bucle, no le cuesta nada a la consola y no provoca el 429. La otra cara: un ayudante `--mcp-stdio`, que nunca inicia sesión, dice que no hay lectura de consola en su proceso.

## Pantallas para la red

La pestaña UniFi tiene seis vistas y un selector de consola. Todo en ella es la última lectura que el driver hizo de la consola. Dejarla abierta no le cuesta nada a la consola y no provoca el 429. Pregunta de nuevo a HotLoop cada pocos segundos y solo se redibuja cuando algo cambió. Un mapa que alguien desplazó a una esquina se queda donde lo dejó.

- **Overview.** Hay una tarjeta por consola, y la de un gateway abre con la franja WAN, un segmento por cada WAN. Un segmento es verde cuando la propia comprobación de salud del gateway dice que la WAN está viva, y rojo cuando no. El que lleva el tráfico tiene contorno. Cuando el sitio funciona con un respaldo, toda la franja se vuelve ámbar y dice cuál y desde cuándo. Ese "desde" es cuando HotLoop lo leyó así por primera vez, no cuando el gateway cambió. Un HotLoop que arrancó cuando el sitio ya estaba en el 5G lo dice desde su propio arranque. No imprimimos una hora que no tenemos. Debajo ve los dispositivos en línea, los clientes cableados e inalámbricos y los clientes por red. También ve los dispositivos que la consola ha perdido y los últimos eventos. Una WAN sobre la que la consola no dice nada es gris y dice "no liveness reported", nunca verde. Cada WAN que informa una latencia tiene una traza junto al número. Es la misma línea que dibujan las fichas de entidad, tomada del propio búfer de HotLoop para ese tag. Cada WAN viva tiene también una descarga y una subida, cada una con su traza. Vienen de los contadores del propio gateway, en Mbit/s o Gbit/s. Un admin recibe **Create the usual alarms** al final de la tarjeta, vea [las alarmas iniciales](#las-alarmas-iniciales).
- **Map.** Va de izquierda a derecha desde el gateway y se dibuja igual cada vez. Es un árbol ordenado sin física, así que una lectura dibuja una imagen y un panel de pared se queda quieto. Los cables son la `downlink_table` de la consola: un switch está conectado a otro solo porque la consola lo dice. Un dispositivo que nada lista como conectado a algo queda solo y dice "no uplink listed". HotLoop no lo cuelga del gateway por suposición. Una suposición se equivocaría sobre hacia dónde va la red del PLC. Los clientes cableados se sitúan en el switch y el puerto donde la consola los aprendió. Los inalámbricos se sitúan en su AP y su SSID, contados en un chip de la tarjeta. Haga clic en un dispositivo y todo lo que no está por debajo se atenúa. El panel lateral lista lo que hay por debajo, sus clientes y las líneas del árbol Plant que alimenta. Son los dispositivos de HotLoop vinculados a un cliente de debajo, cada uno con la ruta de equipo en la que está. El mapa se acerca y se mueve. Pellizque con dos dedos, arrastre con uno o use ctrl y la rueda. El pellizco del trackpad hace zoom sobre el puntero, y los botones más, menos y Fit también funcionan. Va desde el mapa entero hasta ocho veces. Es SVG puro, así que se mantiene nítido a cualquier escala. Donde usted lo deja, se queda mientras la pantalla se actualiza. Un arrastre que termina sobre un dispositivo no lo selecciona. **Plant overlay** pone los dispositivos de HotLoop vinculados a un cliente en una caja discontinua por cada línea del árbol Plant. La caja queda a la derecha de la red y lleva la ruta de la línea. Cada dispositivo tiene un cable al puerto del switch donde está conectado. También muestra lo que la red dice de él (arriba, abajo o no visto) y lo que HotLoop dice de él. Un dispositivo vinculado pero sin línea va en una caja llamada "Not on the Plant tree". Se queda activado una vez que lo enciende. Dos consolas son una sola imagen. Una caja de otra consola que HotLoop lee se dibuja aquí con su propio subárbol, discontinuo y marcado "separate console". Esta consola la lista como cliente cableado. El mapa se exporta como SVG para la carpeta de la planta.
- **Devices.** Es una tabla, y al hacer clic en un dispositivo se abre su frontal. El frontal dibuja los puertos como el panel delantero. Un switch pequeño recibe una fila, y los de 24 y 48 puertos reciben dos, con los impares sobre los pares. Verde significa enlace y gris significa ninguno. Rojo significa un puerto que estaba arriba y cayó, y HotLoop recuerda que estuvo arriba desde que empezó a vigilar. Discontinuo significa un puerto desactivado. Un rayo PoE marca PoE, con los vatios en el tooltip y el detalle del puerto, y una flecha marca el enlace ascendente. Haga clic en un puerto para ver quién está en él y qué hay conectado. También ve el modo PoE, los vatios y el tráfico, con una traza de lo que ha recibido y enviado. Un dispositivo que la consola ha perdido no muestra números ni enlaces de puerto, porque lo último que dijo ya no está vigente.
- **Clients.** Busque por nombre, MAC o IP, y cada cliente muestra dónde está y cuándo lo vio la consola por última vez. En una red OT muestra conocido o desconocido, y el dispositivo de HotLoop vinculado a él. Los admins aceptan uno desconocido desde la fila.
- **Networks.** Tiene el interruptor OT por red y "accept all as they are", que cambian el registro de HotLoop, no la consola.
- **WiFi.** Los SSID, si cada uno emite, en qué red está y cuántos clientes tiene. Si la consola no muestra a la cuenta sus redes inalámbricas, la pantalla lo dice en lugar de afirmar que no hay ninguna.

Las rutas que hay detrás son `GET /api/unifi/consoles`, `.../overview`, `.../topology`, `.../devices`, `.../wifi` y `.../events`, documentadas en [La API HTTP](/es/iot/api/).

### Las alarmas iniciales

Son las alarmas que una planta quiere en su red antes de que nadie haya tenido que pensarlo. HotLoop las crea a partir de lo que la consola tiene ahora. **Create the usual alarms** en Overview (o `POST /api/unifi/{id}/starter-alarms`, vea [la API HTTP](/es/iot/api/)) crea:

| Alarma | Sobre | Prioridad | Retardo de activación |
|---|---|---|---|
| un dispositivo desconectado | `d.<mac>.online`, para cada switch, AP y gateway adoptado | 2 | 60 s, para que un reinicio por firmware no avise a nadie |
| un uplink caído | `p.<mac>.<nn>.up` en el puerto por el que cada dispositivo se conecta a su upstream | 1 | 10 s |
| un gateway en una WAN de respaldo | `d.<mac>.wan.failover`, para un gateway con dos o más WAN | 2 | 30 s |
| un puerto PoE sobre un límite | `p.<mac>.<nn>.poe_w`, solo cuando usted da un límite en vatios | 3 | 30 s |

Son definiciones de alarma normales, así que puede aplazarlas, reconocerlas, editarlas o borrarlas, y enviarlas a Discord. Volver a pulsarlo tras adoptar más equipos añade solo los equipos nuevos. Un tag que ya tiene una alarma, hecha a mano o por una pulsación anterior, se deja tranquilo. La alarma de PoE toma un límite que usted da, no uno que elija HotLoop. Ninguna consola que leemos dice cuál es el presupuesto de un puerto. Un número que adivináramos sería un número en el que alguien confiaría. El botón no crea "Unknown device on an OT network" ni "a watched client off the network". HotLoop crea esos tags cuando una red es OT o un dispositivo está vigilado o vinculado.

## Eventos

El websocket de eventos de la consola comparte la sesión con todas las demás llamadas. Su ruta es `/proxy/network/wss/s/<site>/events` en UniFi OS y `/wss/s/<site>/events` en la aplicación autoalojada. Nunca inicia sesión por su cuenta. Un handshake rechazado con 401 pasa por el mismo presupuesto de inicios de sesión que una lectura. HotLoop espera a que pase un inicio de sesión rechazado en lugar de reintentar.

**El sondeo sigue siendo la verdad.** Un evento nunca escribe un tag, y lo que hace es esto:

1. Llega al **diario** en el momento en que aparece, con la frase propia del controlador ("Switch[...] was disconnected") y su clave. Un switch que se cae aparece en la línea de tiempo cuando ocurre, no cuando el siguiente sondeo lo nota. Se archiva bajo el switch, el punto de acceso o el gateway al que se refiere, no bajo el dispositivo propio de la consola. La consola es la caja donde corre el controlador, no lo que se cayó. Un evento que solo nombra a un cliente se archiva bajo el switch o el AP donde la última lectura lo ubicó. La consola dice quién se unió, no dónde. Si el cliente es nuevo, espera hasta treinta segundos la lectura que el evento acaba de pedir. Si esa lectura tampoco tiene al cliente, el evento va bajo la consola. El filtro Where del diario encuentra un evento desde la planta. Parta de un dispositivo de HotLoop vinculado a su cliente, o del switch en el que la consola pone a ese cliente. También puede partir de cada switch entre ahí y el gateway según la downlink table de la propia consola. Un switch caído está en la línea de tiempo de cada línea que alimenta y en ninguna que no alimenta. Pedir la propia consola funciona como siempre. El registro del sistema con `subject` igual al id de la consola devuelve todos los eventos de esa consola, los de cada switch incluidos. El diario también, con la consola entre los dispositivos del alcance.
2. Entra en el registro que muestra Overview y en `site.last_event` y `d.<mac>.last_event`. Una automatización puede dispararse con cualquiera de los dos.
3. Pide la siguiente lectura ya. El mínimo entre lecturas es de diez segundos, y un evento lo acorta a cinco. Así los tags y las entidades se ponen al día en el siguiente sondeo, no hasta diez segundos después. Una red WiFi ocupada envía un evento por cada teléfono que pasa. La consola no se lee por cada uno.

El controlador marca los eventos que significan que algo salió mal (`is_negative`), y en el diario son advertencias. Un switch que pierde contacto es uno, y un cliente que se desconecta no lo es. Todo lo demás es información, incluidas claves que HotLoop nunca ha visto.

**Un websocket muerto cuesta velocidad, nunca exactitud.** Se reconecta con un backoff de dos segundos hasta un minuto, y envía pings. Un flujo que no responde nada en 90 segundos está muerto diga lo que diga la red, así que HotLoop lo cierra y lo reabre. Mientras está caído, `site.events_live` lee 0 y Overview dice "polling only" con el motivo. El sondeo sigue exactamente como antes.
## Salidas de PDU SmartPower

Un PDU SmartPower se adopta en la Network Application como cualquier dispositivo. Su `outlet_table` crea los tags de sus tomas, en el mismo dispositivo. Una toma es `o.<mac>.<nn>.…`:

| Tag | Escritura | Qué es |
|---|---|---|
| `o.<mac>.<nn>.on` | `true` o `false` | El relé de la salida. Escribirlo conmuta la salida: primero se lee todo el array `outlet_overrides` de la PDU y se devuelve con el único cambio (el PUT de la consola sustituye el array, así que de otro modo se perdería el nombre de una salida). |
| `o.<mac>.<nn>.cycle` | `true` | Apaga la salida, espera cinco segundos y la vuelve a encender. La salida siempre se vuelve a encender, incluso si la petición se cancela a mitad. Como máximo una vez cada 15 minutos, el mismo enfriamiento que tiene el ciclo de alimentación de un puerto, mantenido de la misma manera. Lee 0. |
| `o.<mac>.<nn>.power_w`, `.current_a`, `.voltage_v`, `.pf` | | Lo que mide la salida. |
| `d.<mac>.pdu_power_w` | | El consumo total de la PDU, que alimenta el trabajo de energía. |

Una toma puede ser una máquina. Por eso nada aquí conmuta una a menos que una persona haya armado ese tag, y toda escritura pasa por la puerta. El ciclo propio de la toma (la auto-recuperación del PDU, `cycle_enabled`) no se toca. Las pruebas del PDU corren contra una consola que conserva el estado y acepta el PUT. Una consola aprende la tabla de tomas de un PDU solo del inform del propio dispositivo, así que las pruebas se la dan así.

## UniFi Protect

Un dispositivo aparte con el protocolo `unifi-protect`, porque Protect tiene su propia API y su propia clave. Vea [Native drivers](/es/iot/protocols/#unifi-protect) para los tags, eventos y escrituras. La Integration API es la que documenta la consola (`/proxy/protect/integration/v1`, la clave en la cabecera `X-API-KEY`). La clave se crea en la página Integrations de la consola. Se puede revocar por separado, y eso no toca el inicio de sesión de Network. El certificado se fija igual que en el dispositivo Network. El movimiento de la cámara necesita el websocket de eventos: mientras está caído, el movimiento de la cámara lee malo y `site.events_live` lee 0. El estado propio de los sensores está en el registro REST y se mantiene bueno.

## UniFi Access

Es un dispositivo aparte, protocolo `unifi-access`, con su token de API y el puerto 12445 (vea [Native drivers](/es/iot/protocols/#unifi-access)). Desbloquear es una escritura como cualquier otra. Una persona arma `door.<id>.unlock`, y Safe writes y la auditoría se aplican, venga de la pantalla, de una automatización o de MCP.

## Contra qué se ha ejecutado

El driver de UniFi y las pantallas se han ejecutado contra Network Applications de UniFi y consolas UniFi OS reales, solo lectura con una cuenta View Only, y en hardware real el 2026-11-17: el inicio de sesión y su única sesión, los tags de dispositivo, puerto, PoE, WAN y cliente, el flujo de eventos en vivo y las pantallas construidas sobre ellos.
