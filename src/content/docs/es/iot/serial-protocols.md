---
title: "Dispositivos serie y de texto"
description: "Ponga en línea receptores AV, proyectores, pantallas, matrices, iluminación y piscinas con un solo controlador. Escriba, pruebe y comparta definiciones."
---

Muchos equipos hablan líneas de texto o tramas simples por un socket o un puerto serie. Eso incluye receptores AV, proyectores, pantallas, matrices de conmutación, procesadores de iluminación y controladores de piscina y de alarma. HotLoop tiene un solo controlador para todos ellos, `serialdef`, y el protocolo no está en el controlador. Es una **definición** escrita dentro de HotLoop. Tiene un pequeño archivo YAML para el entramado. Tiene un script Lua opcional en entorno aislado para lo que una plantilla no puede decir. Tiene vectores de prueba que deben pasar antes de guardarla. Se incluyen unas veinticinco familias. Cualquiera puede escribir una, añadirla y compartirla.

## Cómo añadir un dispositivo

1. Añada un dispositivo con el protocolo `serialdef`.
2. La dirección dice dónde y cómo, como muestra esta tabla:

| Dirección | Qué hace |
|---|---|
| `192.168.1.40` o `192.168.1.40:23` | un protocolo de texto en un socket, en el puerto de la definición cuando no se da ninguno |
| `tcp://host:4999` | lo mismo, dicho en voz alta; también un adaptador serie en su modo de socket simple |
| `rfc2217://host:4001` | un puerto serie en un adaptador de red que habla RFC 2217. La velocidad, los bits de datos, la paridad y los bits de parada se envían al adaptador, así que los ajustes de la definición llegan a la línea |
| `serial:/dev/ttyUSB0`, `/dev/ttyUSB0`, `COM3` | un puerto serie de este equipo, como un adaptador USB |

3. Las opciones: `{"definition":"denon-avr-telnet"}`. Todas siguen a continuación. `definition` es el id. `version` fija una versión, y vacío es la más nueva. `transport` (`type`, `port`, `baud`, `dataBits`, `parity`, `stopBits`) sustituye los ajustes de línea de la propia definición. `username`, `password` y `setId` van al script de la definición. Este los lee como `opts.username`, `opts.password` y `opts.id`. `staleSeconds` hace que un estado más antiguo que eso se lea como malo.
4. Tags. La dirección de un tag es un **estado** que lee la definición (`power`, `volume`). O es una **acción** que la definición puede enviar. Ejemplos son `action:power_on` y `action:output_set?id=3` con parámetros fijos. Un estado es de solo lectura salvo que una acción de la definición diga que lo `sets`. Entonces escribir el tag envía esa acción con el valor escrito. Browse lista cada estado y acción de la definición.

La misma definición funciona sin cambios sobre un socket, un adaptador serie de red y un puerto serie USB. Solo cambia la dirección (y los ajustes de línea). Una línea que está activa con un dispositivo que se ha quedado en silencio se da por caída. Eso ocurre cuando el dispositivo no ha dicho nada durante tres veces su sondeo más lento. Entonces el runtime se reconecta, como hace con todo controlador.

Modbus no es un protocolo de texto. El controlador Modbus de HotLoop ya habla Modbus TCP, RTU y RTU encapsulado en TCP. Así que un adaptador en su modo Modbus (un USR-W610, una pasarela Waveshare, un Elfin EW11) es un dispositivo Modbus. El controlador de texto es para los modos en bruto y RFC 2217 del adaptador.

## Una definición

```yaml
id: denon-avr-telnet            # lower case; the name a device's options use
version: 1.0.0                  # semver; every save is a new version, never a replacement
label: Denon AVR (telnet or RS-232)
transport: { type: tcp, port: 23, baud: 9600 }     # tcp, rfc2217 or serial; the device can override
framing:
  encoding: ascii               # ascii, utf8 or binary
  terminator: "\r"              # ends a frame, both ways; send_terminator to differ
  idle_timeout_ms: 200          # or end a frame after this much silence
  gap_ms: 50                    # least time between two commands sent
checksum: none                  # none, sum8, neg8, xor8, crc16-modbus, crc16-xmodem, crc32
polling:
  - { command: "PW?", every_s: 30 }
map:
  - action: power_on
    format: "PWON"
  - action: volume_set
    format: "MV{volume:02d}"    # {name:03d}, {name:02x}, {name:.1f}, {name:s}; {{ and }} are braces
    param: volume               # what the one value written to a tag is called in the format
    sets: volume                # writing the tag called volume sends this
  - state: power
    match: "^PW(ON|STANDBY)$"   # a regular expression (Go's syntax)
    value: "$1"                 # default: group 1, or the whole match
tests:
  - { in: "PWON\r", state: { power: "ON" } }
  - { action: power_on, out: "PWON\r" }
```

Todo lo que puede decir una definición:

* **transport**: `type`, `port`, `baud`, `data_bits`, `parity` (`none`, `even`, `odd`), `stop_bits`.
* **framing**: `encoding`, `terminator`, `send_terminator`, `fixed_length`, `idle_timeout_ms`, `max_frame`, `gap_ms` y `reply_timeout_ms`. `max_frame` vale 4096 por defecto, y una línea que nunca termina se corta ahí. `reply_timeout_ms` vale 2000 por defecto. Un script `frame()` puede enmarcar lo que estos no pueden.
* **checksum**: un nombre, o `{type, encode: raw|hex, lower}`. Se añade a lo que se envía (antes del terminador), y en lo que se recibe se comprueba y se quita. Una trama con una comprobación errónea se descarta y se cuenta, y sus estados no se leen. `verify: false` mantiene la eliminación y suprime la comprobación.
* **connect**: comandos que se envían cada vez que se abre la sesión. **chat**: pares `{match, send}` que responden a un aviso que el dispositivo deja sin terminar la línea (`login:`), una vez por sesión. **keepalive**: un sondeo enviado solo en una línea en silencio.
* **polling**: `command` (texto literal, con la comprobación y el terminador añadidos) o `action` (una acción del mapa), `every_s` y `reply`. `reply` es una expresión que debe coincidir con la respuesta.
* **map**: reglas `action` (`format`, `param`, `sets`, `reply`) y reglas `state` (`match`, `value`, `lookup`). Un nombre de estado puede llevar lo que encontró la coincidencia: `state: "zone${1}_volume"`. Toda regla de estado que coincide con una trama fija su estado, así que una trama puede fijar varios.
* **ref** (en una entrada de sondeo o una regla de mapa): dónde muestra el documento del fabricante el comando, como `p.<page>: <text>`. Es documentación, y el constructor con IA lo rellena.
* **discovery**: lo que se sabe para encontrar el dispositivo (`method`, `name`); describe, y la dirección conecta.
* **tests**: vectores de prueba. El vector `{in, state}` introduce bytes (`in_hex` para binario) y comprueba los estados que dan. El vector `{in, ignored: true}` dice que no dan ninguno. El vector `{in, dropped: true}` dice que la trama se rechaza (una comprobación errónea). El vector `{action, params, out}` comprueba los bytes que envía una acción.
* **script**: Lua, abajo.

Una clave que una definición usa y que HotLoop no conoce es un error. También lo es toda expresión regular que no compila. También lo es un formato con un campo que no puede rellenar. También lo es una comprobación que no tiene. También lo es una definición sin vectores de prueba. Se informa de todos los problemas, no solo del primero.

## La mitad Lua

Para lo que YAML no puede decir: una cabecera con prefijo de longitud, una comprobación sobre parte de una trama, una respuesta binaria, JSON. El script es Lua 5.3, ejecutado por un Lua escrito en Go, sin cgo y sin biblioteca C. Lua 5.3 tiene lo que necesita un protocolo: enteros de 64 bits y operadores de bits. Tiene `string.pack` y `string.unpack`. Cada llamada a un script recibe un presupuesto de ciclos de CPU, memoria y tiempo real. La máquina virtual la detiene en el momento en que se agota alguno, esté donde esté. Eso incluye un `while true do end` y una búsqueda de patrón que nunca termina. Incluye una cadena que se duplica hasta que el equipo se queda sin memoria. El error dice cuál. Se pierde la trama, y el controlador y todas las demás conexiones siguen activos.

Un script ve `base`, `string`, `table`, `math` y `utf8`, y nada más. No tiene `io`, `os`, `package`, `debug` ni `coroutine`. No tiene `load`, `dofile`, `loadfile`, `require` ni `print`. No hay archivo, proceso, red ni forma de cargar más código. Su única salida es `hl`. Ofrece `hl.sum8`, `hl.neg8` y `hl.xor8`. Ofrece `hl.crc16_modbus`, `hl.crc16_xmodem` y `hl.crc32`. Cada una devuelve los bytes de comprobación en bruto. También ofrece `hl.md5`, `hl.sha256`, `hl.hex`, `hl.unhex`, `hl.json_decode`, `hl.json_encode` y `hl.log`. Se le informa del dispositivo como `opts` (`opts.username`, `opts.password`, `opts.id`).

Los ganchos, todos opcionales, todos funciones globales:

| Gancho | Se llama | Devuelve |
|---|---|---|
| `frame(buf)` | con los bytes recibidos hasta ahora | cuántos bytes de `buf` son una trama completa; `0` si hacen falta más; un número negativo para descartar esa cantidad |
| `parse(frame)` | con cada trama (la comprobación ya verificada y quitada) | una tabla de `state = value`, o nada |
| `format(action, params)` | para una acción cuya entrada del mapa no tiene `format` | los bytes que hay que enviar, exactamente (el script es dueño del entramado) |
| `on_connect()` | cuando se abre la sesión | una lista de cadenas de bytes que enviar |
| `prepare(text)` | para el texto que sale, antes de su comprobación y terminador | el texto que se envía: un prefijo de longitud, un token de acceso |

Límites por llamada: 5.000.000 ciclos, 16 MiB y 250 ms.

## El editor y la consola en vivo

**Build, Serial protocols** es la biblioteca. Muestra lo que se incluye, lo que esta planta escribió o instaló, con lo que habla cada una y quién la usa. Abra una para editarla. La definición se comprueba mientras se escribe. Se muestra cada problema, y cada vector de prueba se ejecuta como se ejecutaría en el controlador. **Una definición no se puede guardar hasta que pasan sus vectores de prueba**. Guardar siempre crea una versión nueva, y la versión del archivo debe ser mayor que la más nueva. Las que se incluyen son de solo lectura; copie una para cambiarla.

La consola está a la derecha del editor. Dele una dirección y conecta con el borrador. Muestra cada byte enviado y recibido (texto y hex), cada estado que dieron las tramas y cada error. Envía texto (se añaden el terminador y la comprobación; también hay "exactamente como se escribe" y hex). Envía una acción con sus parámetros. Espera una respuesta que coincida con una expresión que usted da. O conéctese a un dispositivo que ya ejecuta la definición, para observar y enviar a través de su propia sesión. Un puerto serie, o un dispositivo que admite un solo cliente, no se puede abrir dos veces. La consola envía bytes a los equipos, así que es `protocols.console`, de administrador.

## Cómo compartir

Una definición viaja como un **paquete**. `GET /api/protocols/defs/{id}/bundle` crea el archivo. `POST /api/protocols/defs/import` instala uno. Un paquete lleva una firma de un firmante. Los firmantes en los que confía un nodo están en el archivo que nombra `HOTLOOP_PROTOCOL_SIGNERS`. Contiene un `name base64-ed25519-public-key` por línea. Un paquete cuya firma se verifica se instala como **signed** y se ejecuta con la confianza de los que se incluyen. Uno sin firma se instala como **community**. Se ejecuta igualmente, pero en el entorno aislado con la mitad del presupuesto y sin credenciales (`opts` solo contiene `id`). Lleva la insignia hasta que un revisor lo firma. Una firma que está y es incorrecta se rechaza. Un usuario siempre puede mantener privada una definición: una definición guardada aquí es de la propia planta.

### La biblioteca del App Store

El App Store de EmberNet publica un **catálogo** de definiciones. Es `https://hotloop.io/protocols/index.json` y un paquete por definición bajo `bundles/`. La tienda firma cada uno con **ML-DSA-87** (FIPS 204). La clave pública de la tienda está integrada en cada HotLoop, así que lo que firmó es de confianza sin configurar nada. Un firmante Ed25519 clásico en `HOTLOOP_PROTOCOL_SIGNERS` sigue funcionando como alternativa. El tipo de una firma lo dice su longitud. **Build, Serial protocols, App Store library** lo lista. Dice de cada entrada si está incluida, instalada, tiene una actualización o está disponible. Un administrador instala una con un clic. El nodo comprueba la suma de verificación del paquete contra el índice, y su firma, antes de guardar nada. Ejecuta los mismos vectores de prueba que al guardar. `HOTLOOP_PROTOCOL_CATALOGUE` apunta un nodo a un espejo.

El catálogo lleva todas las definiciones que vienen incluidas, para que un nodo atrasado pueda ver lo que tiene la tienda. También lleva las que viven solo en el catálogo (`protocols/` en el repositorio, como `atlona-matrix`). Un id incluido es de solo lectura, así que una actualización llega con la siguiente versión. Una definición solo de catálogo se actualiza sola. `protopublish publish` escribe el catálogo. Ejecuta todos los vectores de prueba de todas las definiciones y rechaza una que falla. Firma y comprueba la firma que acaba de hacer. Escribe los archivos, que se publican con el sitio de la tienda.

Compartir en el otro sentido: **Bundle** en cualquier definición escribe el archivo. La revisión de la tienda es la firma. Una definición revisada llega al catálogo como las demás.

### El constructor de definiciones con IA

**Build, Serial protocols, Draft with AI**: elija el documento de protocolo del fabricante y diga para qué es. Puede ser un PDF o un archivo de texto. El nodo lee las páginas que más se parecen a una referencia de comandos. Pide a un modelo una definición y vectores de prueba. Pasa el borrador por las mismas comprobaciones que el de una persona. El borrador se analiza, es coherente y todos los vectores pasan. El documento manda. Cada comando, consulta y entrada de sondeo del borrador cita la página de la que viene, como `ref: "p.8: MV80"`. Cualquier definición puede llevar esa clave, y no cambia nada de lo que hace el driver. Un borrador se comprueba contra el texto que se le dio al modelo. Un comando sin cita vuelve al modelo con el comando nombrado. También vuelve un comando que cita una página que no se mostró al modelo. También vuelve un texto citado que no está en esa página. También vuelve un comando cuyo propio texto no está en la página. Un terminador que el documento contradice vuelve también. Un ejemplo son comandos que terminan en CR, ningún salto de línea en ningún sitio y un terminador CR LF. Un borrador que falla cualquier comprobación vuelve al modelo con lo que falló, hasta tres veces. Lo que se abre en el editor es el último borrador, con sus problemas si aún los tiene. Es un punto de partida que es de la persona. Pruébelo con el dispositivo en la consola en vivo antes de guardarlo. El modelo sale de tres ajustes. Son `HOTLOOP_AI_KEY` (o `HOTLOOP_AI_KEY_FILE`), `HOTLOOP_AI_BASE_URL` y `HOTLOOP_AI_MODEL`. La URL base es cualquier API compatible con OpenAI, la de DeepInfra por defecto. El documento se envía a ese servicio, y solo cuando alguien pide un borrador.

## Qué se incluye

Cada definición se incluye con vectores de prueba que deben pasar. Hay unas veinticinco familias en la caja:

| Familia | Cómo habla |
|---|---|
| Denon AVR (`denon-avr-telnet`) | ASCII, CR, TCP 23 |
| Marantz AVR (`marantz-avr-telnet`) | el mismo conjunto de comandos que Denon |
| Onkyo, Integra, Pioneer (`onkyo-eiscp`) | eISCP, TCP 60128, una cabecera de 16 bytes, un script corto |
| Yamaha YNCA (`yamaha-ynca`) | `@SUBUNIT:FUNCTION=VALUE`, CRLF, TCP 50000 |
| PJLink (`pjlink`) | ASCII, TCP 4352, con el saludo de contraseña md5 |
| Epson ESC/VP21 (`epson-escvp21`) | ASCII, CR, RS-232 |
| Sony ADCP (`sony-adcp-projector`) | ASCII, TCP 53595 |
| BenQ (`benq-projector-rs232`) | `\r*pow=on#\r` |
| Sony Bravia (`sony-bravia-simple-ip`) | Simple IP, líneas de 24 bytes, TCP 20060 |
| LG comercial (`lg-commercial-display`) | `ka 00 01`, las respuestas terminan en `x` |
| Samsung MDC (`samsung-mdc`) | binario, 0xAA, una suma, un script |
| Lutron Integration (`lutron-integration`) | `#OUTPUT,3,1,75`, acceso por telnet |
| Global Cache iTach (`globalcache-itach`) | ASCII, TCP 4998 |
| Russound RIO (`russound-rio`) | `GET`/`SET`/`WATCH`, TCP 9621 |
| Nuvo Grand Concerto (`nuvo-grand-concerto`) | `*Z1VOL33`, `#Z1,ON,SRC4,VOL60`, 57600 |
| Pentair IntelliCenter (`pentair-intellicenter`) | JSON delimitado por saltos de línea, TCP 6681, un script |
| Jandy AquaLink RS (`jandy-aqualink-rs`) | `#POOLTMP ?` y `!00 POOLTMP = 75 F` en el RS Serial Adapter |
| CoolMasterNet (`coolmasternet`) | `ls2`, `on L1.100` |
| Elk M1 (`elk-m1`) | `06as0066`, una longitud y una comprobación de dos dígitos, un script |
| DSC IT-100 (`dsc-it100`) | comandos de tres dígitos, una comprobación de dos dígitos |
| Extron SIS (`extron-sis`) | `2!`, `In2 All` |
| Kramer Protocol 3000 (`kramer-protocol-3000`) | `#ROUTE 1,1,2`, `~01@ROUTE 1,1,2 OK` |
| Victron VE.Direct (`victron-vedirect`) | modo texto, un campo por línea |
| Anthem MRX (`anthem-mrx`) | `Z1POW1;` |
| Rotel (`rotel-ascii`) | `power_on!`, `power=on$` |

Cualquier otra cosa que hable texto o tramas simples es una definición que usted escribe en el editor, contra el dispositivo. Los transportes se han ejecutado contra software que escribió otra persona: vea [Protocolos de texto y serie](/es/iot/protocols/).

## Encontrar un adaptador y compartir su línea

**Encontrarlo.** Con el sondeo activo en una red (véase [Descubrimiento de red](/es/iot/network-discovery/)), HotLoop envía la propia búsqueda de los servidores serie. El ajuste es `HOTLOOP_NETDISC_PROBE_NETWORKS`. La búsqueda va por UDP a la dirección de difusión de esa red en el puerto 48899. Lo que responde es un hallazgo en la pantalla Discovered. Uno es un USR IoT USR-W610 (palabra clave `www.usr.cn`, de su manual). Otro es un módulo Hi-Flying, con los que se hace la línea Elfin (`HF-A11ASSISTHREAD`). HotLoop nunca escanea, y nunca pregunta a una red a la que no se le dijo. Un hallazgo es una propuesta. HotLoop no puede saber qué hay en la línea serie del adaptador, así que aceptarlo no crea ningún dispositivo. La tarjeta dice que añada uno con el protocolo `serialdef`, la dirección del adaptador y la definición del equipo. Nada abre un puerto en un router. El nodo marca al adaptador desde dentro de la LAN, y el tráfico del adaptador se queda allí.

**Compartir la línea.** El puerto TCP de un servidor serie y un puerto serie admiten un programa a la vez. HotLoop es ese programa. Indique `"virtualTty": "/run/hotloop/tty/avr"` en las opciones del dispositivo. HotLoop crea un dispositivo serie en esa ruta. Es un enlace a un pseudoterminal, solo Linux. Otros programas del nodo lo abren como `/dev/ttyUSB0`. Lo que el dispositivo dice en la línea les llega a ellos además de a HotLoop. Lo que ellos escriben sale por la misma línea. La línea se comparte y no tiene dueño. Un programa que escribe en ella habla con el dispositivo en medio del sondeo de HotLoop. Oye también las respuestas de HotLoop. El dispositivo se vuelve a crear, en la misma ruta, cada vez que HotLoop se reconecta, y se elimina cuando se cierra el dispositivo. Una ruta que no es un enlace de este tipo nunca se reemplaza. En un contenedor, dé al otro programa el mismo directorio.
