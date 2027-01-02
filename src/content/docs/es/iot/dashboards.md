---
title: "HMI de alto rendimiento y HMI web"
description: "Software de HMI de alto rendimiento y HMI web en el navegador. HotLoop Glass funciona en panel, pared y teléfono. Gratis, sin claves de licencia."
sidebar:
  label: "Glass"
---

Una planta con una pantalla por estación acaba con cuarenta pantallas que nadie puede cambiar sin un ingeniero. HotLoop Glass las sustituye por páginas de tarjetas que alguien de la planta construye una vez. Indicadores, tendencias, listas de entidades, un botón que arranca la bomba, un plano con las temperaturas colocadas donde están las zonas. Construya todas las que necesite la planta. Dé cada una a los roles que la necesitan, o a la pantalla en la que vive. El antiguo Board es solo una más.

Glass está en HotLoop IoT, Edge y Gateway, y el Relay no tiene interfaz ni pantallas Glass. El modo panel de Glass se construye con esta página y nada más, así que el resto de la página se lee como se lee.

## HMI de alto rendimiento, hecho para ISA-101

Las pantallas recargadas frenan a los operadores. HotLoop Glass le da pantallas de operador de alto rendimiento y conformes con ISA-101 que se mantienen serenas cuando la línea está ocupada. [Hable con un ingeniero](https://hotloop.io/talk-to-an-engineer/).

## HMI ISA-101 que los operadores leen de un vistazo

El HMI ISA-101 es la forma de mantener limpia la imagen. HotLoop Glass sigue esa práctica para que su equipo vea el estado de la línea y no un muro de color. [Pruebe HotLoop gratis](/es/iot/install/).

## HMI web y software de HMI basado en web en el navegador

Deje de construir un cliente distinto para cada estación. HotLoop Glass es HMI web y software de HMI basado en web que se abre en un navegador. [Pruebe HotLoop gratis](/es/iot/install/).

## HMI móvil y HMI en el navegador, en el dispositivo que ya tiene

El HMI móvil y el HMI en el navegador son la misma pantalla en un teléfono, una tableta o un panel. HotLoop Glass es esa pantalla, y es software de HMI adaptable: un solo diseño que se pliega de un PC de panel a un teléfono. [Descargue HotLoop](/es/iot/install/) y abra Glass en su teléfono.

## Por qué una pantalla Glass nunca manda sobre la planta y nunca necesita una disposición para teléfono

**Una tarjeta no manda nada.** La primera pregunta de diseño de cualquier página de botones es si la página es una segunda forma de manejar la planta. No lo es. Una tarjeta nombra un tag, una entidad, un script o una receta, y el navegador hace con ello lo que hace toda otra pantalla. Un botón de escritura envía a `POST /api/write`. Los controles de una entidad llaman a `POST /api/services`. Un botón de script abre el aviso de ejecución de la pantalla Scripts, y una tarjeta de receta abre el cajón de aplicación de la pantalla Recetas. Cada una tiene su propio permiso y se encuentra con Safe writes, así que una pantalla Glass tampoco puede ser un rodeo. `dashboards.write` protege quién decide qué son los botones. Es decisión de un ingeniero, y es solo de administrador por la misma razón que escribir un script.

Así que una pantalla Glass guardada por un administrador no hace nada hasta que un operador pulsa algo. Lo que hace la pulsación es exactamente lo que hace pulsarlo en cualquier otra pantalla, hasta la fila de auditoría.

**Una disposición es un flujo, no coordenadas.** Las tarjetas van en orden de lectura. Cada una dice cuánto ocupa de doce columnas y cuánto de alto en filas, y no sabe nada de dónde cae. Usted obtiene doce columnas en un PC de panel, seis en un portátil con otra ventana al lado, dos en una tableta y una en un teléfono. Una disposición de posiciones en píxeles es correcta en exactamente una pantalla. El modo panel de Glass tiene que ser correcto en la pantalla que tenga la máquina.

Así que nadie construye nunca la versión para teléfono, porque no existe.

**Los guardados nombran la versión.** Que dos personas editen una pantalla Glass ocurre en el cambio de turno. Un guardado lleva la `version` con la que se abrió. Uno desactualizado se rechaza con un `409` que dice quién llegó primero. Sin eso, la segunda persona que pulsa Guardar borra la tarde de la primera, y ninguna de las dos lo ve.

## El modelo detrás de cada pantalla Glass

```json
{
  "id": "line-2",
  "name": "Line 2",
  "description": "The extruder, for the floor.",
  "kind": "cards",
  "roles": ["operator", "admin"],
  "homeFor": ["operator"],
  "screens": ["line-2-panel"],
  "position": 1,
  "version": 3,
  "cards": [
    {"id": "temp", "type": "gauge", "title": "Zone 1", "w": 3, "h": 3,
     "config": {"tag": "press-01/Zone1_Temp"}},
    {"id": "go", "type": "button", "w": 3, "h": 1,
     "config": {"tag": "line-02/Speed", "value": 250, "label": "Run at 250", "confirm": true}}
  ]
}
```

- **`id`** son letras minúsculas, dígitos, guiones y guiones bajos, y empieza por una letra. Está en la dirección y nunca cambia, y `wall` es el del tablero mural.
- **`kind`** es `cards`, o `wall` para el tablero mural.
- **`roles`** son los roles a los que se ofrece la pantalla Glass. Vacío significa todos los roles. Quien tiene `dashboards.write` ve todas las pantallas Glass diga lo que diga, porque necesita arreglar la que nadie más puede abrir. A un rol al que no se le ofrece una pantalla le sale un `404` por su nombre. Un visor no puede averiguar qué existe preguntando.
- **`homeFor`** son los roles para los que se abre cuando llegan sin ninguna dirección que pida nada. Un rol tiene como máximo uno, y la pantalla Glass tiene que ofrecerse a los roles para los que es el inicio.
- **`screens`** son las pantallas físicas a las que está destinada. Un nombre de pantalla pertenece a una pantalla Glass.
- **`position`** ordena el selector, y las pantallas nuevas van al final.
- **`cards`** van en orden de lectura, hasta 60 por pantalla Glass y 2 MB para todas ellas.
- **`version`** sube uno en cada guardado.

Una tarjeta tiene un `id`, único en su pantalla Glass y creado por la página. Tiene un `type`, un `title` opcional, `w` (1 a 12) y `h` (1 a 8). Su `config` depende del tipo. Si omite `w` y `h` se usa el valor por defecto del tipo. Un config se comprueba estrictamente. Una clave que el tipo no tiene es un error, y lo que se guarda lleva todos los valores por defecto rellenados. Una tarjeta que nombra un tag, una entidad, un script o una receta que no existe se rechaza al guardar la pantalla Glass. También se rechaza un botón sobre un tag que no está marcado como escribible, o uno cuyo número queda fuera del rango del tag. La puerta rechazaría cada pulsación, y quien lo construye debería enterarse de eso, no quien pulsa.

## Las tarjetas

| Tipo | Qué es | Config | Tamaño por defecto |
|---|---|---|---|
| `status` | Dispositivos activos, tags que informan, alarmas, historiador, tiempo en marcha: la franja del Board | ninguna | 12 x 1 |
| `gauge` | Un tag como el dial del Board, con su rango y sus límites de alarma marcados | `tag` | 3 x 3 |
| `value` | Un tag como un número grande, coloreado según su estado de alarma | `tag`, `decimals` | 3 x 2 |
| `trend` | Hasta seis tags de 15 minutos a una semana | `tags`, `minutes`, `labels` | 6 x 3 |
| `entities` | Las entidades que elija, como sus propios iconos con sus propios controles | `entities` (hasta 30) | 6 x 3 |
| `alarms` | La lista de alarmas, con Confirmar para quien pueda | `outstanding`, `limit`, `devices`, `equipment` | 6 x 3 |
| `button` | Escribe un valor en un tag, tras preguntar | `tag`, `value`, `label`, `confirm` | 3 x 1 |
| `script` | Ejecuta un script mediante el aviso de la pantalla Scripts | `script`, `label` | 3 x 1 |
| `recipe` | Elige una de hasta ocho recetas y abre su panel de aplicación | `recipes` | 4 x 2 |
| `markdown` | Texto: títulos, listas, negrita, cursiva, código, enlaces http(s) | `text` | 4 x 2 |
| `camera` | Una instantánea que se actualiza, o una transmisión JPEG de movimiento | `url`, `stream`, `refreshSec` | 6 x 4 |
| `map` | Un plano de planta con tags en vivo colocados sobre él | `image`, `markers` | 6 x 5 |
| `setpoint` | Un número introducido para un tag, con límites, una unidad y una confirmación, y lo que el dispositivo comunica de vuelta | `tag`, `label`, `min`, `max`, `step`, `unit`, `decimals`, `confirm` | 3 x 3 |
| `machine` | Una máquina como un mosaico: su estado, etapa, tiempo en ciclo, de dos a cuatro lecturas y una pequeña tendencia, y un toque que abre su pantalla | `running`, `fault`, `online`, `stage`, `clock`, `readings`, `trend`, `screen` | 3 x 3 |
| `bits` | Bits de alarma o de estado como una cuadrícula compacta de celdas con nombre | `bits`, `tone` | 4 x 2 |
| `symbols` | Una imagen de una máquina o de un proceso: símbolos colocados por píxel sobre un fondo, unidos por tuberías, dibujados a partir de sus tags | `image`, `width`, `height`, `symbols`, `pipes`, `view` | 8 x 5 |

Esto es lo que conviene saber de las tarjetas que no es obvio:

- **`button`** envía `value` con el tipo con el que se guardó. Un número es un número, `true` es un booleano y una cadena es texto. `1` y `1.0` son escrituras distintas en un PLC y la puerta decide por el tipo JSON, así que la tarjeta nunca convierte una en otra. `confirm` está activado salvo que se desactive, y entonces la tarjeta pregunta «esto manda sobre un equipo real» con el valor actual y un motivo que va a la auditoría (`Glass screen <id> / <card>` si se deja vacío). Desactivarlo es una decisión de ingeniería para un panel en el que mantener pulsado el botón es lo importante. El «Confirmar antes de escribir» de la pantalla Ajustes lo vuelve a activar.
- **`alarms`** lista las alarmas de toda la planta salvo que la dirija a otro sitio. `devices` es una lista de ids de dispositivos. `equipment` es una lista de ids de nodos de equipo de `GET /api/equipment`. Un nodo puede estar en cualquier nivel: un sitio, un área, una línea o una celda. Un nodo representa a todos los dispositivos colocados en él o debajo, así que la página de un área muestra las alarmas del área y de nadie más. Con las dos, una alarma se lista cuando está en cualquiera de las dos. Si las omite, o están vacías, la tarjeta es toda la planta, que es lo que hacía toda tarjeta guardada antes de estos campos. El límite cuenta lo que queda tras el filtro, y `outstanding` sigue descartando lo que ha vuelto a normal y está reconocido. Una tarjeta limitada a un lugar sin alarmas dice «aquí», para que nadie lo lea como una planta tranquila. Una tarjeta cuyo equipo se ha borrado desde entonces dice eso en lugar de mostrar una lista vacía. El equipo se guarda como el id del nodo, así que renombrar o mover un nodo nunca rompe la tarjeta. HotLoop rechaza la pantalla Glass al guardar cuando un dispositivo o un nodo no está. En el constructor usted teclea la ruta (`Plant 2 / Scrubbers / Kettle 3`) y conserva el id. Esta tarjeta lee el árbol, así que un rol necesita `equipment.read`, que tienen los operadores y los visores.

```json
{
  "id": "kettle-alarms", "type": "alarms", "title": "Scrubber alarms", "w": 6, "h": 3,
  "config": { "outstanding": true, "limit": 10, "equipment": [14], "devices": ["oven-1"] }
}
```

- **`trend`** dibuja la ventana que usted pidió, terminando ahora, y no solo el lapso que cubrieron las lecturas. `minutes: 480` es un eje de las últimas ocho horas, con una marca en cada hora en punto en la zona horaria de quien mira. Un tag que no se ha movido es una línea plana en su última lectura buena. Así se ve un molino parado o una válvula cerrada. El historiador guarda una lectura solo cuando un valor pasa de su banda muerta, así que una ventana puede contener una lectura, o ninguna. Nada en la línea es inventado. Lo que tenía el tag cuando empezó la ventana es su última lectura buena anterior (`GET /api/history` lo dice con `carry=true`). La línea es ese valor desde el inicio de la ventana hasta la primera lectura dentro de ella. Tras la última lectura, se mantiene hasta la última vez que se supo del tag y nunca más allá de ahora. No hay línea antes de la primera lectura que alguien tenga. Un tag cuya última lectura antes de la ventana era mala no tiene ningún valor arrastrado, porque no se sabe lo que tenía. Un tramo de lecturas malas es un hueco, igual que siempre. Una lectura sola es una línea hasta ahora, o un punto si no hay dónde dibujarla.

La leyenda nombra cada línea con el nombre propio del tag, el mismo que muestra la tarjeta de número, sin el dispositivo delante. Dos líneas con el mismo nombre de dispositivos distintos conservan sus ids completos, para que se puedan distinguir. `labels` es un objeto opcional de un tag de `tags` al texto que quiere en su lugar, de 1 a 80 caracteres. HotLoop rechaza una etiqueta para un tag que no se dibuja. La información emergente al pasar el puntero lleva siempre el id completo junto a la etiqueta.

```json
{
  "id": "mills", "type": "trend", "title": "Mill temperatures", "w": 6, "h": 3,
  "config": {
    "tags": ["plant-5-temperatures/Large Sand Mill Temperature", "plant-5-temperatures/Small Sand Mill Temperature"],
    "minutes": 480,
    "labels": { "plant-5-temperatures/Large Sand Mill Temperature": "Large mill" }
  }
}
```

- **`camera`** carga la dirección en el navegador y no en el servidor. Todo rol que abre la pantalla Glass puede leer el config de una tarjeta. Por eso HotLoop rechaza una dirección con un acceso o un token dentro al guardar la pantalla Glass. Use una dirección de la red de la planta que no necesite ninguno, o un proxy que añada el acceso. Una imagen fija se vuelve a obtener cada `refreshSec` segundos con un parámetro de consulta `_hl`, para que el navegador nunca muestre la primera para siempre.
- **`map`** es una imagen con marcadores. La imagen es una dirección http(s), o una subida a la tarjeta (png, jpeg, webp o gif, hasta 500 KB, guardada en la tarjeta). Los marcadores son tags, colocados en porcentaje del ancho y el alto de la imagen, así que se quedan donde se pusieron a cualquier tamaño. Es un plano y no un mapa de calles. Un mapa de teselas necesita un servidor de teselas en internet, y el PC de panel de una planta normalmente no puede llegar a uno.
- **`setpoint`** es para un número que alguien teclea, como una temperatura, una velocidad o un nivel. El campo conoce la unidad del tag (o la `unit` de la tarjeta) y sus límites. Los límites son `min` y `max` juntos, o el rango propio del tag cuando la tarjeta no da ninguno. Una tarjeta solo puede estrechar el rango del tag y nunca ampliarlo. Safe writes rechaza un valor fuera del rango del tag diga lo que diga una tarjeta. HotLoop rechaza una tarjeta que ofrezca más al guardar la pantalla Glass. Rechaza también una tarjeta sobre un tag que contiene texto o un interruptor, y un `button` cubre esos. Fuera de los límites, fuera del `step` o sin ser un número, la entrada lo dice bajo el campo y **Fijar** sigue desactivado. ****Fijar** pregunta primero, con el valor actual y un motivo para la auditoría. Omite la pregunta solo cuando la tarjeta se construyó con `confirm` desactivado y Ajustes no lo anula. Después pasa por `POST /api/write`, con el mismo interruptor maestro de escritura, indicador de escribible, permiso de rol y fila de auditoría que toda otra escritura. Luego la tarjeta espera a que la lectura del dispositivo muestre el valor. Vigila dos segundos más y dice qué tiene el dispositivo:
- «Leído de vuelta 70 C del dispositivo: es el valor enviado».
- «El dispositivo tomó 70 C y luego lo cambió a 60 C», cuando el PLC tomó la escritura y la devolvió a su propio límite.
- «El dispositivo informa de 60 C, no de 70 C», cuando la lectura nunca lo mostró.

La línea «en el dispositivo ahora» es siempre la lectura en vivo. También muestra a un programa de PLC que sobrescribe el valor más tarde. Mientras el dispositivo no tiene una lectura buena, porque un PLC está apagado o inalcanzable, el campo y Fijar están desactivados. La tarjeta dice que el dispositivo no responde. Una escritura solo se rechazaría.

- **`symbols`** es una imagen de una máquina. `width` y `height` son el tamaño propio de la página en píxeles (800 por 450 si se omite). `image` es un fondo opcional, una dirección http(s) o una imagen subida a la tarjeta, igual que en `map`. `symbols` es una lista de cosas colocadas por píxel desde la esquina superior izquierda: `{"id": "p1", "type": "pump", "x": 120, "y": 300, "tag": "plc/bPumpRun"}`. La página se dibuja como una sola imagen escalada, así que cada símbolo conserva su sitio a cualquier tamaño de tarjeta y en un teléfono. Los tipos son:
- `pump`, `motor` y `fan`, que giran mientras el tag está activo.
- `valve`, abierta o cerrada.
- `tank`, llenado entre `min` y `max`, o el rango del tag, o de 0 a 100.
- `heater` y `lamp`, encendidos mientras está activo.
- `pipe`, donde lo que hay dentro se mueve mientras su tag opcional está activo.
- `readout`, el número, con `unit` y `decimals`.
- `label`, texto fijo.

`invert` lee un tag al revés. El `tone` de una lámpara (`ok`, `warn`, `bad` o `info`) es el color con el que se enciende. Una lámpara de marcha es verde y una de fallo es roja, y el tag solo dice cuándo está encendida.

Cualquier símbolo puede llevar dos reglas que leen un tag. `show` hace que aparezca solo mientras se cumple la regla (`"show": {"tag": "plc/bDoorOpen", "op": "off"}`). Mientras no se cumple, el símbolo no se dibuja. El constructor lo muestra atenuado para que se pueda seguir eligiendo. `colors` son hasta cuatro reglas, cada una con un `tone` (`ok`, `warn`, `bad` o `info`). La primera que se cumple pinta el símbolo con ese tono, diga lo que diga su propio tag. Cuando no se cumple ninguna, se dibuja como estaba. Una regla es `tag`, un `op` y, para las comparaciones que lo necesitan, un `value`. Los operadores son `on` (el tag no es 0, el valor por defecto), `off`, `eq`, `ne`, `gt`, `ge`, `lt` y `le`. Una regla cuyo tag no tiene una lectura buena no cumple nada y no oculta nada, así que una conexión perdida nunca hace desaparecer un símbolo. Una regla también puede combinar reglas. `{"all": [...]}` se cumple mientras se cumplen todas, y `{"any": [...]}` se cumple mientras se cumple una, como el AND y el OR de un PLC. Se anidan hasta tres niveles y ocho partes, y no tienen tag propio. Un tag perdido hace que un `all` no se cumpla, y un `any` se cumple con las demás. Una lámpara puede llevar una regla `lit` en lugar de su tag. Úsela para una lámpara encendida por una comparación o una combinación (`"lit": {"tag": "plc/Mode", "op": "eq", "value": 3}`), y entonces no necesita tag. Los tags de las reglas son tags que la pantalla nombra, así que un archivo de pantalla los lista y los mueve con el resto.

Un símbolo dice su estado con palabras además de con color, con un subtítulo y un título. Se dibuja en rojo o cálido cuando su tag está en alarma o ha vuelto de una. Se atenúa con «sin lectura» cuando el tag no tiene una lectura buena. El movimiento se detiene cuando la persona ha pedido a su sistema menos movimiento. HotLoop dibuja los símbolos para HotLoop, y no se toma prestado ninguno. Un símbolo con un tag abre ese tag al hacer clic, como una chincheta en un plano. No manda nada, así que ponga a su lado una tarjeta `setpoint` o `button` para eso. En el constructor mueve un símbolo con el puntero o las teclas de flecha (Mayús mueve diez píxeles), o da sus píxeles con un número.

**Símbolos de proceso y tuberías.** Una tarjeta de símbolos es también un P&ID. Además de los tipos de arriba coloca `controlvalve`, `checkvalve`, `compressor`, `heatexchanger`, `filter`, `vessel`, `flowmeter`, `instrument`, `junction`, `source` y `sink`. Un `instrument` es una burbuja ISA: su `label` son las letras, y muestra el número de su tag. Un símbolo tiene `rot` (`90`, `180` o `270`) para girarlo de cuarto en cuarto alrededor de su centro. El texto no gira. La mayoría de los símbolos tienen puntos de conexión. Una bomba tiene `in` y `out`. Un depósito tiene `top`, `bottom`, `left-1` a `left-3` y `right-1` a `right-3`. Una válvula tiene `w` y `e`. Una tubería une dos de ellos:

  ```json
  "pipes": [
    { "id": "tank-out", "from": { "symbol": "tank-1", "port": "bottom" },
      "to": { "symbol": "p1", "port": "in" }, "medium": "water", "tag": "plc/Flow" }
  ]
  ```

  Solo se guarda lo que se une. La página calcula la ruta donde dibuja la tubería. Usa ángulos rectos, deja holgura alrededor de cada símbolo y toma el menor número de esquinas posible. Una tubería sale de un símbolo en la dirección a la que mira su punto de conexión. Mueva un símbolo y sus tuberías se reencaminan mientras se mueve, en el constructor y en un archivo guardado. Una T es un símbolo `junction` con tres tuberías (sus puntos `n`, `e`, `s` y `w` están todos en su centro). En el constructor, soltar una tubería sobre otra parte esa tubería con una unión por usted.

`medium` es uno de `process` (el valor por defecto), `water`, `wastewater`, `fuel`, `oil`, `air`, `steam`, `gas`, `chemical`, `coolant`, `hydraulic`, `vacuum`, `nitrogen`, `power` o `signal`. Cada uno tiene su color. La señal y la energía tienen además su propio patrón de línea, así que el color nunca distingue por sí solo dos tuberías. `tag` (con `invert`) dice cuándo se mueve el medio por la tubería, de `from` a `to`. `flow` lo dice con una regla, las mismas reglas que usan `show` y `colors` de un símbolo. Una tubería sin ninguno de los dos se dibuja llena y quieta. `label` son hasta 24 caracteres a lo largo de la tubería. Una tubería contiene un tag o una regla, no ambos, y una página contiene hasta 120 símbolos y 240 tuberías.

**La barra de herramientas.** Toda tarjeta de símbolos tiene una barra de herramientas arriba a la derecha, cuando se ve y cuando se construye. Tiene acercar, alejar, ajustar la página, el minimapa y la vista de alto rendimiento. El zoom es también Ctrl y la rueda, o `+`, `-` y `0` en la página. Una rueda sola sigue desplazando la pantalla Glass. Arrastre la página para desplazarla. Una vez acercado, el minimapa muestra toda la página con un marco donde está usted. Pulse o arrastre en él para ir allí.

La vista de alto rendimiento es la página gris ISA-101. Dibuja equipos grises y tuberías grises. Lo que funciona o está abierto recibe un relleno más oscuro en lugar de verde. El medio de la tubería aparece como un código corto a su lado (W para agua, S para vapor, SIG para señal). El color aparece solo en lo que está en alarma o pintado por una regla. `view` definido como `hp` hace que una página se abra en ella. La barra de herramientas cambia en ambos sentidos para quien mira, y eso no guarda nada. El flujo se anima solo cuando la persona no ha pedido a su sistema menos movimiento.

- **`machine`** es una máquina en una tarjeta, así que cuarenta máquinas son cuarenta fichas y no cuatrocientas tarjetas. El título de la tarjeta es el nombre de la máquina. Su estado es el primero que encaja, en este orden. Es **fault** cuando se cumple la regla `fault`, y **offline** cuando una regla `online` dada no se cumple. Es **running** cuando se cumple la regla `running` o, sin regla `running`, cuando la etapa es mayor que cero. Si no, es **idle**. Una máquina de la que nadie ha oído nada todavía está idle, lo que se dibuja con calma y no como un error. Un tag sin lectura buena nunca hace que una máquina esté fault ni offline. Las reglas son las reglas de símbolo: `tag`, `op`, `value`, y `all` o `any` de ellas. Así que la misma regla que enciende una lámpara dice que una máquina está funcionando.

`stage` es un tag, y `names` asigna el número de etapa, como texto, a su nombre. Un ejemplo es `{"tag": "dryer-5/stage", "names": {"1": "Freeze"}}`. Un número sin nombre se lee «Etapa 3» en el idioma de la persona, y cero se lee como sin etapa. `clock` es el tiempo en ciclo, a partir de un tag `hours`, `minutes` y `seconds` (cualquiera de ellos), y se muestra como `3:25` mientras hay un ciclo en marcha. Los registros de una máquina inactiva guardan su último ciclo, así que no muestra ninguno.

`readings` son hasta seis números. Cada uno tiene un `tag`, una `label` (nunca el nombre sin procesar del tag) y una `unit` y `decimals` opcionales. La unidad propia del tag se aplica en caso contrario. `invalid` lista los valores que un dispositivo envía para «sin sensor», como el 2519 que envía en algunos PLC un termopar que lee abierto. `min` y `max` dan el rango creíble, así que una lectura fuera de cualquiera de los dos se muestra como un guion. También la que no tiene una lectura buena, y un valor centinela nunca se lee como una temperatura.

`trend` es una pequeña línea de un tag bajo las lecturas. Toma `tag` y `minutes` (5 a 10080, 60 si se omite). `screen` es el id de la pantalla Glass que abre un toque. HotLoop no lo busca al guardar la pantalla, porque las pantallas se guardan en cualquier orden. Una pantalla que falta, o que no se ofrece a esta persona, deja la ficha sin el enlace. En un monitor mural (más abajo) una ficha no es un enlace.

Una ficha no manda nada, así que no nombra ningún tag de escritura. Su tipografía se dimensiona a partir del propio ancho de la ficha y, en un monitor mural, también de su alto. Así una ficha se lee igual en un teléfono y en un televisor. Aquí tiene una tarjeta de máquina completa:

```json
{
  "id": "d5", "type": "machine", "title": "Dryer 5", "w": 3, "h": 3,
  "config": {
    "running": { "tag": "dryer-5/cycle_running" },
    "fault": { "tag": "dryer-5/fault" },
    "stage": { "tag": "dryer-5/stage", "names": { "1": "Freeze", "2": "Dry" } },
    "clock": { "hours": "dryer-5/cycle_02", "minutes": "dryer-5/cycle_01" },
    "readings": [
      { "tag": "dryer-5/ice_bank_01", "label": "Ice bank 1", "unit": "°F", "decimals": 0, "invalid": [2519] },
      { "tag": "dryer-5/chamber_vac", "label": "Vacuum", "decimals": 2 }
    ],
    "screen": "dryer-5"
  }
}
```

- **`bits`** es una palabra de alarma o de estado como bits con nombre, hasta 64. Cada entrada tiene un `tag` y una `label`. La etiqueta es su nombre completo, que es la información emergente de la celda y lo que dice un lector de pantalla. Una `short` opcional de hasta seis caracteres es lo que muestra la celda, o su número si se omite. Una celda está encendida mientras su tag está activo, con el `tone` de la tarjeta: `bad` (el valor por defecto), `warn`, `ok` o `info`. La celda dice «on» u «off» con palabras además de con color. `invert` lee un bit al revés. Un bit sin lectura buena está atenuado con borde discontinuo, y no está ni encendido ni es un error. Bajo la cuadrícula, la tarjeta dice cuántos están activos y nombra los tres primeros.
- **Un número nunca se recorta.** La tarjeta `value` dimensiona su número al ancho de la tarjeta. Así `-1234.56` y `12345` se leen enteros en una tarjeta estrecha, y la unidad cuenta para el ancho.
- **`markdown`** se construye en nodos DOM y nunca en HTML, así que nada de lo que se teclee en él puede convertirse en marcado ni en un script. Un enlace es `[text](https://...)` o `[text](screen:dryer-5)`. El segundo abre otra pantalla Glass dentro de HotLoop, y el id tras `screen:` es un id de pantalla. Es un enlace solo donde se le ofrece esa pantalla a esta persona, y no en un monitor mural. En cualquier otro sitio se lee como sus palabras.
- **`gauge`, `value`, `map`, `setpoint`** muestran «ya no está en este gateway» si se borra su tag después de guardar la pantalla Glass. Nunca ve un dial que no se mueve.

## La tarjeta de panel

Una tarjeta `panel` es una pantalla de operador completa dibujada como la dispuso un ingeniero. Los elementos se colocan en un cuadro (texto, botones, interruptores, entradas, barras, imágenes, otros cuadros), cada uno con los colores, el texto y la visibilidad que siguen a la planta. Las pulsaciones, las liberaciones y las entradas hacen cosas. Es en lo que se convierte un proyecto Perspective al llegar ([Importación de Perspective](/es/iot/perspective-import/)), y sigue siendo una tarjeta. Un archivo de pantalla la lleva, los roles que pueden abrir la pantalla Glass la ven, y una tarjeta no manda nada por sí misma. Cada escritura que hace un botón es un `POST /api/write` como la persona que pulsó, y se encuentra con la misma puerta.

La configuración conserva el texto que escribió la gente, así que un archivo de pantalla se lee como la pantalla de la que viene:

* `width`, `height`: el cuadro en el que se colocan los elementos, escalado a la pantalla.
* `root`: un cuadro. Un cuadro coloca a sus hijos por fracción (`mode` percent, `pos` x, y, w, h de 0 a 1) o por píxel (`fixed`). Los tipos de elemento son `box`, `text`, `button`, `toggle`, `input`, `number`, `image`, `bar`, `alarms`, `alarmlog`, `view`, `spark`, `flow` y `alarmbanner`.
* `props`: lo que muestra el elemento (`text`, `enabled` y `style`, entre otros). Un estilo es una lista permitida de propiedades CSS sin ninguna dirección dentro.
* `bind`: una propiedad y la expresión que la gobierna, por ejemplo `"style.backgroundColor": "if(tag(\"[edge]M1/Sts_Run\"), \"#D7E5DC\", \"#E1E5E7\")"`. El lenguaje de expresiones tiene `tag`, `if`, `isGood`, `getBit`, `numberFormat`, `toStr`, `replace`, `now`, `dateExtract`, `dateFormat`, `upper`, `isAuthorized` y alguno más. Tiene los operadores `+ - * / % = != < <= > >= && || !`. Lee `{view.params.x}`, `{view.custom.x}`, `{page.props.path}` y `{session.props.auth.user.userName}`. Un tag sin lectura buena es un valor malo, y `isGood` lo distingue.
* `on`: un evento (`action`, `press`, `release`, `cancel`, `leave`, `startup`, `shutdown`) y el manejador. El manejador es un pequeño Python con asignación, `if`, `for`, `def`, llamadas, listas, diccionarios, segmentos y los operadores aritméticos y de bits. Lee y escribe tags, abre y cierra ventanas emergentes, navega, comprueba los niveles de seguridad de la persona y consulta alarmas. Un manejador que llama a cualquier otra cosa no se puede guardar.
* `params`, `custom`: los parámetros del panel y sus propios valores, cada uno con una expresión que lo mantiene al día. Un faceplate toma sus parámetros de lo que lo abrió.
* `path`, `route`, `hidden`, `popup`, `docks`: la dirección en la que el panel es una página, si el selector lo lista, cómo se abre una ventana emergente, cómo las abren las demás y los paneles dibujados a lo largo de su borde superior e inferior.
* `spark`: una pequeña tendencia de un tag del historial, que termina en la lectura que tiene ahora la página. Toma `props.tag` o un enlace en `tag`, más `minutes`, `step`, `min`, `max`, `threshold`, `color`, `unit` y `format`.
* `flow`: una pista que se mueve mientras su enlace `active` es verdadero (`direction` 1 o -1, `thickness`, `color`). Está quieta cuando el enlace es falso, y quieta para quien pide a su dispositivo menos movimiento.
* `alarmbanner`: la peor alarma vigente, con su prioridad por número y forma además de por color, el recuento de cada prioridad y Reconocer para quien tiene `alarms.ack`. `readOnly: true` deja fuera el botón, para un tablero mural.
* `themes`: las propiedades personalizadas de CSS que leen los estilos de un panel como `var(--name)`, un conjunto para `light` y otro para `dark`, aplicados cuando la persona cambia de tema. Un panel con un solo conjunto lo dibuja en ambos.
* `phone`: la `path` del panel que una pantalla de menos de 700 píxeles de ancho dibuja en su lugar, dispuesto para un teléfono a su tamaño natural.
* `tags`: qué dispositivo es cada proveedor de tags. `[edge]A/B` es el tag `A/B` del dispositivo que nombra `tags.edge`, así que mover un panel a otro PLC es una sola entrada (`remap.devices`).

Al guardar se analiza todo y se nombra cada problema por elemento. Una pantalla de panel puede pesar 4 MiB con sus imágenes dentro.

## El tablero mural conserva cada indicador que ya fijó

El tablero mural es la pantalla Glass `wall`, de tipo `wall`. Siempre está y no se puede borrar, y no tiene tarjetas. Sus indicadores son los tags fijados en la pantalla Board, guardados en el propio ajuste del tablero donde siempre estuvieron. `GET` y `PUT /api/board`, la dirección `#board`, el selector de fijado y el arrastre para ordenar quedan intactos.

Ser una pantalla Glass le da el selector y las asignaciones. Es la primera píldora de cada pantalla Glass, y el Board también tiene la barra. Se puede ofrecer a algunos roles, ser el inicio de un rol y ser la de una pantalla física. Un televisor en la pared abre `/?screen=wall-tv` y obtiene el Board sin la cabecera ni las pestañas.

## Roles y pantallas

**Por rol.** `roles` decide a quién se ofrece una pantalla Glass, y `homeFor` decide dónde aterriza un rol. Un operador cuyo inicio es `line-2` abre HotLoop en la Línea 2. Con un fragmento de URL en la dirección (`#alarms`), la página se abre donde dice la dirección.

**Por pantalla.** Una pantalla es un monitor físico. Abra HotLoop en `/?screen=<name>` y muestra la pantalla Glass cuyo `screens` tiene ese nombre. No tiene cabecera ni pestañas y tiene objetivos táctiles más grandes. Nadie que pasa junto a un PC de panel necesita una salida de la página. Un nombre que ninguna pantalla Glass tiene lo dice y nunca muestra otra cosa.

**Una pantalla de pared se ajusta a su pantalla.** En una pantalla abierta de este modo las tarjetas comparten toda la altura de la pantalla, así que un tablero hecho para un televisor de 1920 x 1080 es el mismo tablero en uno de 3840 x 2160, sin desplazamiento: las filas son porciones iguales de la pantalla, la `h` de una tarjeta dice cuántas porciones ocupa, y la tipografía de un mosaico de máquina, de una cuadrícula de bits y de una tarjeta de número se dimensiona a partir de la tarjeta, así que una tarjeta se lee igual de bien al fondo de la sala que la de al lado. Ponga primero la tarjeta de alarmas y queda arriba. Añada `&theme=dark` a la dirección (`/?screen=wall-tv&theme=dark`) para una pantalla oscura de alto contraste; la pantalla lo recuerda, así que la dirección lo necesita una vez, y `&theme=light` lo deshace. Nada en una pantalla de pared es un enlace ni un botón, así que un mosaico en ella no abre otra pantalla.

**Un panel inicia la sesión de las personas, no la suya.** Con nadie identificado, muestra un único campo «PIN o credencial». Un operador teclea su PIN o pasa su credencial, y el panel abre la pantalla Glass. Un lector de tipo keyboard-wedge teclea la credencial en el campo. Su nombre y un botón **Cerrar sesión** están en la esquina, porque la cabecera que los mostraría ya no está. Cada escritura que hace un botón de esa pantalla Glass pasa por Safe writes como esa persona. La auditoría y el registro de actividad los nombran: «olga escribió 250 en line-02/Speed», no «panel-3». Tras quince minutos sin que nadie toque la pantalla (un ajuste), el panel cierra su sesión y vuelve al campo. Una escritura enviada después se rechaza. Un administrador da a cada persona un código en **Ajustes, Usuarios**. Qué es una credencial, cómo se guarda el código y lo que no hace están en [Autenticación y usuarios](/es/iot/authentication/#paneles-de-quiosco-pin-o-credencial-y-cierre-de-sesión-por-inactividad).

En su propio ordenador nada de esto se aplica. Inicia sesión con su contraseña, la escritura de un botón pasa directamente por la puerta y le registra a usted, y no hay cierre de sesión por inactividad. Un panel con sesión iniciada con una cuenta de operador fija, como había que manejar un panel antes de los PIN, sigue funcionando y sigue escribiendo como esa cuenta. No dé ese acceso a un panel compartido.

Eso es el modo panel de Glass. Es una pantalla Glass con `screens` definido, en una máquina que abre esa dirección, con las personas que la usan iniciando sesión con PIN o credencial.

**Un panel escribe sin teclado.** El navegador de un PC de panel es Firefox en modo quiosco en Linux, y no dibuja teclado propio. Una pantalla táctil sin nada conectado no puede recibir un PIN ni una consigna. Por eso, cuando toca un campo, HotLoop dibuja un teclado a lo largo del borde inferior de la pantalla:

- un **teclado de PIN** en el inicio de sesión, que aparece en cuanto el panel pide un PIN (un código incorrecto lo vuelve a sacar). El PIN se muestra como puntos, y cada dígito, incluido un cero inicial, se conserva tal como se tecleó
- un **teclado numérico** para una consigna, un cuadro de número y cualquier campo que admita un número, con una tecla de signo donde se permite un número negativo y un punto decimal donde se permite una fracción. Mantiene el número dentro del mín. y el máx. del campo. Un dígito que lo llevaría por encima del máximo se rechaza y el teclado dice cuál es el límite. Intro sobre un número fuera del rango se queda abierto y lo dice. La primera tecla tras abrirse el teclado sobre un número sustituye ese número, así que una consigna es tocar, teclear, Intro
- un **teclado** para texto, con las letras del idioma de la página. El alemán, el francés, el español, el italiano, el noruego, el vietnamita, el búlgaro y el griego tienen el suyo. Añade una página de números y símbolos para nombres de tags y direcciones, Mayús y Retroceso mantenido

El teclado nunca tapa el campo en el que se escribe. Un diálogo o el inicio de sesión se encoge en el espacio de encima. Una página desplaza el campo hasta dejarlo libre. Un panel, que no se desplaza, se levanta lo justo. Intro hace lo que hace Intro en un teclado (un diálogo pulsa su botón principal, un formulario envía), y luego cierra el teclado. También lo hacen Escape, la tecla de ocultar y un toque fuera, y un toque en el campo lo vuelve a traer. Un teclado físico funciona como siempre con el teclado en pantalla abierto, y este sigue lo que se teclea.

El teclado aparece en todo panel y en cualquier pantalla táctil sin ratón. En un teléfono o una tableta es para números y PIN, porque el teclado propio del teléfono es mejor para texto. En un ordenador con ratón no aparece. Está activado salvo que lo desactive, **por pantalla**. **Ajustes, Teclado en pantalla** elige Automático, Siempre (un ratón también lo hace aparecer) o Desactivado para la pantalla que tiene delante. La dirección de un panel puede decirlo sin rodeos, que es como se distingue cada panel del siguiente: `/?screen=press&keys=off`, o `keys=always`. La dirección gana a la elección guardada. Un campo que nunca debe tener el teclado lleva `data-osk="off"`, y `data-osk="pin"` o `data-osk="number"` elige el teclado para un campo que dibuja la página.

El teclado tiene letras para los alfabetos latino, cirílico y griego. En un panel en árabe, hindi, japonés, coreano o chino las teclas siguen siendo las latinas. Una persona que escribe en esa escritura usa un teclado físico. Los números y los PIN son iguales en todos los idiomas.

## Construya una pantalla Glass en el navegador, sin ningún archivo que editar

Quien tiene `dashboards.write` (los administradores) ve **Editar** en una pantalla Glass y **Nueva pantalla Glass** en la barra. Mientras se edita:

- las tarjetas son inertes, así que agarrar un botón para moverlo no puede pulsarlo
- arrastre una tarjeta sobre otra para ponerla allí, o use las flechas de su barra de herramientas, que un teléfono necesita porque una pantalla táctil no inicia un arrastre
- arrastre la esquina para cambiar el tamaño, y el ancho se ajusta a una columna de doce y el alto a una fila
- el engranaje edita la tarjeta, el botón de copiar la duplica y la cruz la borra
- **Ajustes** son el nombre, a quién se ofrece, para quién se abre primero, sus pantallas físicas y su lugar en el selector

No se guarda nada hasta **Guardar**, y **Descartar** tira los cambios. Un `409` al guardar significa que alguien guardó primero, y la página ofrece cargar lo suyo.

**Exportar** (junto a Editar) guarda como archivo la pantalla Glass que tiene delante. **Importar** (en la barra junto a Nueva pantalla Glass, para quien tiene `dashboards.write`) carga una en esta instalación. Una pantalla son datos del cliente, así que se mueve entre instalaciones sin que nadie la reconstruya. Consulte [Archivos de pantalla](/es/iot/screen-file/).

## Disposición: doce columnas que se pliegan hasta una

| Ancho | Columnas | Una tarjeta de `w` ocupa |
|---|---|---|
| Más de 1100 px | 12 | `w` |
| De 700 a 1100 px | 6 | la mitad de `w`, redondeada hacia arriba |
| De 480 a 700 px | 2 | una, o las dos cuando `w` es mayor que 4 |
| Menos de 480 px | 1 | todo |

Las filas son de 76 px con un hueco de 16 px en las disposiciones anchas. En un teléfono una tarjeta es tan alta como su contenido, con un mínimo que viene de sus filas, para que nada se corte. El selector se desplaza hacia los lados dentro de sí mismo, y la página nunca.

## En un teléfono

La interfaz web se instala en un teléfono y se abre sin conexión. Es la misma página con un manifiesto, iconos y un service worker, servidos por el propio HotLoop. No hay nada que construir y nada que instalar en el servidor.

**Cómo instalarla.** En Android, el menú de Chrome tiene **Instalar app**. En un iPhone, la hoja de Compartir de Safari tiene **Añadir a pantalla de inicio**. Se abre a pantalla completa con el nombre de la planta, y en Android una pulsación larga sobre su icono ofrece Alarmas y Glass. Un navegador instala una página y ejecuta un service worker solo por **https**, o en `localhost`. En la dirección `http://` sin cifrar de una planta, HotLoop se abre en una pestaña exactamente como siempre. No se puede instalar allí, y no funciona sin conexión. Ponga un certificado delante para los teléfonos, en el ingress o en el proxy inverso que ya tenga. Cuando un navegador no la instala, el navegador le dice por qué en las herramientas de desarrollo de Chrome, en Application, Manifest.

**Lo que conserva.** La propia página, y la última respuesta de las lecturas que mira una persona: la lista de alarmas, las pantallas Glass, las lecturas y los estados de las entidades, los dispositivos y los tags, el estado, el árbol de planta y el tablero. Mientras la página está abierta y conectada, los pide una vez por minuto para que haya algo a lo que abrir. Se detiene mientras el teléfono está en un bolsillo. Ábrala sin conexión y la página carga. La lista de alarmas y las pantallas Glass muestran lo que el teléfono vio por última vez. Una barra en la parte inferior lo dice, con la hora:

```
Offline. This is what this phone last saw as of 10/22/2026, 05:42:23. Nothing you
do here is sent until the connection is back.
```

Cuando vuelve la conexión, en pocos segundos, la barra desaparece, la pantalla se actualiza con respuestas en vivo y la transmisión en vivo se reconecta.

**Sin conexión y sin haber iniciado sesión.** Un teléfono que tiene la app pero no ha iniciado sesión no tiene nada que mostrar sin conexión. Nunca inició sesión, o la cerró, lo que vacía lo que guardaba. Así que muestra la pantalla de inicio de sesión y dice por qué: HotLoop no responde desde aquí, y sigue intentándolo. En cuanto HotLoop responde, la página se recarga sola en el inicio de sesión real. Nunca muestra una app sin nada dentro.

**Lo que nunca hace.** Una página sin conexión no envía nada que cambie algo. HotLoop rechaza una escritura antes de que salga de la página, sea un valor para un tag, un script, una receta o un reconocimiento. Dice por qué:

```
You are offline, so nothing was sent. Everything here is as of 10/22/2026, 05:42:23.
Try again when the connection is back.
```

El service worker no responde, no conserva ni pone en cola una escritura, y no tiene sincronización en segundo plano. Solo una persona que mira una respuesta en vivo envía alguna vez un comando a un equipo. Un botón pulsado sin conexión no está esperando en algún sitio para salir más tarde. Reconocer desde una notificación es otra cosa y necesita la red del mismo modo, porque la app de ntfy pulsa su propio botón.

**Lo que no conserva.** El flujo en vivo, las tendencias y el historial, el registro de actividad, los ajustes, los usuarios, la política de escalado y todo lo relativo a notificaciones. Algunas cosas son demasiado grandes y distintas cada vez para que valga la pena conservarlas. Otras contienen cosas, como los temas y las cuentas de ntfy de las personas, que no pertenecen a la caché de un teléfono. Esas pantallas necesitan que HotLoop responda.

**En el teléfono.** Lo que conserva vive en el almacenamiento de caché del navegador de ese teléfono, como máximo 200 respuestas, descartando primero las más antiguas. **Cerrar sesión lo vacía**, y también una sesión que ha caducado o se ha revocado (el primer `401` lo vacía). Solo se conserva una sesión iniciada, así que un teléfono sin conexión nunca se abre a los datos de otra persona. Una versión nueva de HotLoop recibe una caché de página propia, y la antigua se borra. La página se obtiene en vivo siempre que hay conexión, así que una versión nueva o una planta renombrada se ve en la siguiente apertura.

**Dónde se prueba.** Se pregunta al propio Chrome si el manifiesto se analiza y si la página es instalable. Las comprobaciones son que no haya errores de manifiesto, que no haya errores de instalabilidad y que los iconos sean PNG reales del tamaño que dice el manifiesto. Después la misma prueba quita el servidor, tanto para la página como para el worker, y recarga. La página se abre, y la lista de alarmas y una pantalla Glass muestran lo que se conservó. Una escritura en un tag y un Reconocer se rechazan. Cuando vuelve la conexión, la alarma sigue sin reconocer y la auditoría de escrituras está vacía. Cerrar sesión vacía lo conservado. Una segunda prueba somete el código fuente del worker a la regla de arriba. Ejecutado en hardware real (2026-11-17), incluida la instalación en un teléfono real, Safari en un iPhone y la caída del Wi-Fi de una planta real.

## Permisos: todos leen, los administradores construyen, los derechos de quien pulsa deciden una escritura

| Permiso | Visor | Operador | Administrador |
|---|---|---|---|
| `dashboards.read` | sí | sí | sí |
| `dashboards.write` | no | no | sí |

Leer es de todos los roles, filtrado por `roles`, y escribir es del administrador. Lo que puede hacer una tarjeta al pulsarla son los propios permisos de quien pulsa. Un visor ve desactivado un botón de escritura, y el servidor lo rechazaría si pasara de eso.

## La API para leer, guardar y borrar pantallas Glass

| Método | Ruta | Permiso |
|---|---|---|
| `GET` | `/api/dashboards` | `dashboards.read` |
| `POST` | `/api/dashboards` | `dashboards.write` |
| `GET` | `/api/dashboards/{id}` | `dashboards.read` |
| `PUT` | `/api/dashboards/{id}` | `dashboards.write` |
| `DELETE` | `/api/dashboards/{id}` | `dashboards.write` |
| `GET` | `/api/dashboards/{id}/export` | `dashboards.read` |
| `POST` | `/api/dashboards/import` | `dashboards.write` |

La referencia con cuerpos y errores está en [la API HTTP](/es/iot/api/#glass). Cada creación, guardado y borrado queda registrado como un evento `config` en el sujeto `dashboard:<id>`. El registro de actividad dice quién cambió lo que muestra un panel.

La tabla es `dashboards`, añadida en la migración 0023 para PostgreSQL, TimescaleDB y SQLite. Solo añade ([Las migraciones solo añaden](/es/iot/migrations/)). La aplicación crea la fila del tablero mural cuando se le pide por primera vez, y la migración no. Así que una base de datos restaurada desde una copia anterior a las pantallas Glass la vuelve a tener.

## Lo que Glass deja a otras herramientas

- **Disposiciones exactas al píxel.** A propósito, como arriba. Si el HMI de una máquina necesita un control en un punto fijo, eso es una pantalla construida para esa máquina.
- **Visibilidad por tarjeta.** Una pantalla Glass se ofrece a roles, y una tarjeta no. Dos públicos con tarjetas distintas son dos pantallas Glass.
- **Un mapa de teselas.** Consulte la tarjeta `map`.
- **Pantallas Glass en el Relay.** No tiene interfaz.
