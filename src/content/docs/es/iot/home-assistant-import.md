---
title: "Importar una copia de Home Assistant"
description: "Suba la copia, lea el plan, confirme. Automatizaciones, scripts y escenas llegan como reglas y scripts de HotLoop, y cada dispositivo se empareja."
---

Construyó automatizaciones, scripts y escenas para toda una casa, y llegan sin reconstruirlos. Suba la copia de seguridad que hizo Home Assistant, lea lo que HotLoop hará con ella y confirme. Sus automatizaciones, scripts y escenas llegan como reglas y scripts de HotLoop. Cada dispositivo que conocía Home Assistant se empareja con la entidad que HotLoop ya tiene para él.

La importación es la lectura de un archivo, así que nada de la copia se ejecuta. HotLoop conserva solo los pocos archivos de configuración que necesita. Se salta la base de datos del registrador y los medios mientras el archivo pasa.

## Importe una copia de seguridad y confirme el plan en cinco pasos

1. En Home Assistant, haga una copia de seguridad (Ajustes, Sistema, Copias de seguridad) y descargue el `.tar`. Una copia con contraseña no es problema, así que tenga la contraseña a mano.
2. Nada que hacer primero. La copia dice cómo llegaba Home Assistant a sus dispositivos, y la importación hace las mismas conexiones (vea "Los dispositivos a los que estaba conectado Home Assistant" más abajo). Los dispositivos que entran por un puente, o que ningún driver de HotLoop habla, se listan con la forma de traerlos ([Descubrimiento MQTT](/es/iot/mqtt-discovery/), [Dispositivos Shelly](/es/iot/shelly/), [Cámaras ONVIF](/es/iot/onvif/)).
3. En HotLoop, abra Reglas de automatización o Procedimientos y elija Importar desde Home Assistant. Elija el `.tar` e introduzca su contraseña si la tiene. Por la API es `POST /api/import/home-assistant` con el `.tar` como cuerpo de la petición ([La API HTTP](/es/iot/api/)). Todavía no se crea nada. Obtiene un plan y un token.
4. Lea el plan. Cada regla, script y escena dice qué le pasará. Todo lo que se puede crear tiene una casilla, marcada.
5. Desmarque lo que prefiera dejar fuera y confirme. Por la API es `POST /api/import/home-assistant/{token}`, con `skip` para lo mismo.

Tras la primera importación, los dispositivos que hay detrás del broker MQTT se anuncian. Importe la misma copia una segunda vez, y cada regla que los esperaba sale lista. Puede volver a importar cuando añada un dispositivo. Una segunda importación sustituye lo que creó la primera y deja en paz todo lo que alguien escribió a mano.

## Los dispositivos a los que estaba conectado Home Assistant también llegan

Home Assistant guarda en la copia cada integración que tenía configurada (`.storage/core.config_entries`). Guarda la dirección y el acceso que usaba. Para las que HotLoop tiene driver, el plan lista una conexión por crear, y confirmar la crea:

| Integración de Home Assistant | En HotLoop |
|---|---|
| MQTT | El broker, tal como lo escucha HotLoop para el descubrimiento ([Descubrimiento MQTT](/es/iot/mqtt-discovery/)), con el id `ha-<host>` (puntos como guiones), con el mismo inicio de sesión y prefijo de descubrimiento, TLS cuando Home Assistant lo usaba, y cada dispositivo que anuncia se crea por sí solo |
| Shelly | Un dispositivo `shelly` en la misma dirección, con su contraseña si la tenía ([Dispositivos Shelly](/es/iot/shelly/)) |
| ONVIF | Un dispositivo `onvif` en la misma dirección, con su usuario y contraseña ([Cámaras ONVIF](/es/iot/onvif/)) |

Cada acceso se sella con la clave secreta de HotLoop antes de guardarse. No aparece en ningún plan ni en ninguna respuesta de la API, y nunca se escribe en un registro. Un HotLoop sin clave secreta no crea una conexión que lleve un acceso. El plan lo dice, y dice qué definir (`HOTLOOP_SECRET_KEY_FILE`). Una conexión que HotLoop ya tiene, con el mismo broker o en la misma dirección, se deja como está. Las conexiones se crean primero, antes que las reglas.

HotLoop solo conoce los dispositivos que hay detrás de un broker cuando se anuncian. Eso ocurre después de crear la conexión, y por eso una segunda importación deja listas las reglas que esperaban. Empareja cada entidad por el `unique_id` que le dio Home Assistant, que el dispositivo vuelve a anunciar. Un Shelly o una cámara se convierte en dispositivo, y sus tags aparecen en el primer sondeo. Una regla que vigila una de sus entidades se empareja con la entidad de HotLoop con el mismo id de entidad. El plan lista toda entidad que no emparejó, con lo que hay que hacer.

Las integraciones para las que HotLoop no tiene driver (el protocolo propio de ESPHome, Hue, Zigbee, Z-Wave y Matter sin puente) se listan como antes, con la forma de traerlas.

## Cada dispositivo se empareja primero por su unique_id

El registro de Home Assistant da a cada entidad un `unique_id`. Un dispositivo que se anuncia al broker de HotLoop lleva el mismo. HotLoop empareja primero por eso, y en segundo lugar por el mismo `entity_id`. Una regla que vigilaba `light.kitchen` en Home Assistant vigila lo que HotLoop llame ahora a esa luz.

Una entidad sin coincidencia se lista con lo que hay que hacer con ella. Puede:

* Traer el dispositivo por MQTT.
* Añadir el Shelly o la cámara por dirección.
* Para un dispositivo Zigbee, Z-Wave, Matter o Thread, unirlo mediante su puente MQTT. Los puentes son Zigbee2MQTT, Z-Wave JS UI y un puente Matter.

## Las reglas, los scripts, las escenas y las áreas llegan, con sus disparadores y acciones

| En la copia | En HotLoop |
|---|---|
| `automations.yaml` | Una regla, id `ha_<id>`, con una descripción que empieza por "Imported from Home Assistant" |
| `scripts.yaml` | Un script con el mismo id |
| `scenes.yaml` | Un script, `scene_<name>`, que pone cada entidad en lo que registró la escena. Una regla que activa la escena lo llama |
| Registro de áreas | Un área en el árbol de equipos, y los dispositivos que Home Assistant tenía en ella colocados allí |
| Registros de entidades y dispositivos | El emparejamiento, y el área en la que se expande una acción "apagar las luces de la cocina" |

Disparadores que llegan:

* Estado, con `from`, `to` y `for`.
* Un disparador de estado sobre un atributo (`attribute`, con `from` y `to`).
* Estado numérico, con un límite, como un cruce.
* Hora del reloj y patrón de tiempo (horas y minutos).
* Sol, con un desfase.
* Una persona que llega a una zona o sale de ella.
* Arranque de Home Assistant, un tema MQTT y un webhook.

Las condiciones que llegan son estado, estado numérico, hora del día y día de la semana, y plantilla. Los `and`, `or` y `not` de esas también llegan.

Acciones que llegan:

* Una llamada a un servicio sobre entidades, o sobre las entidades de ese dominio de un área.
* Una llamada mediante `homeassistant.turn_on`, `turn_off` y `toggle`.
* `script.turn_on`, y llamar a un script por su nombre.
* `scene.turn_on`.
* Retardo.
* Una condición en mitad de una secuencia.
* `choose` e `if`.
* `repeat` con un recuento.
* `wait_template` con su tiempo de espera.
* `stop`.

La llamada necesita un servicio que tenga la entidad de HotLoop de ese dominio.

## Los nombres y los datos son los de HotLoop, así que cada llamada se traduce exactamente

Home Assistant y HotLoop escriben de forma distinta algunos servicios y sus datos. Cada llamada se traduce antes de hacerla, exactamente:

* `cover.open_cover` es `cover.open`.
* `cover.set_cover_position` es `cover.set_position`.
* Los servicios de válvula siguen el mismo patrón.
* El brillo de una luz es el de 0 a 100 de HotLoop. Viene de `brightness_pct` tal cual, y de `brightness` (0 a 255) escalado y redondeado.

Los datos para los que el servicio de HotLoop no tiene campo rechazan la regla, porque cambian lo que hace la luz. Ejemplos son un color, una temperatura de color y una transición. Una escena es el único sitio donde se dejan fuera en su lugar. La escena sigue fijando el brillo y el encendido o apagado. Las `notes` del plan dicen qué colores no fija.

## Las áreas se colocan en el árbol de planta

Cada área de la copia se convierte en un área del árbol de planta de HotLoop. Los dispositivos que Home Assistant tenía en ella se colocan allí cuando ya están en HotLoop. El paquete del hogar ([El paquete del hogar](/es/iot/home-pack/)) crea un panel para cada una. Un área que HotLoop ya tiene con ese nombre se une, no se duplica. Un dispositivo que alguien ya colocó, o que sigue a un dispositivo que alguien colocó, se queda donde está. Un área que todavía no tiene nada también se crea, y el plan lo dice. Vuelva a importar cuando los dispositivos ya estén.

## Las plantillas llegan como expresiones

HotLoop calcula una condición o un valor escrito como una sola `{{ expression }}` cuando se ejecuta la regla. Usa su propio lenguaje de expresiones. El importador lee:

* `states('light.kitchen')` y `is_state('light.kitchen', 'on')`, con una lista de estados.
* `has_value(...)`, `state_attr(...)`, `is_state_attr(...)` y `states.light.kitchen.state`.
* `now()` con `.hour`, `.minute`, `.day`, `.month`, `.year`, `.weekday()` y `.isoweekday()`.
* `trigger.entity_id`, `trigger.to_state.state` y `trigger.from_state.state`.
* `and`, `or`, `not`, comparaciones, `in`, `not in`, `is none`, aritmética, `~` y `x if y else z`.
* Los filtros `float` (con un valor por defecto), `int`, `round`, `abs`, `lower`, `upper`, `string` y `length`.

Toda entidad de una plantilla se nombra a las claras. El plan puede entonces decir en qué entidad de HotLoop se convirtió cada una. Un valor de una llamada a un servicio que es una plantilla entera se calcula cuando se ejecuta el paso. Un ejemplo es `brightness: "{{ states('sensor.lux') | int }}"`.

## Choose, if y repeat se convierten en scripts pequeños

La secuencia de HotLoop se ejecuta de arriba abajo, así que una rama se construye con lo que tiene. Las condiciones se calculan una vez, en el paso, en el orden en que las calcula Home Assistant. Cada rama se convierte en un script pequeño propio, `<rule>_b1`, `<rule>_b2`. El paso llama a cada uno y espera, y solo a la rama elegida se le dice que vaya. Una rama que cambia lo que lee una condición posterior no puede elegir una segunda rama. Los scripts se crean con la regla y llevan la marca de la importación. La siguiente importación los sustituye junto con todo lo demás.

Un `repeat` con un contador se escribe tantas veces como indica, hasta 20.

## Llegar a una zona y salir de ella

Llegar a una zona es que el estado de la persona pase a ser la zona. Salir es que cambie desde ella ([Presencia y el Hogar](/es/iot/presence/)). La persona de HotLoop está en la zona más pequeña que contiene el teléfono. Una persona que entra en una zona dentro de otra ha salido, por tanto, de la mayor según esa lectura. El plan lo dice. Una zona que HotLoop todavía no tiene hace que la regla espere.

## Lo que no adivina

Una cosa que HotLoop no puede decir exactamente rechaza el elemento entero, y el plan la nombra. Una regla que manda sobre un equipo se ejecutaría y haría lo que no debe si llegara con la mitad de sus pasos. Haría lo mismo con un disparador que se dispara por algo distinto de aquello por lo que se disparaba. Eso es peor que no llegar.

Estos son `unsupported`, con el motivo en el plan:

* Una plantilla que no es una sola expresión.
* Una plantilla que usa una función, un filtro o una variable fuera de la lista de arriba.
* Una `condition` o un `stop` (salvo uno que hace fallar la ejecución) dentro de un `choose` o un `if`. Home Assistant termina allí toda la ejecución, y una rama es un script que solo terminaría a sí mismo.
* `repeat` con `while`, `until` o `for_each`.
* `repeat` con un `count` con plantilla, un recuento fuera de 1 a 20, o `repeat.index`.
* `choose` o `if` anidados más allá del límite de profundidad de scripts.
* `parallel` y `wait_for_trigger`.
* Un `wait_template` sin tiempo de espera.
* Un disparador de atributo con tiempo de retención.
* Disparadores de dispositivo, evento, calendario y plantilla.
* Destinos de dispositivo y etiqueta.
* Cualquier clave de un disparador o una condición que el importador no lee. Una clave como `weekday` cambia lo que significa un disparador.

Tres estados más:

* **waiting**: se convierte, pero nombra una entidad que HotLoop todavía no tiene. Añada el dispositivo y vuelva a importar.
* **exists**: HotLoop tiene una regla o un script con ese id que no creó una importación. Es suyo y se queda como está.
* **ready**: exacto, con todas las entidades encontradas. Confirmar lo crea.

Una regla llega armada salvo que Home Assistant la tuviera desactivada. Algunas cosas difieren sin detener la importación, y el plan lo dice en `notes`:

* Un disparador de estado sin `attribute` sigue el estado, no los atributos.
* Un horario se ejecuta en el minuto.
* Un webhook vive en el `/api/webhook/<id>` de HotLoop.

## Las copias protegidas se abren con la contraseña que envía

Una copia hecha con contraseña está cifrada, y HotLoop la lee con esa contraseña. Lee SecureTar versiones 1, 2 y 3, que son todas las copias que ha escrito Home Assistant. Envíe la contraseña con el archivo. El diálogo tiene un campo para ella, y por la API es la cabecera `X-Backup-Password`. La contraseña abre el archivo y no se guarda en ningún sitio. Una contraseña incorrecta se rechaza por su nombre, antes de leer nada.

## Permisos: la importación es de un administrador

Crear una regla es `automations.write` y crear un script es `scripts.write`. La importación necesita los dos, así que es de un administrador. Cada regla y script entra por las mismas comprobaciones que uno que guarda una persona. La regla se compila primero, y lo que escribe pasa por la puerta de escritura como cualquier otra regla.

El plan se conserva 30 minutos, para la persona que lo subió, y se usa una sola vez.
