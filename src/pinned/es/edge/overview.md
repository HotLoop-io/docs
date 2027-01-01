---
title: "HotLoop Edge: HMI de borde sin WAN"
description: "Pon un HMI de borde junto a la máquina con HotLoop Glass, un servidor OPC UA y publicación Sparkplug B, y conserva cada lectura cuando cae la WAN."
sidebar:
  label: "Resumen"
---

:::note[Edge está disponible desde la versión 4.18.10]
Descarga la imagen `ghcr.io/hotloop-io/hotloop-edge:{{hotloop}}`, compilada para amd64, arm64 y arm/v7, o el chart `hotloop-edge` de `https://hotloop.io/hotloop`. La imagen ocupa unos 68 MB en amd64 y 64 MB en arm, y ambas se descargan sin iniciar sesión. Las unidades Quadlet están en el directorio `edge/` de [Podman Quadlet](/es/install/quadlet/), y [la página de instalación](/es/edge/install/) recorre cada camino. El Gateway publica Sparkplug hacia arriba desde el borde desde la 4.5.0. Desde la 4.18.10, Edge hace el mismo trabajo en su propia imagen pequeña.
:::

Una caída de la WAN nunca debería apagar la pantalla de tu máquina, y con Edge no lo hace. Edge es una caja atornillada junto a la línea. Lee la máquina y ejecuta tus reglas allí mismo, así que la línea sigue visible. Cuando vuelve el enlace, cuenta al resto de la planta lo que vio. Toda escritura pasa por la misma compuerta de escritura que el resto de HotLoop.

Tiene todo lo que tiene [IoT](/es/iot/overview/), más dos cosas que importan en el borde.

## Pon un HMI de borde delante del operador

Necesitas una pantalla junto a la máquina, y necesitas que siga funcionando. HotLoop Glass es un HMI de borde en el navegador, en cualquier caja económica junto a la máquina. Es software HMI para panel PC con un modo quiosco HMI. Vinculas una pantalla a una pantalla física y el modo panel la abre a sangre completa. Úsalo junto a Ignition Edge, o elígelo como alternativa a Ignition Edge en los sitios que no necesitan licencia. [Instala HotLoop Edge en tu caja](/es/edge/install/).

## Conserva cada lectura cuando cae la WAN

- **[Publicación Sparkplug y almacenar y reenviar](/es/edge/edge-publish/).** Edge publica todo lo que lee hacia arriba como nodo de borde Sparkplug B. Cuando el enlace cae, Edge guarda en disco y reproduce en orden en cuanto vuelve. El historiador de arriba recibe la interrupción completada y no un hueco, siempre que la interrupción quepa en la cola. La cola es de 64 MiB por defecto, unas 248 000 lecturas. Eso cubre unos 41 minutos a 100 lecturas por segundo y unos dos minutos a 2000. Después, las lecturas más antiguas salen primero y se cuentan todas, y `edgePublish.queueMaxBytes` sube el límite. Las lecturas esperan en memoria hasta que el broker las confirma y pasan a disco cuando se detiene. Una prueba corta el enlace bajo carga, mata el proceso en plena interrupción y cuenta cada lectura. Con el enlace activo, una muerte brusca cuesta como máximo una consulta de lecturas.
- **[Servidor OPC UA](/es/edge/opc-ua-server/).** El servidor es seguro. Un cliente escribe una etiqueta escribible mediante Escrituras seguras, con el mismo armado y auditoría que cualquier otra escritura. El SCADA que ya tienes ve cada etiqueta sin ningún controlador nuevo. Ignition 8.3.9 lo ha leído de principio a fin. Está activo desde el primer arranque, en el puerto 4840.

Las pantallas y la lógica locales siguen funcionando con el enlace caído. Una prueba arranca el binario real contra un enlace que se traga todo para demostrarlo. Una caja que se reinicia durante una caída de la WAN arranca con sus pantallas y sus alarmas. Antes de la 4.18.10 entraba en bucle de fallos, sin pantallas ni alarmas, hasta que volvía la WAN. HotLoop Glass es donde viven las pantallas, y está en [IoT](/es/iot/dashboards/). Un panel compartido identifica a las personas con un PIN o una credencial, así que cada escritura lleva un nombre. Las cierra cuando queda inactivo. Glass dibuja símbolos de proceso unidos por tuberías, con carátulas de motores y válvulas a su lado. Su vista de alto rendimiento es la página gris ISA-101 para operadores.

## Usa Edge en la máquina y el Gateway entre sitios

Edge cubre una caja junto a una línea. La gestión de flotas, los resúmenes multisitio y los informes programados son del [Gateway](/es/gateway/overview/). No forman parte del binario de Edge.

## Elige la base de datos que encaja con la caja

Edge funciona con SQLite, PostgreSQL o TimescaleDB desde el mismo binario. El chart y las unidades Quadlet usan TimescaleDB por defecto y guardan 90 días de historial salvo que lo cambies. En el chart es `database.type`, y `HOTLOOP_DB_TYPE=sqlite` deja la caja en un archivo sin contenedor de base de datos. [La gama](/es/products/) tiene la tabla.

## Instala Edge y mantén la línea visible

[La página de instalación de Edge](/es/edge/install/) tiene Helm y Podman Quadlet, con los comandos. Subir un sitio de producto conserva cada dispositivo, etiqueta, entidad, automatización, alarma, usuario y hora de historial. [La gama](/es/products/) tiene los pasos. Instala Edge ahora y la próxima caída de la WAN encontrará tus pantallas, alarmas e historial ya funcionando en la caja.

¿Lo va a usar en una planta? [Usar HotLoop en una empresa](/es/business/) explica la licencia y cómo contactarnos.
