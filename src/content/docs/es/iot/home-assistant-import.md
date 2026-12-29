---
title: "Importar una copia de Home Assistant"
description: "Suba la copia, lea el plan, confirme. Automatizaciones, scripts y escenas llegan como reglas y scripts de HotLoop, y cada dispositivo se empareja."
---

Traiga el hogar que construyó. Suba la copia de seguridad que hizo Home Assistant, lea lo que HotLoop hará con ella y confirme. Sus automatizaciones, scripts y escenas llegan como reglas y scripts de HotLoop. Cada dispositivo que conocía Home Assistant se empareja con la entidad que HotLoop ya tiene para él.

Es una lectura de un archivo. Nada de la copia se ejecuta. HotLoop solo conserva los pocos archivos de configuración que necesita. La base de datos del recorder y los medios de la copia se saltan según pasa el archivo.

## Cómo se hace

1. En Home Assistant, haga una copia de seguridad (Ajustes, Sistema, Copias de seguridad) y descargue el `.tar`. Una copia con contraseña sirve: tenga la contraseña a mano.
2. Nada que hacer primero. La copia dice cómo llegaba Home Assistant a sus dispositivos, y la importación hace las mismas conexiones (vea "Los dispositivos a los que estaba conectado Home Assistant" más abajo). Los dispositivos que entran por un puente, o que ningún driver de HotLoop habla, se listan con la forma de traerlos ([Descubrimiento MQTT](/es/iot/mqtt-discovery/), [Dispositivos Shelly](/es/iot/shelly/), [Cámaras ONVIF](/es/iot/onvif/)).
3. En HotLoop, abra Automation rules o Procedures y elija Import from Home Assistant. Escoja el `.tar` e introduzca su contraseña si la tiene. Por la API es `POST /api/import/home-assistant` con el `.tar` como cuerpo de la petición ([La API HTTP](/es/iot/api/)). No se crea nada. Obtiene un plan y un token.
4. Lea el plan. Cada regla, script y escena dice qué le pasará. Todo lo que se puede crear tiene una casilla, marcada.
5. Desmarque lo que prefiera dejar fuera y confirme. Por la API es `POST /api/import/home-assistant/{token}`, con `skip` para lo mismo.

Después de la primera importación, los dispositivos detrás del broker MQTT se anuncian, así que importe la misma copia una segunda vez: todas las reglas que los esperaban salen listas. Puede importar de nuevo cada vez que añada un dispositivo. Una segunda importación reemplaza lo que creó la primera y deja en paz todo lo que alguien escribió a mano.

## Los dispositivos a los que estaba conectado Home Assistant

Home Assistant guarda en la copia cada integración que tenía configurada (`.storage/core.config_entries`), con la dirección y el inicio de sesión que usaba. Para las que HotLoop tiene un driver, el plan lista una conexión por hacer, y al confirmar se crea:

| Integración de Home Assistant | En HotLoop |
|---|---|
| MQTT | El broker, tal como lo escucha HotLoop para el descubrimiento ([Descubrimiento MQTT](/es/iot/mqtt-discovery/)), con el id `ha-<host>` (puntos como guiones), con el mismo inicio de sesión y prefijo de descubrimiento, TLS cuando Home Assistant lo usaba, y cada dispositivo que anuncia se crea por sí solo |
| Shelly | Un dispositivo `shelly` en la misma dirección, con su contraseña si la tenía ([Dispositivos Shelly](/es/iot/shelly/)) |
| ONVIF | Un dispositivo `onvif` en la misma dirección, con su usuario y contraseña ([Cámaras ONVIF](/es/iot/onvif/)) |

Cada inicio de sesión se sella con la clave secreta de HotLoop antes de guardarse, no aparece en ningún plan ni en ninguna respuesta de la API, y nunca se escribe en un registro. Un HotLoop sin clave secreta no crea una conexión que lleve un inicio de sesión: el plan lo dice y qué definir (`HOTLOOP_SECRET_KEY_FILE`). Una conexión que HotLoop ya tiene, con el mismo broker o en la misma dirección, se deja como está. Las conexiones se crean primero, antes que las reglas.

HotLoop solo conoce los dispositivos detrás de un broker cuando se anuncian, lo que ocurre después de crear la conexión. Por eso una segunda importación deja listas las reglas en espera: empareja cada entidad por el `unique_id` que le dio Home Assistant, que el dispositivo anuncia de nuevo. Un Shelly o una cámara se convierte en dispositivo y sus etiquetas aparecen en el primer sondeo. Una regla que vigila una de sus entidades se empareja con la entidad de HotLoop con el mismo id de entidad, y el plan lista cada entidad que no pudo emparejar, con lo que hay que hacer.

Las integraciones para las que HotLoop no tiene driver (el protocolo propio de ESPHome, Hue, Zigbee, Z-Wave y Matter sin puente) se listan como antes, con la forma de traerlas.

## Cómo se empareja un dispositivo

El registro de Home Assistant da a cada entidad un `unique_id`. Un dispositivo que se anuncia al broker de HotLoop lleva el mismo. Así HotLoop empareja primero por ese y, en segundo lugar, por el mismo `entity_id`. Una regla que vigilaba `light.kitchen` en Home Assistant vigila como se llame ahora esa luz en HotLoop.

Una entidad sin pareja aparece en la lista con lo que hay que hacer. Traiga el dispositivo por MQTT, o añada el Shelly o la cámara por dirección. Para un dispositivo Zigbee, Z-Wave, Matter o Thread, use su puente MQTT. Eso significa Zigbee2MQTT, Z-Wave JS UI o un puente Matter.

## Lo que pasa a HotLoop

| En la copia | En HotLoop |
|---|---|
| `automations.yaml` | Una regla, id `ha_<id>`, con una descripción que empieza por "Imported from Home Assistant" |
| `scripts.yaml` | Un script con el mismo id |
| `scenes.yaml` | Un script, `scene_<name>`, que pone cada entidad en lo que registró la escena. Una regla que activa la escena lo llama |
| Registro de áreas | Un área en el árbol de equipos, y los dispositivos que Home Assistant tenía en ella colocados allí |
| Registros de entidades y dispositivos | El emparejamiento, y el área en la que se expande una acción "apagar las luces de la cocina" |

Disparadores: estado (con `from`, `to` y `for`), estado numérico (un límite, como cruce), hora del reloj. También patrón de tiempo (horas y minutos), sol con un desfase, arranque de Home Assistant, tema MQTT y webhook.

Condiciones: estado, estado numérico, hora del día y día de la semana, plantilla, y `and`, `or` y `not` de ellos.

Acciones: una llamada de servicio sobre entidades, o sobre las entidades de un área de ese dominio. También funcionan las llamadas `homeassistant.turn_on`, `turn_off` y `toggle`. Llamar a un script por su nombre también funciona. Igual `script.turn_on` y `scene.turn_on`. El retardo y una condición en medio de una secuencia también funcionan. La llamada necesita un servicio que tenga la entidad de HotLoop de ese dominio.

## Los nombres y los datos son de HotLoop

Home Assistant y HotLoop escriben algunos servicios y sus datos de forma distinta. Cada llamada se traduce antes de hacerse, con exactitud. `cover.open_cover` es `cover.open`. `cover.set_cover_position` es `cover.set_position`. Los servicios de válvulas, igual. El brillo de una luz es el de 0 a 100 de HotLoop. Viene de `brightness_pct` tal cual, y de `brightness` (0 a 255) escalado y redondeado. Los datos para los que el servicio de HotLoop no tiene campo (un color, una temperatura de color, una transición) hacen que se rechace la regla. Cambian lo que hace la luz. Una escena es el único sitio donde se omiten. La escena sigue fijando el brillo y el encendido o apagado. Las `notes` del plan dicen qué colores no fija.

## Áreas

Cada área de la copia se convierte en un área del árbol de equipos de HotLoop. Los dispositivos que Home Assistant tenía en ella se colocan allí una vez que están en HotLoop. El paquete del hogar ([El paquete del hogar](/es/iot/home-pack/)) construye un panel para cada una. Un área que HotLoop ya tiene con ese nombre se une, no se duplica. Un dispositivo que alguien ya colocó, o que sigue a uno que alguien colocó, se queda donde está. Un área sin nada todavía se crea igualmente, y el plan lo dice. Importe de nuevo cuando los dispositivos ya estén.

## Plantillas

Una condición o un valor escrito como un único `{{ expression }}` se calcula cuando se ejecuta la regla. Usa el lenguaje de expresiones de HotLoop. Lo que lee el importador:

- `states('light.kitchen')` y `is_state('light.kitchen', 'on')`, con una lista de estados. También `has_value(...)`, `state_attr(...)`, `is_state_attr(...)` y `states.light.kitchen.state`
- `now()` con `.hour`, `.minute`, `.day`, `.month`, `.year`, `.weekday()` e `.isoweekday()`
- `trigger.entity_id`, `trigger.to_state.state` y `trigger.from_state.state`
- `and`, `or`, `not`, comparaciones, `in`, `not in`, `is none`, aritmética, `~` y `x if y else z`
- los filtros `float` (con un valor por defecto), `int`, `round`, `abs`, `lower`, `upper`, `string` y `length`

Cada entidad de una plantilla se nombra a la vista. El plan puede decir en qué entidad de HotLoop se convirtió cada una. Un valor de una llamada de servicio puede ser una plantilla entera (`brightness: "{{ states('sensor.lux') | int }}"`). Se calcula cuando se ejecuta el paso.

## Choose, if y repeat

La secuencia de HotLoop se ejecuta de arriba abajo, así que una rama se construye con lo que tiene. Las condiciones se calculan una vez, en el paso, en el orden en que las calcula Home Assistant. Cada rama se convierte en un pequeño script propio, `<rule>_b1`, `<rule>_b2`. El paso llama a cada uno y lo espera. Solo a la rama elegida se le dice que avance. Una rama que cambia lo que lee una condición posterior no puede elegir una segunda rama. Los scripts se crean con la regla y llevan la marca de la importación. La siguiente importación los reemplaza con todo lo demás.

Un `repeat` con un contador se escribe tantas veces como indica, hasta 20.

## Zonas

Llegar a una zona es que el estado de la persona pase a ser la zona. Irse es que cambie desde ella ([Presencia y el hogar](/es/iot/presence/)). La persona de HotLoop está en la zona más pequeña que contiene el teléfono. Una persona que entra en una zona dentro de otra ha salido de la mayor según esa lectura. El plan lo dice. Una zona que HotLoop aún no tiene hace que la regla espere.

## Lo que no adivina

Una sola cosa que HotLoop no puede expresar con exactitud rechaza el elemento entero, y el plan la nombra. Una regla que manda sobre equipos podría llegar con la mitad de sus pasos. Podría llegar con un disparador que salta por algo distinto de lo que saltaba. Se ejecutaría y haría lo incorrecto, que es peor que no llegar.

Por eso estos quedan como `unsupported`, con el motivo en el plan. Una plantilla Jinja que no es una sola expresión no se admite. `choose` e `if` llegan como scripts auxiliares de rama. Un `repeat` con un `count` entero de 1 a 20 se escribe esa cantidad de veces. Un `repeat` con `while`, `until` o `for_each` no se admite. Un recuento con plantilla, un recuento fuera de 1 a 20 y `repeat.index` tampoco se admiten. Un `choose` o un `if` anidados más allá del límite de profundidad de scripts se rechazan. Una `condition` simple, o un `stop` que no hace fallar la ejecución, dentro de una rama se rechaza. `parallel` y `wait_for_trigger` no se admiten. Un `wait_template` sin tiempo de espera no se admite. Los disparadores de atributo quedan fuera, y también los de dispositivo, zona, evento, calendario y plantilla. Los destinos de dispositivo y etiqueta también quedan fuera. Cualquier clave de un disparador o condición que el importador no lea queda fuera. Una clave como `weekday` cambia lo que significa un disparador.

Tres estados más:

- **waiting**: se convierte, pero nombra una entidad que HotLoop todavía no tiene. Añada el dispositivo e importe de nuevo.
- **exists**: HotLoop tiene una regla o script con ese id que no creó una importación. Es suyo y se queda como está.
- **ready**: exacto, con todas las entidades encontradas. Confirmar lo crea.

Una regla llega armada salvo que Home Assistant la tuviera apagada. Algunas cosas difieren sin detener la importación, y el plan lo dice en `notes`. El disparador de estado de HotLoop sigue el estado, no sus atributos. Una programación se ejecuta en el minuto. Un webhook vive en `/api/webhook/<id>` de HotLoop.

## Copias protegidas

Una copia hecha con contraseña está cifrada. HotLoop la lee con esa contraseña. Lee SecureTar versiones 1, 2 y 3, que es toda copia que Home Assistant ha escrito. Envíe la contraseña con el archivo. El cuadro de diálogo tiene un campo para ella. Por la API es la cabecera `X-Backup-Password`. La contraseña abre el archivo y no se guarda en ningún sitio. Una contraseña incorrecta se rechaza por su nombre, antes de leer nada.

## Permisos

Crear una regla es `automations.write` y crear un script es `scripts.write`. La importación necesita ambos, así que es cosa de un administrador. Cada regla y script entra por las mismas comprobaciones que uno que guarda una persona. La regla se compila primero. Lo que escribe pasa por la puerta de escritura como el de cualquier otra regla.

El plan se conserva 30 minutos, para la persona que lo subió, y se usa una sola vez.
