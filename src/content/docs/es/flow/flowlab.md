---
title: "FlowLab: bancos de prueba"
description: "Ejecute una pestaña como diagrama en bancos de prueba y registradores de datos: nodos con bucles, cable de error, puerto serie, panel y depurador."
---

Construya un banco de pruebas o un registrador de datos dibujándolo, y vea moverse cada valor por el cable. FlowLab es la parte de Flow para ese trabajo. Su unidad es el diagrama, que es la otra forma en que Flow ejecuta una pestaña. En un flujo, un mensaje atraviesa un nodo y cualquier entrada lo despierta. En un diagrama, cada nodo se ejecuta una vez por ejecución, cuando todas las entradas que tienen cable contienen un valor. Dos nodos sin cable entre ellos se ejecutan a la vez. Así se construye un banco de pruebas o un registrador de datos: usted lee un dispositivo, lo analiza, decide si es estable, lo muestra y lo anota.

Los flujos no se ven afectados por nada de esto. Una pestaña que lleva `ew_diagram` queda fuera del runtime de mensajes, y todas las demás pestañas se ejecutan exactamente como antes.

Lo que significa para usted: dibuja la lógica una vez, pulsa Ejecutar y ve cómo se mueven los valores por los cables. Cualquiera con la dirección del panel puede ver la misma ejecución en un teléfono.

## El archivo

Un diagrama es una pestaña con un objeto `ew_diagram`. Sus nodos son entradas normales del archivo de flujo. `wires` nombra el nodo al que va un cable, como siempre. `ew_in` en el nodo de origen dice a qué entrada de ese destino llega cada cable, con la misma forma:

```json
{ "id": "a", "type": "dia-const", "z": "d", "value": "1", "x": 100, "y": 80,
  "ew_in": [["a"], []], "wires": [["sum"], []] }
```

El archivo se carga y se guarda byte por byte con estas claves dentro. Ajustes de la pestaña:

| Clave | Qué hace |
|---|---|
| `autostart` | `true` inicia la ejecución cuando arranca Flow y después de cada despliegue, sin ningún navegador abierto. |
| `role` | `"body"` para un diagrama que ejecuta un bucle. Un cuerpo no se ejecuta por sí solo. |

Cada nodo tiene además una entrada opcional `after` y una salida `done`. Conecte el `done` de un nodo con el `after` de otro y el segundo espera al primero, sin nada entre ellos. El orden es un cable que se ve y se puede comparar con diff.

## Ejecución

Un diagrama se ejecuta a partir de lo desplegado, así que abra una pestaña de diagrama en el editor y pulse Run. La barra sobre el lienzo tiene:

- **Highlight execution**: cada nodo espera un momento antes de ejecutarse para que usted pueda seguirlo. El cable que cruzó un valor se ilumina y se apaga solo a los diez minutos.
- **Pause, Resume, Step into, Step over, Step out**: el paso avanza nodo a nodo, mientras que Over ejecuta todo el cuerpo de un bucle e Into se detiene en el primer nodo de él.
- **Break on selected**: un punto de interrupción en el nodo seleccionado. Pulse dos veces un cable para sondearlo (guarda sus últimos 100 valores) o para detenerse cuando llega un valor. Una sonda nunca cambia una ejecución.
- **Abrir panel**: la página del operador.

Pase el cursor sobre cualquier cable tras una ejecución para ver el último valor que llevó. El botón de problemas enumera todos los motivos por los que un diagrama no puede ejecutarse, cada uno con el nodo y la entrada.

| Llamada | Qué hace |
|---|---|
| `GET /diagrams`, `GET /diagrams/{id}` | Lo que está desplegado, el panel y el último valor de cada cable. |
| `GET /diagrams/{id}/trace` | Lo que hizo la última ejecución, en orden: cada nodo que empezó o terminó y cada valor que cruzó un cable, con los milisegundos desde el inicio de la ejecución. Un diagrama que no se ha ejecutado desde que se desplegó responde 404. |
| `POST /diagrams/{id}/run`, `/stop`, `/debug` | Requiere `diagram.run`. Cada una queda en el registro de auditoría con quién la hizo. |
| `POST /diagrams/{id}/sub` | Envíe `{flows, nodes, name}` y recibirá el archivo de flujo con esos nodos convertidos en un subdiagrama. Solo lee y calcula; no se guarda ni se despliega nada. |
| `PUT /diagrams/{id}/controls/{node}` | Fija un control. Se comprueba según su tipo, rango y opciones. |
| `PUT /diagrams/{id}/breakpoints`, `/probes` | Las claves son un id de nodo, `wire:<wire key>` o `diagram:<tab>`. |

Los eventos de una ejecución usan el socket del editor, como `diagram/<id>/node`, `token`, `run`, `paused` y `values`.

## Nodos

| Nodo | Qué hace |
|---|---|
| `dia-const`, `dia-math`, `dia-compare`, `dia-logic` | Valores y aritmética. Las operaciones matemáticas se aplican elemento por elemento en las matrices. |
| `dia-wait` | Espera y después pasa su entrada. |
| `dia-bundle`, `dia-field`, `dia-array` | Registros y matrices. |
| `dia-while`, `dia-for` | Bucles. El cuerpo es un diagrama propio, nombrado por su pestaña. Los valores arrastrados parten de un cable o de Start values y salen como estaban en la última pasada. Un bucle for toma un número o una matriz. Un bucle while se ejecuta al menos una vez. |
| `dia-case` | Estructura de casos. El valor en `selector` elige un cuerpo para ejecutar, y solo se ejecuta ese cuerpo. Un booleano elige `true` o `false`, un número elige el caso de ese valor sea cual sea su escritura, y una cadena o un enum elige el caso de ese nombre. Los casos son un objeto JSON de nombre de caso a diagrama, y un valor que ningún caso nombra ejecuta el predeterminado. Sin predeterminado, el nodo pone un error en su cable de error, y el despliegue avisa de que no hay predeterminado (un booleano con los dos casos está exento). Cada cuerpo debe devolver cada resultado con el mismo nombre, y un cuerpo que no lo hace es un problema al desplegar. `case` de salida indica qué caso se ejecutó. |
| `dia-body-in`, `dia-body-out` | Los dos extremos de un cuerpo. `iter` es el número de pasada. `stop` termina un bucle while. El nombre de un valor arrastrado lo envía a la pasada siguiente. |
| `dia-serial-open`, `dia-serial-read`, `dia-serial-write` | Un puerto serie. Las lecturas terminan en un terminador o con un número de bytes. |
| `dia-instr-open`, `dia-instr-query`, `dia-scpi-parse` | Un instrumento de prueba, por dirección. Vea Instrumentos más abajo. |
| `dia-parse-reading`, `dia-stable` | Extraen un número y una unidad de una línea, y dicen si las últimas lecturas coinciden. |
| `dia-log-text` | Añade un registro como una fila de un archivo de texto, con una columna de hora. |
| `dia-daq-read` | Lee muestras de una tarea de adquisición de datos en hardware de NI, a través del servidor gRPC Device Server de NI. Vea Adquisición de datos más abajo. |
| `dia-mqtt-out` | Publica su valor a través de un servidor MQTT que configura el archivo de flujo, la misma conexión que usan los nodos MQTT. Márquelo como durable y un mensaje que el broker no recibe se escribe en disco y se envía, en orden, cuando el broker vuelve, incluso tras un reinicio. |
| `dia-postgres-out` | Escribe un registro como una fila de una tabla de PostgreSQL o TimescaleDB, a través del servidor que configura el archivo de flujo, la misma conexión que usa el nodo postgres. Márquelo como durable y una fila que la base de datos no recibe se guarda en disco y se escribe, en orden, cuando vuelve. Vea Una base de datos que se cae más abajo. |
| `dia-log-tdms` | Añade un registro a un archivo TDMS, un canal por campo. Vea más abajo. |
| `dia-control`, `dia-indicator`, `dia-chart` | El panel. |
| `dia-stats` | La media, el valor RMS, el mínimo, el máximo y la desviación estándar de una matriz. La desviación estándar divide entre n menos uno, así que necesita dos lecturas. |
| `dia-integral` | El área bajo una matriz por la regla del trapecio, como un solo número o como el área acumulada en cada muestra. |
| `dia-derivative` | La pendiente en cada muestra de una matriz. |
| `dia-filter` | Un filtro Butterworth paso bajo, paso alto, paso banda o rechazo de banda, de orden 1 a 10, con una frecuencia de corte en hercios. |

### Filtros

El nodo filter es un filtro Butterworth: plano donde pasa, sin rizado, y 3 dB por debajo en la frecuencia de corte. Su diseño parte del filtro analógico y la transformada bilineal. La frecuencia de corte se preajusta, así que el punto de 3 dB cae en la frecuencia que usted escribió. Funciona como una cadena de secciones de segundo orden, de modo que un orden alto sigue siendo preciso. Un paso banda o un rechazo de banda de orden n tiene 2n polos. La frecuencia de corte está por encima de cero y por debajo de la mitad de la frecuencia de muestreo. Un diseño que no se puede construir aparece en la lista de problemas antes de la ejecución. La frecuencia de muestreo es una propiedad, o una entrada que prevalece sobre ella. El filtro conserva su memoria de una llamada a otra dentro de una ejecución. Por eso un arreglo que un bucle corta en trozos sale como si se hubiera filtrado entero. Cada ejecución nueva parte del reposo.

No es un filtro de fase lineal, así que retrasa de forma distinta cada frecuencia. No tiene un modo de fase cero que filtre hacia delante y hacia atrás. Elija otro filtro cuando la sincronía entre dos señales tenga que coincidir. Integral y derivada toman el tiempo entre muestras de una entrada `dt` en segundos o de una entrada `rate` en hercios. La propiedad Samples per second es la tercera fuente.

### Registro en TDMS

`dia-log-tdms` escribe las mediciones que toma un banco de pruebas en un archivo TDMS, un formato que abren las herramientas de adquisición y análisis de datos. Conecte un registro a `row`. Cada campo del registro es un canal de un grupo. Un registro con `pressure`, `ok` y `operator` crea tres canales. Un número se guarda como flotante de 64 bits, verdadero o falso como booleano, y cualquier otra cosa como texto. Un campo que contiene una lista de números añade la lista entera, así que entra un bloque de muestras. Ajustes:

| Ajuste | Significado |
|---|---|
| `path` | El archivo. Si el archivo ya existe se añade al final, de modo que una ejecución tras otra construye un solo archivo. |
| `group` | El grupo en el que van los canales. |
| `columns` | Los campos que se registran, en orden. Vacío registra todos los campos, por nombre. |
| `properties` | Un objeto JSON de propiedades del archivo, como `{"title": "bench 4", "station": 4}`, que se escribe cuando empieza la ejecución. |
| `sync` | Activado por defecto: cada fila llega al disco antes de que el nodo termine. |

Cada fila es un segmento, escrito de una pieza. Si se va la luz en mitad de una, el archivo muestra dónde se cortó. Un lector devuelve todas las filas anteriores, y la ejecución siguiente repara el final del archivo y continúa. El tipo de un campo lo fija la primera fila de una ejecución. Una fila posterior que no encaja, como texto en una columna de números, va al cable de error como entrada incorrecta. El archivo queda como estaba. Un número que falta se escribe como no-es-un-número.

Para abrir el archivo, use cualquier lector de TDMS. La biblioteca admite propiedades de canal como `unit_string` y las propiedades de forma de onda `wf_start_time`, `wf_increment` y `wf_samples`. El nodo las deja sin definir.

El lector acepta:

- segmentos little endian y big endian
- datos intercalados y contiguos
- metadatos omitidos de un segmento cuando no han cambiado, y una lista de objetos nueva
- enteros de 8, 16, 32 y 64 bits, flotantes de 32 y 64 bits, booleanos, texto y marcas de tiempo

Rechaza estos por su nombre, sin leer el archivo a medias:

- datos brutos escritos por un controlador de adquisición de datos
- datos escalados o comprimidos
- flotantes de precisión extendida
- números de punto fijo y complejos

El escritor escribe datos little endian contiguos, y esos mismos tipos.

### El cable de error

Los nodos que hablan con el mundo tienen `err` de entrada y `err` de salida. Un error es un registro: una marca, un código numérico, el texto de origen y el nodo del que vino. Un nodo que recibe un error no hace trabajo y pasa el error. Un solo fallo al principio de una cadena salta, por tanto, todo lo que hay después y aparece una vez al final. Conecte un error a la salida `err` del cuerpo de un bucle y el bucle se detiene con él. El error aparece en la salida de error del bucle. Un indicador de error del panel se pone rojo ante un fallo y se despeja cuando llega el siguiente valor sin error.

### Un destino que se cae

Un `dia-mqtt-out` duradero envía directo al broker mientras este responde. Cuando el broker deja de responder, Flow guarda el mensaje en su almacén duradero antes de que el nodo termine. Después una bomba entrega la cola, del más antiguo al más nuevo, cuando vuelve el enlace. Todo lo que entra mientras otros esperan va detrás de ellos, así que nada adelanta a nada. La entrega desde la cola es al menos una vez. Un mensaje cuyo envío expiró antes de que el cliente notara el enlace perdido puede llegar igualmente cuando el cliente se reconecta. Por eso puede llegar dos veces. La cola vive en el mismo almacén y bajo la misma cuota de disco que un cable duradero. Se vacía tras un reinicio sin ninguna ejecución ni navegador. Sin durable, un mensaje que el broker no recibe es un error en el cable de error.

### Una base de datos que se cae

`dia-postgres-out` escribe cada registro que recibe como una fila, en la tabla que usted nombra mediante un servidor `hotloop-flow-postgres`. Los campos del registro van a las columnas del mismo nombre. Un registro con `n` y `sensor` rellena las columnas `n` y `sensor`. Liste las columnas, separadas por comas, para escribir solo algunas o para fijar su orden. Deje la lista vacía y el nodo usa los campos del registro. El nodo se ejecuta una vez por cada pasada de un bucle, así que un bucle escribe una fila por pasada. Una tabla o una columna que no sea un nombre simple es un problema al desplegar. Ninguna sentencia perdida llega a una ejecución. Un número entero entra igual en una columna entera, flotante o numérica. Un registro o un arreglo entra tal cual, que es lo que acepta una columna json o jsonb.

Nombre una **columna de tiempo** y cada fila recibe la hora a la que llegó al nodo. Es la hora en que se hizo la lectura, no la hora en que se escribió. Una fila que esperó cinco minutos en disco conserva el minuto en que se hizo.

Sin **Keep what the database misses**, una fila que la base de datos no acepta es un error en el cable de error del nodo. Con esa opción, la fila entra directa mientras la base de datos responde. Cuando la base de datos deja de responder, Flow guarda la fila en su almacén duradero antes de que el nodo termine. La salida `sent` del nodo dice `false`. Las filas esperan en disco y sobreviven a un reinicio. Se escriben en orden cuando la base de datos vuelve, y nada de lo que entra después las adelanta. Un retraso se escribe con muchas filas por sentencia, hasta 256. Un retraso acumulado mientras la base de datos no estaba se pone al día en segundos, no a un viaje de ida y vuelta por fila. La prueba deja 30,000 filas esperando en disco, el tamaño de cinco minutos a 100 por segundo. Todas se escriben en orden a los pocos segundos de volver la base de datos.

La entrega desde el disco es al menos una vez. Una fila cuya inserción se envió cuando cayó el enlace puede haberse confirmado con la respuesta perdida. Se envía de nuevo, así que puede escribirse dos veces, como mucho un lote. Para conservar una sola copia, dé a la tabla una clave única y elija **Skip** en On conflict. La base de datos descarta entonces la segunda.

La base de datos rechaza algunas filas por lo que contienen. Ejemplos son un valor demasiado grande para su columna, o una clave que ya existe con On conflict en Error. Esas filas se rechazarían siempre. Flow las deja pasar con un evento de auditoría, `diagram.row_rejected`, que lleva la fila, y escribe las filas que van detrás. Una fila mala nunca detiene el registro. Una base de datos caída, una tabla que aún no existe y una contraseña incorrecta son distintos, porque esas filas esperan.

### Instrumentos

`dia-instr-open` toma una dirección. Use `10.0.0.5:5025` para un instrumento de LAN en un socket sin formato, `serial:///dev/ttyUSB0?baud=19200&data=8&parity=E&stop=1` para uno serie, o un `/dev/ttyUSB0` o `COM3` sin más para 9600 8N1. La ejecución cierra la sesión al terminar. Si cae el enlace, la siguiente consulta la abre de nuevo y la caída se cuenta en la sesión.

`dia-instr-query` escribe un comando y el terminador, y luego lee la respuesta. Elija texto (una línea, por `reply`), ninguno (una escritura simple) o bloque. Bloque lee un bloque binario `#41024...` y pone las muestras por `samples` como un arreglo, como int8, uint8, int16, uint16, int32, float32 o float64, big o little endian. Un bloque indefinido `#0` termina en el primer fin de línea. Una respuesta que no llega a tiempo es un tiempo de espera agotado en el cable de error que nombra la dirección.

`dia-scpi-parse` lee una respuesta de texto como una lista de números, un número, una identidad o un byte de estado. Una identidad (`*IDN?`) se convierte en fabricante, modelo, serie y firmware, mientras que un byte de estado (`*STB?` o `*ESR?`) se convierte en los nombres de sus bits activados.

### Serie

Un puerto que desaparece es un fallo en el cable de error de la lectura, como con un cable desconectado o un adaptador desenchufado. La siguiente lectura intenta abrirlo de nuevo, una vez por segundo, y cuenta la pérdida y el regreso. En Linux, el control de flujo de un puerto es ninguno, por hardware (RTS y CTS) o por software (XON y XOFF). Se configura en el propio terminal. Un pseudoterminal muestra llegar el ajuste.

### Adquisición de datos

`dia-daq-read` lee una tarea de hardware de NI, como un chasis CompactDAQ, mediante el propio gRPC Device Server abierto de NI. Flow habla con ese servidor por la red, así que el hardware puede estar en otra máquina. Flow no necesita ningún controlador de NI ni biblioteca propia del fabricante, y sigue siendo un único binario estático.

**En la máquina a la que está conectado el hardware**, instale el controlador DAQmx de NI y el gRPC Device Server de NI (https://github.com/ni/grpc-device, con licencia MIT). El servidor escucha solo en esa máquina (`localhost`, puerto 31763) hasta que su archivo de configuración diga otra cosa. Para llegar a él desde Flow en otra máquina, ponga `address` en su `server_config.json` a `[::]` o a la interfaz que quiera. Active TLS definiendo `server_cert` y `server_key`, y `root_cert` para TLS mutuo. Ponga los archivos en la carpeta `certs` junto a la configuración. El README de NI tiene los detalles de la versión que usa. Cierre el puerto predeterminado sin protección del servidor en una red de planta, porque cualquiera que pueda llegar a él puede manejar el hardware.

**En el nodo**, configure:

* `address` con el `host:port` del servidor.
* `tls` con uno de tres valores:
  * `off`, solo para un servidor en la misma máquina.
  * `on`, donde Flow comprueba el certificado del servidor contra `caFile`, o contra las autoridades del sistema si está vacío.
  * `mutual`, donde Flow presenta además `certFile` y `keyFile`, que el servidor comprueba contra su `root_cert`.
* `serverName` es el nombre que se busca en el certificado del servidor cuando no es el host de `address`.
* `device` y `channels` para nombrar el hardware, como `cDAQ1Mod1` y `ai0:3`, o una lista como `ai0, ai2`. `kind` es `voltage`, `current` o `thermocouple`, con `min` y `max` para el rango que espera y `terminal` para el cableado. Los termopares toman un `tcType` y una `unit` y usan la compensación de unión fría del propio módulo.
* `mode`, `rate` y `samples`. El modo finito toma una adquisición de `samples` por canal a `rate` en cada llamada, iniciándola de nuevo cada vez. El modo continuo inicia la tarea en la primera llamada. Cada llamada lee entonces los siguientes `samples`, así que un nodo en el cuerpo de un bucle lee un flujo bloque a bloque. `trigger` inicia la tarea con un flanco digital en un terminal como `/cDAQ1/PFI0`.

`y` es un arreglo de muestras de un canal, o un arreglo de arreglos, uno por canal en el orden nombrado. `dt` son los segundos entre muestras, uno entre la frecuencia. La duración de un bloque en segundos es su número de muestras por `dt`. Así, 1,000 muestras a 1,000 muestras por segundo cubren 1.000 s. El propio reloj del dispositivo marca el tiempo de las muestras, como siempre. Flow solo mueve los datos. Un rechazo del servidor o del controlador sale por `err` con el código y el texto del propio controlador. Un servidor que no responde en `callTimeoutSec` es un tiempo de espera agotado. La tarea vive lo que dura la ejecución. El servidor la borra cuando termina, así que el hardware vuelve a quedar libre.

Funcionan entrada de voltaje analógico, entrada de corriente analógica y entrada de temperatura de termopar, finitas o continuas, con reloj de muestreo y un disparador digital de inicio opcional.

El nodo se ha ejecutado contra un servidor de prueba que habla las mismas llamadas y responde con una onda senoidal, y en hardware real (2026-11-17).

## El panel

`/panel/<diagram id>` en un runtime abre una página con los controles, indicadores y gráficas del diagrama. Inicia sesión igual que el editor. Está hecha para usarse con el pulgar: nada en ella es más pequeño que un dedo. Una gráfica guarda sus últimos 1,024 puntos salvo que usted lo cambie, e indica cuántos ha soltado. Un gráfico reemplaza sus datos con cada arreglo. Una gráfica XY traza x frente a y y también guarda historial. Una gráfica de intensidad toma una cuadrícula, un arreglo de filas de números de igual longitud, de hasta 512 por 512. Dibuja cada valor como un color desde el más pequeño hasta el más grande. Cada cuadrícula nueva reemplaza la imagen. Un arreglo plano o una cuadrícula irregular es un error en el cable de error del nodo.

Varias personas pueden ver una misma ejecución. Fijar un control desde el navegador requiere `diagram.run`, se comprueba en el servidor y se escribe en el registro de auditoría.

## Controles

Un `dia-control` tiene un **kind** (lo que contiene) y un **look** (cómo lo dibuja el panel). El servidor comprueba cada valor contra el kind, sea cual sea el look. Un script que llama a `PUT /diagrams/{id}/controls/{node}` queda por tanto sujeto a las mismas reglas que un dedo. Lo que un operador ajusta está en el panel en cuanto se despliega el diagrama, antes de la primera ejecución. El nodo de control entrega ese valor al diagrama cada vez que se ejecuta.

| Tipo | Aspectos | Qué lee el diagrama |
|---|---|---|
| `number` | `entry` (escrito), `spin` (escrito, con un botón de menos y uno de más que avanzan según `step` y se detienen en el rango), `slider`, `knob` | un número, limitado a `min` y `max` cuando están fijados |
| `bool` | `switch`, `button` (una pulsación lo pone a true, y `latch` lo devuelve cuando el diagrama lo lee), `led` (un LED que se pulsa) | verdadero o falso |
| `string` | un cuadro de texto | texto |
| `enum` | una lista desplegable de `options` | una de las opciones |
| `array` | una lista a la que el operador añade y quita elementos | una lista de números, interruptores o texto, según `elem`; `min` y `max` limitan cada elemento numérico, y `maxlen` limita la longitud |
| `record` | una entrada por campo | un objeto con exactamente los `fields` (`rate:number, on:bool, note:string`), con todos los campos siempre presentes |

Un deslizador y una perilla necesitan un valor mínimo y uno máximo. Una perilla sin ambos es un aviso al desplegar y se dibuja como una entrada escrita hasta que los tenga (un deslizador ya hacía lo mismo). La perilla es un dial que recorre 270 grados: arrástrela alrededor con un ratón o un dedo, púlsela para colocarla ahí, o use las teclas de flecha (un `step`), Re Pág y Av Pág (diez pasos), Inicio y Fin. Escribe al soltar. El valor inicial de un arreglo es JSON (`[1, 2, 3]`) o una lista simple separada por comas (`1, 2, 3`), y el valor inicial de un registro es un objeto JSON (`{"rate": 3}`); un campo que se omite empieza vacío. Un registro sin campos, un nombre de campo desconocido o un valor inicial que no encaja es un problema al desplegar.

Cada botón, entrada, interruptor y dial del panel mide al menos 44 píxeles en ambas direcciones. La página no se desplaza hacia los lados en un teléfono de 390 píxeles.

Un control se escribe cuando se cambia. El diagrama lo lee cuando se ejecuta el nodo de control; ningún control inicia una ejecución ni dispara un nodo por sí solo al cambiar.

## Qué no es

Un diagrama se ejecuta en un proceso de Go sobre un sistema operativo de propósito general. La recolección de basura y el planificador pueden retrasar un nodo unos milisegundos, así que un nodo no puede prometer un plazo. El trabajo que tiene que cumplir uno pertenece a un PLC o a un runtime hecho para ello. El reloj del propio dispositivo marca el tiempo de las muestras de un dispositivo de adquisición de datos, y Flow solo mueve los datos.

## Pruebas de un diagrama

Un archivo de pruebas de flujo puede contener una prueba de un diagrama junto a las pruebas de mensajes. Fija los controles del diagrama, lo ejecuta una vez con el motor de diagramas real y dice qué contienen sus indicadores:

```yaml
tests:
  - name: weighs and flags a heavy load
    diagram:
      name: Scale logger          # the diagram's name or id
      controls: {Limit: 10}       # by label or id, checked like an operator's entry
      expect:
        Weight: 12.5              # a number matches to within a millionth
        Heavy: true
        Reading: {min: 12, max: 13}
```

Un control que el diagrama no tiene, un valor que rechaza, un indicador que no lo es, un nombre que comparten dos cosas y un diagrama que no puede ejecutarse son errores con su motivo. Una prueba de diagrama rechaza un nodo que saldría del ámbito de la prueba, porque no tiene un sustituto para él. Eso abarca un puerto serie, un instrumento, un dispositivo de adquisición de datos, MQTT de salida, una escritura de HotLoop y un archivo de registro.

## La lista de errores en CI/CD

`hotloop-flow test` y la puerta de despliegue ejecutan la comprobación del editor en cada diagrama del archivo de flujo. Un diagrama que no puede ejecutarse aparece como `--- DIAGRAM: <diagram>: <node> input <port>: <reason>` y hace fallar el archivo aunque pasen todas las pruebas. El informe JUnit lleva cada uno como un error de tipo `diagram`. Un aviso, como una estructura de casos sin caso por defecto, aparece en la lista y el archivo sigue pasando.

## Formas de onda

Una forma de onda es un bloque de muestras igualmente espaciadas que sabe cuándo empezó y cuánto distan entre sí, como un registro en el cable: `{"type": "waveform", "t0": "2026-11-14T12:00:00Z", "dt": 0.001, "y": [...], "attrs": {"unit_string": "V"}}`. `dia-wave` construye una a partir de un arreglo, tomando el paso de `dt`, si no de `rate`, si no de su ajuste, y el inicio de `t0`, si no del momento en que se ejecuta. `dia-wave-parts` la desarma, incluido cuánto abarca. Una forma de onda contiene como máximo `maxSamples` muestras (1,048,576 por defecto), y el resto se corta y se cuenta en `dropped`. Los nodos de análisis aceptan una forma de onda donde toman un arreglo, y usan su paso. `dia-log-tdms` escribe una columna de forma de onda como un canal con `wf_start_time`, `wf_increment`, `wf_samples` y los atributos como propiedades del canal.

## Subdiagramas

`dia-sub` es un diagrama usado como nodo. Sus entradas y salidas son el conector. Cada entrada es un `dia-body-in` de ese nombre en su cuerpo, y cada salida es un `dia-body-out`. Una entrada es obligatoria salvo que su nombre termine en `?` (opcional) o `~` (recomendada: se ejecuta sin ella y el despliegue avisa cuando no está conectada). Seleccione nodos y cree con ellos un subdiagrama (`POST /diagrams/{id}/sub`). Los nodos pasan a una nueva pestaña de cuerpo y un `dia-sub` ocupa su lugar. El conector se deduce de los cables que cruzan el borde de la selección: una entrada por cada salida de origen que alimenta la selección, y una salida por cada salida seleccionada que alimenta los nodos de fuera. Los cables de fuera se reconectan, así que una ejecución da las respuestas que daba antes.

## Tipos de registro compartidos

Un tipo de registro se nombra una vez, en los ajustes de una pestaña de diagrama, bajo `types`. Todo `dia-bundle` o `dia-field` que ponga `shape` a su nombre se comprueba contra esa única definición:

```json
{"types": {"Reading": {"fields": {"pressure": "number", "ok": "boolean", "state": {"enum": ["idle", "run"]}}}}}
```

Un campo es `number`, `integer`, `boolean`, `string`, `timestamp`, `array`, `waveform`, `record:Name` (otro tipo compartido) o una enumeración. Renombre un campo en la definición, y todo bundle que aún use el nombre antiguo es un problema en el siguiente despliegue. Aparece en la misma lista de errores que una entrada sin conectar, con el nodo y el campo. Un bundle somete cada valor al tipo de su campo cuando se ejecuta. El cable de error lleva un valor que no encaja. `Set.Schema` da el mismo tipo como JSON Schema, que es lo que comprueban los cables tipados.

## Rotación y retención

`dia-log-text` y `dia-log-tdms` inician un archivo nuevo cuando el activo llega a `rotateMB` megabytes o `rotateHours` horas. Conservan los `keep` archivos terminados más recientes. El archivo terminado toma el nombre del registro con la hora en que se cerró antes de la extensión (`bench.csv` pasa a `bench-20261114T120000Z.csv`). El registro sigue en `bench.csv`, con una cabecera nueva, o con las propiedades del archivo escritas de nuevo para TDMS. La retención borra solo los archivos que coinciden con ese patrón. El registro activo y cualquier archivo que solo esté a su lado se quedan. La antigüedad cuenta desde que una ejecución escribe por primera vez en el archivo. El registro de texto se abre en una hoja de cálculo y el registro TDMS es el formato binario para datos grandes.

## Editar una estructura de casos y elegir un diagrama

Los casos de una estructura case son filas con un nombre de caso y un selector de diagrama. Un segundo selector fija el caso por defecto. La propiedad que nombra el diagrama que ejecuta un bucle o un subdiagrama también es un selector. Los selectores listan los diagramas de FlowLab del archivo de flujo y guardan el id de la pestaña. Un nombre escrito a mano en un archivo de flujo antiguo se muestra como esa pestaña y se guarda como su id. El runtime lee ambos igual. Los valores guardados son el mismo JSON de antes (`cases` es un objeto de nombre de caso a diagrama). Un archivo de flujo editado en el diálogo y uno editado a mano son, por tanto, el mismo archivo.

## Abrir un subdiagrama en su sitio

Un nodo de subdiagrama tiene una pequeña casilla en su esquina superior derecha. Púlsela, o seleccione el nodo y pulse **Open in place** en la barra del diagrama, y el nodo se dibuja abierto donde estaba: un marco con el nombre del subdiagrama, su conector nombrado en los dos bordes (las entradas a la izquierda, las salidas a la derecha, con los puertos `after` y `done` y el cable de error como en cualquier nodo), y dentro los nodos y cables de su cuerpo. Nada se abre en una segunda ventana y la pestaña en la que está no cambia. Los cables que llegaban al nodo llegan al conector del marco. Una tenue línea discontinua va de cada nombre de conector al nodo body in o body out de ese nombre. La casilla de la barra de título del marco (o **Close in place**) lo cierra de nuevo.

Lo que se dibuja dentro del marco son los nodos propios del cuerpo, no una copia. Seleccione uno, arrástrelo, haga doble clic para ver sus propiedades, cambie su valor o bórrelo. Eso edita el cuerpo como un único paso que se puede deshacer. Un despliegue lo guarda. Mover el marco por su barra de título mueve el nodo de subdiagrama, y el cuerpo con él. Un cable une dos nodos de un mismo diagrama. Un cable de un nodo de fuera a un nodo de dentro se rechaza con palabras. Conecte al conector del marco. Zoom, desplazamiento, ajuste y selección por marco funcionan como en cualquier otro sitio.

Qué subdiagramas están abiertos es cómo usted mira el diagrama. No está en el archivo de flujo y no es un paso de deshacer. Una recarga cierra todos, así que abrir uno nunca cambia lo que envía un despliegue. Un subdiagrama dentro de uno abierto tiene su propia casilla y también se puede abrir, hasta tres niveles. Un cuerpo que ya está abierto en algún sitio no se abre una segunda vez, y un subdiagrama cuyo cuerpo lleva de vuelta a un diagrama ya abierto se dibuja cerrado, así que un diagrama que se contiene a sí mismo no puede hacer girar el editor en bucle. Un cuerpo nombrado por nada, o por un nombre que comparten dos diagramas, no tiene casilla, porque el runtime no lo encuentra. Los bucles y las estructuras case también tienen cuerpos y todavía no se abren en su sitio.

## Crear un subdiagrama en el editor

Con nodos seleccionados en un diagrama, **Selección a subdiagrama** de la barra pide un nombre, llama a `POST /diagrams/{id}/sub` con el archivo de flujo que tiene el editor y carga la respuesta como una edición que se puede deshacer: los nodos pasan a una pestaña propia y un nodo de subdiagrama ocupa su lugar, con sus entradas y salidas deducidas de los cables que cruzan la selección. No se guarda nada hasta que se despliega.

## Repetir una ejecución

Highlight execution ralentiza una ejecución mientras va. **Replay last run**, en la parte inferior del lienzo, reproduce una ejecución terminada a partir de lo que registró, para que pueda seguirla después. Ilumina los cables y marca los nodos como lo hizo la ejecución en vivo, un evento cada vez, a la velocidad que elija (Slow, Normal, Fast o Very fast), y cuando termina el lienzo muestra lo que dejó la ejecución. **Stop replay** la termina antes. No cambia nada en el runtime y no inicia nada. El botón está desactivado mientras hay una ejecución en marcha, y una reproducción termina cuando usted va a otra pestaña.

Cada ejecución registra los inicios y finales de sus nodos y cada valor que cruzó un cable, hasta 20,000 eventos. Una ejecución más larga conserva sus primeros 20,000, lo dice cuando la reproduce, y la reproducción muestra ese comienzo, porque una reproducción que empezara por la mitad no tendría nada de lo que partir. Los valores se guardan como las vistas previas cortas que muestran los cables. Un arreglo de miles de muestras es su longitud y sus primeros valores. La grabación es la de la última ejecución, y una ejecución nueva la reemplaza; no se guarda tras un reinicio. `GET /diagrams/{id}/trace` es la misma grabación para un script.

## Diseño ordenado

**Tidy layout**, en la barra de pestañas, ordena los nodos a la vista para que los datos se lean de izquierda a derecha. Ningún cable atraviesa un nodo. La columna de un nodo es la cadena más larga de cables que llega a él. Un cable que salta columnas recibe un carril a través de ellas, los nodos de una columna se ordenan para desenredar los cruces, y después cada cable largo se comprueba a lo largo de la curva con la que se dibuja contra los nodos de las columnas que cruza, y un nodo que estorba se aparta. El bloque conserva su esquina superior izquierda, y todo es una sola edición que se puede deshacer. Un bucle en el cableado deja fuera de la clasificación su cable de cierre. Este va hacia atrás en lugar de hacer que la distribución entre en bucle.

## Nombres de cable

Un cable de un diagrama se nombra en su punto medio, con la salida de la que viene (`sum`, `result`, `iterations`). Su tipo aparece junto al nombre cuando alguno de los extremos declara uno. Pasar el cursor por el cable sigue mostrando el último valor que llevó.

## Zoom

El lienzo se amplía del 5 por ciento al 400 por ciento alrededor del puntero. Su zoom se lee como `data-zoom` en el lienzo.

## Fijar un objeto del panel por nombre

`dia-panel-set` cambia una propiedad de un control o de un indicador mientras el diagrama se ejecuta, por la etiqueta del objeto (o su id). `visible` y `enabled` toman true o false, `color` toma red, amber, green, blue, gray o default, `label` toma texto, y `min` y `max` toman un número para un control numérico. Un control desactivado rechaza lo que fije un operador, y un objeto oculto no se dibuja. El panel que un operador tiene abierto lo sigue. Un nombre que no coincide con ningún objeto, o con más de uno, es un problema al desplegar cuando se escribe en el nodo. Es un error en el cable cuando llega por cable. Una ejecución empieza con el panel tal como se diseñó.

## Símbolos

Cada tipo de nodo de FlowLab se dibuja con un símbolo propio en el centro de su cuerpo, junto a su etiqueta de texto. Un más representa las matemáticas, una sigma la estadística, una senoide una forma de onda y un enchufe un puerto serie. Son trazos sencillos dibujados en `web/src/lib/symbols.ts`. Una prueba falla cuando un tipo de nodo de diagrama nombra un icono que no está dibujado.

## Escribir en equipos: Safe writes

Un diagrama manda sobre un equipo de una sola manera: `dia-hotloop-write`. Envía su valor a una etiqueta de HotLoop (`device/tag`, definida en el nodo o conectada) mediante Safe writes de HotLoop. Safe writes comprueba, en su propio orden, que las escrituras están activadas, que la etiqueta está armada y que el valor está en rango. Flow nunca escribe por sí mismo en una máquina. HotLoop registra cada intento, rechazado o no, con el motivo `flow:<diagram>/<node id>`, así que su rastro de auditoría nombra el diagrama y el nodo. Un rechazo es un error en el cable de error del nodo con el propio motivo de la puerta (código 5006). Lo mismo ocurre con un HotLoop al que no se puede llegar. En ambos casos la escritura no se hace, y el nodo se niega a desplegarse sin un HotLoop seleccionado. Los nodos serie en bruto y de instrumento hablan con instrumentos de banco (medidores, fuentes, cargas). Esos no tienen etiqueta en HotLoop, así que tienen un interruptor propio (abajo).

## El interruptor de escritura de instrumentos

Leer un instrumento no cambia nada y siempre está abierto. Escribir en uno puede cambiar algo: la salida de una fuente, la alta tensión de un hipot, la corriente de una carga. Por eso cada instrumento empieza con sus escrituras **desactivadas**. Una escritura desde un diagrama se rechaza hasta que alguien con el permiso `instrument.write` activa las escrituras de ese instrumento. Lo hace instrumento por instrumento.

- **Qué cuenta como escritura.** `dia-serial-write` es siempre una escritura. `dia-instr-query` es una lectura cuando su comando es una consulta, es decir, cada sentencia SCPI termina en `?`, como `*IDN?` o `MEAS:VOLT?;MEAS:CURR?`. En caso contrario es una escritura, como `OUTP ON`, `VOLT 5`, `*RST` o `VOLT 5;MEAS:VOLT?`. Un comando que llega por cable cuenta como escritura.
- **Qué instrumento.** El instrumento es su dirección, `tcp://host:port` o `serial:///dev/ttyUSB0`, sin los ajustes serie. Por tanto, un instrumento abierto de dos maneras es un solo interruptor.
- **Un rechazo** es un error en el cable de error del nodo (código 5007) que dice que las escrituras a ese instrumento están desactivadas. El instrumento nunca oye el comando.
- **Activarlo.** `PUT /instruments/writes` con `{"instrument": "tcp://10.0.0.5:5025", "allowed": true, "note": "bench 2"}`, que necesita `instrument.write` (un administrador lo tiene). Se guarda en `instrument-writes.json` en el directorio de datos, así que un reinicio no cambia nada. `GET /instruments` lista cada instrumento con un interruptor o un diagrama desplegado que escribiría en él. Muestra quién puso el interruptor y qué diagramas y nodos intervienen.
- **Auditoría.** Cada cambio del interruptor es `instrument.switch`. Cada escritura que hace un diagrama es `instrument.write`, o `instrument.refused` cuando se rechaza. Cada una lleva el diagrama, el nodo, el instrumento y el comando.
- **El despliegue avisa.** Un nodo que escribiría en un instrumento es una nota en el diagrama. Aparece en las **notes** de la barra y en la lista que imprime `hotloop-flow test`. La nota nombra el instrumento y dice que sus escrituras están desactivadas hasta que alguien las active. Los archivos de flujo que solo leen no cambian.

## Traer un VI de LabVIEW

Importe un `.vi` en el diálogo Import del editor (o `import_vi` por MCP, o `POST /flows/import-vi`). FlowLab lee lo que puede y lista, antes de añadir nada, lo que no trae. Lea docs/labview-import.md: dice exactamente qué se trae y qué no. La versión corta: el nombre del VI, su descripción, su versión, los nombres del panel frontal y los VI llamados llegan como una nota en un flujo propio. Los cables y las primitivas del diagrama de bloques no, así que el diagrama lo dibuja usted con esos nombres al lado.
