---
title: "Notas de versión: HotLoop core 4.26.3"
description: "Qué trae HotLoop core 4.26.3, qué cambia al actualizar y qué leer antes de tocar una planta en marcha."
sidebar:
  label: "4.26.3"
---

La 4.26.3 incluye la 4.26.2, la 4.26.1 y la 4.26.0 y todo lo que traen. Ninguna de las tres llegó a `:stable`. También corrige la preparación de pruebas que detuvo la 4.26.2 antes de publicarse.

## Qué cambió

- **Las funciones de energía, cámaras, radios, protocolos e historiador** de la 4.26.0 a la 4.26.2 llegan aquí. Obtiene la importación de copias de seguridad del hogar inteligente y el paquete del hogar, los medidores de energía y la grabación de cámaras. Obtiene el asistente de Matter, Thread, Zigbee y Z-Wave. Obtiene la biblioteca de protocolos firmada con Draft with AI y el descubrimiento de adaptadores serie. Obtiene AWS IoT Core con TLS mutuo y los historiadores de Event Hubs, Fabric y S3.

## Actualizar desde 4.25.7

Un `helm upgrade` simple. Las migraciones `0033` a `0036` solo añaden. Ningún secret nuevo, ningún valor por defecto cambiado.
