---
title: "Registro de actividad"
description: "Cambios de estado, escrituras, alarmas, ejecuciones de reglas y cambios de configuración en una línea de tiempo, para la planta, un área o una entidad."
---

Cuando algo sale mal, la primera pregunta es «¿qué pasó justo antes?». La respuesta solía estar repartida en cinco sitios:

* La auditoría de escrituras.
* El historial de alarmas.
* Las ejecuciones de automatizaciones.
* El registro del sistema.
* La memoria de nadie sobre lo que hizo el equipo.

El registro de actividad junta esos cinco en una lista, y usted lee una sola cronología de la planta, de la más reciente a la más antigua:

* La bomba se puso en marcha.
* Alguien escribió 180 en la consigna de la zona 1.
* La alarma de temperatura alta se levantó y se reconoció.
* Se ejecutó la automatización de enfriamiento.
* Se reconfiguró un dispositivo.

Léalo para toda la planta, para un lugar del árbol de planta con todo lo que cuelga de él, o para una entidad. Hay cuatro formas de obtenerlo:

* La pestaña Registro de actividad.
* Una sección del cajón de cada entidad.
* `GET /api/logbook` (consulte [la API HTTP](/es/iot/api/#registro-de-actividad)).
* La herramienta MCP `get_logbook` (consulte [Acceso de agentes](/es/iot/mcp/)).

## Una lista sustituye a los cinco sitios que antes tenía que revisar

| Tipo | Origen | Qué dice una línea |
|---|---|---|
| `state` | `entity_state_log` | cambió el estado de una entidad: `changed to on (was off)` |
| `write` | `write_audit` | una escritura en un tag, realizada, rechazada o fallida, por quién y por qué puerta |
| `alarm` | `alarm_events` | una alarma activada, reconocida, desactivada o aplazada, con la nota que se dio |
| `automation` | `automation_runs` | se ejecutó una regla, cómo terminó y qué la inició |
| `event` | `events` | cambios de configuración, resúmenes de llamadas de servicio y motivos dados para las escrituras, y lo que informa una consola UniFi en el momento en que ocurre, archivado bajo el conmutador o punto de acceso al que se refiere (un conmutador que pierde contacto es una advertencia) |
| `script` | `script_runs` | se ejecutó un [script](/es/iot/scripts/), cómo terminó, quién lo inició y qué lo llamó |
| `recipe` | `recipe_applications` | se aplicó o se rechazó una [receta](/es/iot/recipes/): qué versión, quién, cuántos destinos recibieron el valor y se leyeron de vuelta |

Solo `state` es nuevo. Los demás tipos se leen donde ya están, en el momento de la consulta, y se fusionan. No se escribe nada dos veces, así que nada puede contradecir el rastro del que vino. Cada rastro conserva su propia retención (más abajo).

El registro de actividad toma dos cosas del registro del sistema:

* La categoría `config`.
* Las líneas propias de la categoría `write`. Son el resumen de una llamada a un servicio, de una llamada a un servicio de alarma y del motivo dado para una escritura.

Deja fuera las líneas que dicen que una escritura segura se escribió o se rechazó. La auditoría de escrituras ya las contiene, así que cada escritura aparecería dos veces.

### Lo que se deja fuera, para que las líneas que quiere sean fáciles de encontrar

**Lecturas numéricas.** Un sensor, un número, un lazo o un contador de PLC cambia en cada sondeo, y el historiador ya guarda cada lectura. Registrarlas otra vez enterraría las líneas que alguien quiere bajo un millón al día, así que véalas en una tendencia.

**Botones.** El estado de un botón es la hora de su última pulsación, y cada pulsación ya es una escritura en la auditoría. Además, un botón vuelve a desconocido en cada reinicio, lo que sería una línea por botón y reinicio que no dice nada.

**Estados de las entidades de alarma.** El historial propio de la alarma está en el registro de actividad como líneas `alarm`. Llevan más: el valor, la nota y quién la reconoció.

Todo lo demás se registra: sensores binarios, interruptores, texto, selectores, motores, válvulas, ayudantes y scripts según llegan.

**Los ayudantes los registra quien los cambió.** El cambio de un ayudante se escribe en el registro de actividad en la misma transacción que su valor. El proceso que hizo el cambio lo escribe, con quién lo hizo, desde dónde y con qué id de llamada. Nunca se limita por frecuencia. El registrador deja en paz a los ayudantes por dos razones:

* Solo se ejecuta en el Gateway, así que se perdería el cambio de un agente mediante `--mcp-stdio`.
* Todos los procesos que tienen el ayudante ven el cambio, así que cada uno lo registraría.

El horario es la excepción, porque nadie lo fija y lo mueve el reloj. El registrador lo registra como cualquier otra entidad.

## Un contacto que rebota es una línea, no treinta y seis mil por hora

Un contacto que rebota a 10 Hz es un solo hecho: vibró, tantas veces. No son treinta y seis mil líneas por hora. Cada entidad obtiene diez cambios seguidos y después uno cada dos segundos. Un cambio más allá de eso no se registra y se cuenta en la siguiente línea de la entidad:

```
changed to closed (was open); 14 changes before this not logged, it was changing faster than the logbook records
```

El recuento es exacto, porque las líneas más sus recuentos son todos los cambios que hizo la entidad. Cuando cesa la vibración, el estado final de la entidad siempre se registra en dos segundos. El registro de actividad nunca termina en un estado que el equipo ya dejó. `/api/diagnostics` muestra el número suprimido desde el arranque como `suppressed` bajo `logbook`.

## Un reinicio conserva `last_changed`, así que nada parece haber cambiado hace un momento

El estado de una entidad se calcula a partir de los tags en vivo y nunca se guarda. Antes del registro de actividad, cada reinicio hacía que cada entidad pareciera haber cambiado hace un momento. Ahora el registro de actividad conserva el estado más reciente de cada entidad seguida y cuándo cambió por última vez (`entity_last_state`). El motor de entidades lo lee al arrancar. Una entidad cuyo estado vuelve igual conserva su `last_changed`.

Un reinicio se ve así desde dentro. Un dispositivo todavía no está conectado, así que sus entidades pasan a no disponible, luego a desconocido y después muestran su lectura. Esos pasos son este proceso poniéndose al día y no la planta cambiando, así que el registro de actividad espera a que terminen. Un estado que de verdad cambió mientras el Gateway estaba caído recibe un `last_changed` nuevo. También recibe una línea que dice qué era antes.

Por la misma razón, el registro de actividad retiene un cambio a no disponible o desconocido. Lo retiene durante el primer minuto tras un arranque. Un dispositivo que sigue caído pasado ese tiempo se registra entonces, con la hora en que se vio caído por primera vez.

## Acote la lista por lugar, entidad, persona, tipo o tiempo

* **Dónde:** un nodo del árbol de planta y todo lo que cuelga de él. HotLoop convierte un lugar en todos los nombres con los que lo conocen los rastros:
  * Las entidades que hay allí, por su propio lugar o, si no, por el de su dispositivo, la misma regla que usa la pantalla Entidades.
  * Los dispositivos que hay allí y todos sus tags.
  * Las alarmas de esos tags.
  * Las automatizaciones con un disparador sobre cualquiera de eso.
  * El propio nodo, para los cambios de su configuración.
  * Una ejecución de automatización también está en un lugar si escribió allí mientras se ejecutaba, sea cual sea el disparador.
* **Eventos UniFi:** los eventos de una consola UniFi se encuentran por la red, no por nada que una persona haya colocado en el árbol. Pertenecen al conmutador del que cuelga un dispositivo vinculado y a todos los conmutadores entre él y la pasarela. Por eso la caída de un conmutador aparece bajo todas las líneas que alimenta. Una consola colocada en el árbol encuentra los eventos de todo lo que adoptó. Consulte [UniFi Network](/es/iot/unifi/#eventos).
* **Entidad:** lo mismo, para una entidad. Encuentra:
  * Sus cambios de estado.
  * Las escrituras en ella y en sus tags.
  * Sus alarmas.
  * Las reglas que dispara o que escribieron en ella.
  * Los cambios de configuración de ella o de sus tags.
  * Una entidad que se ha borrado desde entonces se sigue encontrando por el nombre que tenía.
* **Quién:** parte del actor, sin distinguir mayúsculas. Ejemplos:
  * `alice`.
  * `automation:cooldown`, que son las ejecuciones de la regla y cada escritura que hizo.
  * `mcp:`, que es todo lo que hizo cualquier agente.
  * Un cambio de estado que hizo el equipo por sí solo no tiene actor.
* **Tipos:** cualquiera de los tipos de la tabla de arriba.
* **Cuándo:** `from` y `to`.

La paginación usa un cursor: la hora, el tipo y el id de la última línea. Una página nunca se desplaza por las líneas añadidas desde la anterior.

La pantalla se actualiza en vivo. Mientras alguien mira, el flujo en vivo consulta los rastros una vez por segundo. Envía un evento `logbook` que nombra los tipos con algo nuevo. Entonces la pantalla vuelve a pedir su página. El flujo vigila las tablas y no este proceso. Por eso una escritura que hace un agente mediante `--mcp-stdio` aparece igualmente, desde otro proceso.

## Decida cuánto tiempo conserva líneas el registro de actividad: 90 días por defecto

`entity_state_log` está particionada por mes, en los dos modos de historial. Es una tabla particionada corriente de PostgreSQL, sea o no `tag_history` una hypertable. Un mes se descarta entero cuando todas sus líneas son más antiguas que `HOTLOOP_LOGBOOK_RETENTION_DAYS`. El valor por defecto es **90**. Descartar un mes es instantáneo, mientras que borrar sus filas una a una no lo es. Por eso la tabla está particionada. Así una línea se conserva entre 90 días y 90 días más un mes. `0` lo conserva todo, y el Gateway lo dice al arrancar, porque entonces la tabla crece hasta llenar el volumen.

El propio mantenimiento del registro de actividad hace esto, una vez al arrancar y a diario después. Crea la partición del mes pasado y las de los tres meses siguientes por adelantado. Así una línea siempre tiene dónde caer. Una línea de un mes sin partición cae en la partición por defecto. El mantenimiento traslada esas líneas a su mes cuando crea esa partición. Eso ocurre tras una restauración (consulte [Copias de seguridad y restauración](/es/iot/backup/)). Las borra cuando superan la retención.

Los otros rastros conservan lo que siempre conservaron:

| Rastro | Se conserva |
|---|---|
| `write_audit` | todo, hasta que alguien lo recorte |
| `alarm_events` | todo, hasta que alguien lo recorte |
| `automation_runs` | las 500 ejecuciones más recientes de cada automatización |
| `events` | las 100.000 líneas más recientes |

En una planta ocupada, las escrituras y las alarmas llegan más atrás que los cambios de estado. Las ejecuciones de automatizaciones y los cambios de configuración llegan menos atrás. El registro de actividad muestra lo que tienen los rastros.

## Un solo proceso registra, así que ningún cambio se registra dos veces

El Gateway registra. El ayudante de un agente puede ejecutarse a su lado como segundo proceso iniciado con `--mcp-stdio`. Ese proceso lee el registro de actividad y su línea base, así que lo que dice sobre `last_changed` coincide con el Gateway. No escribe nada ni mantiene nada, porque dos registradores registrarían cada cambio dos veces.

El registrador es un gancho del motor de entidades que solo encola. Una vez por segundo, un trabajador toma lo encolado:

* Convierte la cola en líneas y aplica el límite de frecuencia.
* Las escribe con un solo `COPY` y un solo upsert de los estados más recientes, en una transacción.

La cola admite 50 000 cambios, y pasado eso se descartan los más antiguos y se cuentan. Una base de datos caída mantiene las líneas en cola hasta el mismo límite. Entran cuando vuelve.

`/api/diagnostics` lo muestra todo bajo `logbook`:

```json
{"recording":true,"retentionDays":90,"queued":0,"dropped":0,"written":212,"suppressed":36,"writeErrors":0}
```

Lea los números así:

* `dropped` por encima de cero significa que faltan cambios en el registro de actividad.
* Un `queued` que no deja de crecer significa que la base de datos no da abasto.
* `lastError` dice por qué falló la última escritura.

## Las dos tablas del registro de actividad van en cada copia de seguridad

`entity_last_state` va después de las tablas de entidades, y `entity_state_log` va justo antes de `tag_history`. Consulte [Copias de seguridad y restauración](/es/iot/backup/).
