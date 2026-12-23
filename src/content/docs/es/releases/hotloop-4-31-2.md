---
title: "Notas de versión: HotLoop core 4.31.2"
description: "Qué trae HotLoop core 4.31.2, qué cambia al actualizar y qué leer antes de tocar una planta en marcha."
sidebar:
  label: "4.31.2"
---

Una actualización ya no se queda colgada en su propio gancho de instantánea.

- **Las actualizaciones terminan.** El Job de instantánea previo a la actualización no podía llegar a la base de datos a través de la política de red del chart, así que esperaba y retenía la actualización. Los charts del Gateway, de Edge y de IoT ahora le dejan pasar.
- **Actualizar desde la 4.31.1.** Un simple `helm upgrade` sobre el chart que instaló. Sin migración y sin secreto nuevo.

Las notas completas están en el README.
