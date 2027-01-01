---
title: "La paleta de nodos"
description: "Cada tipo de nodo que incluye Flow, marcado como completo, parcial, divergente o exclusivo de Flow, con la diferencia respecto a Node-RED por escrito."
---

**117 tipos de nodo para mensajes y 39 más para diagramas de FlowLab.**

| Categoría | Nodos |
|---|---|
| Común | inject, debug, complete, catch, status, link in, link out, comment, junction |
| Función | function, switch, change, range, template, delay, trigger, exec, rbe |
| Red | ntfy out, gotify out, discord out, discord bot out, kafka out, mqtt in/out, http in, http response, http request, websocket in/out, tcp in/out, tcp request, udp in/out, modbus read/write, s7 read/write, ethernetip read/write, opcua read/write/subscribe, sparkplug in/out/command, hotloop in/state/script/recipe, mcp tool/result/client, e-mail, y los nodos modbus-read/getter/flex-getter/write/flex-write/server de Node-RED |
| Secuencia | split, join, sort, batch |
| Analizador | csv, html, json, xml, yaml |
| Almacenamiento | file, file in, watch, influxdb out, postgres, postgresql |
| Glass (nodos dashboard de Node-RED) | ui_text, ui_numeric, ui_button, ui_switch, ui_text_input, ui_led, ui_gauge, ui_chart, ui_template, y los ui_base, ui_tab, ui_group, ui_link y ui_spacer que organizan la página |
| Descubrimiento | scan, netinfo, para inventariar un segmento de OT |
| Configuración | hotloop-flow-ntfy, hotloop-flow-gotify, hotloop-flow-discord-bot, hotloop-flow-kafka, mqtt-broker, websocket-listener, websocket-client, influxdb, postgres, modbus, s7, ethernetip, opcua, sparkplug, hotloop, mcp-server, modbus-client, postgreSQLConfig |
| FlowLab | constant, math, compare, logic, wait, bundle, field, build array, while loop, for loop, body in, body out, serial port, serial read, serial write, parse reading, stable value, log to text file, log to TDMS file, statistics, integral, derivative, filter, read DAQ task, mqtt out, postgres out, control, indicator, chart |

La fila de FlowLab es un tipo distinto de nodo. Se ejecuta en una pestaña que es un diagrama, donde un nodo se ejecuta una vez cuando cada entrada tiene un valor. Nunca recibe un mensaje. Qué es FlowLab y cómo funcionan sus bucles, su cable de error, su panel y su depurador está en [FlowLab](/es/flow/flowlab/). Un archivo de flujos, y con él un conjunto de diagramas, se puede enviar a cada instalación de Flow que un tenant ejecuta en EmberNET. Cada una se comprueba y la que falla se revierte: [Enviar a las estaciones de un tenant](/es/flow/stations/). Dos instalaciones pueden compartir el trabajo de una, con un arrendamiento y una valla en cada escritura a los equipos, de modo que solo una escribe: [Una espera en caliente con arrendamiento](/es/flow/failover/).

## Avisar a las personas, y Kafka

Cinco nodos envían a otro sitio lo que lleva un mensaje y pasan el mensaje. Son **ntfy out**, **gotify out**, **discord out** (un webhook), **discord bot out** y **kafka out**. Usan los mismos ajustes con los que HotLoop core envía sus alarmas y eventos. Una planta que ya tiene un tema de ntfy, una aplicación de Gotify, un webhook de Discord o un clúster de Kafka apunta Flow a los mismos.

- **ntfy.** Un nodo de configuración de servidor guarda la dirección, luego un token de acceso o un usuario y contraseña, o ninguno para un servidor que deja publicar a cualquiera. Cada nodo añade un tema, un título, una prioridad (de min a max, o `msg.priority`), etiquetas y una dirección de clic. Un tema o título vacío toma `msg.topic` o `msg.title`. En un servidor público el tema es el único secreto que hay, así que Flow lo mantiene fuera de cada error y estado.
- **Gotify.** Un nodo de configuración de servidor guarda el token de la aplicación, y cada nodo añade un título y una prioridad de 0 a 10.
- **Webhook de Discord.** La URL del webhook es toda la credencial, en el nodo. Nunca se muestra en un estado, un registro ni un error, ni siquiera en un error de red que nombre la dirección. Un título o un color convierte el mensaje en un embed. El contenido se corta en 2,000 caracteres y la descripción de un embed en 4,096, contados como los cuenta Discord. Nada de lo que hay en un mensaje puede avisar a nadie.
- **Bot de Discord.** Un nodo de configuración de bot con su token, y por nodo un ID de canal (o `msg.channel`). Publica como el bot y necesita que el bot esté en el canal con permiso para enviar.
- **Kafka out.** Un nodo de configuración de clúster guarda los brokers, SASL PLAIN o SCRAM-SHA-256 o SCRAM-SHA-512, y TLS. Cada nodo añade un tema y una clave opcional. El valor es `msg.payload`, como texto, o como JSON cuando no es texto. El mensaje se pasa cuando el clúster lo ha confirmado desde cada réplica sincronizada. Usa franz-go, el cliente que usa la salida de Kafka del core.

Un servidor que rechaza dice por qué en el error del nodo, sin nada de lo que se envió. Un límite de tasa se espera una vez, durante lo que diga el servidor hasta un minuto, y después el mensaje falla. No hay nodo de Slack ni de Teams, ni de UADP: HotLoop recibe UADP y Flow lee esos valores a través de los nodos de HotLoop.

Probado contra un ntfy real, un Gotify real y un Redpanda real: el nodo publica y se le pregunta al servidor qué contiene. Los nodos de Discord siguen la API documentada de Discord para webhooks y bots.

`scan` barre un rango CIDR e identifica los endpoints Modbus y EtherNet/IP. `netinfo` informa de las interfaces que el entorno de ejecución realmente ve, que en modo macvlan es como un flujo descubre su propia dirección en la VLAN OT. Los nodos Modbus TCP, S7, EtherNet/IP, OPC UA y Sparkplug B pueden hablar ahora con lo que encuentra `scan`, y están en la sección siguiente.

Un descriptor de Go por tipo de nodo declara sus propiedades, puertos, valores por defecto y texto de ayuda. El editor dibuja el diálogo a partir de él, así que un nodo no puede salir con un diálogo que discrepe de su entorno de ejecución.
