---
title: "Notas de versión: HotLoop core 4.27.0"
description: "Qué trae HotLoop core 4.27.0, qué cambia al actualizar y qué leer antes de tocar una planta en marcha."
sidebar:
  label: "4.27.0"
---

Un hogar tiene gente. La 4.27.0 añade roles de hogar (adult, kid y guest). Añade llamadas que hace el asistente de voz como la persona que habló. Añade presencia, para que un teléfono diga dónde está su persona. Las tarjetas de Glass eligen su tag en un árbol de tags. El historiador de InfluxDB se configura desde el chart. El chart admite sidecars.

## Qué cambió

- **Roles de hogar.** Un kid manda luces, ventiladores e interruptores y lee las habitaciones. Un guest manda luces. Un adult hace lo que hace un operator y ve dónde está el hogar.
- **Llamadas como la persona que habló.** El asistente de voz actúa por una persona con los permisos de esa persona, y su nombre queda en la auditoría.
- **Presencia.** Las entidades `person` y `zone` siguen a cada teléfono, para reglas como «cuando Kim llega a casa».
- **Un árbol de tags en las tarjetas de Glass.** Las tarjetas de valor, indicador, consigna y tendencia se vinculan a un tag eligiéndolo.
- **InfluxDB desde el chart, y la ruta del árbol como el tag `uns`.**
- **Sidecars en el chart.** `extraContainers`, `extraVolumes` y `shareProcessNamespace`.

## Cambios en la API

Rutas nuevas: `GET /api/presence`, `PUT /api/presence/zones`, `PUT /api/presence/persons` y `POST /api/presence/report`. Permisos nuevos: `presence.read`, `presence.report`, `presence.write`, `users.actas` y `values.write.<domain>`. Véase [la API HTTP](/es/iot/api/).

## Actualizar desde la 4.26.5

Un simple `helm upgrade`. Sin migración, sin secreto nuevo, sin cambios de valores por defecto para una cuenta existente.
