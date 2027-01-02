---
title: "Software de espacio de nombres unificado"
description: "Cree un espacio de nombres unificado sobre MQTT Sparkplug B: los Relays publican desde las máquinas, un broker es el centro y el Gateway es el host primario."
sidebar:
  label: "Espacio de nombres unificado"
---

Un espacio de nombres unificado es un único lugar, normalmente un broker MQTT, donde cada máquina publica sus datos bajo un nombre coherente. Todo lo que necesita un valor lo lee ahí y nunca va al dispositivo. HotLoop le da cada rol con piezas que ya se entregan.

| Rol | Pieza de HotLoop | Qué hace |
|---|---|---|
| Nodo de borde | [Relay](/es/relay/overview/) | Sondea las máquinas y las publica como Sparkplug B, con una cola en disco para los cortes. |
| Centro | [El broker integrado](/es/iot/broker/), o el suyo | Transporta el espacio de nombres. |
| Host primario | [Gateway](/es/gateway/overview/) | Sigue los nacimientos y las muertes, guarda el historial, genera alarmas y escribe las lecturas en su base de datos. |

## Software de espacio de nombres unificado, alimentado por 21 controladores nativos

Deje de dejar los datos en flujos separados: HotLoop los escribe en un único espacio de nombres que es suyo. [Configure una demo gratis](https://hotloop.io/free-demo/).

## Host primario MQTT Sparkplug B, hecho conforme a la especificación

HotLoop hace lo que pide la especificación y la mayoría de las integraciones omiten. Publica un nacimiento STATE retenido con su última voluntad correspondiente, así que los nodos de borde ven caer el host sin esperar un tiempo de espera. Sigue la secuencia de cada nodo y pide a un nodo que se anuncie de nuevo cuando se salta un número o el host se reconecta. Empareja cada muerte con el nacimiento correcto, así que un certificado de muerte obsoleto nunca tumba la sesión actual.

[Configure una demo gratis y conecte su primer nodo.](https://hotloop.io/free-demo/)

## Software de espacio de nombres unificado con piezas que ya se entregan hoy

Los datos de cada máquina llegan a un único lugar con un nombre y un estado. HotLoop le da cada pieza. Los Relays publican desde la máquina y un broker MQTT es el centro. El Gateway actúa como host primario de Sparkplug y guarda el historial y las alarmas. Ejecute el broker integrado o apunte todo a Mosquitto, EMQX o cualquier otro broker. Instale con Helm o Podman Quadlet.

[Cree su espacio de nombres unificado, paso a paso.](https://hotloop.io/unified-namespace/)

## Paso 1: elija el broker que enequipo con su planta

Una planta con un puñado de relays solo necesita el broker integrado, activo por defecto en el puerto 1883. Hosts Sparkplug independientes, una difusión muy alta, el puenteo entre sitios o el clustering piden Mosquitto, EMQX u otro broker dedicado. Apunte el Gateway y los relays hacia él. [La página del broker](/es/iot/broker/) traza la línea.

## Paso 2: ponga un Relay en cada máquina y dé nombre al espacio de nombres

[Instale el relay](/es/relay/install/), defina `edgePublish.broker`, un `edgePublish.group` para la planta y un `edgePublish.node` estable por máquina. Los nombres de grupo y de nodo se convierten en la primera parte de cada tema. Elíjalos como quiere que se lea el espacio de nombres.

Cada relay sondea con los controladores del propio Gateway, incluidos OPC UA, Modbus, EtherNet/IP, S7comm, MTConnect y HTTP. Reenvía cada valor como un nodo de borde Sparkplug B. Los archivos de dispositivo están en [Modbus a MQTT](/es/guides/modbus-to-mqtt/) y [OPC UA a MQTT](/es/guides/opc-ua-to-mqtt/).

## Paso 3: convierta el Gateway en el host primario y lea el espacio de nombres

Añada el broker como dispositivo MQTT y lea el espacio de nombres con direcciones `spb:`.

```
spb:Plant|press-line-3||Node/Uptime       a node-level metric
spb:Plant|press-line-3|press-01|Zone1_Temp   a device metric
```

Su nacimiento `STATE` retenido lleva una última voluntad correspondiente, así que los nodos de borde ven caer el host sin esperar un tiempo de espera. Sigue el número de secuencia continuo de cada nodo y le pide un rebirth cuando falta alguno. [La página de protocolos](/es/iot/protocols/#mqtt-y-sparkplug-b) tiene los detalles.

## Mantenga completo el espacio de nombres cuando la red se cae

Un relay pone las lecturas en cola en disco. Cuando el broker vuelve, las reproduce en orden, cada una marcada `is_historical`, así que el espacio de nombres rellena el hueco. La cola admite hasta 64 MiB por defecto.

## Añada la siguiente máquina desde el Gateway, sin visitar el equipo

Un archivo de dispositivo enviado desde el Gateway se aplica en vivo en un relay sin reiniciar. Añadir un dispositivo es un cambio en el Gateway, no una visita al equipo. [La gestión de flota](/es/gateway/fleet/) explica cómo registrar relays y enviar archivos.

## Respuestas a las preguntas que los compradores hacen primero

### ¿Qué es MQTT Sparkplug B?

Sparkplug B da estructura a los temas y las cargas útiles de MQTT. Los nacimientos anuncian lo que tiene un nodo y las muertes anuncian que se ha ido. Los números de secuencia permiten que un host note un hueco y pida un rebirth. HotLoop implementa ambos lados.

### ¿HotLoop funciona como host primario de Sparkplug B?

Sí. HotLoop actúa como una aplicación host primaria completa. Publica un nacimiento STATE retenido con su última voluntad correspondiente y sigue la secuencia de cada nodo. También pide rebirths y empareja cada muerte con el nacimiento correcto.

### ¿HotLoop es software de espacio de nombres unificado?

Sí. El Relay es el nodo de borde Sparkplug B y un broker MQTT es el centro. El Gateway es el host primario que guarda el historial y las alarmas.
