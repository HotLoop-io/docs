---
title: "Ayudantes"
description: "Valores que son de la gente de planta, como el objetivo del lote o el turno: interruptores, números, listas, textos, contadores, temporizadores y horarios."
---

Parte de lo que una planta necesita nunca vive en un registro:

* «La línea 2 está en cambio de formato.»
* «El objetivo del lote de hoy es 1250 kg.»
* «Está el turno B.»
* «Doce piezas desechadas desde el último reinicio.»
* «A la purga le quedan nueve minutos.»

La gente de la planta es dueña de esos valores, y las reglas y las pantallas los necesitan igualmente. Un ayudante es un valor que pertenece a la gente de la planta, y HotLoop tiene siete tipos.

Un ayudante es una entidad como cualquier otra, con un `entity_id`, un estado, atributos y servicios. Está en el árbol de planta y aparece en:

* `/api/states`.
* La pantalla Entidades.
* `list_entities` por MCP.
* El disparador de estado de una automatización.

Lo que cambia es dónde vive su valor. HotLoop lo guarda en la base de datos, y **ningún servicio de un ayudante escribe nunca un tag**.

## Siete tipos de ayudante cubren interruptores, números, opciones, texto, recuentos, temporizadores y horarios

| Dominio | Estado | Opciones | Servicios |
|---|---|---|---|
| `input_boolean` | `on` / `off` | `initial` (true/false), `restore` | `turn_on`, `turn_off`, `toggle` |
| `input_number` | el número, `"1250"` | `min`, `max` (ambos obligatorios), `step` (por defecto 1), `mode` (`slider` o `box`), `initial`, `restore` y una `unit_of_measurement` | `set_value {value}`, `increment`, `decrement` |
| `input_select` | la opción elegida | `choices` (obligatorio, hasta 100), `initial`, `restore` | `select_option {option}`, `select_next {cycle}`, `select_previous {cycle}` |
| `input_text` | el texto | `max_length` (por defecto y tope 255), `pattern`, `initial`, `restore` | `set_value {value}` |
| `input_counter` | un número entero | `initial` (por defecto 0), `step` (por defecto 1), `min`, `max`, `restore` | `increment`, `decrement`, `reset`, `set_value {value}` |
| `timer` | `idle` / `active` / `paused` | `duration_sec` (obligatorio, de 1 segundo a 7 días), `restore` | `start {duration}`, `pause`, `cancel`, `finish` |
| `schedule` | `on` / `off` | `schedule` (obligatorio) | ninguno: sigue el reloj |

El contador es `input_counter`, no `counter`. `counter` ya es el compuesto de PLC cuyo reinicio escribe un tag, y se queda exactamente como está.

HotLoop comprueba cada opción al guardar el ayudante, y comprueba `initial` contra todas las demás. Un `input_number` de 0 a 100 que empieza en 150 se rechaza, no se arranca en 100. Una opción que un dominio no admite es un error, no un ajuste que se ignora en silencio. Las opciones de ayudante (`initial`, `restore`, `choices`, `duration_sec`, `mode`, `schedule`) se rechazan en todos los demás dominios por la misma razón.

## Un administrador crea un ayudante en un solo paso

Un administrador crea ayudantes (`entities.write`). Use **Nuevo ayudante** en la pantalla Entidades, o la API:

```
POST /api/helpers
{"name": "Batch target", "domain": "input_number", "unit_of_measurement": "kg",
 "options": {"min": 0, "max": 5000, "step": 50, "initial": 1000}}
```

El `entity_id` se forma a partir del nombre (`input_number.batch_target`) salvo que usted dé uno. Siguen dos rutas más:

* `PUT /api/helpers/{entity_id}` cambia su nombre, icono, unidad u opciones.
* `DELETE /api/helpers/{entity_id}` lo borra junto con su valor.

Toda la API está en [la API HTTP](/es/iot/api/#ayudantes).

Se rechaza un cambio de opciones que dejaría el valor actual del ayudante fuera de ellas. Eso incluye estrechar un rango por debajo del valor y quitar la opción que está elegida. Fije primero el valor, o elija opciones que lo incluyan. Un valor nunca se mueve para que encaje.

## Los operadores fijan ayudantes, y un ayudante no escribe ningún tag

Cualquiera con `helpers.write` fija ayudantes. Los operadores lo tienen, porque manejar el selector de turno y contar los desechos es operación y no configuración. Los visores no lo tienen. No es `values.write`, porque un ayudante no escribe ningún tag.

Fijar un ayudante es una llamada a un servicio de entidad, la misma que admite cualquier otra entidad:

```
POST /api/services/input_counter/increment   {"entity_id": "input_counter.scrap", "reason": "short shot"}
POST /api/services/timer/start               {"entity_id": "timer.purge", "duration": "0:15:00"}
```

La respuesta dice qué es ahora el ayudante: `{"call_id": "...", "state": "13", "writes": []}`. `?dry_run=true` también funciona. Responde con las mismas palabras que la llamada real, sin cambiar nada.

Un ayudante tiene su propia ficha en la pantalla Entidades. Todo cambio se confirma primero, con un motivo, como cualquier otro comando. La ficha lleva los controles para quien tenga `helpers.write`.

Desde MCP no hay ninguna herramienta nueva:

* `list_entities` encuentra ayudantes.
* `get_states` los lee.
* `call_service` los fija.

Un agente cambia un ayudante solo con `HOTLOOP_ALLOW_WRITES` activado, el mismo interruptor que necesita una escritura a un tag. Un ayudante no mueve ningún equipo, pero las reglas actúan sobre él. Un agente que cambia el interruptor de cambio de formato es un agente que pone en marcha lo que haga la regla de cambio de formato.

## Un valor que un ayudante no acepta se rechaza, nunca se recorta

Un valor rechazado no cambia nada. Se rechazan:

* Un número fuera de `min`..`max`, o que no cae en su `step` (contado desde `min`).
* Un `increment` que pasaría de `max`, o un `decrement` que bajaría de `min`. Se rechazan y no se detienen en el límite, porque «detenido en el límite» es un valor que nadie pidió.
* Una opción que no es una de las opciones, y `select_next` pasado el último valor con `cycle: false`.
* Un texto más largo que `max_length`, o que no cumple `pattern`. Todo el texto debe cumplirlo.
* Un recuento que no es un número entero, o que pasa del `min` o `max` del contador.
* Un temporizador pausado cuando no está en marcha, o cancelado o terminado cuando está inactivo.
* Un temporizador iniciado por menos de un segundo o por más de siete días.
* Un ayudante deshabilitado, un llamante sin `helpers.write` y un agente con las escrituras MCP desactivadas.

Cada rechazo es una advertencia en el registro del sistema (`GET /api/events`) sobre el ayudante. Dice quién lo pidió y por qué se rechazó, exactamente como el rechazo de un reconocimiento de alarma. Un error en la propia petición es un error de quien llama, y responde 400 y no registra nada. Son ejemplos un campo que el servicio no admite y `"50"` donde va un número.

## Cada cambio queda registrado con quién, qué y por qué

Cada cambio es una línea en el registro del sistema sobre el ayudante. La línea dice quién hizo el cambio, de qué a qué y el id de la llamada. También dice de dónde vino el cambio y el motivo, si se dio uno.

```
otto   input_counter.increment: 12 -> 13; reason: short shot
system timer finished: active -> idle, due at 2026-09-27T21:10:00Z
```

La línea se escribe en la misma transacción que el valor. Nunca hay un cambio sin su línea ni una línea sin su cambio.

Un cambio de estado también es una línea en el [registro de actividad](/es/iot/logbook/). Se escribe en la misma transacción, con el mismo quién, origen e id de llamada. La escribe el proceso que hizo el cambio, sea cual sea. Por eso el cambio de un agente mediante `--mcp-stdio` también queda registrado, y una sola vez. Las líneas de los ayudantes nunca se limitan por frecuencia, porque cada una es alguien que decide algo. Una llamada que no cambia nada está en el registro del sistema pero no en el registro de actividad. Un número fijado al valor que ya tiene es un ejemplo.

## Un ayudante conserva su valor tras un reinicio

El Gateway vuelve con el turno todavía en B y el contador todavía en 13. Defina `restore: false` en un ayudante que deba empezar de cero cada vez, como un contador «desde el último reinicio». El Gateway lo devuelve a su valor inicial al arrancar, y lo dice en el registro.

Eso solo lo hace el propio Gateway. Un proceso `--mcp-stdio` que un agente inicia junto a un Gateway en marcha tiene los mismos ayudantes y oye cada cambio. Nunca restablece nada, porque restablecer los valores de la planta cada vez que se conectara un agente sería absurdo.

## Un temporizador corre según el reloj de pared, así que un reinicio no lo alarga

Un temporizador iniciado por diez minutos termina diez minutos después, pase lo que pase entre medias. Un reinicio que tardó dos minutos le deja ocho por correr. Un temporizador en pausa sigue en pausa, con el tiempo que le quedaba, tras cualquier número de reinicios, y `start` lo reanuda.

Un temporizador que se agotó **mientras HotLoop no estaba en marcha** vuelve a `idle` cuando HotLoop arranca de nuevo. `finished_late_at` se fija en el momento en que le tocaba terminar, y se anota una advertencia en el registro. **No se dispara nada por él.** Una regla que espera a que ese temporizador pase a inactivo no se ejecuta. La primera mirada del motor tras un arranque es una referencia y no un cambio. Lo que estuviera midiendo, una purga o un curado, ocurrió hace mucho o no ocurrió. Hacerlo ahora, tarde y sin que nadie lo pida, es peor que decir que se perdió. Busque `finished_late_at` y decida.

Un temporizador no es un enclavamiento. Corre con el reloj de un proceso, a través de una base de datos y una red, al segundo y normalmente al milisegundo. Todo lo que deba parar a tiempo pertenece al PLC.

## Un horario está activo dentro de sus bloques e inactivo fuera de ellos

```json
{"schedule": {
  "mon": [{"from": "06:00", "to": "14:00", "data": {"crew": "A"}},
          {"from": "14:00", "to": "22:00", "data": {"crew": "B"}}],
  "fri": [{"from": "22:00", "to": "06:00", "data": {"crew": "C"}}]
}}
```

* Los días son `mon` a `sun`. Una hora es `HH:MM` o `HH:MM:SS`, y `24:00` es el final de un día.
* Un bloque cuyo `to` es anterior a su `from` pasa de medianoche. El de las 22:00 a las 06:00 del viernes está activo hasta el sábado a las 06:00.
* Los bloques que se tocan son un solo tramo activo. Los bloques que se solapan se rechazan, porque decidir qué datos del bloque valen sería adivinar.
* Mientras un bloque está activo, su `data` está en los atributos de la entidad (`crew: "B"`). `next_event` siempre dice cuándo cambia el horario la próxima vez.
* Un horario se lee con el reloj de pared en la zona horaria del sitio (`HOTLOOP_SITE_TIMEZONE`). Un turno que empieza a las 06:00 empieza a las 06:00 también el día en que cambian los relojes. La noche en que los relojes se adelantan, la hora que no ocurre no está activa. La noche en que se atrasan, la hora que ocurre dos veces está activa las dos veces.

## Todos los procesos que tienen ayudantes están de acuerdo

HotLoop anuncia cada cambio con Postgres `NOTIFY`, y todos los procesos que tienen los ayudantes escuchan. Un ayudante fijado en un proceso muestra su nuevo valor en todos los demás en un viaje de ida y vuelta. Un ayudante creado o borrado en uno aparece o desaparece en los demás. Un cambio hecho con `PUT /api/helpers/{entity_id}` se recoge del mismo modo. Uno hecho con `PUT /api/entities/{entity_id}` llega a los demás en su siguiente sincronización del registro, como el de cualquier entidad.

Toda escritura está condicionada a la revisión de la fila. Dos procesos que cuentan el mismo contador a la vez nunca pierden una cuenta. Exactamente uno de ellos termina un temporizador que ambos tienen.

## Los ayudantes vuelven con cada copia de seguridad

Los ayudantes están en cada copia de seguridad. Su configuración va con las entidades y sus valores están en `helper_state`, revisiones incluidas. Una planta restaurada vuelve con el turno, los objetivos y los recuentos que tenía. Un temporizador que estaba en marcha sigue en marcha según el reloj de pared. Si se agotó mientras tanto, vuelve inactivo y marcado como tardío, como se explicó arriba.

## Las reglas actúan sobre los ayudantes y los fijan

```json
{"triggers": [{"type": "state", "entityId": "input_boolean.changeover", "to": "on"}],
 "actions": [{"type": "call_service", "params": {"entityId": "number.line_2_speed_sp",
   "service": "number.set_value", "data": {"value": 0}}}]}
```

La escritura de la regla al tag pasa por Safe writes como cualquier otra, con la regla como actor. `states['input_select.shift'] == 'B'` funciona en una condición. Una regla también puede fijar un ayudante con `call_service`, igual que fija un interruptor.
