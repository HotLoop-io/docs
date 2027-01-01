---
title: "SDK de conectores"
description: "Describa una API web en un archivo y cada llamada será un paso: la especificación publicada, las herramientas para probarla y un índice para compartirla."
---

Un conector es un archivo que dice cómo llamar a una API web. Dice dónde está la API, cómo iniciar sesión, qué recibe cada llamada y qué responde. Cascade convierte cada operación en un paso, sin código que escribir ni ejecutar. El formato está publicado (`connector schema` imprime su JSON Schema) y versionado. Por eso un conector escrito por cualquiera se ejecuta igual en cualquier Cascade que lea la misma versión, y el binario incluye las herramientas para escribir, probar, publicar e instalar uno.

Un conector puede hacer lo que hace un paso HTTP: llamar a una API con un inicio de sesión. Lo que añade es una llamada con nombre, entradas que son un formulario en el editor, un inicio de sesión que es un tipo de credencial propio y la posibilidad de compartirlo como archivo.

## Dónde viven

Los archivos de conector se leen una vez, al iniciar, desde `HOTLOOP_CASCADE_CONNECTORS_DIR` (por defecto, la carpeta `connectors` dentro del directorio de datos). Un archivo que no se puede leer se omite con una advertencia en el registro que dice qué le pasa, mientras el resto se carga. Reinicie para aplicar un cambio. `hotloop-cascade connector list` dice qué hay en la carpeta. Cada operación es un tipo de paso llamado `<connector>.<operation>`. La credencial del conector, si tiene una, es un tipo de credencial propio en la pantalla Credentials.

Cada llamada pasa por la política de salida, así que una API de su red de planta tiene que estar permitida (`HOTLOOP_CASCADE_EGRESS_ALLOW`). Un conector solo puede llegar a la única dirección base que nombra, y una ruta no puede salirse de ella.

## El archivo

```yaml
connector: 1                 # the spec version; a build refuses one it doesn't read
name: acme-erp               # lowercase letters, digits, dashes; the steps are acme-erp.<operation>
title: Acme ERP
version: 1.2.0
description: Orders and parts from the Acme ERP.
credential:                  # optional: the login the steps use
  title: Acme ERP login
  fields:
    - {name: baseUrl, title: Base URL, required: true}
    - {name: token, title: API token, secret: true, required: true}
base: credential.baseUrl     # an https:// address, or credential.<field>
auth: {type: bearer, field: token}
headers: {X-Client: cascade} # sent on every call
operations:
  - name: getOrder
    title: Get an order
    method: GET              # GET, POST, PUT, PATCH or DELETE
    path: /orders/{id}
    params:
      - {name: id, title: Order id, in: path, required: true}
      - {name: expand, in: query, kind: boolean}
  - name: listOrders
    title: List orders
    method: GET
    path: /orders
    result: {path: data, each: true}
    paginate: {type: cursor, param: cursor, next: meta.next}
  - name: createOrder
    title: Create an order
    method: POST
    path: /orders
    params:
      - {name: customer, in: body, required: true}
      - {name: quantity, in: body, kind: integer}
      - {name: Idempotency-Key, in: header}
```

**auth** es `none`, `bearer` (`field` contiene el token), `header` (`name` y `field`), `query` (`name` y `field`) o `basic`. Para el último, `username` y `password` nombran los campos de la credencial. Los secretos se quedan en la credencial; el archivo nunca contiene uno.

**params** son las entradas de una operación y se convierten en el formulario del paso. `in` dice adónde va cada una. `path` rellena `{name}` en la ruta, escapado, y tiene que ser obligatorio. Los otros lugares son `query`, `header` y `body`, que es un campo del objeto JSON enviado. `kind` es `string` (el valor por defecto), `text`, `number`, `integer`, `boolean`, `object`, `list` u `options` (con `options: [a, b]`). Un objeto o una lista van en el cuerpo. Un valor que no encaja con su tipo, o uno obligatorio que está vacío, detiene el paso antes de enviar nada. Como cualquier entrada de un paso, un parámetro puede ser una expresión.

**result** dice dónde están los elementos. Sin `result`, la respuesta es el elemento. Un valor suelto es `{"value": ...}`, el texto es `{"body": ...}` y una respuesta vacía es `{"status": 204}`. `path` es una ruta con puntos dentro de la respuesta. Con `each: true`, la lista que hay allí se convierte en un elemento por cada entrada, que es como un paso produce muchos elementos. Una respuesta `null` donde debería haber una lista es una lista vacía.

**paginate** recorre una lista por usted, para un GET con `result.each`. `type: cursor` envía el cursor en el parámetro de consulta `param` y lee el siguiente de la respuesta en `next`. Se detiene cuando está vacío o falta. `type: page` cuenta desde `start` (1) y se detiene en una página sin elementos. Ambos se detienen en `maxPages` (100).

Una llamada fallida es un paso fallido con lo que dijo la API, clasificado como lo hacen los conectores integrados. La política de reintentos del paso reintenta un 429 o un 5xx, deja un 4xx y respeta un `Retry-After`. La URL nunca se pone en un mensaje, porque puede llevar una clave.

## Escribir uno

```bash
hotloop-cascade connector init acme -o acme.yaml     # a starting point
hotloop-cascade connector validate acme.yaml         # everything wrong with it, in one list
hotloop-cascade connector call acme.yaml getOrder \
    --param id=7 --credential baseUrl=https://erp.plant.lan --credential token=... \
    --allow erp.plant.lan                            # try one operation against the real API
hotloop-cascade connector schema > connector.schema.json   # for your editor
```

`call` ejecuta la operación como lo haría un paso, con el mismo código, e imprime una línea JSON por elemento.

## Publicar e instalar

Un índice es un archivo estático que cualquiera puede alojar junto a los archivos de conector, sin nada ejecutándose detrás:

```bash
hotloop-cascade connector index ./published -o ./published/index.yaml
```

`index` lee todos los archivos de conector de la carpeta, comprueba cada uno y los lista con un SHA-256 cada uno. Ponga la carpeta en cualquier servidor web. En un host de Cascade:

```bash
hotloop-cascade connector install acme --index https://plant.example/connectors/index.yaml
hotloop-cascade connector install acme --index ... --version 1.1.0
```

`install` descarga el índice, elige la versión (la más reciente por defecto) y descarga el archivo de junto al índice. Rechaza el archivo si su hash no es el del índice o si su nombre y versión no son los pedidos. Después comprueba el archivo contra la especificación y solo entonces lo escribe en el directorio de conectores. Reinicie Cascade para cargarlo. Usted nombra el índice una vez, al ejecutar `install`, y Cascade nunca descarga uno por su cuenta.
