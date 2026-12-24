---
title: "Notas de versión: HotLoop Cascade 1.9.5"
description: "Qué trae HotLoop Cascade 1.9.5, qué cambia al actualizar y qué conviene leer antes de tocar una planta en marcha."
sidebar:
  label: "1.9.5"
---

## Qué es esto

La 1.9.5 hace que un volumen montado en /data funcione sin más. La imagen guarda sus datos en /data, así que la base de datos, la clave y los archivos van al volumen que le diste, sin ningún ajuste que recordar.

## Qué cambió

- **Datos en /data por defecto.** La imagen es dueña de /data para el usuario sin privilegios, así que un volumen con nombre o una carpeta montada ahí lo guarda todo sin HOTLOOP_CASCADE_DATA_DIR.
- **Las instalaciones existentes conservan sus datos.** Una instalación con su base de datos o su clave en la carpeta antigua del directorio personal sigue leyéndolas, y HOTLOOP_CASCADE_DATA_DIR sigue mandando cuando lo defines.
- **La página de identidad.** El documento de descubrimiento SCIM nombra la página de identidad en hotloop.io/docs, que responde 200.

## Actualizar y volver atrás

Sin migraciones. `helm upgrade` a la 1.9.5, o deje que `:stable` actualice las unidades Quadlet. Volver a la 1.9.4 es seguro, porque nada cambió en la base de datos.
