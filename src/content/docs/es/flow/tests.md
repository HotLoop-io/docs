---
title: "Pruebas junto a los flujos"
description: "Escriba un archivo de pruebas junto a un flujo, ejecútelo con un reloj simulado, condicione el despliegue a que pase y nada sale de la prueba."
---

"¿Mi cambio rompió la línea?" se responde antes del despliegue, por la persona que hace el cambio, y no a las 3 de la madrugada por la persona de guardia. Por eso un flujo puede tener pruebas. Son YAML que vive junto al archivo del flujo y pasa por la misma revisión:

```yaml
# line3.test.yaml
flows: line3.json            # relative to this file; flows.json if you leave it out
tests:
  - name: a high reading raises the alarm and nothing else
    inject:
      - node: reading                  # by name or by id
        msg: {topic: line3/temp, payload: 92.5}
    expect:
      - node: over limit?              # the Switch
        port: 1
        msg: {payload: 92.5}
        within: 500ms
      - node: over limit?
        port: 2
        nothing: true
      - node: alarm out                # a Debug: checked on what it received
        msg: {payload: HIGH}

  - name: a negative reading is caught, not alarmed on
    inject:
      - node: reading
        msg: {payload: -4}
    expect:
      - node: errors                   # a Catch node
        error: "out of range"
```

```bash
hotloop-flow test -junit report.xml line3.test.yaml
```

```
--- PASS: a high reading raises the alarm and nothing else (0.00s)
--- PASS: a negative reading is caught, not alarmed on (0.00s)
ok	line3.test.yaml	2 passed, 0 failed, 0 errors (0.00s)
```

Eso es el runtime real y los nodos reales, dentro del proceso, sin servidor y sin editor. Cada prueba recibe un runtime propio, así que nada de lo que una prueba deje en un Delay o en un contexto se filtra a la siguiente.

- **`inject`** mete mensajes, en orden, cada uno tratado antes de que entre el siguiente. Un nodo con entrada lo recibe ahí. Una fuente como Inject o MQTT In lo envía por su primera salida como si lo hubiera producido. A un nodo Inject sin mensaje se le pulsa el botón.
- **`expect`** observa la salida de un nodo, contando los puertos desde 1 como hace el editor. Un nodo sin salidas, como un Debug, se comprueba con lo que recibió. Una instancia de subflujo se observa en sus propias salidas, vengan de donde vengan dentro de ella.
- **`msg`** es lo que tiene que contener el mensaje. Cada propiedad que dé tiene que estar ahí con ese valor, hasta el fondo. Todo lo demás del mensaje se ignora, así que una prueba sobre la carga sigue pasando cuando alguien empieza a poner `msg.topic`. **`assert`** es una expresión JSONata que tiene que dar verdadero, para las comprobaciones que un literal no puede hacer. **`error`** es el texto que tiene que contener el error que capturó un nodo Catch.
- **`within`** es un plazo. Un mensaje que llega tarde falla, y el fallo dice cuánto. **`nothing: true`** y **`count: N`** se comprueban cuando el flujo se ha quedado en silencio, porque solo entonces "no salió nada" significa algo. Dos expectativas en un puerto son dos mensajes, en ese orden.

Una prueba termina en cuanto ha ocurrido todo lo que espera y el flujo no tiene nada más que hacer. El `timeout` es de 5 segundos salvo que usted indique otro, en el reloj propio de la prueba, que es la sección siguiente.

Un fallo dice qué salió en su lugar y en qué se diferencia:

```
--- FAIL: the alarm says LOW (0.00s)
    expect 1: debug "alarm out" (alarm-out): 1 message(s) received and none matched; the first one differs at msg.payload: wanted "LOW", got "HIGH"
      at 0s: {"payload":"HIGH","topic":"line3/temp"}
```

Una prueba que no puede ejecutarse es un error, no un aprobado. Las causas son un nodo que nombra y que no está en el flujo, un nombre que comparten dos nodos, un puerto que el nodo no tiene o un nodo del flujo que no arranca. Igual que una clave mal escrita. `expcet:` se rechaza al leer el archivo. Un error de tipeo que se saltara en silencio dejaría una prueba sin nada que comprobar, y una prueba sin nada que comprobar pasa. Estado de salida 1 para todo lo que no sea que todo pase, y `-junit` escribe el informe que lee cualquier sistema de CI.

## En el reloj de la prueba

Nadie ejecuta una suite de pruebas que espera un Delay de cinco minutos, así que una prueba no espera. Lleva su propio reloj y lo mueve directamente a lo siguiente que algo del flujo está esperando. Puede ser un Delay que suelta, el segundo mensaje de un Trigger, un Inject con intervalo o crontab, un Join o Batch que agota su tiempo o un Link Call que se rinde. El temporizador se dispara y el flujo trata lo que envió. Solo entonces busca el reloj lo que vence a continuación, en el mismo orden que habrían tomado los minutos reales. Cinco minutos de Delay son un paso y aproximadamente un milisegundo.

```yaml
  - name: a reading at 4m pushes the watchdog's off out to 9m
    clock: 2026-10-05T06:00:00Z     # when the test starts; the real time if you leave it out
    timeout: 20m
    inject:
      - {node: watchdog, msg: {payload: reading}}
      - {node: watchdog, msg: {payload: reading}, at: 4m}   # at: on the test's clock
    expect:
      - {node: watchdog, msg: {payload: "on"}}
      - {node: watchdog, msg: {payload: "off"}, within: 9m}

  - name: and not a moment before
    timeout: 8m59s
    inject:
      - {node: watchdog, msg: {payload: reading}}
      - {node: watchdog, msg: {payload: reading}, at: 4m}
    expect:
      - {node: watchdog, count: 1}  # the "on", and nothing else yet
```

**`at`** pone una inyección en un momento del reloj de la prueba, y todo lo que vence antes ocurre primero. **`within`** y **`timeout`** también corren en ese reloj. `timeout: 1h` en un flujo con un Inject cada diez minutos son seis ticks y unos milisegundos. **`clock`** fija cuándo empieza la prueba, para un flujo al que le importa la hora. Un crontab que se dispara a las seis y media se dispara cuando el reloj de la prueba dice las seis y media. El `Date` de un nodo Function, la marca de tiempo de un Inject, un nodo Change que fija una fecha y el `Expires` de una cookie leen todos el mismo reloj. Un flujo que marca y compara horas está por tanto de acuerdo consigo mismo bajo una prueba.

La suite prueba con él cada nodo de temporización de la paleta, al milisegundo. Eso cubre Delay en sus modos fijo, aleatorio, de tasa y temporizado, Trigger con extensión, Inject con intervalo, una vez al arrancar y con crontab, los tiempos de espera de Join y Batch, y un Link Call que nunca recibe su respuesta. Todo ello, una hora de tiempo de planta incluida, se ejecuta en bastante menos de un segundo. El reloj deja en paz a la CPU, así que un flujo aún ocupado tras un minuto de tiempo real hace fallar la prueba en lugar de colgar la suite. `$now()` y `$millis()` de JSONata siguen leyendo el reloj de pared.

## Pruebas desde el editor

Nadie escribe una prueba para un flujo que funciona. La escribe el día en que deja de funcionar, que es un día tarde. Por eso el editor crea una a partir de lo que el flujo acaba de hacer, en dos clics.

Cada mensaje de la barra lateral de depuración tiene un botón **Test**. Púlselo y el editor redacta una prueba a partir de ese mismo mensaje. Vuelve a meter lo que entró en la fuente y espera lo que mostró este nodo Debug. Cambie lo que quiera. Una lectura con marca de tiempo se comprueba mejor con un `assert` que fijada al milisegundo. Pulse **Add to tests** y aterriza en la suite junto al archivo del flujo, al final. Todo lo que ya estaba escrito ahí queda exactamente como estaba, comentarios incluidos. Un nombre que la suite ya tiene recibe un número al final en lugar de reemplazar nada.

El editor sabe lo que entró porque el runtime guarda los últimos 64 mensajes que entraron en el flujo por una fuente y los últimos 64 que llegaron a un nodo Debug. Los archiva bajo el id que un mensaje lleva de un nodo a otro. Es un anillo con un tope de tamaño, y un mensaje de más de 64 KB no se guarda, así que nunca hace crecer un pod. Un mensaje que ha sido expulsado, o que un nodo sustituyó por uno nuevo por el camino, no se puede redactar. El editor lo dice en lugar de adivinar qué entró.

El panel **Tests** ejecuta la suite contra la copia de trabajo, desplegada o no, así que lo descubre antes del despliegue. Cada nodo por el que pasó una prueba que pasa recibe una marca de verificación. Cada nodo del que trata un fallo recibe una cruz con el motivo al pasar el cursor, y pulsar un fallo le lleva a su nodo. Edite lo que sea y las marcas desaparecen, porque describen un flujo que ya no existe. **Edit** abre la suite entera como YAML. Un despliegue que la [barrera](#la-compuerta-de-despliegue) rechaza aterriza en el mismo panel, con los fallos en los nodos.

Todo esto se ejecuta en un navegador real contra el binario real en cada pull request.

## La compuerta de despliegue

Las pruebas en el portátil de alguien demuestran el flujo que tenía en su portátil. La barrera demuestra el que se está desplegando. Mantenga la suite en la instancia, junto al archivo del flujo que prueba. Eso significa `data/flows.test.yaml` junto a `data/flows.json`, mediante `PUT /tests` o el editor. Active `tests.gate`, y cada despliegue ejecuta la suite contra los flujos que está a punto de poner. Uno que no pasa se rechaza, con un 422 y el informe completo:

```
$ hotloop-flow deploy -file flows.json -note "raise the alarm at 95"
1 changed

Tab "Line 3" (t1)
  ~ switch "over limit?" (chk)
      rules[0].v: "80" -> "95"
hotloop-flow: the deploy was refused: 1 of 2 flow tests didn't pass, and the flows already running are untouched; "a high reading raises the alarm and nothing else": expect 1: switch "over limit?" (chk): nothing sent from port 1

--- FAIL: a high reading raises the alarm and nothing else (0.00s)
    expect 1: switch "over limit?" (chk): nothing sent from port 1
    expect 2: switch "over limit?" (chk): expected nothing, and 1 message(s) sent from port 2
      at 0s: {"payload":92.5,"topic":"line3/temp"}
    expect 3: debug "alarm out" (alarm-out): nothing received
--- PASS: a negative reading is caught, not alarmed on (0.00s)
FAIL	flows.test.yaml	1 passed, 1 failed, 0 errors (0.00s)
```

Eso es una ejecución real, con el binario, la barrera activada, la suite del principio de esta sección guardada junto a su archivo de flujo y un token de despliegue.

**Los flujos que ya se están ejecutando no se enteran.** La barrera se ejecuta antes de escribir un solo byte, así que no hay cambio en el archivo de flujos, ni en las credenciales, ni registro de despliegue, ni reinicio. El rechazo queda en la pista de auditoría como un `deploy.refused` que dice que las pruebas fallaron. Y las pruebas no se ejecutan en absoluto en el proceso del servidor. Se ejecutan en un hijo, este mismo binario como `hotloop-flow test -stdin`, al que se entregan por stdin los flujos candidatos y la suite. Una prueba arranca cada nodo del flujo, y algunos se registran donde todo el proceso los comparte, como un Link In por su id o una ruta HTTP por su path. Ejecutado aquí dentro, el Link In del candidato respondería por el del que está en marcha en cuanto arrancara. En un hijo la prueba nunca toca nada de lo que usa la línea. Un nodo que entra en pánico en una goroutine propia derriba la prueba y no la planta, y la memoria se devuelve cuando el hijo termina. La prueba lo demuestra a las duras. El candidato rechazado tiene el mismo Link In, y tras el rechazo un mensaje por el enlace del flujo en marcha sigue llegando.

Tres decisiones que conviene conocer. **Está activada por defecto.** Sin suite junto al archivo de flujo no hay nada que falle, así que el despliegue pasa y dice que no se comprobó. El día que alguien escribe una suite, cada despliegue la ejecuta, y `tests.gate: false` despliega sin comprobar. **Las pruebas que no pueden ejecutarse no pasan.** Un hijo que no arranca, o una ejecución más larga que `tests.timeout`, rechaza el despliegue y dice cuál de las dos. **Los rollbacks se saltan la barrera.** Un rollback es como alguien sale de un mal estado y vuelve a uno que ya funcionó, y retenerlo con las pruebas de hoy alargaría una interrupción. Con la barrera activada y sin suite no hay nada que falle. El despliegue pasa y el registro dice por qué no se comprobó.

## Contexto y credenciales

Toda prueba empieza con contexto vacío, sea lo que sea que dejó la prueba anterior. Un contador que una prueba llevó a 42 no es donde empieza la siguiente. Una suite en la que la segunda prueba solo pasa si la primera se ejecutó antes engañaría el día que alguien ejecute una prueba por separado. Así que una prueba que necesita un contador en 41 lo dice, y dice qué tiene que contener el contexto cuando termina:

```yaml
  - name: picks up where the line left off
    context:                        # what the test starts with
      global: {limit: 90}
      flow: {Line 3: {count: 41}}   # flow context, by tab label or id
    credentials:                    # by node name or id; never the real ones
      historian: {token: test-token}
      plc api: {password: s3cret}
    inject: [{node: count, msg: {payload: 95}}]
    expect:
      - {node: out, msg: {count: 42}}
      - context:                    # what it holds at the end
          global: {alarm: true}
          flow: {Line 3: {count: 42}}
          node: {count: {last: 95}} # node context, by node name or id
```

`context` en una expectativa se compara como `msg`, y `null` significa que la clave no debe estar definida. Un fallo dice qué contiene realmente el ámbito, porque la causa habitual es un error de tipeo: `flow context of "Line 3" (t1): cuont: not set; it holds count`.

Una prueba nunca ve las credenciales reales. Se ejecuta con las que nombra, y eso es lo que hace seguro confirmar una prueba en el repositorio. Llegan a un nodo exactamente como lo harían las reales. La contraseña de una petición HTTP aparece en la cabecera `Authorization` que habría enviado, y una configuración de InfluxDB que no arranca sin token arranca con el de la prueba. Un nodo que lee una contraseña de un archivo montado mediante `ew_credentialFiles` recibe en su lugar la credencial de la prueba para ese campo, porque una prueba no lee nada del disco. Recibe una vacía cuando la prueba no nombra ninguna.

El contexto vive en memoria durante una prueba, nunca en la base de datos de estado. Por eso una prueba no lee nada de lo que dejaron los flujos en ejecución y no les deja nada. Un fixture es YAML en la prueba, no un archivo que finge ser una base de datos.

## Nada sale de la prueba

Una prueba que ejecutara de verdad su MQTT Out publicaría en el broker de la planta, y en ese momento es un despliegue y no una prueba. Así que, en una prueba, todo nodo que habla con el mundo fuera del proceso recibe un sustituto. Eso abarca MQTT de entrada y salida, HTTP de entrada, respuesta y petición, PostgreSQL, InfluxDB, TCP y UDP de entrada, salida y petición, WebSocket de entrada y salida con el listener y el cliente que hay detrás, los nodos de archivos, `exec`, `scan` y `netinfo`.

El nodo sigue haciendo todo su trabajo hasta justo antes del cable. El MQTT Out sigue calculando el topic, el QoS y los bytes. El HTTP Request sigue generando la URL, construyendo el cuerpo y siguiendo redirecciones, y el nodo PostgreSQL sigue construyendo el SQL y sus parámetros. Luego se lo entrega al sustituto, que lo registra y responde con lo que el test programó. Sin programar, la respuesta es nada y éxito: ninguna fila, un 200 vacío, un comando que salió con 0. Las fuentes (MQTT In, HTTP In, TCP y UDP In, WebSocket In, Watch) no se suscriben, no escuchan ni consultan, así que lo que llega es lo que la prueba inyecta.

```yaml
  - name: the limit comes from the database and the alarm goes to the broker
    inject:
      - node: reading
        msg: {topic: "3", payload: 92.5}
    replies:
      - node: lookup limit                   # a PostgreSQL query
        reply: {rows: [{limit_c: 90}]}
      - node: maintenance api                # an HTTP Request
        reply: {statusCode: 503, payload: {error: down for maintenance}}
      - node: historian                      # InfluxDB, and it's down
        error: connection refused
    expect:
      - node: lookup limit
        sent: {query: "select limit_c from limits where line = $1", params: ["3"]}
      - node: to the plant                   # an MQTT Out
        sent: {topic: line3/alarm, payload: HIGH, qos: 1, retain: true}
      - node: errors
        error: connection refused
```

**`sent`** es lo que el nodo habría enviado, comparado como `msg`. **`replies`** programa lo que vuelve. La primera respuesta listada para un nodo responde a su primera llamada y la siguiente a su segunda, mientras la última sigue respondiendo, así que "respondió y luego dejó de hacerlo" son dos líneas. **`error`** hace fallar la llamada como lo haría la real, de modo que el camino que toma su flujo cuando el historiador está caído se prueba antes de que el historiador se caiga alguna vez.

| Nodo | `sent` | `reply` |
|---|---|---|
| MQTT Out | `topic`, `payload`, `qos`, `retain` | |
| HTTP Request | `method`, `url`, `headers`, `payload` | `statusCode` (200), `headers`, `payload` |
| HTTP Response | `statusCode`, `headers`, `payload` | |
| PostgreSQL | `query`, `params` | `rows` para una consulta, `rowCount` para un insert |
| InfluxDB | `line`, el line protocol | |
| TCP Out, UDP Out | `host`, `port`, `payload` (`session` al responder) | |
| TCP Request | `host`, `port`, `payload` | `payload`, leído como el nodo lee una respuesta real |
| WebSocket Out | `payload` (`session` al responder) | |
| File | `filename`, `action`, `payload` | |
| File In | `filename` | `payload`, el contenido |
| exec | `command`, `args` | `stdout`, `stderr`, `code` (0) |
| scan | `range`, `ports` | `devices` |
| netinfo | | `interfaces` |

Algunas cosas pertenecen a la caja y no al flujo, así que una prueba las deja para el despliegue. Son la lista de permitidos de `exec`, los ámbitos de rutas y descubrimiento y los certificados de un `tls-config`. Bajo una prueba no se ejecuta, abre, sondea ni marca nada, así que no hay nada que acotar ni cifrar. El despliegue sigue respondiendo por todas ellas en la caja donde aterriza.

La prueba es un test que apunta cada uno de esos nodos a un puerto TCP, un puerto UDP y un directorio que la prueba controla. Pasa una lectura por todos ellos y comprueba lo que cada uno habría enviado, byte a byte. Luego cuenta: cero conexiones, cero datagramas, ningún archivo escrito, nada ejecutado. Un nodo que sale al exterior y no tiene sustituto se rechaza por su nombre antes de que se ejecute nada. La prueba de la paleta falla si alguien añade uno.
