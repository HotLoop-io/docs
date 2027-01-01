---
title: "Techos de cola que evitan los OOM kill"
description: "Ponga un techo a cada cola, elija qué pasa al alcanzarlo y vea en una gráfica cada mensaje que no cupo antes de que se convierta en un OOM kill."
---

El fallo típico de un motor de flujos en un equipo de borde es un pod que se infla hasta que Kubernetes lo mata. El registro que deja no le explica nada a quien tiene el busca en la mano. Por eso Flow pone un techo en cada lugar donde puede acumularse un mensaje o un byte. La longitud de cola, la marca máxima, los envíos bloqueados y los descartes de cada nodo son métricas que usted puede graficar y sobre las que puede alertar. Flow también fija su límite de memoria de Go en el 85 por ciento del límite del contenedor, de modo que el recolector trabaja más a medida que el heap se acerca. Cada techo es una decisión escrita y documentada en [compatibilidad con Node-RED](/es/flow/compatibility/), así que ningún tope es nunca una sorpresa.

| Qué puede acumularse | Qué lo detiene |
|---|---|
| La bandeja de entrada de un nodo | Un techo (1024 por defecto) y una de cuatro políticas de desbordamiento |
| Colas de retardo y de límite de frecuencia | Un techo; pasado ese punto se rechaza hacia un nodo Catch |
| Temporizadores de Trigger | Un techo |
| Salida de `exec` | Limitada por flujo; el truncamiento genera un error |
| Procesos de `exec` | Un límite de concurrencia; pasado ese punto se rechazan |
| Lecturas de archivos | Limitadas, con modos por línea y por bloques |
| Cuerpos de solicitudes HTTP | Limitados |
| Espera de una respuesta HTTP | Un 504 tras un tiempo de espera |
| Conexiones y tramas TCP | Acotadas |
| Colas de envío de WebSocket | Acotadas; un cliente lento se desconecta |

Usted define la política de desbordamiento de forma global y la cambia por nodo:

| Política | Qué ocurre |
|---|---|
| `block` | El emisor espera a que haya espacio, hasta `blockTimeout`. La contrapresión sube hacia arriba, que es la respuesta correcta casi siempre. |
| `drop-newest` | Se descarta el mensaje que llega. Se cuenta y se anuncia. |
| `drop-oldest` | Sale la cabeza de la cola para hacer sitio. Se cuenta y se anuncia. Para "solo importa la última lectura". |
| `error` | Se rechaza el envío y se eleva a un nodo Catch, para que el flujo decida. |

Cada descarte se cuenta, se envía al editor como evento y se exporta como métrica sobre la que puede alertar. Cuando un límite actúa, usted se entera por una gráfica, no por un operador.

## Un nodo ocupado nunca frena el resto del flujo

Cada instancia de nodo tiene su propia goroutine y su propia bandeja de entrada. Los mensajes se mantienen en orden dentro de un nodo y corren en paralelo entre nodos. Un nodo Function que hace trabajo real ocupa un núcleo, así que el editor, la API, el websocket y todos los demás flujos siguen avanzando.

## Dos ramas nunca pueden corromper el mensaje de la otra

Cuando un cable se bifurca, cada nodo del otro extremo recibe su propia copia del mensaje. Dos ramas que creen ser dueñas del mensaje no pueden corromperse entre sí. El orden en que cableó las ramas nunca cambia el comportamiento de una hermana, así que aquí no pueden aparecer errores que dependan del orden.

Copiar un mensaje pequeño (una lectura y un topic) cuesta de 411 a 453 ns y 680 bytes. Una cadena de cinco nodos mueve un mensaje cada 1.14 a 1.40 µs, copias incluidas. Copiar importa con una carga binaria grande. Un búfer de 1 MiB cuesta de 128 a 156 µs y otro megabyte en el heap por cada destinatario. Por eso las cargas binarias grandes viajan como `ImmutableBytes`, que comparte el búfer en lugar de copiarlo. El mismo mensaje de 1 MiB cuesta **de 250 a 279 ns y 360 bytes.** Los nodos de archivo y HTTP ya entregan las cargas binarias así, de modo que lo obtiene sin pedirlo.

## Los contadores siguen siendo correctos bajo carga y sobreviven a un reinicio

El contexto de flujo y el global tienen `get` y `set`, y también `CompareAndSwap`, `Increment` y `Update`. Dos ramas que hacen leer-modificar-escribir sobre un mismo contador compiten entre sí y pierden actualizaciones. Con `Increment` no hay nada que compita.

El contexto también sobrevive a un reinicio. El contexto de flujo, global y de nodo vive en un archivo SQLite del volumen. Cada ámbito se carga al usarse por primera vez y escribe en diferido. Un contador o un pestillo de un flujo está donde lo dejó cuando el pod vuelve. Las operaciones atómicas son el mismo código de antes. Los cambios se agrupan en una escritura cada treinta segundos. Un valor que se fija a lo que ya era no escribe nada, así que una tarjeta SD solo ve cambios reales. Una parada limpia lo escribe todo. Un `kill -9` conserva todo hasta el último lote, y `store.context.flushInterval` fija ese intervalo. Los detalles, y lo que cuesta a una tarjeta, están en [docs/durable](/es/flow/durable-state/).
