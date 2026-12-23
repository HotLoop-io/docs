---
title: "Notas de versión: HotLoop for CODESYS 0.3.9"
description: "Un perfil puede traer varias pantallas, y las alarmas propias de un PLC llegan a la lista de alarmas de HotLoop. El chart ejecuta HotLoop 4.24."
sidebar:
  label: "0.3.9"
---

## Qué cambió

- El chart envuelve HotLoop 4.24.0. Muestra en la lista de alarmas las alarmas propias de un PLC de CODESYS y dibuja pantallas como P&IDs.

- El provisioner 0.4.1 acepta una lista de pantallas, así que un proyecto con varias páginas WebVisu vuelve completo.

- Los tags del perfil de ejemplo usan el índice de campo de OPC UA PubSub, así que el dispositivo que crea se conecta al instante.

Trae cada página WebVisu y ve las alarmas de tu PLC en la lista que ya vigilas. La 0.3.10 incluye todo lo que añadió la 0.3.9, así que es la que debes instalar.
