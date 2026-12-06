---
title: "Notas de versión: HotLoop Cascade 1.6.2"
description: "Qué trae HotLoop Cascade 1.6.2, qué cambia al actualizar y qué conviene leer antes de tocar una planta en marcha."
sidebar:
  label: "1.6.2"
---

## Qué es esto

1.6.2 da a dos cosas de Cascade los nombres que HotLoop usa en todas partes. El lugar donde viven sus inicios de sesión, claves y tokens guardados es el Credential vault, en el menú y en su página. La comprobación que cruza cada escritura en la planta es Safe writes, en la ayuda del paso de escritura de HotLoop y en lo que el servidor MCP dice a un agente. Los catorce idiomas lo dicen, y el motor, la API, el formato de archivo y cada ajuste son los de 1.6.1.

## Actualizar y volver atrás

Sin migraciones. Ejecute `helm upgrade` a 1.6.2, o deje que `:stable` actualice las unidades Quadlet. Volver a poner 1.6.1 es seguro, porque nada cambió en la base de datos.
