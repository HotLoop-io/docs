---
title: "Notas de versión: HotLoop core 4.32.8"
description: "Qué trae HotLoop core 4.32.8, qué cambia al actualizar y qué leer antes de tocar una planta en marcha."
sidebar:
  label: "4.32.8"
---

Una alarma llega a un teléfono sin ninguna aplicación. Settings tiene un nuevo destino de mensaje de texto: introduzca el endpoint de su sistema telefónico EmberNet, el token que dio a este despliegue y los números a avisar, y cada alarma con la prioridad del canal llega como un texto corto con su prioridad, nombre, mensaje y origen.

Una ráfaga de alarmas se convierte en un solo texto que nombra las tres primeras y cuenta el resto, así que el teléfono vibra una vez y no cuarenta. Un número que falla nunca retiene a los demás. El chart toma los mismos ajustes en `notify.sms`, y el texto está disponible en cada idioma que habla HotLoop.

Actualice con un simple `helm upgrade`. Sin migración y sin secreto nuevo.
