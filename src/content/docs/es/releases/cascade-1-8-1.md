---
title: "Notas de versión: HotLoop Cascade 1.8.1"
description: "Qué trae HotLoop Cascade 1.8.1, qué cambia al actualizar y qué conviene leer antes de tocar una planta en marcha."
sidebar:
  label: "1.8.1"
---

## Qué es esto

La 1.8.1 hace que las conexiones del cliente MCP sean tan fuertes como pueden ser. Cuando un workflow llama a otro servidor MCP por TLS, Cascade ahora ofrece ML-KEM-1024 con P-384 como intercambio de claves poscuántico y descarta los híbridos más pequeños, de modo que un servidor cumple el intercambio más fuerte o la conexión usa las curvas clásicas. La página de MCP dice lo mismo.

## Actualizar y volver atrás

Sin migraciones. `helm upgrade` a la 1.8.1, o deje que `:stable` actualice las unidades Quadlet. Volver a la 1.8.0 es seguro, porque nada cambió en la base de datos.
