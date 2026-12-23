---
title: "Notas de versión: HotLoop for CODESYS 0.3.13"
description: "El chart envuelve HotLoop 4.27.1. El volumen de grabaciones de cámara se enlaza al almacenamiento propio del nodo. Las imágenes incluyen amd64, arm64 y arm/v7."
sidebar:
  label: "0.3.13"
---

## Qué cambió

- El chart envuelve HotLoop 4.27.1, tres versiones menores después de 0.3.12.

- Cinco volúmenes se enlazan a local-path sin nada que configurar: la base de datos, el certificado OPC UA, la cola de reenvío, las copias de seguridad y las grabaciones de cámara.

- La imagen de HotLoop incluye amd64, arm64 y arm/v7.

HotLoop 4.27.1 llega a su nodo CODESYS con sus grabaciones de cámara. Se enlazan al almacenamiento propio del nodo como los otros cuatro volúmenes, así que nada espera una clase de almacenamiento que nadie creó.

0.3.13 se instaló en un clúster real junto a un runtime CODESYS real en la red del nodo. El provisioner creó el dispositivo, su alarma y su pantalla sin ningún paso manual. Las variables del PLC se leyeron bien, y los dos pods y el runtime volvieron por sí solos tras borrarlos.

Instálelo desde hotloop.io/hotloop-codesys/ o desde el EmberCORE App Store.
