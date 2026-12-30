---
title: "Notas de versión: HotLoop core 4.34.0"
description: "Qué trae HotLoop core 4.34.0, qué cambia al actualizar y qué leer antes de tocar una planta en marcha."
sidebar:
  label: "4.34.0"
---

Glass dibuja con un toque su propio teclado en pantalla, teclado numérico y teclado de PIN en los 14 idiomas, así que un panel que ejecuta Firefox en modo quiosco no necesita teclado propio. Ajustes tiene una tarjeta Teclado con Automático, Siempre o Apagado para la pantalla que tiene delante, y la dirección de un panel como `/?screen=press&keys=off` lo fija solo para ese panel. El teclado sigue visible durante una pulsación lenta, así que el clic cae donde apuntó. El driver S7 atiende tags nuevos en una conexión activa, escrituras por bloque, escrituras de un solo bit que cambian solo ese bit y bytes sin procesar, mientras que cada lectura y escritura del Gateway ejecuta el mismo código de antes. Flow envía sus escrituras por la misma puerta de escritura y el mismo registro de auditoría que el Gateway, porque esa puerta ahora vive en driverkit. Una app del teléfono igual que la app web. Ahora tiene la pantalla Vision, el mosaico de máquina, las cuadrículas de bits, los televisores de pared, los brokers MQTT, los destinos del historiador, los certificados OPC UA, la escalada de alarmas, los blueprints, los protocolos, los sitios, los eventos y los usuarios. Una alarma levantada sobre los tags de una cámara ahora lleva la captura de esa cámara.

Ejecute un simple `helm upgrade`, y cada ajuste y cada lectura se conservan. No hay migraciones nuevas.
