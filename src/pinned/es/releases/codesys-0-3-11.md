---
title: "Notas de versión: HotLoop for CODESYS 0.3.11"
description: "El servidor OPC UA, el store and forward, el broker MQTT y la copia de seguridad están activos."
sidebar:
  label: "0.3.11"
---

## Qué cambió

- El servidor OPC UA está activo. Un SCADA, un HMI o un historiador lee los tags de HotLoop, y el dashboard de EmberNet lee la salud de la caja. Se exige inicio de sesión, sin sesión anónima.

- El store and forward está activo. Dale un host Sparkplug y cada lectura se guarda en disco mientras el host no está. Se envía en orden cuando vuelve.

- El broker MQTT está activo, listo para los accesos que crees en HotLoop.

- La copia de seguridad está activa: una instantánea cada 24 horas en el volumen propio del chart, conservando las últimas 7.

- Instálalo desde hotloop.io/hotloop-codesys/ o desde el EmberCORE App Store. Una actualización desde 0.3.10 conserva tu base de datos.

Comparte lo que lee HotLoop con tu SCADA, tu host Sparkplug y una copia diaria. No hay nada que configurar. La 0.3.11 activa las cuatro piezas que usa una planta. Cada una funciona en cuanto instalas el chart.

Se instaló en un clúster real junto a un runtime real de CODESYS. Cada pod subió listo. Un cliente inició sesión en el servidor OPC UA y leyó los tags. El broker rechazó a un cliente sin acceso y dejó publicar y recibir a uno con acceso. Se escribió una copia de seguridad, y el store and forward guardó su cola en disco mientras su host no estaba. Una actualización desde 0.3.10 conservó la base de datos y arrancó las cuatro.
