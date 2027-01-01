---
title: "Importar Perspective"
description: "Entregue a HotLoop un proyecto Ignition Perspective. Cada vista pasa a ser una pantalla Glass con su diseño, enlaces, botones, faceplates y roles."
---

:::note[Incluye lo que está por llegar]
Esta página también cubre algunas cosas más nuevas que HotLoop core 4.33.1, la última versión. Puede que partes de ella no estén en lo que usted tiene instalado. Las [notas de versión](/es/releases/) dicen qué se movió.
:::

Sus operadores ya manejan la línea desde un proyecto de Ignition Perspective, y nadie quiere reconstruir cada vista a mano. Entregue el proyecto a HotLoop y cada vista llega como una pantalla Glass. Cada una conserva su diseño y sus componentes, y sus colores y textos siguen a la planta. Sus botones escriben, y se mantienen sus faceplates, ventanas emergentes, navegación entre páginas y comprobaciones de rol. La línea funciona con HotLoop Edge, Gateway o IoT. Las pantallas viejas son datos del cliente, importadas y nunca parte del producto.

## Entregue el proyecto a HotLoop: primero una prueba en seco y luego la importación

Tome una copia de seguridad del gateway (el `.gwbk` que escribe Ignition) o exporte el proyecto desde el Designer (un `.zip`). La importación es una llamada a la API y una herramienta MCP, no una pantalla. Crea decenas de pantallas a la vez.

```sh
curl -X POST -H "Authorization: Bearer $TOKEN" --data-binary @gateway.gwbk \
  'https://gateway/api/dashboards/import/perspective?provider=edge:plc-1&dryRun=true'
```

`provider` dice qué dispositivo de HotLoop es cada proveedor de tags de Ignition. Por ejemplo, `[edge]Motor1/Sts_Run` es el tag `Motor1/Sts_Run` en el dispositivo `plc-1`. Ejecútela primero con `dryRun=true`, porque el informe lo dice todo y no guarda nada. Luego ejecútela sin ella. Comprueba cada pantalla y cada tag antes de guardar la primera, así que una importación con cualquier problema no guarda nada. La ruta es [`POST /api/dashboards/import/perspective`](/es/iot/api/), y un agente tiene `perspective_import` ([Acceso para agentes](/es/iot/mcp/)), que es una prueba en seco salvo que se diga otra cosa.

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

También dice qué llegó, así que usted ve elementos por tipo, enlaces, manejadores y qué tags escriben las pantallas. Lista los niveles de seguridad que comprueba el proyecto y en cuántos sitios se comprueba cada uno.

## La importación arma exactamente los tags que escriben sus botones

Los tags de Ignition son de lectura y escritura salvo que digan otra cosa. HotLoop importa los tags de un dispositivo como solo lectura, y nunca arma unos miles de puntos a la vez. La importación encuentra los tags que escriben las pantallas ejecutando cada manejador con los parámetros que le da quien lo abre. Así se encuentra un faceplate de motor que construye `devicePath/OCmd_Start` a partir de la ruta con la que se abrió, aunque ningún manejador nombre el tag de forma explícita. Marca exactamente esos tags como escribibles, y la respuesta los lista como `armed`. Un punto de un dispositivo descubierto que nadie ha aceptado no se arma, así que acepte antes el dispositivo. Un tag que Ignition marca como Read_Only sigue siendo de solo lectura.

Cada escritura sigue encontrándose con la puerta de escritura, el rango del tag, el rol y el rastro de auditoría. Un botón nunca es una forma de esquivarlos.

## Niveles de seguridad

El `isAuthorized` de Ignition comprueba los niveles de seguridad de una persona. HotLoop tiene lo mismo ([Autenticación, roles y usuarios](/es/iot/authentication/)). Los niveles tienen nombre, una persona los tiene, y un nivel es una ruta como `Authenticated/Roles/Maintenance`. Quien tiene un nivel cumple también los niveles por encima de él en su ruta.

La importación lee lo que pide la guarda de cada manejador. Un tag que un manejador escribe solo para una persona autorizada recibe esos niveles como `writeLevels`. El servidor rechaza entonces una escritura de cualquiera que no tenga ninguno, sea cual sea la pantalla o el cliente que la envió. Un técnico de mantenimiento recibe exactamente las escrituras de mantenimiento, un operador recibe las escrituras ante las que no había guarda, y un admin tiene todos los niveles. El informe los lista como `levelled`. Dé a una persona sus niveles en Ajustes, Usuarios, o con `securityLevels` por la API. Los nombres son los que el proyecto ya usa.

## Lo que la importación deja atrás

* Usuarios y roles del gateway: el informe cuenta los niveles en uso. Las personas se crean en HotLoop y en Vord.
* Scripts del gateway (la biblioteca del proyecto): se lista cualquier manejador que llame a uno.
* Ventanas Vision y tags de cliente.
* Canalizaciones de alarmas y perfiles de notificación: HotLoop tiene su propia gestión de alarmas y sus propias notificaciones, configuradas en sus pantallas.
* Historial de tags: tráigalo con [la importación del historial](/es/iot/api/), desde el historiador SQL de Ignition o desde una exportación suya.

## Límites: qué tamaño pueden tener una copia, una pantalla y un panel

Una copia de seguridad del gateway llega hasta 64 MB. Una pantalla que contiene un panel ocupa como máximo 4 MiB con sus imágenes dentro. Una imagen ocupa como máximo 2 MiB y se reduce para caber cuando es más grande. Un panel tiene hasta 6000 elementos, anidados hasta 12 niveles. Un manejador ejecuta como máximo 200 000 pasos.
