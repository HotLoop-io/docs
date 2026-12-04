---
title: "Notas de versión: HotLoop core 4.24.6"
description: "Qué trae HotLoop core 4.24.6, qué cambia al actualizar y qué leer antes de tocar una planta en marcha."
sidebar:
  label: "4.24.6"
---

Cada función tiene un solo nombre, el mismo en el menú, en las pantallas, en el texto de ayuda y en hotloop.io.

## Qué cambió

- **Un nombre por función en el menú.** Alarm management, Automation rules, Rule blueprints, Procedures, Setpoint recipes, Energy monitoring, Equipment entities, Plant tree, Multi-site roll-up, Agent access y The Board. La vista Discovered de la pantalla Devices se llama Device discovery.
- **Las piezas dentro de una función dicen el mismo nombre.** Un script es un procedure allí donde se elige, se ejecuta o se construye uno. Un helper es un operator value. El árbol de equipos es el plant tree dondequiera que una pantalla lo menciona. Alarm shelving y Alarm paging nombran esas dos partes en su texto de ayuda, y toda escritura pasa por Safe writes, el nombre con el que responde la puerta de escritura en cada aviso.
- **La línea del registro del operador.** La nota que deja una configuración de dispositivo cuando su primera pantalla Glass no se pudo guardar dice pantalla Glass, el último lugar donde quedaba la palabra antigua.
- **Los OPC UA Services se quedan en el 4840.** Los charts de Edge y Gateway publican el servidor OPC UA a través del Service de la versión y de `<release>-opcua` en `opcuaServer.service.port` (4840 por defecto), con el puerto de destino en el puerto con nombre del contenedor. Mover el servidor al 4850 en la red del nodo, junto a un runtime de CODESYS que ocupa el 4840, ya no deja en blanco el Task Manager del dashboard. Los comentarios de los brokers en los valores del chart ahora dicen que el broker arranca sin usuarios.
- **Los catorce idiomas.** Las palabras que rodean cada nombre se traducen con sencillez al español, francés, italiano, alemán, noruego, búlgaro, griego, coreano, japonés, vietnamita, hindi, chino y árabe a partir de la base terminológica común de HotLoop. Safe writes sigue siendo Safe writes en todos los idiomas, igual que Glass sigue siendo Glass.

## Migraciones

Ninguno.

## Cambios en la API

Ninguno. No cambió ninguna ruta, permiso, ajuste, tabla de base de datos, nombre de herramienta MCP, archivo de pantalla ni clave de configuración. `/api/scripts`, `scripts.run`, `/api/equipment`, `call_script`, `script:<id>`, `HOTLOOP_NOTIFY_ENABLED` y el resto siguen como estaban, así que todo script, marcador, agente y archivo guardado sigue funcionando.

## Actualizar desde la 4.24.5

Un `helm upgrade` normal. Sin migración y sin secreto nuevo.
