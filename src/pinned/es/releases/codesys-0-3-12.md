---
title: "Notas de versión: HotLoop for CODESYS 0.3.12"
description: "El chart envuelve HotLoop 4.24.7. HotLoop funciona en la red propia del nodo. OPC UA está en el 4840 sin nada que configurar."
sidebar:
  label: "0.3.12"
---

## Qué cambió

- El chart envuelve HotLoop 4.24.7. Cada función tiene un solo nombre. El Service de OPC UA está en el 4840.

- HotLoop funciona por defecto en la red propia del nodo. Oye el multicast de un publicador OPC UA PubSub en las tarjetas del nodo.

- El servidor OPC UA escucha en el 4850 y el Service publica el 4840. El runtime conserva su propio 4840 en el nodo.

- Los canales de Gotify y Discord están activos, y el pod ya no espera un secret que nadie creó.

Tu runtime conserva su propio 4840 en el nodo. Tus clientes leen las variables del PLC por el Service de HotLoop en el 4840. HotLoop oye el multicast de tu publicador en las tarjetas propias del nodo.

La 0.3.12 se instaló en un clúster real junto a un runtime real de CODESYS en la red del nodo. El provisioner creó el dispositivo, su alarma y su pantalla sin ningún paso manual. Un cliente leyó las variables del PLC por el Service en el 4840. El broker, la copia de seguridad y el store and forward funcionaron sin reinicios. El servidor OPC UA propio del runtime respondió en el 4840 del nodo todo el tiempo.

Instálalo desde hotloop.io/hotloop-codesys/ o desde el EmberCORE App Store. ¿Ya ejecutas un broker en el 1883? Fija también `hotloop-edge.broker.port` a un puerto libre.
