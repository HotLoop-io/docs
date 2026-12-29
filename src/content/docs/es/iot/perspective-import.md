---
title: "Importar Perspective"
description: "Entregue a HotLoop un proyecto Ignition Perspective. Cada vista pasa a ser una pantalla Glass con su diseño, enlaces, botones, faceplates y roles."
---

Sus operadores ya llevan la línea desde un proyecto Ignition Perspective. Entregue el proyecto a HotLoop y cada vista llega como una pantalla Glass. Conserva su diseño, sus componentes y sus colores y textos que siguen a la planta. Conserva sus botones que escriben, sus faceplates y ventanas emergentes, su navegación entre páginas y sus comprobaciones de rol. La línea funciona desde HotLoop Edge, Gateway o IoT. Las pantallas antiguas son datos del cliente, importadas y nunca parte del producto.

## Cómo usarla

Tome una copia de seguridad del gateway (el `.gwbk` que escribe Ignition) o exporte el proyecto desde el Designer (un `.zip`). La importación es una llamada a la API y una herramienta MCP, no una pantalla. Crea decenas de pantallas a la vez.

```sh
curl -X POST -H "Authorization: Bearer $TOKEN" --data-binary @gateway.gwbk \
  'https://gateway/api/dashboards/import/perspective?provider=edge:plc-1&dryRun=true'
```

`provider` indica qué dispositivo de HotLoop es cada proveedor de tags de Ignition. Por ejemplo, `[edge]Motor1/Sts_Run` es el tag `Motor1/Sts_Run` del dispositivo `plc-1`. Ejecútela primero con `dryRun=true`. El informe lo dice todo y no guarda nada. Después ejecútela sin él. Comprueba cada pantalla y cada tag antes de guardar la primera. Una importación con cualquier problema no guarda nada. La ruta es [`POST /api/dashboards/import/perspective`](/es/iot/api/). Un agente tiene `perspective_import` ([Acceso de agentes](/es/iot/mcp/)), que es una prueba en seco salvo que se diga lo contrario.

La importación necesita dos cosas de la instalación. Primero, los tags que las pantallas leen y escriben, importados antes en el dispositivo. Los tags del proyecto llegan con la importación de tags del dispositivo. Segundo, un dispositivo para cada proveedor. Un tag que no está se lista, todos, en el informe.

## Lo que pasa a HotLoop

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

## El informe

Nada se descarta en silencio. El informe lista, con la vista y el elemento:

* cada componente sin equivalente (un `ia.display.gauge`, por ejemplo),
* cada propiedad y estilo que un panel no define,
* cada manejador que llama a algo que Glass no ejecuta (`system.net.httpGet`, `system.db.runQuery`, `system.perspective.login`), por su nombre,
* cada enlace o transformación que no se lee,
* cada imagen que se redujo para encajar,
* cada proveedor de tags sin dispositivo, y cada tag que no está aquí.

También dice qué pasó. Son los elementos por tipo, los enlaces y los manejadores. Lista los niveles de seguridad que comprueba el proyecto y en cuántos sitios se comprueba cada uno. Lista qué tags escriben las pantallas.

## Tags que escriben los botones

Los tags de Ignition son de lectura y escritura salvo que digan otra cosa. HotLoop importa los tags de un dispositivo en solo lectura, porque unos miles de puntos no deben habilitarse a la vez. La importación encuentra los tags que escriben las pantallas ejecutando cada manejador con los parámetros que le da quien lo abre. Un faceplate de motor construye `devicePath/OCmd_Start` a partir de la ruta con la que se abrió, así que ningún manejador lo nombra directamente. La importación marca exactamente esos tags como escribibles. La respuesta los lista como `armed`. Un punto de un dispositivo descubierto que nadie ha aceptado no se habilita; acepte primero el dispositivo. Un tag que Ignition marca como Read_Only sigue siendo de solo lectura.

Toda escritura sigue pasando por la puerta de escritura, el rango del tag, el rol y el registro de auditoría. Un botón no es una forma de esquivarlos.

## Niveles de seguridad

El `isAuthorized` de Ignition comprueba los niveles de seguridad de una persona. HotLoop tiene lo mismo ([Autenticación y usuarios](/es/iot/authentication/)). Una persona posee niveles con nombre, como la ruta `Authenticated/Roles/Maintenance`. Una persona que posee un nivel también cumple los niveles por encima de él en su ruta.

La importación lee lo que pide la guarda de cada manejador. Un tag que un manejador escribe solo para una persona autorizada recibe esos niveles como `writeLevels`. El servidor rechaza entonces una escritura en él de cualquiera que no tenga ninguno. Eso vale sea cual sea la pantalla o el cliente de donde venga la escritura. Un técnico de mantenimiento recibe exactamente las escrituras de mantenimiento. Un operador recibe las escrituras ante las que no había ninguna guarda. Un administrador posee todos los niveles. El informe los lista como `levelled`. Dé a una persona sus niveles en Ajustes, Usuarios, o con `securityLevels` por la API. Los nombres son los que el proyecto ya usa.

## Lo que la importación deja atrás

* Usuarios y roles del gateway: el informe cuenta los niveles en uso. Las personas se crean en HotLoop y en Vord.
* Scripts del gateway (la biblioteca del proyecto): se lista cualquier manejador que llame a uno.
* Ventanas Vision y tags de cliente.
* Canalizaciones de alarmas y perfiles de notificación: HotLoop tiene su propia gestión de alarmas y notificaciones, que se configuran en sus pantallas.
* Historial de tags: tráigalo con la importación de historial (HISTORIAN-IMPORT.md), desde el historiador SQL de Ignition o desde una exportación suya.

## Límites

Una copia de seguridad de gateway de hasta 64 MB. Una pantalla que contiene un panel pesa como máximo 4 MiB con sus imágenes dentro. Una imagen pesa como máximo 2 MiB y se reduce para encajar cuando es mayor. Un panel tiene hasta 6.000 elementos, anidados hasta 12 niveles. Un manejador ejecuta como máximo 200.000 pasos.
