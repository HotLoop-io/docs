---
title: "Importar Perspective"
description: "Entregue a HotLoop un proyecto Ignition Perspective. Cada vista pasa a ser una pantalla Glass con su diseño, enlaces, botones, faceplates y roles."
---

:::note[Incluye lo que está por llegar]
Una parte de esta página es más nueva que HotLoop core 4.33.1, así que las [notas de versión](/es/releases/) dicen qué contiene su instalación.
:::

Sus operadores ya manejan la línea desde un proyecto de Ignition Perspective. Entregue el proyecto a HotLoop, y cada vista llega como una pantalla Glass. Conserva su disposición, sus componentes, y los colores y textos que siguen a la planta. Conserva sus botones que escriben, sus faceplates y ventanas emergentes, su navegación entre páginas y sus comprobaciones de rol. La línea funciona desde HotLoop Edge, Gateway o IoT. Las pantallas antiguas son datos del cliente, importados y nunca parte del producto.

## Entregue el proyecto a HotLoop: primero una prueba en seco y luego la importación

Tome una copia de seguridad del gateway (el `.gwbk` que escribe Ignition) o exporte el proyecto desde el Designer (un `.zip`). La importación es una llamada a la API y una herramienta MCP, no una pantalla. Crea decenas de pantallas a la vez.

```sh
curl -X POST -H "Authorization: Bearer $TOKEN" --data-binary @gateway.gwbk \
  'https://gateway/api/dashboards/import/perspective?provider=edge:plc-1&dryRun=true'
```

`provider` dice qué dispositivo de HotLoop es cada proveedor de tags de Ignition. Por ejemplo, `[edge]Motor1/Sts_Run` es el tag `Motor1/Sts_Run` del dispositivo `plc-1`. Ejecútelo primero con `dryRun=true`. El informe lo dice todo y no guarda nada. Después ejecútelo sin él. Comprueba cada pantalla y cada tag antes de guardar la primera. Una importación con cualquier problema no guarda nada. La ruta es [`POST /api/dashboards/import/perspective`](/es/iot/api/). Un agente tiene `perspective_import` ([Acceso de agentes](/es/iot/mcp/)), que es una ejecución en seco salvo que diga otra cosa.

La importación necesita dos cosas de la instalación. La primera son los tags que las pantallas leen y escriben, importados antes en el dispositivo. Los tags del proyecto llegan con la importación de tags del dispositivo. La segunda es un dispositivo para cada proveedor. Todo tag que no esté aparece en el informe.

## Vistas, enlaces, manejadores y ventanas emergentes llegan como estaban

| Perspective | En HotLoop |
|---|---|
| Una vista | Una pantalla Glass con una tarjeta de **panel** ([HotLoop Glass](/es/iot/dashboards/)) |
| Una página y su dirección | La `route` del panel; la navegación encuentra la página con ella |
| Docks superior e inferior compartidos (cabecera, barra de navegación) | `docks`, dibujados en cada página |
| Contenedores de coordenadas, en porcentaje y fijos | Cajas que colocan a sus hijos por fracción o por píxel |
| Etiquetas, botones, interruptores, campos de texto, entrada numérica, imágenes, barras de progreso | Los mismos elementos, con el estilo que tenían |
| Estado de alarmas y tablas de diario | La lista de alarmas en vivo y el historial de alarmas |
| Una vista incrustada | Un panel dibujado dentro del panel, con sus parámetros |
| Enlaces de expresión y de propiedad | El lenguaje de expresiones que el panel evalúa en vivo: `tag()`, `if()`, `isGood()`, `getBit()`, `numberFormat()`, `isAuthorized()` y el resto |
| Transformaciones de script en un enlace | El mismo script, ejecutado sobre el valor enlazado |
| Manejadores de eventos (pulsar, soltar, cambio, inicio) | El mismo Python, ejecutado en el navegador |
| `system.tag.readBlocking`, `writeBlocking`, `writeAsync` | Lecturas y escrituras del tag mediante `POST /api/write`, con el nombre de la persona |
| `system.perspective.openPopup`, `closePopup`, `navigate` | Un faceplate se abre con sus parámetros, se cierra, y la página cambia |
| `system.perspective.isAuthorized` | Una comprobación de los niveles de seguridad que tiene la persona |
| `system.alarm.queryStatus`, `system.date.*`, `time.sleep`, `invokeAsynchronous` | Lo mismo |
| Una imagen en la carpeta de imágenes del gateway | Dentro del panel (una imagen demasiado grande para una pantalla se reduce, y el informe lo dice) |

Un faceplate que sirve a todos los motores de una línea es un solo panel. Se abre con los parámetros de cada motor, como era.

## El informe nombra cada vista y elemento que no llegó

Nada se descarta en silencio. El informe lista, con la vista y el elemento:

* cada componente sin equivalente (un `ia.display.gauge`, por ejemplo),
* cada propiedad y estilo que un panel no define,
* cada manejador que llama a algo que Glass no ejecuta (`system.net.httpGet`, `system.db.runQuery`, `system.perspective.login`), por nombre,
* cada enlace o transformación que no se lee,
* cada imagen que se redujo para encajar,
* cada proveedor de tags sin dispositivo, y cada tag que no está aquí.

También dice qué llegó. Son elementos por tipo, enlaces y manejadores. Lista los niveles de seguridad que comprueba el proyecto y en cuántos sitios comprueba cada uno. Lista qué tags escriben las pantallas.

## La importación arma exactamente los tags que escriben sus botones

Los tags de Ignition son de lectura y escritura salvo que digan otra cosa. HotLoop importa los tags de un dispositivo como solo lectura, porque unos miles de puntos no deberían armarse a la vez. La importación encuentra los tags que escriben las pantallas ejecutando cada manejador con los parámetros que le da su abridor. Un faceplate de motor construye `devicePath/OCmd_Start` a partir de la ruta con la que se abrió, así que ningún manejador lo nombra directamente. La importación marca exactamente esos tags como escribibles. La respuesta los lista como `armed`. Un punto de un dispositivo descubierto que nadie ha aceptado no se arma; acepte primero el dispositivo. Un tag que Ignition marca Read_Only sigue siendo de solo lectura.

Cada escritura sigue encontrándose con la puerta de escritura, el rango del tag, el rol y el rastro de auditoría. Un botón nunca es una forma de esquivarlos.

## Niveles de seguridad

`isAuthorized` de Ignition comprueba los niveles de seguridad de una persona. HotLoop tiene lo mismo ([Autenticación y usuarios](/es/iot/authentication/)). Una persona tiene niveles con nombre, como la ruta `Authenticated/Roles/Maintenance`. Una persona que tiene un nivel también cumple los niveles que hay por encima en su ruta.

La importación lee lo que pide la guarda de cada manejador. Un tag que un manejador escribe solo para una persona autorizada recibe esos niveles como `writeLevels`. Entonces el servidor rechaza una escritura en él de cualquiera que no tenga ninguno de ellos. Eso vale sea cual sea la pantalla o el cliente de donde venga la escritura. Un técnico de Maintenance obtiene exactamente las escrituras de Maintenance. Un operador obtiene las escrituras ante las que no había ninguna guarda. Un administrador tiene todos los niveles. El informe los lista como `levelled`. Dé a una persona sus niveles en Ajustes, Usuarios, o `securityLevels` por la API. Los nombres son los que el proyecto ya usa.

## Lo que la importación deja atrás

* Usuarios y roles del gateway: el informe cuenta los niveles en uso. Las personas se crean en HotLoop y en Vord.
* Scripts del gateway (la biblioteca del proyecto): se lista cualquier manejador que llame a uno.
* Ventanas Vision y tags de cliente.
* Canalizaciones de alarmas y perfiles de notificación: HotLoop tiene su propia gestión de alarmas y sus propias notificaciones, configuradas en sus pantallas.
* Historial de tags: tráigalo con [la importación del historial](/es/iot/api/), desde el historiador SQL de Ignition o desde una exportación suya.

## Límites: qué tamaño pueden tener una copia, una pantalla y un panel

Una copia de seguridad del gateway llega hasta 64 MB. Una pantalla que contiene un panel ocupa como máximo 4 MiB con sus imágenes dentro. Una imagen ocupa como máximo 2 MiB y se reduce para caber cuando es más grande. Un panel tiene hasta 6000 elementos, anidados hasta 12 niveles. Un manejador ejecuta como máximo 200 000 pasos.
