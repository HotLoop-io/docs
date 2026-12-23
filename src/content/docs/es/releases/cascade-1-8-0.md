---
title: "Notas de versión: HotLoop Cascade 1.8.0"
description: "Qué trae HotLoop Cascade 1.8.0, qué cambia al actualizar y qué conviene leer antes de tocar una planta en marcha."
sidebar:
  label: "1.8.0"
---

## Qué es esto

La 1.8.0 da al editor un teclado de verdad. Pulse Ctrl+K (Cmd+K en Mac) desde cualquier pantalla y una paleta le lleva a Workflows, Executions, Insights, Variables, Credentials, Projects o cualquier página de ajustes escribiendo unas pocas letras. Pulse / para saltar al cuadro de búsqueda de la pantalla en la que está. Pulse ? y se listan todas las teclas que entiende la pantalla, en su idioma.

## Trabajar un workflow con las teclas

Haga clic en un paso y cópielo, córtelo o péguelo con Ctrl+C, Ctrl+X y Ctrl+V. La copia va al portapapeles real, así que se pega en otro workflow. Ctrl+D duplica el paso junto al original. Ctrl+Z deshace, Ctrl+Shift+Z y Ctrl+Y rehacen, y una ráfaga de escritura es un paso atrás, no una letra. Las flechas empujan el paso seleccionado, con Shift para un movimiento mayor. Delete lo elimina, Ctrl+S guarda y Escape suelta la selección.

## Escape cierra lo que está arriba

El menú Settings y la paleta se cierran con Escape y devuelven el foco al botón desde el que los abrió. Nada de esto se activa mientras escribe en un campo, y no se toma ningún atajo del navegador.

## Actualizar y volver atrás

Sin migraciones. `helm upgrade` a la 1.8.0, o deje que `:stable` actualice las unidades Quadlet. Volver a la 1.7.3 es seguro, porque nada cambió en la base de datos. El texto de la licencia en la imagen ahora incluye la sección de materiales protegidos, con la misma redacción que el resto de HotLoop.
