---
title: "Plugins sin npm"
description: "Un plugin es un módulo WebAssembly firmado, con techo de memoria, tiempo límite y descriptor, y no recibe acceso al host salvo que usted se lo conceda."
---

Un nodo de la comunidad de Node-RED es un paquete npm. Necesita Node.js en el equipo y, una vez instalado, corre dentro del proceso del propio runtime con todo lo que ese proceso puede alcanzar. Flow ejecuta otra clase de plugin. Un plugin es un módulo WebAssembly en un sandbox con un techo de memoria y un tiempo límite. Viene con un descriptor del que el editor dibuja su diálogo, y está firmado. Solo obtiene acceso al host cuando lo pide y usted se lo concede.

Eso se traduce en tres cosas para usted. Lee todo el contrato de un plugin en un solo archivo JSON antes de que se ejecute. El equipo rechaza todo lo que no esté firmado por una clave que usted eligió. Lo peor que hace un plugin con errores es fallar sus propios mensajes.

## Qué es un plugin

Un directorio bajo `<data.dir>/plugins/` (o `plugins.dir`), con el nombre del plugin, con tres archivos:

```
plugins/
  moving-average/
    plugin.wasm     the module
    plugin.json     the descriptor: name, dialog, capabilities, limits
    plugin.sig      an ed25519 signature over both
```

Cada plugin se convierte en un tipo de nodo, `wasm-<name>`, en la sección Function de la paleta. Los plugins se leen cuando arranca Flow, así que añadir uno o cambiarlo requiere un reinicio. No se lee nada en el momento de procesar un mensaje.

### El módulo

La ABI es la del [README](/es/flow/sandboxes/). `hotloop_flow_process` y `hotloop_flow_alloc` son obligatorias, `hotloop_flow_free` es opcional, y todo se cruza como JSON. Un guest recibe `{"msg": {...}, "config": {...}}` y devuelve `{"send": [[msgs for output 0], [msgs for output 1]], "status": {...}, "error": "...", "logs": [...]}`. El guest no recibe una propiedad del mensaje que no sea JSON simple, como el manejador de respuesta que adjunta un nodo HTTP In o un búfer binario. El nodo la conserva y la devuelve a cada mensaje que envía el guest, salvo que el propio guest haya fijado esa propiedad. Por eso un plugin puede colocarse entre un HTTP In y un HTTP Response. `config` es lo que contiene el diálogo del nodo. Un `error` hace fallar el mensaje hacia un nodo Catch, y lo que envió antes se envía igualmente.

El módulo puede importar WASI y, si declaró una capacidad de contexto, las dos funciones de contexto que siguen. Cualquier otra importación se rechaza al cargar el plugin, y el rechazo nombra la importación.

### El descriptor

`plugin.json` se lee de forma estricta. Un campo que Flow no conoce se rechaza, así que un `"capabilites"` mal escrito se detecta y nunca se convierte en un plugin que pidió nada en silencio.

| Campo | <span class="sr-only">Detalles</span> |
|---|---|
| `format` | `1`. Obligatorio. |
| `name` | Letras minúsculas, dígitos y guiones, hasta 40, empezando por una letra. Debe coincidir con el nombre del directorio, porque es lo que usan `plugins.grants` y el archivo del flujo. |
| `version` | Obligatorio. Se muestra en la ayuda del nodo y en `GET /plugins`. |
| `label`, `description`, `help` | La etiqueta de la paleta, una línea, y Markdown para la barra lateral de información. |
| `inputs`, `outputs` | Las entradas deben ser 1. Las salidas, de 0 a 16, por defecto 1. |
| `props` | El diálogo. Las mismas declaraciones de propiedades que usan los nodos integrados, con los tipos `string`, `text`, `number`, `bool`, `select`, `json` y `list`. Las credenciales, las referencias a nodos de configuración y los tipos de editor de código se rechazan: un plugin no tiene nada que hacer con ellos. |
| `capabilities` | El acceso al host que solicita. |
| `limits` | `memoryMiB` y `timeoutMs` que quiere por defecto. |

El editor dibuja el diálogo a partir de `props` sin ningún código del plugin en el navegador. Cada nodo de plugin recibe además un campo de nombre, otro de límite de memoria y otro de tiempo límite. Esos tres nombres están reservados.

## Límites, y cómo es una trampa

Cada nodo de plugin tiene su propio techo de memoria y su propio tiempo límite. El descriptor del plugin fija los valores por defecto: 16 MiB y un segundo cuando no dice nada. Un nodo puede cambiarlos en su diálogo. `plugins.maxMemoryMiB` (64) y `plugins.maxTimeout` (5s) son lo máximo que permite el equipo. Un nodo que pide más de lo que permite el equipo hace fallar el despliegue e indica qué ajuste subir.

Un guest que crece más allá de su techo se detiene con una trampa. Un guest que sigue ejecutándose al llegar a su tiempo límite se detiene. En ambos casos el mensaje va al Catch más cercano. La instancia se descarta para que el siguiente mensaje empiece limpio, y no se toca ningún otro nodo. Lo que ve el Catch en `msg.error.message`:

```
plugin hog: wasm guest exceeded its memory limit (calling hotloop_flow_process): wasm error: out of bounds memory access
plugin spin: wasm guest timed out while calling hotloop_flow_process
```

El techo se reserva de antemano. Un nodo con un techo de 64 MiB contabiliza 64 MiB del heap de Go mientras exista su instancia, lo toque el guest o no. Crecer un búfer copiándolo haría que el host retuviera brevemente varias veces el techo. La prueba que lo demuestra mide lo que una llamada asignó en total (256 MiB para un techo de 256 MiB). También comprueba que el heap vuelve a donde estaba tras la trampa. Por eso conviene fijar los techos en lo que un plugin necesita, no en el número más grande que se pueda escribir.

## Capacidades

Sin capacidad, no hay acceso. Cada una se conecta cuando el descriptor la pide y `plugins.grants` se la concede a ese plugin por nombre.

| Capacidad | Qué da | Sin ella |
|---|---|---|
| `clock` | Los relojes reales, de pared y monotónico. | El invitado ve un reloj de sustitución que empieza el 2022-01-01 y no tiene nada que ver con el de la planta. |
| `random` | Los bytes aleatorios del sistema operativo. | La misma secuencia fija cada vez. |
| `context.flow` | Leer y escribir el contexto de flujo del propio flujo del nodo. | Las funciones de contexto no existen para él. |
| `context.global` | Leer y escribir el contexto global. | Igual. |

```yaml
plugins:
  trustedKeys: ["ed25519:..."]
  grants:
    stamp: [clock]
    remember: [context.flow]
```

Pedir algo que no está concedido no falla al procesar un mensaje, falla el despliegue. El flujo se rechaza con un 422 antes de escribir nada, los flujos en ejecución ni se enteran, y el mensaje nombra el nodo y la línea que hay que añadir:

```
the deploy was refused because of its plugins: node stamp (n1) is a wasm-stamp: the plugin asks for host access the operator has not granted: clock. Add it to plugins.grants.stamp, or remove the capability from the plugin
```

Una reversión es un despliegue, así que se rechaza del mismo modo una reversión a flujos que usan un plugin cuya concesión se ha retirado desde entonces. Un plugin instalado pero sin concesión sigue apareciendo en la paleta, con sus capacidades en su ayuda.

### Las funciones de contexto

Un guest que declara una capacidad de contexto puede importar estas funciones del módulo `hotloop_flow`. Los valores se cruzan como JSON.

```
context_get(scope i32, keyPtr i32, keyLen i32, outPtr i32, outCap i32) -> i32
context_set(scope i32, keyPtr i32, keyLen i32, valPtr i32, valLen i32) -> i32
```

El ámbito es `0` para el flujo y `1` para el global. `context_get` devuelve la longitud del JSON y lo escribe cuando cabe en `outCap`. Un guest que recibe más de lo que ofreció reintenta con un búfer mayor. Una clave que no existe da `-1`, y `-2` significa denegado. Denegado abarca un ámbito que no se concedió, una clave o un JSON incorrectos, y un almacén que dijo que no. Un guest no puede leer un ámbito que no se le concedió a base de intentarlo.

## Firma, y confiar en un editor

Un plugin se firma con una clave ed25519. La firma cubre los dos archivos, no solo el módulo, porque en el descriptor es donde un plugin pide acceso. Si se firmara solo el módulo, cualquiera con permiso de escritura en el directorio podría añadir una capacidad a un plugin firmado. El mensaje firmado es:

```
hotloop-flow-plugin-v1
module sha256 <hex of plugin.wasm>
descriptor sha256 <hex of plugin.json>
```

No se consulta nada al cargar un plugin: ni red, ni registro de transparencia, ni cadena de certificados. La comprobación es la firma, la clave que nombra y su lista de claves. Es una decisión deliberada para un equipo en una red de planta que puede no tener salida. También significa que no hay servicio de revocación, así que revocar una clave es quitarla de `plugins.trustedKeys` y reiniciar.

### Como editor

```bash
hotloop-flow plugin keygen -out acme            # acme.key (private) and acme.pub
hotloop-flow plugin sign -key acme.key plugins/moving-average
hotloop-flow plugin verify -trust acme.pub plugins/moving-average
```

`keygen` escribe una clave privada PKCS #8 y una clave pública PKIX como PEM, los mismos archivos que generan `openssl genpkey -algorithm ed25519` y `openssl pkey -pubout`. Se niega a sobrescribir cualquiera de los dos, e imprime el id de la clave y la forma de una línea de la clave pública. Mantenga la clave privada fuera de git. No se sube ninguna clave.

### Como operador

En el chart de Helm son `plugins.trustedKeys`, `plugins.grants` y `plugins.volume`, en [Desplegar Flow](/es/flow/deploying/).

Usted confía en un editor poniendo su clave pública en `plugins.trustedKeys`, o en `HOTLOOP_FLOW_PLUGIN_TRUSTED_KEYS`, separadas por comas. Cada entrada es la línea `ed25519:<base64>`, una clave pública PEM o la ruta de un archivo que contiene una. La ruta es la forma de que entre un Secret o un ConfigMap montado:

```yaml
plugins:
  trustedKeys:
    - ed25519:/iYdLE7lAGb2YFglPYjhoPItgdiQ9xEPVMqQNrD8Hqg=
    - /etc/hotloop-flow/keys/acme.pub
```

Sin claves de confianza, se rechaza todo plugin. Una clave que no se puede analizar es un error de arranque. La confianza es por clave y no por plugin, así que confiar en un editor es confiar en todo lo que firma. Lo que un plugin puede usar después es otra decisión, que se toma por nombre en `plugins.grants`.

## Cuando rechaza

Un plugin que no carga queda registrado al arrancar y aparece con su motivo en `GET /plugins`. No aparece en la paleta, y se nombra en el rechazo cuando se despliega un flujo que lo usa. Un plugin defectuoso nunca impide que el resto de Flow arranque. `hotloop-flow plugin verify` ejecuta las mismas comprobaciones, así que un editor ve lo que vería un operador.

| Qué falla | Qué dice |
|---|---|
| Sin `plugin.sig` | `unsigned: plugin.sig is missing` |
| Módulo o descriptor editado tras la firma | `signature does not match: plugin.wasm or plugin.json was changed after it was signed with key <id>, or the signature is damaged` |
| Firmado con una clave en la que no confía | `signing key is not trusted: it was signed with key <id>, which is not in plugins.trustedKeys` |
| Ninguna clave configurada | `signing key is not trusted: no trusted keys are configured, so no plugin can load (plugins.trustedKeys)` |
| Archivo de firma dañado | `signature file is malformed: ...` |
| Descriptor con un campo desconocido, un tipo incorrecto o una capacidad incorrecta | `plugin.json is not valid: ...` nombrando el campo |
| El módulo importa algo que el host no proporciona | `the module is not usable: guest imports env.reach_out, which the host does not provide` |
| El módulo usa las funciones de contexto sin declarar una capacidad | `the module is not usable: guest imports hotloop_flow.context_set but was not given a context capability` |
| El nombre del directorio y `name` difieren | `the directory is called "x" and plugin.json says the plugin is "y"; they have to match` |

La firma se comprueba antes de analizar el descriptor y antes de compilar el módulo, así que el código sin firmar nunca se compila.

## Los dos ejemplos

* `moving-average` es Rust. Promedia una lectura sobre los últimos N mensajes y guarda su ventana en su propia memoria. No pide nada. `cargo build --locked --release --target wasm32-wasip1`, y luego `plugin.wasm` es el `moving_average.wasm` que se construye.
* `stamp` es TinyGo. Añade la hora a cada mensaje, así que pide `clock`. Se construye con el propio contenedor de TinyGo, usando Podman: `podman run --rm -v "$PWD/stamp:/src:ro" -v "$PWD/out:/out" -w /src docker.io/tinygo/tinygo:0.43.0 tinygo build -target=wasip1 -buildmode=c-shared -o /out/plugin.wasm .`

Altera uno y comprueba que se rechaza, y falla si las pruebas que los cargan se omitieron.

Flow es una casa Go. El host, la firma, la CLI y cada prueba son Go, y el ejemplo en TinyGo es Go. El ejemplo en Rust está porque un formato de plugin que solo sirviera para un lenguaje no sería un formato de plugin. Además, Rust es el lenguaje en el que suele estar ya escrita una biblioteca de procesamiento de señales. Esa es la razón escrita para el único ejemplo que no es Go. Los crates con los que se compila son `serde` y `serde_json`, ambos con licencia permisiva. Se compilan dentro del módulo de ejemplo y no dentro de Flow.

## Los plugins en la práctica

* Los plugins se han ejecutado en hardware real (2026-11-17).
* En Kubernetes los archivos del plugin llegan por `plugins.volume`, cualquier origen de volumen. Un ConfigMap admite un plugin hasta su límite de 1 MiB, así que un plugin del tamaño del ejemplo en TinyGo necesita un claim.
* Un plugin no tiene capacidad de red: no puede hacer una petición.
* Las pruebas de Flow ejecutan plugins de verdad, en el mismo proceso hijo que cualquier otro nodo. Las capacidades de un plugin son las mismas que le daría el despliegue.
* `hotloop-flow test` ejecutado a mano desde una shell no carga plugins. La compuerta de despliegue y las pruebas del editor sí.
