---
title: "Hoja de ruta de Transmitter"
description: "Lo que HotLoop Transmitter ofrece hoy, versión por versión, del primer bloque publicador a las tramas delta."
---

Lo que HotLoop Transmitter ofrece hoy, versión por versión.

## Publicado en 1.3.0

* Marcas de tiempo al milisegundo, a partir de la hora de alta resolución del reloj. `bHighResTimestamp` vuelve a los segundos completos.
* Campos WSTRING, enviados como UTF-8 en Variant y RawData (`AddWString`).
* Un estado por campo, para que un valor Bad se envíe como Bad (`SetStatus`).
* Varios DataSetMessages en un NetworkMessage, con el array Sizes, de modo que un datagrama pueda llevar más de un writer (`AddDataSet`).
* Data Delta Frames y mensajes KeepAlive, para reducir los bytes de un conjunto de datos casi estable. Se activa con el ajuste `bDeltaFrames`.

## Publicado en 1.2.0

* HotLoop Alarms (`alarms/`), una biblioteca que lee las alarmas activas, en espera y reconocidas del propio gestor de alarmas de CODESYS en variables simples y ejecuta el acuse que HotLoop escribe de vuelta. Se ejecutó en el runtime real 4.22.0.0 y la lista de alarmas de HotLoop la leyó.

## Publicado en 1.1.0

* Marcas de tiempo de DataSetMessage y NetworkMessage tomadas del reloj de tiempo real del PLC, activadas por defecto; `bTimestamp` las desactiva.
* La biblioteca como `.package` de CODESYS, que se instala con el CODESYS Installer.

## Publicado en 1.0.0

* Un bloque publicador, `FB_HLTX_Publisher`: un NetworkMessage por intervalo de publicación, un DataSetMessage, un Data Key Frame, UADP sobre UDP, desde Structured Text sobre SysSocket.
* Codificaciones de campo Variant y RawData.
* Campos BOOL, SINT, USINT, INT, UINT, DINT, UDINT, LINT, ULINT, REAL, LREAL, STRING y TIME, y arrays de todos ellos salvo STRING, en ambas codificaciones.
* Destinos unicast y multicast, publisher id, writer group id, dataset writer id, intervalo de publicación, versión de grupo y versión de configuración, todos como entradas del bloque.
* Un envío no bloqueante, un coste acotado por llamada, contadores de enviados, rechazados y omitidos, y un estado de error que nunca provoca un fallo de la aplicación.

## Lo siguiente

- **El runtime CODESYS ARM64.** Transmitter funcionará como una aplicación en un runtime CODESYS Control for Linux ARM64, descargada desde el IDE a un dispositivo arm64.
- **Más runtimes y CPU de CODESYS.** El publicador funcionará en más runtimes y familias de procesadores de CODESYS, junto al runtime Control for Linux SL 4.22.0.0 en el que funciona hoy.
- **CPU big-endian.** Transmitter publicará valores correctos desde procesadores big-endian.
- **Multicast por una red de planta.** El publicador enviará a un grupo multicast que leen receptores de otros equipos y otros segmentos.
- **El nodo de un cliente.** Transmitter funcionará en el nodo PLC de un cliente, publicando los valores de esa planta en HotLoop.
