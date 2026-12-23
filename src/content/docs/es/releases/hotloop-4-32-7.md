---
title: "Notas de versión: HotLoop core 4.32.7"
description: "Qué trae HotLoop core 4.32.7, qué cambia al actualizar y qué leer antes de tocar una planta en marcha."
sidebar:
  label: "4.32.7"
---

Un sitio que pierde su enlace conserva cada lectura, y ahora el historial del Gateway también las conserva. Cuando un Edge reconecta y envía lo que guardó, el Gateway archiva cada lectura en el momento en que se tomó, de modo que una tendencia a través de una caída es una sola línea sin cortes. El valor en vivo sigue siendo lo que el sitio lee ahora.

Una estación remota ejecuta HotLoop Edge desde systemd en la propia caja, así que sigue leyendo y registrando sin ningún enlace. La nueva unidad de estación abre los puertos serie y USB de la caja y activa las escrituras, y su instalador prepara los secretos desde la imagen que ya está en el disco. Archivos de etiquetas listos traen un cargador solar Victron y una derivación de batería por VE.Direct, ya escalados a voltios y amperios. Dieciséis alarmas y cuatro informes programados también se cargan desde archivos, así que solo ajusta los límites de alarma en la pantalla Alarms para su banco de baterías.

Actualice con un simple `helm upgrade`. Sin migración y sin secreto nuevo.
