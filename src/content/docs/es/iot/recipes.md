---
title: "Recetas de consignas"
description: "Las consignas de un grado de producto aplicadas de una vez: comprobadas enteras, rechazadas enteras, escritas en orden y releídas desde el dispositivo."
---

Toda planta tiene en algún sitio una hoja plastificada con los números del grado A: temperaturas de zona, velocidad de línea y separación de la boquilla. Un operador los teclea uno a uno. Toda planta tiene la historia de la noche en que uno entró mal. Lo mismo vale para el cambio a la botella de 500 ml y la reducción nocturna de consigna.

Una receta guarda esos números en HotLoop y los envía juntos. Primero se comprueban enteros y se envían en orden. Después cada uno se lee de vuelta desde el dispositivo, y todos quedan registrados. Toda receta es también una entidad, `scene.<id>`. Está pensada para equipos que pueden hacer daño a alguien. Por eso la mayor parte de esta página trata de lo que pasa cuando algo sale mal.

## Una receta es un conjunto de valores, en orden, con una comprobación en cada uno

```json
{
  "id": "grade_a",
  "name": "Grade A",
  "description": "The 2pm run. Die at 210, line at whatever the order says.",
  "equipment_id": 7,
  "apply_permission": "recipes.apply",
  "params": [
    {"name": "speed", "label": "Line speed", "type": "number", "min": 0, "max": 400, "step": 10, "unit": "rpm", "required": true}
  ],
  "precondition": "states['input_boolean.line_ready'] == 'on'",
  "targets": [
    {"entity_id": "loop.line_02_die_tic", "service": "set_mode", "data": {"mode": "auto"}},
    {"entity_id": "loop.line_02_die_tic", "service": "set_setpoint", "data": {"value": 210}},
    {"entity_id": "number.line_02_speed", "service": "set_value", "data_expressions": {"value": "vars.speed"}},
    {"entity_id": "switch.line_02_heater", "service": "turn_on"},
    {"entity_id": "input_select.product", "service": "select_option", "data": {"option": "Grade A"}}
  ],
  "verify_sec": 10
}
```

* **`id`** son letras minúsculas, dígitos y guiones bajos, y empieza por una letra. Es el id de objeto de su entidad, `scene.grade_a`, y nunca cambia.
* **`equipment_id`** es el nodo del árbol de planta al que pertenece la receta, para encontrarla. La pantalla Recetas agrupa por él. Omítalo en una receta de toda la planta.
* **`params`** es lo que admite una aplicación. Son los mismos campos con tipo que tiene un script. Los tipos son `number` con `min`, `max`, `step` y `unit`, y luego `text`, `boolean`, `select`, `entity`, `duration`, `alarm` y `tag`. Un destino lee uno como `vars.<name>` en una entrada de `data_expressions`.
* **`precondition`** es una expresión en el lenguaje de automatizaciones que debe ser verdadera para que la receta empiece. Si la omite, no hay ninguna.
* **`targets`** son los valores, **en el orden en que salen**. Cada uno es una entidad, el servicio que la fija y los datos de ese servicio. Los datos son un valor (`data`) o se calculan a partir de los parámetros (`data_expressions`). Puede haber hasta 200.
* **`verify_sec`** es el tiempo que se da a cada valor escrito para que aparezca en una lectura del dispositivo. Va de 1 a 600, y el valor por defecto es 10.

### Un destino fija un valor, nunca una acción

Una receta **fija valores**. Toma los servicios que dejan al equipo con un valor:

| Dominio | Servicios |
|---|---|
| `switch`, `input_boolean` | `turn_on`, `turn_off` |
| `number`, `input_number`, `input_counter` | `set_value` |
| `text`, `input_text` | `set_value` |
| `select`, `input_select` | `select_option` |
| `valve` | `set_position` |
| `motor` | `set_speed` |
| `loop` | `set_setpoint`, `set_mode` |

Se rechazan al guardar la pulsación de un botón, el arranque de un motor, el reinicio de un contador y la parada de una válvula. Son acciones, no valores, y pertenecen a un [script](/es/iot/scripts/). «Aplicar el grado A» pulsaría un botón de reinicio cada vez que alguien lo aplicara. Nadie quiere eso de una receta, y el día en que ocurre durante una producción es el día en que se descubre. También se rechaza alternar (toggle), porque una receta que cambia un interruptor hace lo contrario una vez sí y otra no.

HotLoop comprueba tres cosas más al guardar:

* La entidad de un destino tiene que existir.
* Sus expresiones tienen que compilar.
* La misma entidad no se puede fijar dos veces con el mismo servicio. Dos valores para un mismo ajuste dejarían al ganador en manos de un orden que nadie lee.

El modo de un lazo y su consigna son dos ajustes, y se pueden fijar los dos. Fije primero el modo, porque una consigna para auto no significa nada para un lazo que se quedó en manual.

## Aplique una receta desde la pantalla, una ficha, una regla, un script o un agente

La aplica desde cualquiera de estos, y cada uno hace exactamente lo que sigue:

* La pantalla Recetas.
* La ficha de la receta en la pantalla Entidades.
* Un paso `apply_recipe` de una regla o un script.
* El `apply_recipe` de MCP.
* `POST /api/services/scene/turn_on`.

### 1. Comprobada entera, rechazada entera

Antes de que un solo valor vaya a ningún sitio, HotLoop comprueba todo esto:

* Los parámetros se comprueban contra sus campos. **Un valor nunca se mueve para que encaje.** El número que va a la planta es exactamente el que alguien introdujo, o no va nada:
  * 450 en un campo cuyo máximo es 400 se rechaza, no se limita a 400.
  * `"250"` para un número se rechaza, no se interpreta.
  * 255 en un paso de 10 se rechaza, no se redondea.
* El permiso propio de la receta, cuando nombra uno (más abajo), y los interruptores de escritura de MCP, en el caso de un agente.
* La precondición, evaluada contra la planta tal como está ahora.
* Cada expresión de datos. Una que falla rechaza la receta, porque nunca se envía un destino sin el valor que debía tener.
* Nada más en este proceso está escribiendo en una de sus entidades (vea Solapamiento más abajo).
* **Cada destino, contra las mismas comprobaciones de Safe writes que encontrará su escritura, sin escribir ni auditar nada.** Las comprobaciones son:
  * Las escrituras están activadas.
  * El tag admite escritura.
  * El valor está dentro del rango del tag.
      * La entidad está habilitada y acepta el valor. Eso abarca su paso, sus opciones y un lazo en manual para su salida.
  * El dispositivo está conectado.

**Si algo falla, se rechaza la receta entera y no se escribe nada.** Nunca obtiene los diez primeros destinos y después un rechazo. Obtiene todos los motivos, no solo el primero, para que un operador corrija una receta de cuarenta destinos de una vez. Cada destino dice cuál fue: `would_write`, `refused` con las palabras de la puerta, o `not_sent`.

### 2. Se escribe en orden, con un solo id de llamada, y nunca se revierte

Después los destinos salen en orden, cada uno por Safe writes, y no hay puerta lateral. Cada escritura lleva el **id de llamada** de la aplicación. Encuentra la aplicación entera con `GET /api/writes?call=<id>`, en el rastro de auditoría junto a cualquier otra escritura.

Una comprobación puede pasar y la escritura fallar un momento después. Un PLC puede responder a una escritura con una excepción. Alguien puede tirar de un cable, o desarmar un tag entre la comprobación y la escritura. **El primer destino que no pasa detiene la aplicación.** Los siguientes no se envían, y dicen `skipped`.

**Nada de lo ya escrito se deshace.** Es deliberado y sigue la regla que sigue toda escritura de HotLoop, porque deshacer es en sí una escritura:

* Se hace sin que nadie la pida.
* Cae sobre un equipo que ya se ha movido.
* Cae en el momento en que algo acaba de demostrar que la planta no se comporta como se esperaba.

Así es como una receta aplicada a medias se convierte en una línea totalmente confusa. Decidir qué hacer es trabajo del operador. El operador recibe exactamente la información para hacerlo:

```text
PARTIAL v3: 2 of 5 written before one failed, nothing undone
  1. set_mode loop.line_02_die_tic: written, verified
  2. set_setpoint loop.line_02_die_tic: written, verified
  3. set_value number.line_02_speed: failed: the device answered the write with an exception
  4. turn_on switch.line_02_heater: skipped
  5. select_option input_select.product: skipped
```

Cada destino termina en uno de cuatro estados:

* `written`.
* `failed`: salió y el dispositivo dijo que no, o no dijo nada, así que no se sabe si lo tomó.
* `not_sent`: la puerta lo rechazó en el último momento.
* `skipped`.

La aplicación es `applied` cuando se escribieron todos los destinos. Es `partial` cuando se escribieron algunos, y `failed` cuando el primero no se escribió.

Entonces la pantalla Recetas ofrece **Aplicar los destinos restantes**. Es una aplicación nueva de los destinos que no se escribieron, con la misma versión y los mismos parámetros. Se vuelve a comprobar entera primero y se audita con un id de llamada propio. Su padre es `application:<id>`, así que las dos se encuentran juntas. Nunca es automática. Alguien mira lo que pasó, arregla lo que la detuvo y pulsa el botón.

### 3. Se lee de vuelta, porque escrito no es lo mismo que aceptado

Un PLC puede aceptar una escritura y su propia lógica puede sobrescribirla en el siguiente ciclo. Un registro escalado puede tomar 12,34 y quedarse en 12,3. Por eso, tras la última escritura, HotLoop lee de vuelta cada valor escrito:

* Para un destino en un dispositivo, solo acepta una lectura **tomada después de la escritura**. La caché que recuerda lo que dijo el dispositivo antes no puede confirmar nada.
* Lee del estado de la entidad. Para una válvula, un motor y un lazo lee el atributo que fija el servicio, es decir, uno de estos:
  * `current_position`, `speed`, `setpoint` o `mode`.
* Un número coincide con una millonésima de sí mismo. Un registro float devuelve 0.1 como 0.10000000149, que es la misma consigna. Todo lo demás coincide exactamente.

Cada destino escrito queda **`verified`** cuando se lee de vuelta. Queda **`unconfirmed`** si no se ha leído dentro de `verify_sec`, y la línea dice qué se leyó en su lugar:

```text
  3. set_value number.line_02_speed: written, unconfirmed (not confirmed within 10s: read back 240, not 250)
```

Lo no confirmado se muestra en **ámbar**, nunca en verde, en la pantalla Recetas. Es una advertencia en el registro de actividad y en el registro del sistema. No es un fallo, porque el valor salió, el dispositivo lo aceptó y la aplicación sigue siendo `applied`. Es un aviso que dice vaya a mirar, porque el dispositivo todavía no ha mostrado el valor. Un ayudante guarda su propio valor, así que un destino que es un ayudante se verifica directamente con él.

La respuesta llega cuando termina la lectura de vuelta, así que aplicar una receta tarda hasta `verify_sec`.

## Dos recetas nunca escriben en la misma consigna a la vez

Dos recetas que entrelazan sus escrituras a la misma consigna la dejan en lo último que llegó, que no es la receta de nadie. Por eso, mientras una aplicación escribe y lee de vuelta, retiene todas las entidades a las que apunta. Otra aplicación que apunte a cualquiera de ellas se rechaza con `409`. El rechazo dice qué receta estorba, así que espere a que termine y aplique después.

La retención vive en el proceso. Una aplicación del Gateway y otra de un proceso `--mcp-stdio` a su lado no se retienen entre sí. Use un solo escritor, o mantenga las recetas del agente y las de los operadores en equipos distintos.

## Cada cambio de lo que escribe una receta es una versión nueva, y una versión nunca cambia

El nombre, la descripción, el nodo de equipo y el permiso de una receta son de la receta, y cambian en su sitio. **Lo que escribe es una versión, y una versión nunca cambia.** Guardar destinos, parámetros, una precondición o `verify_sec` distintos almacena la versión siguiente y la convierte en la actual. La versión 3 es exactamente lo que era el día en que se guardó, para siempre. Cada aplicación registra la versión y los parámetros con los que se ejecutó. Lo que salió hacia la planta el martes pasado siempre se puede responder.

* Cambiar solo el nombre, o solo la nota, no crea versión.
* Se rechaza con `409` un guardado hecho sobre una versión que otra persona ha sustituido desde entonces. Su cambio nunca se descarta en silencio. El editor envía la versión que estaba editando.
* Puede aplicar una versión anterior eligiéndola en el cajón de aplicación o enviando `"version": 2`. La aplicación dice que fue la versión 2.
* El cajón Versiones muestra cada versión con quién la guardó y su nota. También muestra qué cambió respecto a la anterior, destino por destino.

Borrar una receta borra sus versiones. Sus aplicaciones se conservan, porque son lo que se envió a la planta y ese historial sobrevive a la receta.

## Capture una línea en marcha en vez de teclear cuarenta destinos

Nadie escribe a mano una receta de cuarenta destinos cuando la línea ya está produciendo el grado A. **Capturar** toma las entidades que elija y redacta una receta. El borrador fija cada una a lo que tiene ahora mismo, en el orden en que las eligió:

* El valor de un número.
* El encendido o apagado de un interruptor.
* La opción de un selector.
* La posición de una válvula.
* La velocidad de un motor.
* El modo de un lazo, y luego su consigna.

Usted pone nombre al borrador, lo recorta, convierte en parámetros los números que cambian por pedido y lo guarda.

Una entidad cuyo valor no se conoce, o en el que no se confía, **se rechaza, no se captura**. Eso abarca una lectura con calidad distinta de buena, `unknown`, `unavailable` y una entidad deshabilitada. Una receta construida con una mala lectura devuelve esa mala lectura a la planta cada vez que alguien la aplica.

## Los operadores aplican recetas, los ingenieros las escriben

Los operadores aplican recetas (`recipes.apply`), los administradores las escriben (`recipes.write`), y todos las leen (`recipes.read`). Cargar el grado A es a lo que está el operador. Decidir qué es el grado A es decisión de un ingeniero.

Una receta puede nombrar un permiso propio más estrecho, como `"apply_permission": "recipes.apply.night_setback"`. Entonces aplicarla exige también ese permiso, y el rol de operador no lo tiene. Añádalo a la lista de permisos de cada persona a la que se permita aplicar esa receta:

```json
["recipes.read", "recipes.apply", "recipes.apply.night_setback"]
```

`recipes.apply.*` concede el de todas las recetas, y un administrador lo tiene todo.

Un usuario sin el permiso es rechazado, y **el rechazo queda registrado**. Está en el historial de la receta con su nombre, como cualquier otra aplicación. La entidad scene funciona igual.

Un agente no tiene los permisos de ningún usuario, así que **un agente nunca aplica una receta que nombre un permiso propio**. Puede leer la receta y preguntar si se aplicaría, y la respuesta dice por qué no.

## Una precondición detiene los números correctos en el momento equivocado

```json
"precondition": "states['input_boolean.line_ready'] == 'on' and float(states['sensor.line_02_die_temp']) < 250"
```

La precondición está en el lenguaje de automatizaciones. Cuando alguien pulsa Aplicar, HotLoop la evalúa:

* Contra la planta tal como está en ese momento.
* Con los parámetros como `vars`.

Si es falsa, rechaza la receta y lo dice. La precondición protege contra aplicar los números correctos en el momento equivocado, y no es un enclavamiento. Un enclavamiento vive en el PLC, donde sigue funcionando cuando la red no lo hace.

## Aplique una receta desde una regla, un script o un agente

Una regla o un script aplica una con un paso `apply_recipe` (consulte [Automatizaciones](/es/iot/automations/)):

```json
{"type": "apply_recipe", "params": {"recipeId": "grade_a", "params": {"speed": 250}}}
```

Aplica la receta como la regla, `automation:<id>`, o como el script, `script:<id>`, con el origen de esa ejecución en cada escritura. El padre de la aplicación es la ejecución. El paso falla a menos que se hayan escrito todos los destinos. Un valor sin confirmar no lo hace fallar, y la traza dice `NOT confirmed by read-back`. La ejecución en seco de un script comprueba también la receta.

Por MCP, tres herramientas lo cubren:

* `list_recipes` muestra cada receta con sus destinos y parámetros.
* `validate_recipe` pregunta si una se aplicaría ahora mismo.
* `apply_recipe` la aplica, con un motivo **obligatorio**.

Las escrituras de un agente llevan el origen `mcp`, así que la puerta se aplica a todas. Con las escrituras desactivadas (`HOTLOOP_ALLOW_WRITES`), `apply_recipe` se rechaza antes de comprobar nada. Consulte [Acceso de agentes](/es/iot/mcp/#recetas).

## Cada receta es una entidad que puede ver, aplicar y usar como disparador

Cada receta es una entidad `scene`. Su estado es la hora de su última aplicación que escribió algo, o `unknown` antes de la primera. Sus atributos dicen cómo fue la aplicación más reciente:

* `last_result`, `last_version`, `last_applied_by` y `last_application`.
* `unconfirmed`, cuando tantos valores de una aplicada no se leyeron de vuelta.

Su ficha tiene un botón Aplicar, y `scene.turn_on` la aplica, con `params` y `version` en los datos. Una regla puede dispararse con su estado, que se mueve una vez por cada aplicación que escribió algo. Borrar una receta deja huérfana su entidad, igual que borrar un script.

## El registro conserva cada aplicación, rechazos incluidos

Cada aplicación, incluidas las rechazadas, es una fila de `recipe_applications`. La fila contiene la receta, la versión y los parámetros. Contiene quién la aplicó, desde dónde y por qué. También contiene el id de llamada, qué fue de cada destino y si se leyó de vuelta.

La fila se abre antes de la primera escritura y se cierra después de la lectura de vuelta. Una aplicación en la que el proceso muere a medias sigue diciendo, por tanto, que empezó. El siguiente arranque del Gateway la marca `failed`, `interrupted by restart`, apuntando a su id de llamada en la auditoría de escrituras. Nada la reanuda.

Cada aplicación es una línea en el registro del sistema bajo la escena. También es una entrada en el [registro de actividad](/es/iot/logbook/), tipo `recipe`, junto a las escrituras que hizo. El historial de una receta conserva sus 5000 aplicaciones más recientes.

## Todos los procesos ven cada cambio

Cada cambio de una receta y cada aplicación se anuncia a todos los procesos de la base de datos. Una receta guardada en un pod es la que aplica el otro. Una aplicación que hace un proceso `--mcp-stdio` mueve la entidad scene del Gateway.

## Las recetas, las versiones y las aplicaciones vuelven con cada copia de seguridad

Las recetas, cada versión y cada aplicación están en las copias de seguridad y vuelven exactamente como estaban. Una aplicación que la copia pilló a mitad vuelve como `applying`. Se marca `failed` en el primer arranque, como un fallo. Consulte [Copias de seguridad y restauración](/es/iot/backup/).

## Todas las rutas de recetas en una tabla

[La API HTTP](/es/iot/api/#recetas) tiene cada ruta. En resumen:

| <span class="sr-only">Detalles</span> | <span class="sr-only">Detalles</span> |
|---|---|
| `GET /api/recipes` | cada receta, su contenido actual y su última aplicación |
| `POST /api/recipes` | crear una, como versión 1 |
| `POST /api/recipes/capture` | un borrador a partir de lo que las entidades contienen ahora |
| `PUT /api/recipes/{id}` | guardar; un contenido nuevo es una versión nueva |
| `GET /api/recipes/{id}/versions` | cada versión, tal como se guardó |
| `POST /api/recipes/{id}/validate` | ¿se aplicaría ahora? no se escribe nada |
| `POST /api/recipes/{id}/apply` | aplicarla: `200` aplicada, `409` rechazada, `502` parcial o fallida |
| `GET /api/recipes/{id}/applications` | cada aplicación, rechazos incluidos |
