---
title: "HotLoop Relay: rellena cortes de enlace"
description: "Consulte sus máquinas desde un equipo pequeño, reenvíe cada lectura por Sparkplug B y encole a disco cuando cae el enlace, sin base de datos que mantener."
sidebar:
  label: "Resumen"
---

Un enlace que cae a las 3 de la madrugada nunca debería dejar un hueco en su historial. HotLoop Relay es el nodo sin interfaz que lo rellena. Vive en un equipo de bajo coste o en un pequeño PC industrial junto a las máquinas. Las consulta con los mismos controladores que usa el Gateway y reenvía cada lectura por Sparkplug B a un Gateway que tiene una base de datos de verdad. Cuando el enlace muere, el Relay encola a disco y reproduce cuando el enlace vuelve. El historiador de arriba recibe el corte rellenado, siempre que el corte quepa en la cola. La cola tiene un tope de 64 MiB de forma predeterminada. Un Relay no enlaza base de datos, servidor web, motor de automatización ni registro de entidades, y una prueba comprueba las dependencias del binario.

La versión actual es {{hotloop}}. La imagen es `ghcr.io/hotloop-io/hotloop-relay:{{hotloop}}`, compilada para amd64, arm64 y arm/v7, de unos 20 MB y descargable sin inicio de sesión. Un equipo ARM de 32 bits de bajo coste o una instalación Debian de 32 bits es justo el equipo donde acaba un Relay. El chart es `hotloop-relay` de `https://hotloop.io/hotloop`. La 4.16.0 fue la primera versión que lo publicó, y arm/v7 llegó con la 4.18.10.

El Relay comparte número de versión con el Gateway. Una versión se niega a salir si ambos charts no llevan la versión de la etiqueta. La unidad Quadlet también debe seguir `:stable`. Así que el Relay recibe una versión nueva en cada lanzamiento, haya cambiado su código o no. Usted pregunta por un solo número de versión, y un chart del Relay nunca puede apuntar a una imagen que nadie subió. [Instale HotLoop Relay](/es/relay/install/).

¿Actualiza un Relay? [Actualizar desde la 4.18.10](/es/gateway/upgrading/#quadlet-y-el-relay) trae la parte del Relay.

## Un Relay enlaza solo lo que necesita para consultar y reenviar

El Relay es su propio binario, y no es un Gateway más pequeño con las opciones apagadas. Nunca enlaza la base de datos, la interfaz web y su autenticación, el motor de automatización, el registro de entidades ni MCP. La prueba `TestEdgeRelayDoesNotImportGatewayOnlyPackages` le pregunta a `go list -deps` qué enlaza el binario, y falla si alguno llega por un paquete compartido. No hay ningún modo Relay escondido en el Gateway. Un modo es un interruptor, y una variable de entorno equivocada en un equipo sin vigilancia puede moverlo. Un paquete que nunca se enlazó no se puede activar.

Las escrituras, las pantallas y las respuestas de los agentes necesitan a una persona con sesión iniciada a quien atribuir la acción. Un Relay no tiene usuarios, así que lee y reenvía, y ese es todo su trabajo.

La configuración sale de un solo archivo JSON en el equipo, que contiene los dispositivos y los tags. El Gateway también puede enviar un archivo de dispositivos por la conexión al broker que el Relay ya abre hacia fuera. Ese envío se aplica en vivo. El Relay nunca escucha una configuración nueva desde la red.

## Consulte, reenvíe y sobreviva desde un equipo pequeño

- **Consulta** con el motor del propio Gateway. Es decir, los mismos workers, la misma reconexión y espera progresiva, y los veinte controladores del Gateway, de OPC UA y Modbus a BACnet/IP, CODESYS, SNMP y la familia UniFi. Desde la 4.18.10 también escucha los brokers MQTT que usted nombra en el archivo de dispositivos y lee lo que allí se anuncia (ESPHome, Zigbee2MQTT, Tasmota, Shelly). Nada de lo que descubre se puede armar, porque un Relay no tiene ninguna vía de escritura. Desde la 4.17.0 consulta también una consola UniFi, solo en lectura. Lee los tags que declara su archivo de dispositivos y solo los recuentos de clientes por red, sin vigilancia OT. Un error de controlador corregido en el Gateway queda corregido aquí.
- **Reenvía** como un nodo de borde Sparkplug B, con births, números de secuencia y deaths como manda la especificación, así que una reconexión anuncia el nodo exactamente una vez.
- **Sobrevive a la caída del enlace.** Las lecturas se encolan en un único archivo en disco. Cuando el broker vuelve, la cola se vacía antes de que salga ninguna lectura en vivo, de la más antigua a la más nueva. Cada lectura reproducida lleva `is_historical`, así que el host de arriba nunca confunde una reproducción con el valor actual del tag. La entrega es al menos una vez, de modo que quien la consuma tolera un duplicado tras un fallo a mitad de reproducción.
- **Dimensiona su cola a su corte.** El tope predeterminado es 64 MiB, unas 248.000 lecturas, que son unos dos minutos a 2.000 lecturas por segundo. Dimensiónela con su propio ritmo. Una lectura ocupa unos 240 bytes con nombres de tag cortos, medido sobre la misma cola en Edge 4.21.1. Pasado el tope se descartan y se cuentan las lecturas más antiguas. Póngalo en `0` para no tener tope, y un corte lo bastante largo llena el volumen. [Instalación](/es/relay/install/) explica cómo ajustarlo.
- **Responde en dos endpoints de solo lectura** en el puerto 8081, para que la monitorización vea el equipo sin inicio de sesión: `/healthz` (el proceso está activo) y `/status` (recuento de dispositivos por estado de conexión, número de tags, profundidad de la cola, protocolos compilados, conexión al broker, versión, digest de la imagen, modo de actualización, y qué archivo de dispositivos está en uso y cuál se rechazó). No devuelven valores de tags, direcciones ni configuración. Ambos son anónimos. No hay base de datos de usuarios en la que apoyar un inicio de sesión, y un token compartido no añade protección real. Manténgalos tras el mismo perímetro que el equipo.
- **Recibe órdenes de un Gateway.** Registre un Relay en la Gestión de flota del Gateway, por la API o por MCP. El Gateway lo sigue por sus births y deaths. Puede enviarle un rebirth, un reinicio, un archivo de dispositivos nuevo o la aprobación de una actualización que retiene. Un archivo de dispositivos enviado se aplica en vivo sin reinicio. Un reinicio es una orden aparte. Corta la sesión del Relay con el broker y todas las sesiones de dispositivo que mantiene, y un equipo que funciona durante meses no debería hacer eso para aceptar un cambio de configuración.

## Quién puede darle órdenes

El Gateway comprueba los permisos en su API. `fleet.rebirth` cubre un rebirth, y `fleet.restart`, `fleet.update` y `fleet.config` cubren un reinicio, una aprobación de actualización y un envío, todos solo para administradores. Las órdenes viajan después por el broker. Quien pueda publicar en el tema NCMD de Sparkplug del Relay o en `hotloop/edge-relay-config/#` puede hacer exactamente lo que hace el Gateway.

Por eso, cierre el broker. Su ACL deja que solo las credenciales propias del Gateway publiquen NCMD y el tema de configuración. Ponga TLS en el broker antes de enviar un archivo de dispositivos con contraseñas dentro. Un envío se publica retenido, así que cualquiera que pueda suscribirse a ese tema puede leer todas las credenciales del archivo.

## Probado con brokers reales y dispositivos reales

El Relay se ha ejecutado de extremo a extremo contra un broker Mosquitto real. Una lectura atravesó todo el binario y llegó a un suscriptor MQTT simple como un NDATA de Sparkplug B con el valor correcto. Las órdenes de flota y el envío de configuración se han ejecutado contra un broker real, incluido un envío retenido antes de que el Relay arrancara.

La aplicación en vivo se ha ejecutado contra dispositivos Modbus TCP y OPC UA reales. Un solo envío añade un dispositivo, quita otro, cambia un tercero y deja en paz a un cuarto. El dispositivo que no cambió no ve ningún NDEATH ni pierde la sesión. Un cambio aplicado mientras el broker está cortado vacía toda la cola después, aunque las lecturas se acumulen.

También se han ejecutado las actualizaciones. Eso incluye la reversión de la unidad Quadlet y la retención opcional, con una actualización real retenida mientras el Relay seguía funcionando sin tocar y aceptada después por aprobación. En Podman 4.9 la unidad fija `--sdnotify=healthy` por sí misma, así que una actualización muerta nunca se notifica como un éxito.

Este binario se ha ejecutado en bare metal (2026-11-17). Sus controladores de OPC UA, Modbus, EtherNet/IP y S7comm son el mismo código que ejecuta el Gateway.

Instale HotLoop Relay y su próximo corte de enlace dejará un registro rellenado, no un hueco: [instálelo en un equipo junto a sus máquinas](/es/relay/install/). ¿Lo ejecuta en una planta? [Usar HotLoop en una empresa](/es/business/) explica la licencia y cómo contactarnos.

## Use el Relay gratis con la HotLoop Source License

El Relay está bajo el HotLoop Source License Agreement 1.0, como todo producto HotLoop. Bajo el HotLoop Source License Agreement 1.0, es de uso gratuito y de código disponible. Cada versión pasa a AGPL-3.0 o posterior cuatro años después de su publicación. El uso doméstico es gratuito, y también el de escuelas, organizaciones sin ánimo de lucro y organismos públicos para su propia actividad. [La página de licencia](/es/license/) tiene el texto.
