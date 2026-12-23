---
title: "Notas de versión: HotLoop core 4.32.10"
description: "Qué trae HotLoop core 4.32.10, qué cambia al actualizar y qué leer antes de tocar una planta en marcha."
sidebar:
  label: "4.32.10"
---

Una alarma en un clúster de tenant llega a un teléfono. Cuando EmberNet ha creado la identidad Flux de la versión, HotLoop ejecuta el túnel Flux de EmberNet junto a la aplicación, y el canal de mensaje de texto llama a su sistema telefónico a través de él, con la dirección ya rellenada. Nada que cablear a mano.

Una instalación sin identidad Flux arranca y funciona exactamente como antes, sin túnel y sin textos. El túnel aparece solo cuando existe la identidad.

Actualice con un simple `helm upgrade`. Sin migración y sin secreto nuevo.
