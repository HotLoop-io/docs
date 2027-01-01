---
title: "Almacenar y reenviar: conserve cada lectura"
description: "Marque un cable como duradero y los mensajes pasan a disco, en orden, cuando el nodo de detrás deja de responder. Sobreviven a un kill -9 y llegan al volver."
---

Un historiador lento o detenido nunca tiene por qué costarle una lectura. Marque un cable como duradero. Mientras el nodo del otro extremo sigue el ritmo, es un cable corriente y no escribe nada en disco. En cuanto ese nodo deja de aceptar mensajes, el cable vuelca al mismo archivo SQLite antes de que el emisor siga. Después, una bomba los entrega del más antiguo al más nuevo hasta que el destino acepta cada uno. Un destino que escribe en una base de datos de una sola vez (InfluxDB lo hace) recibe lotes de hasta 256. Los demás reciben uno a uno. Así, cuando el historiador cae, las lecturas se acumulan en disco en lugar de bloquear el flujo o descartarse. Entran, en orden, cuando vuelve. Un cable duradero sano no escribe nada, así que un `kill -9` pierde lo que estaba en memoria, el equivalente a una lectura de sondeo. Ese es el intercambio por un cable que deja en paz su disco mientras el destino funciona.

```json
{ "id": "count", "type": "function", "ew_durable": ["influx"], "wires": [["influx", "reply"]] }
```

No hace falta escribir la clave a mano: haga doble clic en el cable en el editor y marque *Durable*.

Un cable duradero sobrevive a un reinicio, mantiene el orden, respeta una cuota de disco y muestra su profundidad como `hotloop_flow_durable_wire_depth`. La cuota es de 256 MiB por defecto. La política de desbordamiento del nodo del otro extremo decide qué cede cuando el disco se llena. La entrega es al menos una vez. La garantía exacta, y cómo `influxdb out` sigue siendo correcto de todos modos, están en [docs/durable](/es/flow/durable-state/).

La prueba es `docs/durable/store-and-forward.sh`. Ejecuta un InfluxDB 2.9.1 real en Podman a veinte lecturas por segundo. Detiene InfluxDB diez minutos y lo vuelve a levantar. El propio Flow se mató con `kill -9` una vez a mitad de la caída y otra a mitad del vaciado. El resultado son 15,982 lecturas aceptadas y 15,982 filas almacenadas, ninguna perdida, ninguna duplicada. Un cable duradero sano no escribe nada propio. Con el contexto volcado cada treinta segundos, todo el proceso escribió 1.7 MiB por hora a veinte mensajes por segundo. Son 0.04 GB al día. Las tablas y los comandos están en [docs/durable](/es/flow/durable-state/).

## Siga adelante cuando el destino rechaza un mensaje para siempre

Por defecto, un cable sigue reintentando un mensaje fallido, y la pausa crece hasta cinco segundos. Nada de lo que hay detrás de ese mensaje avanza, que es justo lo correcto para un historiador caído. Una lectura mal formada que el historiador nunca aceptará necesita una salida, y Flow tiene una. Empieza cuando usted da al cable un número fijo de intentos.

```json
{ "id": "count", "type": "function", "ew_durable": ["influx"], "ew_durable_attempts": { "influx": 20 }, "wires": [["influx", "reply"]] }
```

Dé al cable un número fijo de intentos, en el diálogo del cable del editor o como arriba. Cuando el destino rechaza un mensaje ese número de veces, el cable lanza un error desde ese nodo hacia el flujo. El mensaje va adjunto como lo lleva cualquier error de nodo, y el cable pasa al siguiente. Un nodo Catch de ese flujo recibe el error. Puede aparcar el mensaje, alertar sobre él o escribirlo en otra parte, así que conecte uno. Sin un Catch, el error aparece en la barra lateral de depuración y el mensaje se pierde. Un Catch ve el mismo mensaje dos veces: en el primer rechazo, en memoria, y de nuevo cuando el cable se rinde. La cuenta es por mensaje y se guarda en memoria, así que un reinicio la empieza de cero. `hotloop_flow_durable_wire_given_up_total` cuenta los mensajes abandonados, junto a la profundidad. Un límite que no sea un número entero de 1 o más se notifica, y el cable sigue reintentando.
