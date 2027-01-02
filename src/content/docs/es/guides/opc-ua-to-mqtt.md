---
title: "Pasarela OPC UA a MQTT como Sparkplug B"
description: "Convierta un servidor OPC UA en MQTT Sparkplug B y devuélvalo como OPC UA, con una pasarela que se suscribe y nunca sondea. Gratis, sin claves de licencia."
sidebar:
  label: "OPC UA a MQTT"
---

Su máquina tiene un servidor OPC UA y el resto de la planta quiere esos valores en MQTT. HotLoop se suscribe al servidor, republica cada valor como Sparkplug B y lo sirve de vuelta como OPC UA.

Veintiún controladores nativos reúnen OPC UA, Modbus y Sparkplug B en un único espacio de nombres que es suyo. Es gratis y no lleva claves de licencia. [Configure una demo gratis](https://hotloop.io/free-demo/) con su propio servidor OPC UA.

## Mantenga OPC UA PubSub en el mismo flujo que el resto de la planta

OPC UA PubSub se une al mismo flujo que cualquier otro controlador, así que un solo espacio de nombres transporta toda la planta. [Configure una demo gratis](https://hotloop.io/free-demo/).

## Apunte el Relay al servidor y lea su primer nodo

Indique el servidor y los ids de nodo en un solo archivo de dispositivo, y el Relay los lee.

```json
{
  "devices": [
    {
      "id": "press-01",
      "name": "Press 1",
      "protocol": "opcua",
      "address": "opc.tcp://press-01.local:4840",
      "enabled": true,
      "pollIntervalMs": 1000
    }
  ],
  "tags": [
    {
      "deviceId": "press-01",
      "name": "Zone1_Temp",
      "address": "ns=2;s=Zone1.Temp",
      "dataType": "float",
      "enabled": true
    }
  ]
}
```

[Instale el Relay](/es/relay/install/) con Helm o Podman Quadlet e indique su broker y su grupo. Los tags aparecen entonces como un nodo de borde Sparkplug B.

## Deje que el servidor envíe cada cambio en lugar de sondear en cada ciclo

El controlador OPC UA le pide al servidor que envíe un valor cuando cambia. El servidor fija una frecuencia que puede mantener, así que ningún ciclo repite la misma pregunta.

Si un servidor rechaza una suscripción, recibe lecturas por lotes y el dispositivo sigue funcionando. Si una suscripción no entrega nada, el controlador lee hasta que el dispositivo se reconecta. Una primera publicación perdida nunca deja una consigna con lectura mala.

## Conéctese a un servidor protegido con usuario y contraseña

El controlador se probó con Ignition 8.3.9 en ambos sentidos, con usuario y contraseña sobre un canal seguro. El certificado y el almacén de confianza de un servidor protegido viven en el volumen de datos del relay y sobreviven a que el pod se mueva. [La página de protocolos](/es/iot/protocols/#opc-ua) enumera todo lo demás contra lo que se probó.

## Sirva los valores de vuelta a su SCADA como OPC UA

HotLoop Edge y el Gateway ejecutan su propio [servidor OPC UA](/es/edge/opc-ua-server/). Un SCADA lee lo que recogen, incluso de dispositivos que nunca hablaron OPC UA. Use el Gateway como el único endpoint OPC UA de toda una línea.

## Siga con Modbus, un espacio de nombres unificado y almacenar y reenviar

- [Modbus a MQTT](/es/guides/modbus-to-mqtt/), para dispositivos que hablan Modbus.
- [Un espacio de nombres unificado sobre Sparkplug B](/es/guides/unified-namespace/).
- [Publicación en el borde y almacenar y reenviar](/es/edge/edge-publish/).
