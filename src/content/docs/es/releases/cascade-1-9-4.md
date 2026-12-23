---
title: "Notas de versión: HotLoop Cascade 1.9.4"
description: "Qué trae HotLoop Cascade 1.9.4, qué cambia al actualizar y qué conviene leer antes de tocar una planta en marcha."
sidebar:
  label: "1.9.4"
---

## Qué es esto

La 1.9.4 es la 1.9.2 también en arm64. Cada caja arm recibe ahora lo que las cajas amd64 ya tienen: respuestas que llegan mientras el modelo escribe, evals que puntúan un workflow antes de que un cambio se ponga en vivo, búsqueda en sus propios documentos con un filtro de permisos y un inicio de sesión que aguanta un parpadeo de la base de datos.

## Actualizar y volver atrás

Sin migraciones. `helm upgrade` a la 1.9.4, o deje que `:stable` actualice las unidades Quadlet. Volver a la 1.9.2 es seguro, porque nada cambió en la base de datos.
