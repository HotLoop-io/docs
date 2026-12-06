---
title: "Notas de versión: HotLoop core 4.25.3"
description: "Qué trae HotLoop core 4.25.3, qué cambia al actualizar y qué leer antes de tocar una planta en marcha."
sidebar:
  label: "4.25.3"
---

La pantalla Entities se abre rápido en una planta de once mil puntos, y esta versión incluye todo lo que cambió la 4.25.2: una planta con noventa pantallas Glass encuentra cualquiera de ellas en dos pasos, los botones de cada barra se ven completos en todos los idiomas, una alarma se lee en un teléfono, la cabecera saluda a quien inició sesión, y un puerto de switch que HotLoop apaga se queda apagado.

## Qué cambió

- **La pantalla Entities se abre rápido en una planta grande.** Antes, cada mosaico recorría todas las entidades de la planta para encontrar las alarmas que la vigilan. Ahora las alarmas se buscan una sola vez, así que la pantalla se abre en unas dos terceras partes del tiempo en una planta de once mil puntos.
- **La barra de pantallas Glass admite cualquier número de pantallas.** Las pantallas van en una sola fila que se desplaza, la pantalla abierta se mantiene a la vista, y **All screens** abre una búsqueda que encuentra una pantalla mientras escribe. Import y New Glass screen se quedan en una sola línea con cualquier ancho y en los catorce idiomas, y en un teléfono la fila deja su lugar a la búsqueda. La barra de The Board funciona igual.
- **La barra superior nunca tapa lo que hay debajo.** Cuando la barra superior se parte en varias líneas para dar cabida a palabras largas, la página de abajo sigue su altura real, de modo que todos los botones de debajo quedan al alcance tanto en una tablet como en un escritorio.
- **Las alarmas se leen en un teléfono.** En una pantalla estrecha, el banner de alarmas pone la alarma en su propia fila y los contadores y Acknowledge debajo, de modo que el texto de la alarma siempre está a la vista.
- **Las pantallas importadas saben quién inició sesión.** Una pantalla de Perspective que muestra a la persona con sesión iniciada, o comprueba sus roles, lee a la persona que inició sesión en HotLoop.
- **El worker sin conexión se mantiene ligero.** Guarda una respuesta consultada una vez cada treinta segundos en lugar de en cada consulta, así que una pantalla Glass abierta todo el día cuesta una fracción de un núcleo en el dispositivo que la muestra.
- **Se confirma la escritura en un puerto de UniFi.** Cuando HotLoop apaga o enciende el puerto de un switch, vuelve a leer lo que la consola dejó establecido y repite el cambio hasta que se mantiene, o informa de que no lo hizo.

## Actualizar desde la 4.25.1

Un `helm upgrade` normal. Sin migración, sin secreto nuevo y sin cambios en los valores por defecto.
