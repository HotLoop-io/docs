---
title: "Notas de versión: HotLoop core 4.28.0"
description: "Qué trae HotLoop core 4.28.0, qué cambia al actualizar y qué leer antes de tocar una planta en marcha."
sidebar:
  label: "4.28.0"
---

El espacio de nombres unificado. El diseñador de espacios de nombres de EmberCORE guarda un modelo de la planta (empresa, sitio, área, línea y celda) y lo envía a todos los HotLoop del tenant. Un nodo edge que tiene el modelo nombra cada etiqueta que coloca por su dirección en el árbol y lleva la unidad y la calidad de la etiqueta, de modo que el broker, el historial y Glass llaman a un punto con el mismo nombre. El historiador InfluxDB escribe esa dirección como la etiqueta `uns` junto a `device_id` y `tag_name`.

- **Nada que activar.** Un nodo al que no se envía ningún modelo publica exactamente como antes. Un modelo que no se puede interpretar se ignora y se registra, y un mensaje retenido vacío retira el modelo.
- **De dónde viene el modelo.** EmberCORE lo publica retenido en `<tenant>/_uns/model`; el nodo se suscribe al conectarse, así que uno que se reinicia recibe el último modelo al instante. Las etiquetas se colocan según los enlaces que guarda el diseñador, escritos como filtros `device/tag`.
- **El servidor OPC UA se reinicia limpiamente.** Libera su puerto antes de que Stop termine, así que un reinicio en el mismo puerto ya no falla con address already in use.
- **Actualizar desde la 4.27.1.** Un simple `helm upgrade`. Sin migración, sin secreto nuevo y sin cambios en la API. Vea [Edge publish](/es/edge/edge-publish/).
