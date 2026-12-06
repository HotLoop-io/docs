---
title: "HMI de borde: resumen de HotLoop Edge"
description: "HMI de borde con HotLoop Glass junto a la máquina: IoT más un servidor OPC UA, publicación Sparkplug B y almacenar y reenviar que aguanta sin enlace."
sidebar:
  label: "Resumen"
---

:::note[Edge ya está disponible, desde la versión 4.18.10]
La imagen es `ghcr.io/hotloop-io/hotloop-edge:{{hotloop}}`, compilada para amd64, arm64 y arm/v7, de unos 37 MB en amd64 y 34 MB en arm, y el chart es `hotloop-edge` de `https://hotloop.io/hotloop`. Ambos se descargan sin iniciar sesión. Las unidades Quadlet están en el directorio `edge/` de [Podman Quadlet](/es/install/quadlet/). [Instálelo](/es/edge/install/). Antes de la 4.18.10, el Gateway podía funcionar en el borde y publicar Sparkplug hacia arriba, y lo hace desde la 4.5.0, pero había que usar el Gateway completo para ello.
:::

Edge es una caja atornillada junto a una línea. Lee la máquina, ejecuta las reglas en la máquina, sigue funcionando cuando cae la WAN y cuenta al resto de la planta lo que vio. Funciona con la misma puerta de escritura que todo lo demás.

Tiene todo lo que tiene [IoT](/es/iot/overview/), y dos cosas más.

## HMI de borde, justo en la máquina

Necesita una pantalla junto a la máquina. HotLoop Glass es HMI de borde en un navegador, en cualquier caja de bajo costo junto a la máquina. Es software de HMI para PC de panel con modo quiosco: asocie una pantalla a un monitor físico y el modo panel la abre a pantalla completa. Úselo junto a Ignition Edge, o elíjalo como alternativa a Ignition Edge en las plantas que no necesitan licencia. [Pruebe HotLoop gratis](/es/edge/install/).

## Lo que añade Edge

- **[Publicación Sparkplug y almacenar y reenviar](/es/edge/edge-publish/).** Publica hacia arriba todo lo que lee como un nodo de borde Sparkplug B. Cuando el enlace se cae, guarda en disco y reenvía en orden cuando vuelve, de modo que el historian de arriba recibe la interrupción rellenada y no un hueco, siempre que la interrupción quepa en la cola. La cola es de 64 MiB por defecto, unas 248.000 lecturas: unos 41 minutos a 100 lecturas por segundo, unos dos minutos a 2.000. Pasado ese límite se descartan primero las lecturas más antiguas, y cada una se cuenta, y `edgePublish.queueMaxBytes` lo aumenta. Las lecturas van a memoria mientras el broker las confirma y a disco solo cuando deja de hacerlo, y una prueba corta el enlace con carga, mata el proceso en plena interrupción y cuenta cada lectura. Un corte brusco con el enlace activo aún puede costar una lectura de sondeo, y la página lo dice, con las cifras.
- **[Servidor OPC UA](/es/edge/opc-ua-server/).** Seguro, y un cliente escribe en un tag escribible a través de Safe writes, con el mismo armado y la misma auditoría que cualquier otra escritura. El SCADA que ya tiene ve cada tag sin ningún driver nuevo, y Ignition 8.3.9 lo ha leído de principio a fin. Está activado desde el primer arranque, en el puerto 4840.

Las pantallas locales y la lógica siguen funcionando sin enlace, y una prueba arranca el binario real contra un enlace que se traga todo para demostrarlo. Una caja que se reinicia durante una caída de la WAN arranca con sus pantallas y sus alarmas, mientras que antes de la 4.18.10 entraba en bucle de fallos sin pantallas ni alarmas hasta que volvía la WAN. HotLoop Glass es donde viven las pantallas, y está en [IoT](/es/iot/dashboards/). Un panel compartido registra a las personas con un PIN o una credencial, de modo que cada escritura nombra a una persona, y cierra su sesión cuando queda inactivo. Glass dibuja símbolos de proceso unidos por tuberías, con faceplates de motor y de válvula a su lado, y su vista de alto rendimiento es la página gris ISA-101 para operadores.

## Lo que no tiene

Ni flota, ni varios sitios, ni informes programados. Eso es del [Gateway](/es/gateway/overview/), y no está en el binario de Edge.

## Bases de datos

SQLite, PostgreSQL o TimescaleDB, con el mismo binario. El chart y las unidades Quadlet ejecutan TimescaleDB por defecto y conservan 90 días de historial salvo que lo cambie. En el chart es `database.type`, y `HOTLOOP_DB_TYPE=sqlite` deja la caja en un archivo sin contenedor de base de datos. [La gama](/es/products/) tiene la tabla.

## Instalarlo

[La página de instalación de Edge](/es/edge/install/) tiene Helm y Podman Quadlet, con los comandos. Pasar un sitio de IoT a Edge y al Gateway conserva cada dispositivo, tag, entidad, automatización, alarma, usuario y hora de historial, y [la gama](/es/products/) explica cómo.

¿Lo va a usar en una planta? [Usar HotLoop en una empresa](/es/business/) explica la licencia y cómo contactarnos.
