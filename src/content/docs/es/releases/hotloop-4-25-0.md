---
title: "Notas de versión: HotLoop core 4.25.0"
description: "Qué trae HotLoop core 4.25.0, qué cambia al actualizar y qué leer antes de tocar una planta en marcha."
sidebar:
  label: "4.25.0"
---

Un proyecto de Ignition Perspective llega como Glass, con las mismas pantallas, los mismos faceplates y los mismos botones, y los botones escriben. Los niveles de seguridad deciden qué persona puede hacer qué escritura en qué equipo, y el servidor lo hace cumplir. Los paneles Glass ganan tendencias, material en movimiento, un banner de alarmas, temas claro y oscuro y diseños reales para teléfono.

## Qué cambió

- **Importación de Perspective.** Un proyecto de Perspective, desde una copia de seguridad del gateway o una exportación de proyecto, entra como paneles Glass. Cada vista conserva su diseño, componentes, colores, bindings, faceplates, popups con sus parámetros, docks, navegación y comprobaciones de rol. Las expresiones y los manejadores de eventos en Python llegan tal como se escribieron y se ejecutan en la página como los lee el servidor. Los tags que las pantallas escriben se marcan como escribibles, y el informe de importación enumera todo lo que no se pudo mapear. Nada se descarta en silencio. `POST /api/dashboards/import/perspective` y la herramienta MCP `perspective_import` hacen una simulación salvo que se indique lo contrario.
- **La tarjeta de panel Glass.** Una pantalla de operador completa en una sola tarjeta: bindings que siguen a la planta, botones que escriben mediante Safe writes, popups que se abren sobre la pantalla con los parámetros que les da quien los abre, docks y navegación entre paneles.
- **Elementos y diseños de panel.** Un sparkline ligado a un tag, material que fluye a lo largo de una línea, un banner de alarmas por prioridad con acuse de recibo, temas de panel claro y oscuro, un diseño pensado para teléfono, un faceplate para teléfono, cifras tabulares para los números que cambian y popups que se desplazan cuando son más altos que la pantalla.
- **Niveles de seguridad.** Niveles con nombre que una persona posee, definidos en Ajustes, Usuarios, y niveles que un tag exige para poder escribirse. El servidor comprueba cada escritura, desde cualquier pantalla, cliente o token, y la rechaza con `403` indicando los niveles que necesita. Los administradores cumplen todos los niveles, así que nadie pierde una escritura que ya tenía. La importación define los niveles a partir de las protecciones que usaban las pantallas antiguas.
- **Las plantas grandes abren rápido.** Equipment entities dibuja una ventana de tarjetas cada vez y deja que una búsqueda se asiente. En una planta con 11 840 tags, Equipment entities y Tags abren cada uno en menos de 15 segundos, donde antes ambos agotaban el tiempo.
- **OPC UA PubSub Security Key Service.** Las claves rotan y nadie las escribe a mano. Un Gateway o un Edge responde a `GetSecurityKeys` a través de su servidor OPC UA, activado por defecto, y su publicador y su suscriptor de PubSub siguen ese servicio o el de otro fabricante.
- **Arrays, estructuras y descubrimiento en PubSub.** El publicador envía un array o una estructura como un solo campo, construido a partir de varios tags. Un suscriptor pide a un publicador sus metadatos, endpoints y configuración de writers, y el publicador responde, comprobado con la pila .NET de la OPC Foundation.
- **Escrituras en el servidor OPC UA.** Un cliente escribe un tag escribible a través del servidor OPC UA, mediante Safe writes, con el mismo armado y la misma auditoría que cualquier otra escritura. El inicio de sesión con certificado X.509 viene activado por defecto en el binario y en los charts.
- **SNMP set y BACnet WriteProperty.** Un tag armado se escribe con un SNMP set o un BACnet WriteProperty mediante Safe writes, con prioridades BACnet y relinquish, comprobado en un agente real y un dispositivo real.
- **Restaurar una copia de seguridad en un gateway en marcha.** Un administrador restaura una copia con nombre mediante la API o MCP en una sola transacción. Una copia que el esquema no admite, o un fallo a mitad de camino, deja la base de datos como estaba.
- **Interruptores de servicio en Ajustes.** El servidor OPC UA, el store and forward, el broker y las copias de seguridad tienen cada uno un interruptor en la pantalla de ajustes, en los catorce idiomas.
- **UniFi.** HotLoop apaga y vuelve a encender el puerto de un switch a través de la consola, para cualquier puerto y para el dispositivo desconocido más reciente de una red OT. El Overview traza la descarga y la subida de cada WAN. La vigilancia OT conoce el puerto en el que se colocó un PLC por primera vez y genera una alarma cuando su cable aparece en otro puerto u otro switch, comprobado en un UDM Pro real.
- **El Service del broker se queda en el 1883.** Los charts de Gateway y Edge publican el broker en el 1883 y el 8883 sea cual sea el puerto en el que escucha el pod, de modo que un pod en la red del nodo junto al broker propio del nodo mantiene todos los clientes del clúster funcionando.

## Migraciones

- `0031_unifi_known_home`: dónde pertenece un cliente UniFi vigilado.
- `0032_security_levels`: `users.levels` y `tags.write_levels`.

Ambas solo añaden. Un rollback a la 4.24.7 funciona sobre el esquema nuevo; se probó así.

## Cambios en la API

- Nuevo: `POST /api/dashboards/import/perspective`, `GET /api/panels`, `GET /api/panels/compile`, `GET /api/tags/kinds`, `POST /api/backup/{name}/restore`.
- Campo nuevo: `securityLevels` en `POST /api/users` y `PUT /api/users/{username}`, y en la respuesta de inicio de sesión y en `GET /api/auth/session`. Un `PUT` que lo omite conserva los niveles de la persona.
- Campo nuevo: `writeLevels` en un tag. Un tag guardado sin él conserva los niveles que tiene.
- Rechazo nuevo: una escritura en un tag cuyos niveles la persona no posee responde `403` y nombra los niveles que necesita.
- Herramienta MCP nueva: `perspective_import`.
- OPC UA: `GetSecurityKeys` en el servidor, y escrituras en tags escribibles.

## Actualizar desde la 4.24.7

Un `helm upgrade` normal. Las dos migraciones se ejecutan en el primer arranque. Sin secreto nuevo.

Cambian dos valores por defecto. El inicio de sesión X.509 en el servidor OPC UA está activado (`opcuaServer.allowX509: true`), y un certificado solo inicia sesión como el usuario al que está asignado. El Service del broker publica el 1883 y el 8883 por nombre, sea cual sea el puerto en el que escucha el pod.
