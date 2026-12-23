---
title: "Notas de versión: HotLoop core 4.32.14"
description: "Qué trae HotLoop core 4.32.14, qué cambia al actualizar y qué leer antes de tocar una planta en marcha."
sidebar:
  label: "4.32.14"
---

Esta es la primera versión con los cambios de la 4.32.11 a la 4.32.13: esos números de versión nunca se publicaron. Un Edge sigue haciendo funcionar su máquina cuando falla su enlace de subida. Con el broker caído, inalcanzable, rechazando el puerto o tragándose la conexión, Edge arranca en pocos segundos en lugar de medio minuto, sirve sus pantallas, alarmas y servidor OPC UA, y guarda cada lectura hasta que el enlace las acepta. Cuando un broker responde y rechaza al Edge, Settings muestra «uplink refused» con el motivo, y el Edge sigue funcionando.

Las actualizaciones terminan. Una actualización de Gateway desde la 4.18.10, la 4.18.11 o la 4.22.1 ya no espera un volumen de snapshot que esas versiones nunca tuvieron. Cada escritura OPC UA queda en la auditoría de escrituras, incluidas las que rechaza un visualizador o una etiqueta de solo lectura. La pantalla Sites responde en seis segundos aunque el enlace de una planta esté caído, y un relé inalcanzable aparece como reachable false en la lista de la flota.

Un panel kiosk que cierra la sesión de una persona ya no borra el PIN de la siguiente. El emparejamiento Matter vuelve a intentarlo cuando el controlador informa de un intento fallido.

Actualice con un simple `helm upgrade`. Sin migración y sin secreto nuevo.
