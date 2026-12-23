---
title: "Notas de versión: HotLoop core 4.32.3"
description: "Qué trae HotLoop core 4.32.3, qué cambia al actualizar y qué leer antes de tocar una planta en marcha."
sidebar:
  label: "4.32.3"
---

Los charts del Gateway y de Edge montan el host con propagación HostToContainer. Cuando un nodo suelta un volumen que usaba otra aplicación, como un volumen Longhorn cuyo pod se movió, HotLoop también lo suelta, así que el volumen se desengancha y la aplicación arranca en su nuevo nodo. Actualice con un simple `helm upgrade`. Sin migración y sin secreto nuevo.
