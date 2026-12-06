---
title: "Notas de versión: HotLoop core 4.25.5"
description: "Qué trae HotLoop core 4.25.5, qué cambia al actualizar y qué leer antes de tocar una planta en marcha."
sidebar:
  label: "4.25.5"
---

Un panel PC abre su pantalla Glass en segundos en una planta con noventa pantallas, una pantalla cabe en su display con su barra inferior completa, y un reinicio ya no espera a un cliente MQTT perdido.

## Qué cambió

- **Un panel PC abre su pantalla rápido.** Una planta con noventa pantallas generaba una lista de 17 MB que cada página leía para dibujar el selector de pantallas y que después guardaba por si se perdía la conexión. Ahora la lista del selector no lleva las tarjetas de ninguna pantalla, así que un panel lee la pantalla que nombra y unos pocos kilobytes, y un panel PC no guarda nada para una conexión perdida, porque no tiene ninguna que perder.
- **Una pantalla cabe en su display.** En un panel PC la página se escala para caber dentro del display, centrada, de modo que una barra de botones en la parte inferior nunca se corta, a 1920 por 1080 o a cualquier otro tamaño.
- **El broker integrado se detiene limpiamente.** Un cliente que se conectó mientras el broker se detenía ahora también se desconecta, así que un reinicio o una actualización no lo espera.

## Actualizar desde la 4.25.3

Un `helm upgrade` normal. Sin migración, sin secreto nuevo y sin cambios en los valores por defecto.
