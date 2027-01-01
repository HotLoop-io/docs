---
title: "Estado duradero, con mediciones"
description: "Contexto que sobrevive a un reinicio y cables duraderos que solo tocan el disco cuando el destino deja de responder, con las cifras de ambos."
---

Que un historiador se caiga una hora no debería costarle una hora de lecturas, siempre que la caída quepa en la cuota de disco (256 MiB por defecto: cerca de una hora a 100 lecturas por segundo con lecturas de 120 bytes, medido en 2.13.1). Un contador de un flujo no debería empezar de cero porque el pod cambió de sitio. Ambas cosas son un archivo SQLite en el volumen. Esta página explica qué se guarda en él, qué garantiza, qué no garantiza y cuánto le cuesta a una tarjeta flash.

Un solo archivo, `state.db`, en el directorio de datos. El contexto persistente y las colas de los cables duraderos lo comparten, porque dos almacenes serían dos cosas que dimensionar, respaldar y mantener sincronizadas.

## Contexto que sobrevive a un reinicio

El contexto de flujo, global y de nodo se carga desde el archivo la primera vez que usa un ámbito y después vive en memoria. Las lecturas nunca tocan el disco, y `CompareAndSwap`, `Increment` y `Update` son el mismo código de siempre, atómico bajo el mismo bloqueo. Tras un reinicio recupera su contador y sigue desde ahí. Un `CompareAndSwap` contra un valor que volvió del disco sigue funcionando, incluido el entero que guardó un nodo function.

Lo que se cede: las escrituras van con retraso. Un valor modificado espera `store.context.flushInterval` (30 segundos) y todo lo que cambió en esa ventana pasa al archivo en una sola transacción. Diez mil incrementos de un contador en una ventana son una sola fila escrita. Un valor puesto a lo que ya valía no genera ninguna escritura, y así la tarjeta SD se libra del desgaste en un flujo que guarda la misma temperatura cada segundo. Una parada limpia lo escribe todo primero. Un `kill -9` o un corte de corriente pierde como máximo el intervalo. Póngalo en `0s` y cada cambio se escribe antes de que vuelva la llamada, a costa de la tarjeta.

Solo sobrevive a un reinicio lo que sobrevive a JSON: números, cadenas, booleanos, fechas y horas, búferes de bytes, listas y objetos. Si pone una función o un socket en el contexto, el `set` falla y nombra la clave, y nunca guarda la mitad. El contexto de un nodo desaparece cuando se borra el nodo y el de un flujo cuando se borra la pestaña. Ambos se van en el despliegue, en el mismo barrido que hace Node-RED.

## Cables duraderos

Marque un cable como duradero en el nodo de donde sale. La clave es `ew_durable`, una lista de los ids de los nodos a los que va ese cable. El archivo del flujo se sigue cargando y guardando byte por byte, porque las demás herramientas ignoran la clave:

```json
{
  "id": "count", "type": "function", "z": "line3", "x": 290, "y": 100,
  "ew_durable": ["influx"],
  "wires": [["influx", "reply"]]
}
```

Todos los cables de `count` a `influx` son ahora duraderos. El cable a `reply` sigue siendo uno corriente.

Lo que hace un cable duradero:

- **No escribe nada mientras el destino sigue el ritmo.** Los mensajes pasan de la memoria directamente al buzón del destino, igual que en un cable corriente, y la base de datos de estado no se toca. Un diseño que escribía todo primero llegó a cientos de gigabytes al día en una tarjeta flash para cubrir un fallo que ocurre unas pocas horas al año, así que esta es la regla.
- **Vuelca a disco cuando no lo sigue.** El cable empieza a volcar en cuanto el manejador del destino devuelve un error, su buzón se llena o no se está ejecutando. A partir de ahí cada mensaje se confirma en el archivo antes de que vuelva el `Send` del nodo emisor, de modo que, una vez que el emisor ha seguido adelante, un `kill -9` no puede llevárselo. Los mensajes que ya iban de camino al destino se desvían a disco, en orden, detrás del que falló. En el ejemplo anterior `reply` va en segundo lugar en el cableado. Mientras el cable vuelca, un HTTP 200 significa que la lectura ya está en disco.
- **Se vacía en orden, por lotes cuando el destino los acepta.** Una bomba entrega al destino los mensajes más antiguos del disco y espera a que los acepte. Ningún mensaje adelanta a otro. Un destino que escribe en una base de datos puede aceptar una tanda de hasta 256 mensajes como una sola escritura, y `influxdb out` lo hace. Con el historiador respondiendo una escritura en 8 ms, una acumulación se vaciaba a unas 110 lecturas por segundo de una en una, y una planta que envía 100 por segundo apenas la reducía. Con unos cientos de lecturas por escritura, se vacía a la velocidad que permiten las escrituras. Cualquier otro destino sigue recibiendo un mensaje cada vez. Si un lote no se acepta, los mensajes anteriores al primero que falló se marcan como hechos. Ese se reintenta solo con el reintento que se describe más abajo, y el resto se vuelve a enviar como lote. Cuando la cola queda vacía, el cable vuelve a la memoria y deja de escribir.
- **Reintenta lo que el destino falla.** El mismo mensaje se vuelve a enviar a los 250 ms, luego a los 500 ms, duplicando hasta 5 segundos, durante todo el tiempo que haga falta. Los nodos Catch del flujo se enteran del primer fallo y no de cada reintento. Un destino que está parado, que un despliegue ha reemplazado o que no ha podido arrancar se espera, no se salta.
- **Sobrevive a un reinicio.** Lo que quede en disco cuando el proceso vuelva se entrega primero.
- **Respeta una cuota de disco.** `store.durable.maxBytes` (256 MiB) abarca todos los cables duraderos juntos, contando el cuerpo de cada mensaje más 64 bytes. Cuando se llena, decide el nodo al que va el cable según la política de desbordamiento que ya tiene. `block` espera hasta `blockTimeout` a que haya espacio y después da error, y `drop-newest` rechaza el mensaje que llega. `drop-oldest` expulsa el mensaje más antiguo que no se esté entregando, y `error` lanza el error a un nodo Catch. Cada caso se cuenta y se anuncia como un evento de descarte. Hay una excepción. Un mensaje ya aceptado en memoria que el cable tiene que pasar a disco entra aunque supere la cuota, porque rechazarlo supondría descartar uno más antiguo y conservar otros más recientes. El exceso es como máximo lo que contiene el destino, es decir, su buzón más el mensaje que su goroutine ha tomado y aún no ha empezado. Por eso la cuota puede marcar unos pocos mensajes de más durante un momento. El archivo ocupa algo más que la cuota, por la sobrecarga de páginas de SQLite y el registro de escritura anticipada. Una prueba lo llena, lo vacía y lo vuelve a llenar seis veces para demostrar que no sigue creciendo.
- **Muestra su profundidad.** `hotloop_flow_durable_wire_depth{wire="..."}` son los mensajes en espera, con `_bytes`, `_delivered_total`, `_retries_total` y `_dropped_total` a su lado, y `hotloop_flow_durable_bytes` frente a `hotloop_flow_durable_max_bytes` es la cuota.
- **No reinicia el nodo.** Marcar un cable como duradero en un flujo en ejecución es un cambio de cableado, como mover un cable.

Un cable que deja de ser duradero, o que se borra, ve su cola purgada, contada como descartada y anunciada. Esos mensajes no tienen adónde ir, y conservarlos llenaría la cuota con una cola que nadie puede ver.

### Lo que promete y lo que no

**Mientras el cable está sano hay una ventana de pérdida.** Lo que está en memoria es el buzón del destino y la llamada que está haciendo, y un `kill -9` o un corte de corriente se lo lleva. Ese es el precio de no escribir nada. Con un buzón de 1024 y un destino rápido, son los mensajes de más o menos un sondeo. Cuando el cable ya está volcando, que es cuando el destino está caído y los datos corren riesgo, no hay ventana de pérdida. La prueba con kill -9 de más abajo se hace a mitad de la caída por esa razón, con la cola en disco. Las pruebas no matan el runtime con el cable sano para contar, porque la respuesta es "se pierden unos pocos" y ese es el diseño.

**La entrega es de al menos una vez.** El destino ha tomado un mensaje cuando su manejador vuelve sin error. Después, el cable lo marca como hecho en disco. Un `kill -9` entre las dos cosas significa que el mensaje vuelve a salir tras el reinicio. Cuántos depende de `store.durable.ackFlush`. Las marcas se escriben juntas, así que con el valor por defecto de `100ms` son los mensajes terminados en los últimos 100 ms. Con `0s` cada marca se escribe antes de enviar el siguiente mensaje, de modo que son como máximo el que iba en vuelo, o el lote en vuelo, hasta 256 mensajes, si el destino acepta lotes.

Parece un agujero, así que esto es lo que lo cierra para el destino para el que se construyó. Un mensaje que cruza un cable duradero lleva estampado `msg._queuedAt` con la hora en que entró en el cable. `influxdb out`, sin marca de tiempo configurada, escribe el punto a esa hora. Una repetición es la misma serie a la misma hora, e InfluxDB lo trata como una sobrescritura, así que el recuento de filas no se mueve. También resuelve el otro problema del almacenar y reenviar: sin ello, cada lectura retenida durante una caída se estampa cuando InfluxDB vuelve, y una hora de historial aterriza en un minuto. Un destino que estampa al llegar, como un `now()` en una inserción de Postgres, guardaría la repetición dos veces. Además pondría la hora reenviada en el lugar equivocado. Use `msg._queuedAt`.

**"Tomado" es tan sólido como el nodo.** `influxdb out` hace su escritura dentro del manejador, así que tomado significa escrito. Un nodo que pasa el trabajo a otra goroutine y vuelve ha prometido menos. El cable no puede ser más duradero que aquello a lo que está conectado.

**Algunas propiedades no hacen el viaje.** Un identificador vivo no puede cruzar un reinicio ni recibir respuesta después. Por eso `msg.req` y `msg.res` (los del nodo HTTP In) y cualquier otra cosa que no se pueda serializar se dejan fuera de los mensajes de un cable duradero. La primera vez que ocurre en un cable, se registra con el nombre de la propiedad. El payload siempre se conserva. Si no se puede guardar, el mensaje se rechaza con un error que nombra la ruta.

**Un mensaje malo puede retener un cable.** Un destino que falla siempre el mismo mensaje lo recibe siempre, con la pausa de 5 segundos entre intentos, y los mensajes de detrás esperan. El contador de reintentos y la profundidad son la forma de verlo. Es lo correcto para un historiador caído, pero es un valor por defecto equivocado para un mensaje mal formado, así que a un cable se le puede poner un límite. Defina `"ew_durable_attempts": {"influx": 20}` en el nodo de donde sale, o use el diálogo del cable en el editor. Cuando el destino ha rechazado un mensaje desde la cola ese número de veces, el mensaje pasa al flujo como un error del nodo que lo rechazó, con el mensaje adjunto. Un nodo Catch puede aparcarlo y el cable sigue adelante. Sin la clave no cambia nada. Sigue sin haber una cola de mensajes fallidos: un nodo Catch es donde usted la construye, y `hotloop_flow_durable_wire_given_up_total` cuenta lo que fue a parar allí.

## Ajustes

```yaml
store:
  path: ""              # empty is state.db in data.dir
  synchronous: normal   # normal | full
  context:
    persist: true
    flushInterval: 30s  # 0s writes every change at once
  durable:
    maxBytes: 268435456
    ackFlush: 100ms     # 0s marks each message before the next is sent
```

Entorno: `HOTLOOP_FLOW_STORE_PATH`, `HOTLOOP_FLOW_STORE_SYNCHRONOUS`, `HOTLOOP_FLOW_CONTEXT_PERSIST`, `HOTLOOP_FLOW_CONTEXT_FLUSH_INTERVAL`, `HOTLOOP_FLOW_DURABLE_MAX_BYTES`, `HOTLOOP_FLOW_DURABLE_ACK_FLUSH`. El chart usa los mismos nombres bajo `store:` en `values.yaml`.

`synchronous: normal` ejecuta el archivo en modo de escritura anticipada sin un fsync en cada confirmación. Una confirmación sobrevive a que maten el proceso, que es la prueba con `kill -9` de más abajo. No sobrevive a un corte de corriente en todos los sistemas de archivos. `full` sí, y `full` es el que desgasta la tarjeta.

## La prueba

Medido con un InfluxDB 2.9.1 real en Podman. No se simula nada.

Un productor envía a un flujo en flow.json una lectura numerada veinte veces por segundo. El flujo la cuenta en el contexto de flujo y la manda por un cable duradero a `influxdb out`. La lectura no lleva marca de tiempo, así que un mensaje entregado dos veces serían dos filas. Un pequeño paso intermedio entre el flujo e InfluxDB registra cada escritura que InfluxDB aceptó. InfluxDB trata un punto escrito dos veces a la misma hora como un solo punto, de modo que las filas por sí solas no pueden mostrar una repetición.

| Hora | Qué pasó |
|---|---|
| 00:13:53 | El flujo arrancó, 20 lecturas por segundo. |
| 00:14:53 | `podman kill` a InfluxDB. Permanece caído diez minutos. El cable vuelca a disco. |
| 00:19:54 | Cinco minutos después, profundidad de cola 5,989 en disco. `kill -9` al runtime. |
| 00:19:59 | El runtime arrancó de nuevo, InfluxDB sigue caído. Encuentra 5,992 mensajes en disco y sigue aceptando nuevos. |
| 00:24:59 | InfluxDB arrancó. Profundidad de cola 11,989. |
| 00:25:25 | Vaciando, profundidad de cola 5,987. `kill -9` al runtime otra vez, a mitad de la cola. |
| 00:25:30 | El runtime arrancó de nuevo con 5,948 en disco. |
| 00:25:53 | Acumulación vaciada. Noventa segundos más de entrada constante, luego un recuento. |

```
deliveries      15987 writes InfluxDB answered 204 to
delivered twice 5 [7829, 7830, 7831, 7832, 7833]
sent            16185
accepted (200)  15982
failed          203
rows stored     15982
distinct seqs   15982
missing         0 []
doubled         0 []
unacked stored  0 []
```

Todas las lecturas a las que el flujo respondió 200 están en InfluxDB, una vez cada una. **Ninguna falta, ninguna duplicada.** Las 203 que fallaron fueron peticiones que llegaron mientras el runtime estaba caído, es decir, el productor recibiendo un no. Ninguna se guardó.

Cinco mensajes se entregaron a InfluxDB dos veces. Son los que la segunda parada pilló entre que InfluxDB los tomó y la marca de "hecho" llegó al disco, dentro de la ventana de `ackFlush`. Cada uno llevaba el mismo `_queuedAt`, así que la segunda escritura sobrescribió la primera y el recuento de filas no se movió. Así se ve [al menos una vez](#lo-que-promete-y-lo-que-no) cuando funciona. Es también lo que un destino que estampa al llegar habría guardado dos veces.

Lo que esto no cubre: un `kill -9` con el cable sano. Las lecturas que están en memoria en ese momento se pierden, por diseño, y no las contamos.

## Lo que escribe en disco

`write_bytes` de `/proc/<pid>/io` es lo que se le pidió al kernel que enviara al almacenamiento para el proceso, sin las escrituras canceladas. Es la cifra que le importa a una tarjeta flash. Cada fila son 300 segundos de un escenario, tras 30 segundos de estabilización, con disk-writes.sh. El flujo es el flujo de prueba con InfluxDB detrás, así que la carga es real.

```bash
BIN=./hotloop-flow SECS=300 bash docs/durable/disk-writes.sh
```

| Escenario | Tasa | Vaciado de contexto | Escrito por hora | Por día |
|---|---|---|---|---|
| Inactivo, un cable duradero en el flujo | ninguna | 5 s | 0 bytes | 0 |
| Cable duradero sano, carga constante | 20 msg/s | 30 s | 1.7 MiB | 0.04 GB |
| Cable duradero sano, carga constante | 50 msg/s | 30 s | 1.2 MiB | 0.03 GB |
| Igual, contexto vaciado cada 5 s | 20 msg/s | 5 s | 5.1 MiB | 0.12 GB |
| Igual, contexto vaciado cada 5 s | 50 msg/s | 5 s | 4.2 MiB | 0.10 GB |
| Solo contexto, cable corriente | 20 msg/s | 30 s | 1.2 MiB | 0.03 GB |
| Cable volcando, InfluxDB caído | 20 msg/s | 5 s | 728 MiB | 17 GB |
| Cable volcando, `synchronous: full` | 20 msg/s | 5 s | 1,011 MiB | 24 GB |

Léalo en tres partes.

**Inactivo no escribe nada.** Cero bytes en cinco minutos.

**Un cable sano no escribe nada por su cuenta.** Las filas sanas son contexto persistente, un contador que sube con cada mensaje, y nada más. La fila de solo contexto con un cable corriente queda dentro del ruido respecto a ellas. El intervalo de volcado del contexto era de cinco segundos hasta esta tabla. A veinte mensajes por segundo eso eran 5,1 MiB por hora, 0,12 GB al día, y treinta segundos lo bajan a 1,7 MiB, por eso el valor por defecto es treinta. Un kill -9 pierde entonces hasta treinta segundos de contexto.

**Un cable que vuelca sale caro, pero solo mientras vuelca.** Cada mensaje es su propia confirmación, unos 10 KB de escrituras cada uno, porque el emisor espera al disco. Diez minutos de caída a veinte por segundo son unos 120 MiB, y una caída de un día entero, unos 17 GB. Ese es el coste de "en disco antes de que el emisor siga", y solo se paga mientras el historiador está caído. La confirmación en grupo comparte una transacción entre emisores concurrentes, pero un emisor hace una confirmación.

Una cifra más, porque me pilló por sorpresa. A 100 mensajes por segundo este banco de pruebas no mantuvo el cable sano. El destino dejó de seguir el ritmo, y el cable volcó y siguió volcando durante toda la ejecución, 3548 MiB por hora. No investigamos si lo lento era el paso intermedio o InfluxDB. Es el diseño funcionando como está escrito. "Saturado" cuenta como no seguir el ritmo, así que un destino más lento que su entrada pone un cable duradero en el disco. A 50 mensajes por segundo se mantuvo sano.

El diseño anterior a este escribía cada mensaje primero en disco. Con el primer esquema (páginas de 4 KiB, una tabla y un índice) eso midió 632 MiB por hora a 20 mensajes por segundo, incluso con InfluxDB sano. Midió 1163 MiB con cada marca de "hecho" escrita al instante. De ahí viene lo de "disco solo durante una caída".

### En hardware real

Estas cifras se midieron en una máquina x86 bajo WSL2, y desde entonces el almacén duradero se ha ejecutado en hardware real (2026-11-17). Los bytes escritos dependen del código y del tamaño de página, así que las cifras de arriba se mantienen. El comportamiento de una tarjeta con ellas (amplificación de escritura, desgaste) es otro asunto. También lo son la memoria, el tiempo de arranque y los mensajes por segundo sostenidos, y esas cifras siguen indicando dónde se midieron.
