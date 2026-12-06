---
title: "Dispositivos serie y de texto"
description: "Ponga en línea receptores AV, proyectores, pantallas, matrices, iluminación y piscinas con un solo controlador. Escriba, pruebe y comparta definiciones."
sidebar:
  badge:
    text: Next release
    variant: caution
---

:::caution[Disponible en la próxima versión]
HotLoop core 4.25.7 es la última versión y todavía no incluye lo que describe esta página. Una instalación de 4.25.7 no coincidirá con esta página.
:::

Muchos equipos hablan líneas de texto o tramas simples por un socket o un puerto serie: receptores AV, proyectores, pantallas, matrices de conmutación, procesadores de iluminación, controladores de piscina y de alarma. HotLoop tiene un solo controlador para todos ellos, `serialdef`, y el protocolo no está en el controlador. Es una **definición** escrita dentro de HotLoop: un pequeño archivo YAML para el entramado, un script Lua opcional en entorno aislado para lo que una plantilla no puede decir, y vectores de prueba que deben pasar antes de guardarla. Se incluyen unas veinticinco familias. Cualquiera puede escribir una, añadirla y compartirla.

## Cómo añadir un dispositivo

1. Añada un dispositivo con el protocolo `serialdef`.
2. La dirección dice dónde y cómo:

   | Dirección | Qué hace |
   |---|---|
   | `192.168.1.40` o `192.168.1.40:23` | un protocolo de texto en un socket, en el puerto de la definición cuando no se da ninguno |
   | `tcp://host:4999` | lo mismo, dicho en voz alta; también un adaptador serie en su modo de socket simple |
   | `rfc2217://host:4001` | un puerto serie en un adaptador de red que habla RFC 2217. La velocidad, los bits de datos, la paridad y los bits de parada se envían al adaptador, así que los ajustes de la definición llegan a la línea |
   | `serial:/dev/ttyUSB0`, `/dev/ttyUSB0`, `COM3` | un puerto serie de este equipo, como un adaptador USB |

3. Las opciones: `{"definition":"denon-avr-telnet"}`. Todas: `definition` (el id), `version` (fija una versión; vacío es la más nueva), `transport` (`type`, `port`, `baud`, `dataBits`, `parity`, `stopBits`, para sustituir los ajustes de línea de la propia definición), `username`, `password` y `setId` (entregados al script de la definición como `opts.username`, `opts.password` y `opts.id`), y `staleSeconds` (un estado más antiguo que eso se lee como malo).
4. Tags. La dirección de un tag es un **estado** que lee la definición (`power`, `volume`), o una **acción** que puede enviar (`action:power_on`, o `action:output_set?id=3` con parámetros fijos). Un estado es de solo lectura salvo que una acción de la definición diga que lo `sets`, y entonces escribir el tag envía esa acción con el valor escrito. Browse lista cada estado y acción de la definición.

La misma definición funciona sin cambios sobre un socket, un adaptador serie de red y un puerto serie USB: solo cambia la dirección (y los ajustes de línea). Una línea que está activa con un dispositivo que se ha quedado en silencio se da por caída cuando no ha dicho nada durante tres veces su sondeo más lento, y el runtime se reconecta, como hace con todo controlador.

Modbus no es un protocolo de texto, y el controlador Modbus de HotLoop ya habla Modbus TCP, RTU y RTU encapsulado en TCP, así que un adaptador en su modo Modbus (un USR-W610, una pasarela Waveshare, un Elfin EW11) es un dispositivo Modbus. El controlador de texto es para los modos en bruto y RFC 2217 del adaptador.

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
* **framing**: `encoding`, `terminator`, `send_terminator`, `fixed_length`, `idle_timeout_ms`, `max_frame` (por defecto 4096; una línea que nunca termina se corta aquí), `gap_ms`, `reply_timeout_ms` (por defecto 2000). Un script `frame()` puede enmarcar lo que estos no pueden.
* **checksum**: un nombre, o `{type, encode: raw|hex, lower}`. Se añade a lo que se envía (antes del terminador), y en lo que se recibe se comprueba y se quita. Una trama con una comprobación errónea se descarta y se cuenta, y sus estados no se leen. `verify: false` mantiene la eliminación y suprime la comprobación.
* **connect**: comandos que se envían cada vez que se abre la sesión. **chat**: pares `{match, send}` que responden a un aviso que el dispositivo deja sin terminar la línea (`login:`), una vez por sesión. **keepalive**: un sondeo enviado solo en una línea en silencio.
* **polling**: `command` (texto literal, con la comprobación y el terminador añadidos) o `action` (una acción del mapa), `every_s`, y `reply`, una expresión que debe coincidir con la respuesta.
* **map**: reglas `action` (`format`, `param`, `sets`, `reply`) y reglas `state` (`match`, `value`, `lookup`). Un nombre de estado puede llevar lo que encontró la coincidencia: `state: "zone${1}_volume"`. Toda regla de estado que coincide con una trama fija su estado, así que una trama puede fijar varios.
* **discovery**: lo que se sabe para encontrar el dispositivo (`method`, `name`); describe, y la dirección conecta.
* **tests**: vectores de prueba. `{in, state}` introduce bytes (`in_hex` para binario) y comprueba los estados que dan; `{in, ignored: true}` dice que no dan ninguno; `{in, dropped: true}` dice que la trama se rechaza (una comprobación errónea); `{action, params, out}` comprueba los bytes que envía una acción.
* **script**: Lua, abajo.

Una clave que una definición usa y que HotLoop no conoce es un error, y también lo es toda expresión regular que no compila, un formato con un campo que no puede rellenar, una comprobación que no tiene y una definición sin vectores de prueba. Se informa de todos los problemas, no solo del primero.

## La mitad Lua

Para lo que YAML no puede decir: una cabecera con prefijo de longitud, una comprobación sobre parte de una trama, una respuesta binaria, JSON. El script es Lua 5.3, ejecutado por un Lua escrito en Go, sin cgo y sin biblioteca C. Lua 5.3 tiene lo que necesita un protocolo: enteros de 64 bits, operadores de bits, `string.pack` y `string.unpack`. Cada llamada a un script recibe un presupuesto de ciclos de CPU, memoria y tiempo real. La máquina virtual la detiene en el momento en que se agota alguno, esté donde esté: un `while true do end`, una búsqueda de patrón que nunca termina, una cadena que se duplica hasta que el equipo se queda sin memoria. El error dice cuál. Se pierde la trama, y el controlador y todas las demás conexiones siguen activos.

Un script ve `base`, `string`, `table`, `math` y `utf8`, y nada más: ni `io`, `os`, `package`, `debug`, `coroutine`, ni `load`, `dofile`, `loadfile`, `require` o `print`. No hay archivo, proceso, red ni forma de cargar más código. Su única salida es `hl`: `hl.sum8`, `hl.neg8`, `hl.xor8`, `hl.crc16_modbus`, `hl.crc16_xmodem`, `hl.crc32` (cada una devuelve los bytes de comprobación en bruto), `hl.md5`, `hl.sha256`, `hl.hex`, `hl.unhex`, `hl.json_decode`, `hl.json_encode` y `hl.log`. Se le informa del dispositivo como `opts` (`opts.username`, `opts.password`, `opts.id`).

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

**Build, Serial protocols** es la biblioteca: lo que se incluye, lo que esta planta escribió o instaló, con lo que habla cada una y quién la usa. Abra una para editarla. La definición se comprueba mientras se escribe: cada problema, y cada vector de prueba ejecutado, como se ejecutaría en el controlador. **Una definición no se puede guardar hasta que pasan sus vectores de prueba**, y guardar siempre crea una versión nueva (la versión del archivo debe ser mayor que la más nueva). Las que se incluyen son de solo lectura; copie una para cambiarla.

La consola está a la derecha del editor. Dele una dirección y conecta con el borrador, muestra cada byte enviado y recibido (texto y hex), cada estado que dieron las tramas y cada error, y envía texto (se añaden el terminador y la comprobación; también hay "exactamente como se escribe" y hex), una acción con sus parámetros, y espera una respuesta que coincida con una expresión que usted da. O conéctese a un dispositivo que ya ejecuta la definición, para observar y enviar a través de su propia sesión (un puerto serie, o un dispositivo que admite un solo cliente, no se puede abrir dos veces). La consola envía bytes a los equipos, así que es `protocols.console`, de administrador.

## Cómo compartir

Una definición viaja como un **paquete**: `GET /api/protocols/defs/{id}/bundle` crea el archivo, `POST /api/protocols/defs/import` instala uno. Un paquete lleva una firma de un firmante. Los firmantes en los que confía un nodo están en el archivo que nombra `HOTLOOP_PROTOCOL_SIGNERS` (un `name base64-ed25519-public-key` por línea). Un paquete cuya firma se verifica se instala como **signed** y se ejecuta con la confianza de los que se incluyen. Uno sin firma se instala como **community**: se ejecuta igualmente, pero en el entorno aislado con la mitad del presupuesto y sin credenciales (`opts` solo contiene `id`), y lleva la insignia hasta que un revisor lo firma. Una firma que está y es incorrecta se rechaza. Un usuario siempre puede mantener privada una definición: una definición guardada aquí es de la propia planta.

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
