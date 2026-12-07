---
title: "Hoja de ruta de HotLoop"
description: "Lo que HotLoop core ofrece hoy y lo que hará después: controladores, pantallas Glass, Edge, gestión de flota y OPC UA PubSub."
---

HotLoop core es IoT, Edge, Gateway y Edge Relay: un solo código, una sola versión, una sola publicación para los cuatro. Todo lo que figura en Disponible hoy está en la caja. Lo siguiente es lo que hará cada elemento cuando llegue.

Las demás líneas tienen sus propias hojas de ruta: <a href="/es/flow/roadmap/">Flow</a>, <a href="/es/cascade/roadmap/">Cascade</a>, <a href="/es/codesys/roadmap/">HotLoop for CODESYS</a> y <a href="/es/transmitter/roadmap/">Transmitter</a>. La <a href="/es/products/">gama</a> los muestra a los ocho lado a lado.

## Disponible hoy

- **Diecinueve controladores nativos en un solo programa.** OPC UA, Modbus TCP/RTU, MQTT y Sparkplug B, EtherNet/IP, S7comm, MTConnect, HTTP y REST, UniFi Network, SNMP, BACnet/IP, CODESYS, OPC UA PubSub, Shelly, Firmata, ONVIF, UniFi Protect, UniFi Access, los protocolos de texto y serie y Box health. Sin plugins que instalar ni paquetes de controladores que comprar.
- **Un árbol de planta con una entidad por cada tag.** Un único árbol ISA-95, ids que nunca cambian, y motores, válvulas y lazos PID construidos con los tags que realmente son, de modo que reglas, pantallas y agentes leen como la planta.
- **Ayudantes, scripts, recetas de consignas, blueprints de reglas y el registro de actividad.** Reglas compiladas al guardar, secuencias con nombre, un cambio de producto aplicado como un solo paso comprobado y releído, una cronología de todo lo ocurrido y el sol calculado en la propia caja.
- **Pantallas Glass para panel, pared y teléfono.** Pantallas por rol, símbolos de proceso unidos por tuberías, la vista de alto rendimiento, inicio de sesión con PIN o tarjeta en paneles compartidos, pantallas de CODESYS importadas como pantallas Glass y archivos de pantalla que viajan entre instalaciones.
- **Integraciones guiadas y descubrimiento.** Dispositivos ESPHome, Zigbee2MQTT, Tasmota y Shelly en MQTT, y dispositivos que se anuncian por mDNS, SSDP y DHCP. Todo llega de solo lectura hasta que usted lo arma.
- **Energía, meteorología y avisos de alarma.** Contadores leídos como energía con tarifas y cargos por demanda, una estación en el tejado como una entidad y alarmas ISA-18.2 que avisan a un teléfono.
- **UniFi, lectura y órdenes.** Network, Protect, Access y alimentación. Clientes identificados por MAC, una vigilancia OT que alarma ante cualquier novedad, ciclos de alimentación de puerto con enfriamiento y enlaces troncales protegidos, y un blueprint de autorreparación que reinicia una vez el puerto de un dispositivo silencioso y luego alarma.
- **Destinos del historiador.** El historial escrito en su propia base de datos o enviado como flujo de eventos de Kafka.
- **OPC UA PubSub.** Suscribirse y publicar por UADP, con mensajes firmados y cifrados, y a través de un router multicast.
- **Interoperabilidad con Ignition.** OPC UA leído en ambos sentidos con Ignition 8.3.9 por un canal protegido.
- **Edge.** Un servidor OPC UA para el SCADA que ya tiene y publicación Sparkplug con almacenar y reenviar que mantiene la planta en marcha con el enlace caído.
- **Edge Relay y gestión de flota.** Un reenviador pequeño sin base de datos ni pantalla, y un Gateway que sigue y ordena a cada relay registrado.
- **Acceso para agentes.** Más de 170 herramientas para que un agente lea la planta y toque solo lo que usted armó, a través de Safe writes.
- **Safe updates y Safe writes.** Las cajas siguen `:stable` y vuelven atrás solas cuando una actualización no arranca, y cada escritura pasa por una sola puerta con rastro de auditoría.

## Lo siguiente

- **Claves rotativas para OPC UA PubSub.** Un Security Key Service, para que las claves de PubSub firmadas y cifradas roten en lugar de quedar fijas.
- **PubSub con Siemens y Beckhoff.** Campos de matriz y de estructura en lo que HotLoop publica, solicitudes de descubrimiento enviadas y respondidas, y pruebas con publicadores de Siemens y Beckhoff.
- **Interruptores en la pantalla de ajustes.** Active o desactive el servidor OPC UA, almacenar y reenviar, el broker MQTT y las copias de seguridad desde Ajustes, vea si cada uno está en marcha y conserve la elección tras cada reinicio y actualización, en los 14 idiomas.
- **OPC UA con más servidores.** KEPServerEX, WinCC, Siemens y Beckhoff, con cada prueba publicada.
- **Informes donde usted los lee.** Entrega por proveedores de correo reales, a Excel y Google Sheets, y en el navegador de un teléfono.
