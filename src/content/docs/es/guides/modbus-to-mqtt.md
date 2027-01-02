---
title: "Pasarela Modbus TCP y Modbus a MQTT"
description: "Pasarela Modbus TCP para PLC, variadores y contadores: cuatro órdenes de palabra, numeración 40001 y Modbus a MQTT en un paso. Gratis, sin claves de licencia."
sidebar:
  label: "Modbus a MQTT"
---

Su contador, variador o PLC habla Modbus y algo aguas arriba quiere esos valores en MQTT. HotLoop es el camino más corto, y sigue funcionando cuando la red se cae. Elija una de tres vías según para qué sirva el equipo.

| Vía | Úsela cuando |
|---|---|
| [Relay](/es/relay/overview/) | Quiere un equipo sin pantalla junto a la máquina que sondea y reenvía, sin base de datos y sin pantalla. |
| [Gateway, Edge o IoT](/es/gateway/overview/) | Quiere pantallas, alarmas y un historiador junto al sondeo, y un broker en el mismo proceso. |
| [Flow](/es/flow/overview/) | Quiere cablearlo usted mismo, con una transformación entre el registro y el tema. |

## Una pasarela de Modbus a MQTT para la línea que ya tiene en marcha

Lleve Modbus a MQTT en un solo salto y conserve los tags en un espacio de nombres que es suyo. [Configure una demo gratis](https://hotloop.io/free-demo/).

## Pasarela Modbus TCP: elija el orden de palabra que imprime su manual

Los fabricantes no se ponen de acuerdo sobre qué registro va primero en un float32. HotLoop admite los cuatro órdenes de palabra, ABCD, CDAB, BADC y DCBA, con los nombres que imprimen los manuales de los fabricantes. Fije un valor por defecto del dispositivo y sobrescríbalo por tag. El resultado es el float que tiene el dispositivo, en la primera lectura.

[Pruebe sus propios dos registros en la demo de orden de palabra.](https://hotloop.io/integrations/modbus/#wo-title)

## Modbus a MQTT en un solo paso

HotLoop lee dispositivos Modbus TCP y RTU y los publica en su broker MQTT, como temas simples o como Sparkplug B. Sirve los mismos valores por OPC UA. Ponga el Relay sin pantalla en cualquier equipo económico junto a la máquina. Las lecturas se encolan en disco cuando el enlace ascendente cae y se reproducen cuando vuelve. Usted conserva los datos y pierde el código de pegamento.

[Siga Modbus a MQTT paso a paso.](https://hotloop.io/modbus-to-mqtt/)

## Una pasarela PLC para toda la planta

Modbus es el caballo de batalla de los datos de planta desde 1979. HotLoop es una pasarela PLC con veintiún controladores nativos. El mismo equipo lee OPC UA, EtherNet/IP, S7comm, MTConnect y más junto a Modbus. El controlador Modbus se verificó contra servidores Modbus reales sobre TCP en hardware real, probado el 2026-11-17. Cada controlador indica contra qué se probó. Añada el historial y las alarmas en HotLoop Gateway y una sola herramienta cubre toda la planta.

[Conozca HotLoop Gateway.](https://hotloop.io/gateway/)

## Publique Modbus desde un Relay con un solo archivo de dispositivo

Dele al relay un broker al que publicar y un id de grupo Sparkplug. Lee un archivo de dispositivo, y `protocol` y `address` convierten el dispositivo en un dispositivo Modbus.

```json
{
  "devices": [
    {
      "id": "meter-01",
      "name": "Line meter",
      "protocol": "modbus",
      "address": "10.0.1.50:502",
      "enabled": true,
      "pollIntervalMs": 1000
    }
  ],
  "tags": [
    {
      "deviceId": "meter-01",
      "name": "Voltage",
      "address": "holding:100:float32:CDAB",
      "dataType": "float",
      "enabled": true
    }
  ]
}
```

Instale el relay con [Helm o Podman Quadlet](/es/relay/install/) y apúntelo al broker. Cada lectura sale entonces como un nodo de borde Sparkplug B, con nacimientos, números de secuencia y muertes según la especificación.

## Escriba la dirección del registro como la imprime el manual

Los errores de Modbus pasan desapercibidos. Un float repartido en dos registros con el orden de palabra equivocado es un número plausible que no es la verdad. Lea estas cuatro líneas antes de fiarse de una pantalla.

```
holding:100:float32:CDAB    a float across registers 100-101, word-swapped
holding:40:bit3             bit 3 of register 40
input:12:int16              a signed input register
coil:5                      a single coil
```

- **Orden de palabra.** Se admiten los cuatro órdenes, `ABCD`, `CDAB`, `BADC` y `DCBA`. Fije un valor por defecto del dispositivo con `byteOrder` y sobrescríbalo por tag con el cuarto campo.
- **Numeración.** Las direcciones son en bruto y empiezan en cero. Si sus planos usan numeración tipo 40001, fije `oneBased: true` y escriba los números de los planos.
- **Bloques.** Los registros adyacentes y casi adyacentes se fusionan en una sola petición, así que sesenta tags son un puñado de lecturas.

La [página de protocolos](/es/iot/protocols/#modbus-tcprtu) tiene la referencia completa e indica contra qué se ha probado el controlador.

## Conserve cada lectura cuando cae el enlace ascendente

El relay encola las lecturas en un archivo en disco. Cuando el broker vuelve, la cola se vacía de la más antigua a la más nueva, antes de que salgan las lecturas en vivo. Cada lectura reproducida se marca con `is_historical`, así que el host aguas arriba nunca confunde una repetición con el valor actual del tag. La cola admite hasta 64 MiB por defecto. La entrega es al menos una vez, así que asegúrese de que lo que la consuma acepte un duplicado tras un fallo a mitad de la reproducción.

## Publique desde el broker propio del Gateway sin desplegar nada extra

HotLoop ejecuta un broker MQTT en el mismo proceso, activo por defecto, escuchando en el puerto 1883. Añada el dispositivo Modbus al Gateway y publique en ese broker con [la publicación en el borde](/es/edge/edge-publish/). Una instalación pequeña no tiene nada extra que desplegar. Para muchos sitios o una difusión intensa, apúntelo a Mosquitto, EMQX u otro broker dedicado. [La página del broker integrado](/es/iot/broker/) explica cuándo usar cada uno.

## Remodele el valor con Flow antes de que llegue al tema

Flow tiene nodos de lectura y escritura Modbus y nodos MQTT 5. Conecte una lectura Modbus a una salida MQTT, con un nodo Function o Change entre medias para remodelar el valor. El [inicio rápido](/es/flow/quick-start/) pone Flow en marcha.

## Siga con un espacio de nombres unificado, OPC UA y el Relay

- [Cree un espacio de nombres unificado sobre Sparkplug B](/es/guides/unified-namespace/) con el mismo relay.
- [OPC UA a MQTT](/es/guides/opc-ua-to-mqtt/), para dispositivos que hablan OPC UA.
- [Instale el Relay](/es/relay/install/).

## Respuestas a las preguntas que los compradores hacen primero

### ¿Qué es una pasarela Modbus TCP?

Una pasarela Modbus TCP lee registros de PLC, variadores y contadores y pasa los valores a lo que los necesite. HotLoop lo hace con un controlador Modbus nativo. Sirve los valores por OPC UA, MQTT y Sparkplug B.

### ¿Cómo llevo Modbus a MQTT?

HotLoop sondea dispositivos Modbus TCP y RTU y los publica en un broker MQTT, como temas simples o como Sparkplug B. El Relay sin pantalla hace el mismo trabajo en un equipo económico junto a la máquina. Encola las lecturas en disco hasta que vuelve el enlace ascendente.

### ¿Es HotLoop una pasarela PLC para algo más que Modbus?

Sí. HotLoop incluye veintiún controladores nativos. Entre ellos están OPC UA, Modbus TCP y RTU, MQTT y Sparkplug B, EtherNet/IP, S7comm, MTConnect, BACnet/IP y SNMP. Cada controlador indica contra qué se probó.
