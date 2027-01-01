---
title: "Scripts de procedimientos"
description: "Escriba un ciclo una vez, nómbrelo y ejecútelo desde una regla, una pantalla o MCP. La prueba usa la puerta de escritura real antes de mover nada."
---

Toda planta tiene un puñado de procedimientos que ejecuta exactamente igual cada vez. El ciclo CIP, la purga de la línea y el cambio a producto B son tres. El día en que una cuarta automatización recibe una copia y solo tres reciben la corrección es el día en que le muerde. Por eso se escribe el procedimiento una vez, se le da un nombre, y todo lo que lo necesita lo llama por ese nombre:

* Un operador, desde la pantalla Scripts.
* Una regla, con un paso `call_script`.
* Un agente, con `run_script`.
* Cualquier cosa, mediante `POST /api/services/script/turn_on`.

Un script habla el lenguaje de automatizaciones y se ejecuta en el mismo ejecutor de secuencias que las acciones de una regla. Toda escritura que hace pasa por Safe writes. No tiene puerta lateral, y nunca la tuvo.

## Un script es una secuencia con nombre y entradas con tipo

```json
{
  "id": "cip_cycle",
  "name": "CIP cycle",
  "description": "Caustic wash, rinse, done. Tank must be empty.",
  "fields": [
    {"name": "minutes", "label": "Wash time", "type": "number", "min": 5, "max": 60, "step": 5, "unit": "min", "required": true},
    {"name": "circuit", "type": "select", "options": ["tank_1", "tank_2"], "default": "tank_1"}
  ],
  "sequence": [
    {"type": "condition", "params": {"expression": "float(states['sensor.cip_tank_level']) < 5"}},
    {"type": "call_service", "params": {"entityId": "switch.cip_pump", "service": "switch.turn_on"}},
    {"type": "delay", "params": {"seconds": 5}},
    {"type": "wait", "params": {"expression": "float(states['sensor.cip_return_temp']) > 70", "timeoutSec": 900}},
    {"type": "log_event", "params": {"message": "CIP on {{ vars.circuit }} for {{ vars.minutes }} minutes"}},
    {"type": "call_service", "params": {"entityId": "switch.cip_pump", "service": "switch.turn_off"}}
  ],
  "mode": "skip",
  "maxRuntimeSec": 1800
}
```

* **`id`** son letras minúsculas, dígitos y guiones bajos, y empieza por una letra. Es también el id de objeto de su entidad, así que este es `script.cip_cycle`, y nunca cambia.
* **`fields`** es lo que admite una ejecución. Son las mismas entradas con tipo que en todo HotLoop:
  * `number` con `min`, `max`, `step` y `unit`.
  * `text` con `max_length` y `pattern`.
  * `boolean`.
  * `select` con `options`.
  * `entity` con los `domain`s que admite.
  * `duration` (segundos, o `90s`, `1h30m`).
  * `alarm` y `tag`.

  Cada campo puede ser `required` o tener un `default`. Un valor por defecto que su propio campo rechazaría se rechaza al guardar. Un paso lee un campo como `vars.<name>`.
* **`sequence`** es todo el lenguaje de automatizaciones, y [Automatizaciones](/es/iot/automations/) tiene cada paso. Los tipos de paso son:
  * `call_service`, `write_tag`, `condition`, `wait` y `stop`.
  * `call_script`, `set_variable`, `delay`, `log_event` y el resto.
* **`mode`** y **`maxRuntimeSec`** se explican más abajo.

Un script se compila al guardarlo, como una regla. Todo esto se rechaza al guardar:

* Un paso que no se decodifica.
* Una expresión que no compila.
* Una espera más larga de lo que puede durar una ejecución.
* Un campo que no tiene sentido.

Lo descubre en el editor, y no a las 3 de la madrugada con la bomba a mitad de un lavado.

## Los campos se comprueban y nunca se corrigen, así que el valor es el que alguien introdujo

Antes de que se ejecute el primer paso, HotLoop comprueba lo que recibió la ejecución contra los campos. Cada valor debe ser uno que su campo admita, y cada campo obligatorio debe estar. Un campo que el script no tiene es un error, no algo que se ignora en silencio.

**Un valor nunca se mueve para que encaje.** Esto se rechaza, no se corrige:

* 70 minutos en un campo cuyo máximo es 60 se rechaza, no se recorta a 60.
* `"12"` para un número se rechaza, no se interpreta.
* 12,5 en un paso de 5 se rechaza, no se redondea.

El valor que pasa a mandar sobre el equipo es exactamente el que alguien introdujo, o no se ejecuta nada. Una ejecución rechazada no deja ninguna ejecución, porque nada empezó.

## Ejecute un script desde la pantalla, una ficha, la API, una regla o un agente

| Desde | Cómo | Requiere |
|---|---|---|
| La pantalla Scripts | **Ejecutar** en su tarjeta, rellene el formulario | `scripts.run` |
| Su entidad | **Ejecutar** en su icono, o `POST /api/services/script/turn_on` con los campos como datos | `scripts.run` |
| La API | `POST /api/scripts/{id}/run` con `{"fields": {...}, "reason": "..."}` | `scripts.run` |
| Una regla | un paso `call_script` | el permiso de la propia regla |
| Un agente | `run_script` por MCP | escrituras de MCP activadas |

Los operadores ejecutan scripts y los administradores los escriben. Ejecutar el ciclo CIP es para lo que sirve el botón. Decidir qué válvulas abre el ciclo CIP es decisión de un ingeniero, y sigue siéndolo.

Una ejecución responde en cuanto ha empezado, con su id. Pídale `wait` y responde cuando termina. La respuesta lleva su resultado y la traza de cada paso. **Detener** cancela todas las ejecuciones del script donde estén, en todos los procesos, incluida una espera o un retardo. Use `POST /api/scripts/{id}/stop` o `script.turn_off`. Lo que un paso ya había escrito queda escrito. Deshacerlo es también una escritura, hecha sin que nadie la pida, sobre un equipo que ya se ha movido. Esa es decisión del operador, no nuestra.

## Cada escritura pasa por la puerta

Un script se ejecuta como **`script:<id>`**. Cada escritura que hace, cada llamada a un servicio y cada línea de registro llevan eso como actor. Cada escritura queda auditada contra él en `GET /api/writes`, rechazada o no. El **origen** es quien inició la ejecución: `ui` desde la pantalla, `automation` desde una regla, `mcp` desde un agente.

Eso importa porque la puerta decide por el origen, así que un script que inicia un agente escribe como `mcp`. Con `HOTLOOP_ALLOW_WRITES` desactivado, todas sus escrituras se rechazan. El `write_tag` propio del agente también se rechazaría. `run_script` y el `script.turn_on` de un agente se rechazan de entrada en ese caso. No ejecutan un script cuyas escrituras van a rebotar todas.

La ejecución registra quién la pidió (`actor`), cómo (`source`) y qué la llamó (`parent`: `automation_run:812`, `script_run:77`). Puede ir desde una escritura hasta la regla, el script y la persona o el agente que hay detrás.

## Compruebe un script contra la planta en vivo antes de ejecutarlo

Use `POST /api/scripts/{id}/run?dry_run=true`, **Comprobar primero** en el cajón de ejecución, o `run_script` con `dryRun`. Los campos se comprueban igual. Después se recorre cada paso contra la planta tal como está ahora mismo:

* Cada `write_tag` y `call_service` se somete a las propias comprobaciones de Safe writes. Es el mismo código que ejecuta la escritura real. Por eso una ejecución en seco no puede decir que sí a algo que la escritura real rechazaría. No se escribe nada y no se audita nada.
* Una `condition` se evalúa ahora, y una falsa termina el recorrido donde terminaría la ejecución.
* Un `set_variable` se enlaza, así que los pasos posteriores ven lo que verían.
* Un `call_script` recorre el script al que llama, con sus pasos numerados bajo la llamada (`3.1`, `3.2`).
* Un `wait`, un `delay` y todo lo que no escribe en ningún equipo es `not_checked`. Son ejemplos un mensaje, una llamada HTTP y una alarma levantada. Una ejecución en seco no espera quince minutos para decirle qué marcará entonces el depósito.

La primera escritura que se rechazaría termina el recorrido, porque terminaría la ejecución. La respuesta lo dice con las palabras de la puerta: `step 2 (call_service): cip/pump: this tag is not marked writable`.

Una ejecución en seco limpia es un consejo, no una promesa. Un dispositivo puede caerse y alguien puede desarmar un tag. Una espera le da a la planta todo el tiempo que necesite para cambiar de opinión entre su comprobación y el paso.

## Los modos de ejecución deciden qué hace una segunda ejecución

El modo dice qué hace una ejecución pedida mientras otra del mismo script está en marcha. Usa las mismas palabras que una regla, con una diferencia.

| Modo | Una segunda ejecución |
|---|---|
| `skip` | se rechaza, `409`, y queda una ejecución `skipped` en el historial que dice por qué. **El valor por defecto**, y la respuesta correcta para todo lo que da órdenes a equipos |
| `queue` | espera su turno y empieza cuando termina la que va delante. Una sola de profundidad: una tercera se rechaza |
| `restart` | cancela la que está en curso donde esté y luego empieza cuando se ha detenido. Dos ejecuciones nunca se solapan |
| `parallel` | se ejecuta a la vez |

La cola de una regla descarta en silencio la ejecución pendiente más antigua, y la cola de un script rechaza en voz alta la más nueva. Una regla la dispara un disparador al que no le importa. Alguien, o algo, pide un script y puede estar esperando la respuesta. «Su ejecución nunca ocurrió, sin más» no es una respuesta.

Un paso `call_script` que espera a un script ocupado falla (`script busy`). Un paso que no espera lo anota en la traza y sigue. Todo lo que iba a hacer era iniciar el script.

`maxRuntimeSec` acota una ejecución, y son cinco minutos cuando vale cero. Una ejecución que lo agota es `timed_out`. Eso vale entre pasos y en mitad de una espera.

## Los scripts que llaman a scripts se detienen antes de un bucle

Un paso `call_script` ejecuta un script desde una regla o desde otro script. Con `wait`, el paso toma el resultado del script como propio. El script forma parte de la ejecución que lo llamó. Cancele al llamante, o déjelo agotar su tiempo, y el script que espera también se detiene. Sin `wait`, el script se inicia y se deja terminar por su cuenta.

Dos límites impiden que un script entre en bucle:

* **Un script que se llamaría a sí mismo se rechaza al guardarlo**, directamente o a través de cualquier cadena de otros scripts. El rechazo dice `script b would call itself: b calls a calls b`. Lo mismo vale para una edición que cierra un bucle.
* **Cinco de profundidad, en tiempo de ejecución.** Un sexto script en una cadena hace fallar el paso que lo habría llamado, y la cadena con él. Un bucle puede pasar el guardado cuando dos procesos guardan las dos mitades a la vez. La ejecución lo detecta. Un script que ya está ejecutándose en su propia cadena se rechaza, no se ejecuta por segunda vez.

## Cada script es una entidad que puede ver, ejecutar y usar como disparador

Cada script es una entidad, `script.<id>`, plataforma `script`. Su estado es `on` mientras una ejecución suya está en marcha, en cualquier proceso, y `off` cuando no hay ninguna. Sus atributos llevan su `mode`, sus `fields` y cuántas ejecuciones hay en marcha (`current`). También dicen cuándo empezó por última vez y cómo terminó.

La entidad está en la pantalla Entidades con un botón **Ejecutar**, en `list_entities` por MCP y en `/api/states`. Una regla puede tener un disparador de estado sobre ella: «cuando el ciclo CIP pase a off, registra el lote». Borrar un script deja huérfana su entidad, igual que borrar una definición de alarma. Un administrador borra la huérfana cuando ya nada se refiere a ella.

## El historial de ejecuciones muestra quién ejecutó qué y cómo terminó

Cada ejecución es una fila de `script_runs`. La fila contiene quién la ejecutó y cómo, y los campos que recibió una vez comprobados. Contiene la traza de cada paso, con entradas resueltas y no plantillas. También contiene cómo terminó la ejecución y por qué.

Se lee con `GET /api/scripts/{id}/runs` y el cajón de ejecución. El [registro de actividad](/es/iot/logbook/) muestra las ejecuciones de scripts como tipo `script`. Las encuentra por la entidad del script o por cualquier cosa en la que escribió una ejecución. El historial conserva las 500 ejecuciones más recientes de cada script, el mismo límite que tienen las ejecuciones de automatizaciones.

La fila de una ejecución se abre antes de su primer paso y se cierra después del último. Cuando el proceso se detiene, cancela cada ejecución en curso donde esté y registra `cancelled: interrupted by restart`. Un fallo puede cortar una ejecución sin nadie que cierre su fila. El Gateway marca esa ejecución del mismo modo en su siguiente arranque.

**Nada reanuda una ejecución.** Seguir desde el paso cuatro de un ciclo CIP una hora después, sin que nadie lo pida, es peor que decir que se detuvo. La planta ha seguido su curso.

## Más de un proceso ejecuta scripts, y todos están de acuerdo

El Gateway y un proceso `--mcp-stdio` a su lado (o dos pods a mitad de un despliegue) ejecutan scripts los dos. El estado de una ejecución vive en la base de datos, y todos los procesos escuchan los cambios en `hotloop_script`. Así:

* Un script iniciado en un proceso muestra `on` en la entidad de todos los procesos.
* Un script guardado en un pod es el script en el otro. Sus ejecuciones allí se cancelan si sus pasos cambiaron.
* **Detener** detiene todas sus ejecuciones, en todos los procesos.

El modo de ejecución se mantiene por proceso. Dos procesos pueden iniciar cada uno una ejecución de un script `skip` en el mismo instante. Cuando el ayudante de un agente y la pantalla del operador ejecutan un procedimiento en el mismo segundo, su equipo decide qué ocurre. Ningún bloqueo nuestro lo resuelve.

## Los scripts y sus ejecuciones vuelven con cada copia de seguridad

`scripts` y `script_runs` están en cada copia de seguridad y vuelven en una restauración, con el historial. Una ejecución que la copia pilló a mitad vuelve como `running`. Se marca como `interrupted by restart` en el primer arranque, como cualquier otra. Consulte [Copias de seguridad y restauración](/es/iot/backup/).

## Permisos de cada ruta de scripts, por rol

Cada ruta, su permiso y sus respuestas están en [la API HTTP](/es/iot/api/#scripts).

| Permiso | visor | operador | administrador |
|---|---|---|---|
| `scripts.read`: listarlos y sus ejecuciones | sí | sí | sí |
| `scripts.run`: ejecutar, probar, detener, `script.turn_on`/`turn_off` | no | sí | sí |
| `scripts.write`: crear, editar, eliminar | no | no | sí |
