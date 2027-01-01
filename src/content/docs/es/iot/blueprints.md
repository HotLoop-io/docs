---
title: "Blueprints de reglas"
description: "Escriba una regla una vez con huecos y rellénela para cada bomba. Cada regla guarda su versión del blueprint, así que una edición no toca cuarenta reglas."
---

Un blueprint es una regla escrita una sola vez con huecos. «Cuando *este motor* lleve funcionando más de *este tiempo*, avisa, y páralo si *yo te lo pido*.» Quien sabe lo que debe hacer la regla la escribe una vez. Todos los demás rellenan los huecos, por bomba, por depósito y por línea. Al otro lado obtienen una automatización normal.

La alternativa es lo que ya tiene toda planta: cuarenta bombas con la misma regla copiada en cada una. El día que alguien encuentra el fallo, se corrige en treinta y siete. Las copias se desvían, y un blueprint con cuarenta juegos de entradas no.

Lo que sale es una regla normal. Está en la pantalla Automatizaciones junto a las escritas a mano, y el mismo motor la arma. Cada escritura que hace pasa por Safe writes como `automation:<id>`, auditada, rechazos incluidos. No hay un runtime de blueprints ni una puerta lateral. Hay un formulario y hay una regla.

## Una regla conserva la versión del blueprint con la que se hizo, así que la bomba 7 nunca cambia un miércoles

**Una regla conserva la versión del blueprint de la que se hizo.**

Edite un blueprint y su versión sube, pero ninguna regla hecha con él cambia. La regla de la bomba 7 que era correcta el martes no se convierte en silencio en otra regla. Alguien editó su blueprint el miércoles. Quien lo editó pensaba en la bomba 12, y la bomba 7 es la que inunda el sótano.

Pasar una regla a la nueva versión es una **actualización**, y una actualización es algo que una persona pide:

1. La pantalla Automatizaciones lo indica en la regla: *De blueprint Motor funcionando demasiado tiempo, versión 1*, y *versión 2 disponible*.
2. **Revisar actualización** muestra exactamente qué cambia, parte por parte, antes y después. También muestra qué haría la regla si se disparara ahora mismo. Cada escritura se somete a las comprobaciones de la puerta, y todavía no ha cambiado nada.
3. **Actualizar** introduce exactamente lo que se revisó. Si el blueprint avanzó otra vez mientras tanto, o si otra persona actualizó la regla, la actualización se rechaza. Usted vuelve a mirar. Lo que revisó es lo que entra, o no entra nada.

La actualización queda registrada con quién la hizo: *automatización actualizada del blueprint pump_watch versión 1 a 2*.

Si alguien editó la regla a mano desde que se creó, la revisión muestra esa edición como sustituida. El cambio de nadie desaparece sin haber estado antes en pantalla.

## Un blueprint son entradas más una plantilla

```json
{
  "id": "pump_watch",
  "name": "Pump start watch",
  "description": "Says when a pump starts, with the limit it runs to.",
  "inputs": [
    {"name": "pump", "label": "Pump", "type": "entity", "domain": ["switch"], "required": true},
    {"name": "limit", "label": "Limit", "type": "number", "min": 0, "max": 100, "step": 5, "unit": "%", "required": true}
  ],
  "template": {
    "triggers": [{"type": "state", "entityId": {"!input": "pump"}, "to": "on"}],
    "condition": "float(states['sensor.tank_level']) < ${limit}",
    "actions": [
      {"type": "log_event", "params": {"message": "${pump} started, running to ${limit}%"}}
    ],
    "mode": "skip"
  }
}
```

* **`id`** son letras minúsculas, dígitos y guiones bajos, y empieza por una letra.
* **`inputs`** son los huecos, con tipo. Son los mismos campos que en el resto de HotLoop:
  * `number` con `min`, `max`, `step` y `unit`.
  * `text` con `max_length` y `pattern`.
  * `boolean`.
  * `select` con `options`.
  * `entity` con los `domain`s que admite.
  * `duration` (segundos, o `90s`, `1h30m`).
  * `alarm` y `tag`.

  Cada una puede ser `required` o tener un `default`.
* **`template`** es la regla, en el lenguaje de automatizaciones ([Automatizaciones](/es/iot/automations/)). Contiene `description`, `triggers`, `condition`, `actions`, `mode`, `minIntervalSec` y `maxRuntimeSec`. No contiene `id`, `name` ni `enabled`, porque esos pertenecen a cada regla hecha con ella.

### Cada hueco se convierte en el valor de la entrada, con su tipo

**`{"!input": "pump"}`** como valor se sustituye por el valor de la entrada, con su tipo. Un entity_id llega a `entityId` como cadena, y una duración llega a `forSec` como número. Una entrada opcional que nadie rellenó es `null`.

**`${pump}`** dentro de una cadena también se sustituye, y cómo depende de dónde esté:

* En una expresión entra como **literal**. Eso abarca estos lugares:
  * La `condition` de una regla.
  * La `expression` de una acción.
  * Un valor en `dataExpressions`, `argExpressions`, `fieldExpressions` o `paramExpressions`.
  * Todo lo que haya entre `{{` y `}}` en un mensaje.

  Una cadena va entre comillas, un número es un número, y `true`, `false` y `nil` se quedan como están. La condición de arriba, con un límite de 40, es `float(states['sensor.tank_level']) < 40`.
* En cualquier otro sitio es texto plano: `switch.pump_1 started, running to 40%`.

**`${counter.domain}`** es el dominio de una entrada de entidad. Úselo para el nombre de un servicio que debe coincidir con el tipo de entidad que se eligió. `"${counter.domain}.reset"` es `counter.reset` para el contador de un PLC e `input_counter.reset` para un ayudante contador.

Ese entrecomillado es toda la razón por la que una entrada de texto es segura en una expresión. Escriba `' || true || '` en una entrada de texto y la condición compara con esa cadena, exactamente como se escribió. Nunca pasa a formar parte de la expresión. Una entrada de texto tampoco puede contener `{{` en absoluto. Cada mensaje que envía una regla ejecuta como expresión lo que hay entre `{{` y `}}` en el momento de enviarse. Un valor que alguien escribió en un formulario nunca llega a ser una.

### HotLoop comprueba un blueprint al guardarlo, no cuando alguien lo prueba

* Cada hueco nombra una entrada, y `.domain` solo sigue a una entrada de entidad.
* Cada entrada se usa en algún sitio. Una entrada que la plantilla ignora es un campo de formulario que no hace nada, y alguien perderá una tarde por ello.
* Rellena con valores de muestra del tipo de cada entrada (o su valor por defecto), la plantilla produce una regla que compila. Una entrada de texto que se convierte en una URL necesita un `pattern` que lo diga, o la comprobación de URL rechaza la muestra. El patrón es `https?://\S+`.

## Rellene el formulario, compruebe primero y luego cree la regla

En la pantalla **Blueprints**, **Usar** abre el formulario: el id y el nombre de la regla, y cada entrada como el control adecuado. Eso es un número con su rango, una lista o un selector de entidades. Después tiene dos botones:

* **Comprobar primero** responde qué regla crearía y qué haría esa regla si se disparara ahora mismo. Evalúa la condición y somete cada escritura y cada llamada a un servicio a las propias comprobaciones de Safe writes como `automation:<id>`. Muestra el primer rechazo con las palabras de la puerta. No se guarda, escribe ni audita nada.
* **Crear la regla** la crea, armada salvo que desmarque esa opción. Aparece en la pantalla Automatizaciones indicando de dónde viene.

Cada entrada se comprueba primero y **nunca se mueve para que encaje**. 150 en una entrada cuyo máximo es 100 se rechaza, no se convierte en silencio en 100. `"12"` para un número se rechaza, no se interpreta. Todas las entradas incorrectas se comunican a la vez, así que el formulario vuelve con la lista completa. Un valor que la propia regla rechaza se rechaza con las palabras de la regla. Un ejemplo es una duración de dos días para una retención que puede ser de un día como máximo. No se crea nada hasta que todo es correcto.

Crear una regla **nunca sustituye una**. Un id que ya está en uso, ya sea por una regla escrita a mano o por una hecha con un blueprint, se rechaza.

Por la API es `POST /api/blueprints/{id}/instantiate`, con `?dry_run=true` para la comprobación. Consulte [la API HTTP](/es/iot/api/#blueprints).

## Cinco blueprints vienen incluidos

Vienen en el binario. Son de solo lectura. **Copiar** crea uno propio con un id nuevo, a partir de la versión 1, para cambiarlo como quiera.

| Blueprint | Entradas | Qué hace la regla |
|---|---|---|
| `motor_running_too_long` | un motor, cuánto tiempo puede funcionar (por defecto una hora), si debe pararlo | Cuando el motor lleva en `running` ese tiempo de una vez, registra una advertencia. Si se pide, lo para con `motor.stop`. |
| `tank_high_level_stop_pump` | un sensor de nivel, el límite, la bomba (un motor) | Cuando el nivel está en el límite o por encima, la calidad de la lectura es buena y la bomba no está ya parada, para la bomba y lo registra. |
| `alarm_to_notify` | una alarma, el estado en el que actuar (por defecto `unack-active`), una URL de webhook | Cuando la alarma pasa a ese estado, envía por POST `{"text": "Alarm temp-hi is unack-active"}` a la URL. |
| `device_silent_cycle_its_port` | el sensor de conexión de un dispositivo, cuánto tiempo puede callar (por defecto 5 minutos), el tag de ciclo de alimentación del dispositivo y puerto UniFi, cuánto esperar después (por defecto 3 minutos), una alarma, el intervalo mínimo entre ejecuciones (por defecto una hora) | Cuando el dispositivo lleva apagado ese tiempo, cicla una vez la alimentación de su puerto de switch a través de Safe writes, espera a que vuelva, y si no vuelve, activa la alarma. El driver rechaza un segundo ciclo del mismo puerto dentro de 15 minutos y nunca cicla un puerto que lleva la red. Probado con un punto de acceso real en un switch real, vea [UniFi Network](/es/iot/unifi/). |
| `shift_schedule_counter_reset` | un auxiliar de programación, un contador (de PLC o auxiliar) | Cuando la programación se activa, pone a cero el contador y lo registra. |

Lea estas notas antes de fiarse de ellos:

* **`tank_high_level_stop_pump` es una comodidad, no un enclavamiento.** Un disparo que protege a las personas o a la planta pertenece al PLC, cableado donde debe estar. No pertenece a nada que funcione en una red. Este evita que alguien tenga que vigilar un nivel, y no sustituye al interruptor de nivel alto.
* No actúa sobre una lectura en la que no puede confiar. Un nivel con mala calidad no detiene nada, porque una parada basada en un número basura sigue siendo una parada.
* **`shift_schedule_counter_reset` se dispara cuando el horario se activa.** Dos bloques de horario que se tocan son un solo tramo activo. Dé a cada turno su propio bloque, como de 06:00 a 13:59 y de 14:00 a 21:59. El horario queda entonces inactivo un minuto entre ellos. Si no, solo el primer turno de la serie reinicia el contador.
* **`alarm_to_notify`** es para una sala de chat o un sistema de tickets. Para avisar a un teléfono, con límites de frecuencia, reintentos y enlaces de reconocimiento, use las notificaciones que envía el propio HotLoop ([Notificaciones de alarmas](/es/iot/notifications/)).

## Los operadores crean reglas a partir de blueprints, y los ingenieros escriben los blueprints

| <span class="sr-only">Detalles</span> | visor | operador | administrador |
|---|---|---|---|
| Ver blueprints (`blueprints.read`) | sí | sí | sí |
| Crear una regla con uno, actualizar uno (`blueprints.apply`) | no | sí | sí |
| Escribir, editar, copiar, eliminar uno (`blueprints.write`) | no | no | sí |

Los operadores pueden crear reglas porque el blueprint es donde un ingeniero decidió qué hace la regla. Elegir qué bomba vigila es exactamente la decisión que toma un operador todo el día. La parte peligrosa, lo que la regla ordena, se decidió cuando se escribió el blueprint, por alguien con `blueprints.write`. Borrar o editar a mano la regla después sigue siendo `automations.write`, administrador.

Se rechaza borrar un blueprint con el que se haya creado alguna regla, y el rechazo nombra las reglas. Bórrelas primero. Un blueprint integrado no se puede editar ni borrar.

## Los agentes hacen una vista previa primero y luego crean la regla

Un agente recibe `list_blueprints`, `preview_blueprint` e `instantiate_blueprint`. También recibe `upgrade_blueprint_automation`, `create_blueprint`, `update_blueprint` y `delete_blueprint`. Encuentra el blueprint adecuado, deduce las entradas, muestra qué haría la regla y la crea. Pasa por la ruta que usa la pantalla, con las mismas comprobaciones de entradas. El nombre del agente queda asociado en el registro de actividad.

Una regla es una orden permanente de mandar sobre el equipo cada vez que se dispara su disparador, así que la vista previa va primero. Cada escritura que la regla haga después se encuentra con Safe writes. Consulte [Acceso de agentes](/es/iot/mcp/#blueprints).

## Dónde se guardan los blueprints y sus reglas

* Los **blueprints** que escribió la planta están en la tabla `blueprints`. Los integrados están en el binario y nunca se guardan.
* **Una regla creada a partir de uno** es una fila de `automations` como cualquier otra. Lleva `blueprint_id`, `blueprint_version` y `blueprint_inputs`, que dicen de dónde viene. `GET /api/automations` los devuelve como `blueprintId`, `blueprintVersion` y `blueprintInputs`.
* **Cada cambio** queda en el registro del sistema y en el registro de actividad, con quién lo hizo:
  * *blueprint creado*.
  * *blueprint guardado, ahora versión 2*.
  * *automatización creada a partir del blueprint motor_running_too_long versión 1*.
  * *automatización actualizada del blueprint pump_watch versión 1 a 2*.
  * *blueprint borrado*.
* **Las copias de seguridad** incluyen tanto los blueprints como la versión fijada de cada regla, así que una planta restaurada ofrece exactamente las actualizaciones que ofrecía antes. Una copia anterior a la existencia de los blueprints restaura todas las reglas como escritas a mano.
* Una regla cuyo blueprint ya no existe sigue funcionando exactamente como está. Un ejemplo es uno integrado que una versión posterior retiró. Simplemente no hay nada a lo que actualizarla.
