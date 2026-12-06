---
title: "Importar una copia de Home Assistant"
description: "Suba la copia, lea el plan, confirme. Automatizaciones, scripts y escenas llegan como reglas y scripts de HotLoop, y cada dispositivo se empareja."
sidebar:
  badge:
    text: Next release
    variant: caution
---

:::caution[Disponible en la próxima versión]
HotLoop core 4.25.7 es la última versión y todavía no incluye lo que describe esta página. Una instalación de 4.25.7 no coincidirá con esta página.
:::

Traiga el hogar que construyó. Suba la copia de seguridad que hizo Home Assistant, lea lo que HotLoop hará con ella y confirme. Sus automatizaciones, scripts y escenas llegan como reglas y scripts de HotLoop, y cada dispositivo que conocía Home Assistant se empareja con la entidad que HotLoop ya tiene para él.

Es una lectura de un archivo. Nada de la copia se ejecuta, y HotLoop solo conserva los pocos archivos de configuración que necesita; la base de datos del recorder y los medios de la copia se saltan según pasa el archivo.

## Cómo se hace

1. En Home Assistant, haga una copia de seguridad sin contraseña (Ajustes, Sistema, Copias de seguridad) y descargue el `.tar`.
2. Apunte primero sus dispositivos a HotLoop, para que haya algo con lo que emparejar: los dispositivos MQTT al broker de HotLoop ([Descubrimiento MQTT](/es/iot/mqtt-discovery/)), los Shelly y las cámaras añadidos por dirección ([Dispositivos Shelly](/es/iot/shelly/), [Cámaras ONVIF](/es/iot/onvif/)).
3. `POST /api/import/home-assistant` con el `.tar` como cuerpo de la petición ([La API HTTP](/es/iot/api/)). No se crea nada. Obtiene un plan y un token.
4. Lea el plan. Cada regla, script y escena dice qué le pasará.
5. `POST /api/import/home-assistant/{token}` para crearlo, con `skip` para lo que prefiera dejar fuera.

Puede importar de nuevo cada vez que añada un dispositivo. Una segunda importación reemplaza lo que creó la primera y deja en paz todo lo que alguien escribió a mano.

## Cómo se empareja un dispositivo

El registro de Home Assistant da a cada entidad un `unique_id`. Un dispositivo que se anuncia al broker de HotLoop lleva el mismo, así que HotLoop empareja primero por ese y, en segundo lugar, por el mismo `entity_id`. Una regla que vigilaba `light.kitchen` en Home Assistant vigila como se llame ahora esa luz en HotLoop.

Una entidad sin pareja aparece en la lista con lo que hay que hacer: traer el dispositivo por MQTT, añadir el Shelly o la cámara por dirección o, para un dispositivo Zigbee, Z-Wave, Matter o Thread, unirlo a través de su puente MQTT (Zigbee2MQTT, Z-Wave JS UI, un puente Matter).

## Lo que pasa a HotLoop

| En la copia | En HotLoop |
|---|---|
| `automations.yaml` | Una regla, id `ha_<id>`, con una descripción que empieza por "Imported from Home Assistant" |
| `scripts.yaml` | Un script con el mismo id |
| `scenes.yaml` | Un script, `scene_<name>`, que pone cada entidad en lo que registró la escena. Una regla que activa la escena lo llama |
| Registros de entidades, dispositivos y áreas | El emparejamiento, y el área en la que se expande una acción "apagar las luces de la cocina" |

Disparadores: estado (con `from`, `to` y `for`), estado numérico (un límite, como cruce), hora del reloj, patrón de tiempo (horas y minutos), sol con un desfase, arranque de Home Assistant, tema MQTT, webhook.

Condiciones: estado, estado numérico, hora del día y día de la semana, y `and`, `or` y `not` de ellos.

Acciones: una llamada de servicio sobre entidades, sobre las entidades de un área de ese dominio, o mediante `homeassistant.turn_on`, `turn_off` y `toggle`; `script.turn_on` y llamar a un script por su nombre; `scene.turn_on`; retardo; una condición en medio de una secuencia. La llamada necesita un servicio que tenga la entidad de HotLoop de ese dominio.

## Lo que no adivina

Una sola cosa que HotLoop no puede expresar con exactitud rechaza el elemento entero, y el plan la nombra. Una regla que manda sobre equipos y llega con la mitad de sus pasos, o con un disparador que salta por algo distinto de lo que saltaba, se ejecutaría y haría lo incorrecto, que es peor que no llegar.

Por eso estos quedan como `unsupported`, con el motivo en el plan: plantillas Jinja en cualquier sitio (en una condición, un valor, un retardo), `choose`, `if`, `repeat`, `parallel`, `wait_template` y `wait_for_trigger`, disparadores de atributo, de dispositivo, zona, evento, calendario y plantilla, destinos de dispositivo y etiqueta, y cualquier clave de un disparador o condición que el importador no lea, porque una clave como `weekday` cambia lo que significa un disparador.

Tres estados más:

- **waiting**: se convierte, pero nombra una entidad que HotLoop todavía no tiene. Añada el dispositivo e importe de nuevo.
- **exists**: HotLoop tiene una regla o script con ese id que no creó una importación. Es suyo y se queda como está.
- **ready**: exacto, con todas las entidades encontradas. Confirmar lo crea.

Una regla llega armada salvo que Home Assistant la tuviera apagada. Algunas cosas difieren sin detener la importación, y el plan lo dice en `notes`: el disparador de estado de HotLoop sigue el estado, no sus atributos; una programación se ejecuta en el minuto; un webhook vive en `/api/webhook/<id>` de HotLoop.

## Copias protegidas

Una copia hecha con contraseña está cifrada. Haga una sin contraseña en Home Assistant e impórtela.

## Permisos

Crear una regla es `automations.write` y crear un script es `scripts.write`; la importación necesita ambos, así que es cosa de un administrador. Cada regla y script entra por las mismas comprobaciones que uno que guarda una persona: la regla se compila primero, y lo que escribe pasa por la puerta de escritura como el de cualquier otra regla.

El plan se conserva 30 minutos, para la persona que lo subió, y se usa una sola vez.
