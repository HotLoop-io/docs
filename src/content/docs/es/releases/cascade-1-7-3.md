---
title: "Notas de versión: HotLoop Cascade 1.7.3"
description: "Qué trae HotLoop Cascade 1.7.3, qué cambia al actualizar y qué conviene leer antes de tocar una planta en marcha."
sidebar:
  label: "1.7.3"
---

## Qué es esto

La 1.7.3 es la 1.7.1 también en arm64. Una placa económica y cualquier otra caja arm reciben ahora la versión que las cajas amd64 ya tienen, con Cascade como cliente MCP: pasos de agente que usan las herramientas de los servidores MCP que usted añada, la aprobación de una persona delante de las herramientas que elija y el paso MCP: call a tool. El código es el de la 1.7.1, el chart solo cambia su versión, y cada ajuste, ruta, pantalla y herramienta es la que tiene la 1.7.1.

## Actualizar y volver atrás

Sin migraciones. `helm upgrade` a la 1.7.3, o deje que `:stable` actualice las unidades Quadlet. Volver a la 1.7.1 es seguro, porque nada cambió en la base de datos.
