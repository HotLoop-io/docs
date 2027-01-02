---
title: "HotLoop IoT: automatización en una caja"
description: "Ejecute entidades, automatizaciones, pantallas Glass, alarmas, descubrimiento MQTT y drivers nativos en una caja. HotLoop IoT funciona con SQLite o Postgres."
sidebar:
  label: "Resumen"
---

:::note[IoT ya está disponible, desde la versión 4.18.10]
La imagen es `ghcr.io/hotloop-io/hotloop-iot:{{hotloop}}`. Se construye para amd64, arm64 y arm/v7, unos 63 MB en amd64 y 58 MB en una caja económica. El chart es `hotloop-iot` de `https://hotloop.io/hotloop`. Ambos se descargan sin iniciar sesión. Las unidades Quadlet son el directorio `iot/` de [Podman Quadlet](/es/install/quadlet/). [Instálelo](/es/iot/install/). Las páginas de esta sección dicen contra qué se ha ejecutado cada función. Donde una página sigue `main` y no la versión, también lo dice.
:::

Usted quiere que se conserve cada lectura, que se dispare cada alarma y que nada se mueva por accidente, en una caja pequeña. IoT es la base sobre la que se construyen Edge y el Gateway. Lleva las entidades, las reglas, las alarmas y la única puerta de escritura que nada esquiva. Es la imagen más pequeña de los tres productos completos. Elija IoT para una placa ARM económica, un NUC en un armario, enchufes y sensores inteligentes, o un solo PLC.

[Edge](/es/edge/overview/) es IoT más la capa de máquina, y el [Gateway](/es/gateway/overview/) es Edge más la capa de sitio. Un producto mayor nunca le quita nada a IoT, así que todo lo de estas páginas está en ambos.

## Todo lo que recibe en IoT

- **Entidades y el árbol de planta.** Cada tag recibe una entidad con un id que nunca cambia, colgada de un único árbol ISA-95. [Entidades](/es/iot/entities/), [el árbol de planta](/es/iot/equipment/).
- **Automatizaciones, blueprints de reglas, scripts y recetas de consignas.** Reglas compiladas al guardar, secuencias con nombre y conjuntos de consignas que pasan por la puerta de escritura. [Automatizaciones](/es/iot/automations/), [blueprints de reglas](/es/iot/blueprints/), [scripts](/es/iot/scripts/), [recetas de consignas](/es/iot/recipes/).
- **Ayudantes, el registro y el sol.** Los valores que son de su gente, una sola cronología de todo lo ocurrido y la salida del sol calculada en la propia caja. [Ayudantes](/es/iot/helpers/), [registro](/es/iot/logbook/), [el sol](/es/iot/sun/).
- **Glass, notificaciones y acceso para agentes.** Las pantallas Glass se construyen por rol y las alarmas llaman a un teléfono. Un agente lee la planta y solo toca lo que usted armó. [HotLoop Glass](/es/iot/dashboards/), [notificaciones](/es/iot/notifications/), [acceso para agentes](/es/iot/mcp/).
- **Todos los controladores nativos (incluidos un runtime CODESYS por nombre de símbolo y OPC UA PubSub sobre UADP), MQTT con descubrimiento y un broker integrado.** [Controladores nativos](/es/iot/protocols/), [el broker](/es/iot/broker/), [descubrimiento MQTT](/es/iot/mqtt-discovery/), [descubrimiento de red](/es/iot/network-discovery/).
- **Dispositivos que se conectan directamente e importaciones de lo que usa hoy.** Los dispositivos serie y de texto, las placas Arduino, las cámaras ONVIF y los dispositivos Shelly se convierten en tags sin nube de por medio. Una copia de seguridad de Home Assistant y un proyecto de Ignition Perspective llegan como reglas, scripts y pantallas Glass. Las alarmas propias de un PLC CODESYS aterrizan en la lista de alarmas. [Dispositivos serie y de texto](/es/iot/serial-protocols/), [Arduino](/es/iot/firmata/), [cámaras ONVIF](/es/iot/onvif/), [Shelly](/es/iot/shelly/), [el paquete Home](/es/iot/home-pack/), [importar Home Assistant](/es/iot/home-assistant-import/), [importar Perspective](/es/iot/perspective-import/), [alarmas CODESYS](/es/iot/codesys-alarms/).
- **UniFi, de solo lectura hasta que arme un comando,** y **histórico escrito en su propia base de datos o en un broker Kafka.** UniFi lee la red. Los pocos puntos que son comandos (un LED de localización, un reinicio, un ciclo de energía PoE, una red inalámbrica encendida o apagada, un bloqueo de cliente) no hacen nada hasta que alguien marca ese tag como escribible. [UniFi](/es/iot/unifi/), [destinos del historiador](/es/iot/historian-targets/).
- **Meteorología, energía, pantallas que viajan y trece idiomas más.** Una estación de tejado es una entidad. Un contador es un tag que se lee como energía consumida, guardada en intervalos de 15 minutos con tarifa y cargo por demanda. Una pantalla Glass se exporta a un archivo y se importa en otra instalación. Una visualización de CODESYS se importa como pantalla. La interfaz web habla inglés y trece idiomas más. [Energía](/es/iot/energy/), [meteorología](/es/iot/weather/), [archivos de pantalla](/es/iot/screen-file/), [importación de pantallas CODESYS](/es/iot/codesys-screen-import/), [idiomas](/es/iot/languages/).
- **Usuarios, copias de seguridad y migraciones que solo añaden.** [Autenticación](/es/iot/authentication/), [copias de seguridad](/es/iot/backup/), [migraciones](/es/iot/migrations/) y [la API HTTP](/es/iot/api/).

[La puerta de escritura](/es/gateway/write-gate/) es la página que hay que leer antes de que una planta real vea nada de esto. Se aplica a todos los productos.

## IoT sigue siendo pequeño: las capas de máquina y de sitio viven en Edge y el Gateway

Edge y el Gateway llevan el servidor OPC UA y la publicación Sparkplug con almacenar y reenviar. También llevan flota, varios sitios e informes programados. Nada de eso está desactivado en IoT, porque nada de eso está en el binario. Ninguna variable de entorno ni ningún mal día puede activarlo. La API conserva igualmente cada ruta, y una ruta para algo que IoT no tiene responde `404` y nombra el producto que sí lo tiene.

## Elija SQLite o PostgreSQL para su caja

IoT funciona con SQLite o PostgreSQL. El chart y las unidades Quadlet ejecutan PostgreSQL 17 por defecto, con 30 días de histórico. `HOTLOOP_DB_TYPE=sqlite` pone todo en un archivo, sin ningún contenedor de base de datos. En el chart eso es `database.type`, y pedir `timescaledb` al chart de IoT hace fallar la instalación. Pasar a otra base de datos es una copia de seguridad y una restauración. [La gama de productos](/es/products/) tiene la tabla, y [Copias de seguridad](/es/iot/backup/) tiene la restauración.

## Instale con Helm o Podman Quadlet

Las dos formas son las mismas que en el resto de la gama. [La página de instalación de IoT](/es/iot/install/) tiene los comandos de ambas. Las cajas siguen `:stable` y se actualizan solas, y [esa página](/es/install/auto-update/) dice qué pasa cuando una actualización no arranca.

[Configure una demo gratuita](https://hotloop.io/free-demo/) y lea su primer dispositivo esa misma hora.

¿Lo va a usar en una planta? [Usar HotLoop en una empresa](/es/business/) explica la licencia y cómo contactarnos.
