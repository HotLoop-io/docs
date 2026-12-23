---
title: "Notas de versión: HotLoop Cascade 1.8.2"
description: "Qué trae HotLoop Cascade 1.8.2, qué cambia al actualizar y qué conviene leer antes de tocar una planta en marcha."
sidebar:
  label: "1.8.2"
---

## Qué es esto

La 1.8.2 es la 1.8.1 también en arm64. Una placa económica y cualquier otra caja arm reciben ahora la versión que las cajas amd64 ya tienen: el cliente MCP que ofrece ML-KEM-1024 con P-384 como su único intercambio poscuántico.

## Actualizar y volver atrás

Sin migraciones. `helm upgrade` a la 1.8.2, o deje que `:stable` actualice las unidades Quadlet. Volver a la 1.8.1 es seguro, porque nada cambió en la base de datos.
