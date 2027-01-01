---
title: "Archivos de pantalla"
description: "Exporte una pantalla Glass a un archivo e impórtela en otra instalación, con cada tag, dispositivo y script listado y un mapeo para nombres distintos."
---

Una pantalla es del cliente, y viaja como un archivo. Exporte una pantalla Glass de una instalación e impórtela en otra. Nada de ella vive en el código de HotLoop: ni la disposición, ni los nombres de los tags, ni el texto. El mismo archivo funciona en HotLoop IoT, Edge y Gateway, porque ejecutan un mismo conjunto de pantallas Glass ([HotLoop Glass](/es/iot/dashboards/)).

El Relay no tiene interfaz ni pantallas. Las pantallas Glass de Flow forman parte de sus flujos, que tienen su propio Importar y Exportar. En HotLoop for CODESYS las pantallas son las de Edge.

## Exporte desde la pantalla Glass, importe en la barra

En la pantalla Glass, **Exportar** (junto a Editar) guarda `<id>.hotloop-screen.json`. **Importar**, en la barra junto a Nueva pantalla Glass, lee un archivo. Le dice qué necesita el archivo y qué falta aquí. Usted asigna cada tag, dispositivo, entidad, script o receta que falta a uno que exista. Después vuelve a comprobar y guarda.

Importar necesita `dashboards.write`, así que es de un administrador. Exportar necesita `dashboards.read`, y la pantalla Glass tiene que ser una de las que se le ofrecen.

Por la API, use [`GET /api/dashboards/{id}/export`](/es/iot/api/#get-apidashboardsidexport) y [`POST /api/dashboards/import`](/es/iot/api/#post-apidashboardsimport). Es lo que llama la pantalla. Una importación nunca guarda algo que construir la misma pantalla Glass rechazaría.

Las pantallas que vienen con HotLoop también son archivos de pantalla: consulte SCREEN-TEMPLATES.md.

## El archivo es JSON corriente, de hasta 4 MiB, con todo lo que la pantalla necesita

El archivo es JSON en UTF-8, de hasta 4 MiB.

```json
{
  "format": "hotloop-screen",
  "formatVersion": 1,
  "exported": { "product": "edge", "version": "4.22.1", "at": "2026-11-19T16:00:00Z" },
  "screen": {
    "id": "line-2",
    "name": "Line 2",
    "kind": "cards",
    "roles": ["operator", "admin"],
    "homeFor": ["operator"],
    "screens": ["line-2-panel"],
    "position": 1,
    "cards": [
      { "id": "temp", "type": "gauge", "title": "Zone 1", "w": 3, "h": 3, "config": { "tag": "press-01/Zone1_Temp" } }
    ]
  },
  "requires": {
    "tags": [ { "key": "press-01/Zone1_Temp", "dataType": "float", "unit": "C", "writable": false } ],
    "entities": [], "scripts": [], "recipes": [], "devices": [], "equipment": []
  }
}
```

**`format` y `formatVersion`.** `format` es siempre `hotloop-screen`, y `formatVersion` es un número entero desde 1. Un HotLoop lee su propia versión y las anteriores. Rechaza una más nueva y dice qué versión es el archivo y cuál lee. Un campo añadido al archivo es una versión nueva, porque un lector rechaza un campo que no conoce y un campo eliminado sin avisar es peor que un rechazo. Esta es la versión 1.

**`exported`.** Dice qué producto y qué versión escribió el archivo, y cuándo. Es para la persona que lee el archivo. No se decide nada a partir de él. Los tipos de tarjeta deciden si un HotLoop puede mostrar la pantalla, y un tipo de tarjeta desconocido se rechaza por su nombre.

**`screen`.** Es la pantalla Glass tal como la guarda la API de pantallas Glass, sin la contabilidad propia de la instalación. Esa contabilidad es `version`, `updatedBy`, `createdAt` y `updatedAt`. `description` se omite cuando está vacía.

Las tarjetas van en orden de lectura. Cada una tiene su tamaño (`w` de 12 columnas, `h` en filas) y su `config`, exactamente como [HotLoop Glass](/es/iot/dashboards/#las-tarjetas) describe cada tipo.

La disposición es un flujo de tarjetas, nunca coordenadas en píxeles. Una tarjeta de símbolos coloca sus símbolos por píxel en su propia página, dentro de su config. Sus tuberías están en el config junto a ellos. Una tubería registra qué une qué punto de conexión de qué símbolo, en qué medio, y el tag con el que fluye. Una ruta nunca está en el archivo. La página la calcula de nuevo donde se abra la pantalla, así que un P&ID vuelve dibujado como salió.

**Los recursos van dentro.** Un plano sobre una tarjeta de mapa y el fondo de una tarjeta de símbolos son URL de datos PNG en base64. Están en el `config` de la tarjeta. Un archivo es toda la pantalla, así que enviarlo es enviar también la imagen. Los límites son los de la pantalla Glass: 700 KB por imagen y 2 MiB por pantalla.

**Enlaces entre pantallas.** Una tarjeta `machine`, por su `screen`, y un enlace markdown con la forma `[text](screen:dryer-5)` nombran otra pantalla Glass por id. No están en `requires`, y una importación no los comprueba. Las pantallas de una planta se importan en cualquier orden. Donde falta la pantalla o no se le ofrece a la persona, la ficha y el enlace se leen como texto plano. Un archivo de pantalla conserva los ids tal como están escritos. Importe las pantallas que abre una ficha con los mismos ids.

**`requires`.** Lista lo que la pantalla necesita de la instalación en la que cae, calculado a partir de las tarjetas:

* Cada tag que lee la pantalla. Cada uno viene con el tipo y la unidad que tenía donde se exportó. También dice si un botón o una consigna escribe en él.
* Los ids de las entidades, scripts, recetas, dispositivos y equipos que nombran las tarjetas.

Es para las personas y para las herramientas que quieren mirar antes de importar. La importación lo calcula de nuevo a partir de las tarjetas y nunca se fía de este bloque. Cuando el tipo de un tag en el archivo difiere del tag en el que cae, es una advertencia.

**El tablero mural no se exporta.** Son los indicadores fijados de una instalación, no una disposición. Exportarlo es un `400`, y un archivo cuyo `kind` sea `wall` se rechaza.

**Asignaciones.** `roles`, `homeFor`, `screens` y `position` están en el archivo, así que una pantalla vuelve como salió. También son la parte más ligada a una instalación. El nombre de un panel pertenece a una pantalla Glass de una instalación, y un rol tiene un solo inicio. Una importación las aplica. Lo dice (`assignment`) cuando esta instalación ya da ese nombre de pantalla o el inicio de ese rol a otra pantalla Glass. **Omitir las asignaciones** deja fuera `screens` y `homeFor` y conserva `roles`.

## Una importación pasa cinco comprobaciones antes de guardar nada

No se guarda nada hasta que pasan todas las comprobaciones:

1. **El archivo.** Es JSON, con el `format` correcto y una versión que esta compilación lee. No tiene ningún campo que esta compilación no conozca, y su tipo es `cards`.
2. **Sus cambios sobre él.** Puede darle un id o nombre nuevos, omitir las asignaciones y definir el **mapa**. El mapa tiene estas partes:

* `tags` asigna una clave entera a una clave entera. La clave antigua es el tag como lo nombra el archivo, o como se lee una vez que el dispositivo se ha movido.
* `devices` asigna id a id. También mueve la parte de dispositivo de todo tag que el mapa `tags` no nombra. Mover una pantalla de un PLC a otro es, por tanto, una sola entrada.
* `entities`, `scripts`, `recipes` y `equipment` asignan ids uno a uno. Los ids son números que solo significan algo donde se crearon.

El texto de la leyenda de una tendencia se mueve con su tag. Una entrada de mapa que ninguna tarjeta usó es una advertencia. Una asignación que no hizo nada es como una pantalla acaba apuntando a lo antiguo.

3. **Las reglas propias de la pantalla Glass.** Abarcan el id, el nombre, el config de cada tarjeta, los tamaños y el límite de bytes. Se comprueban en la forma en que se guarda.
4. **Todo lo que nombran las tarjetas, todo.** Cada tag, entidad, script, receta, dispositivo e id de equipo que falta se lista, no solo el primero. Una pasada dice qué asignar. Un botón o una consigna sobre un tag que no admite escritura es `writable`. El valor de un botón o el límite de una consigna fuera del rango del tag es `screen`. Un rol que no existe también es `screen`.
5. **El id y las asignaciones.** Un id que está en uso es `exists`, a menos que pidiera **reemplazar** la pantalla. Reemplazar guarda sobre esa pantalla Glass en la versión que tiene ahora. Un guardado hecho mientras usted miraba es, por tanto, un `409`, no una sobrescritura.

Una ejecución en seco hace todo esto y no guarda nada. La importación se registra como un evento `config` en la pantalla Glass. El evento dice quién importó, desde qué producto y versión, y cuántas tarjetas.

## Mueva una pantalla de una instalación a otra en cuatro pasos

1. Exporte en la primera instalación.
2. En la segunda, asegúrese de que existen los dispositivos y tags que lee la pantalla. Llevan direcciones que pertenecen a la planta, así que un archivo de pantalla no los lleva.
3. Importe. Si los nombres de los tags difieren, asígnelos en el diálogo, o asigne el dispositivo si solo difiere eso.
4. La pantalla se abre en la segunda instalación como estaba en la primera.

## Un proyecto Perspective llega como paneles

Un proyecto completo de Ignition Perspective llega como paneles, muchas pantallas a la vez. Usa [su propia importación](/es/iot/perspective-import/) y no un archivo de pantalla. Un panel se exporta e importa como un archivo de pantalla como cualquier otra tarjeta.

## Una visualización CODESYS llega de la misma manera

La misma importación lee una visualización CODESYS, la exportación nativa del IDE, y crea la pantalla a partir de ella. Dice lo que dejó fuera: [Importación de pantallas CODESYS](/es/iot/codesys-screen-import/).

## La versión 1 deja fuera dispositivos, tags, el tablero mural y firmas

La versión 1 deja fuera los dispositivos y tags que lee una pantalla. Sus direcciones son de la planta y no de la pantalla. También deja fuera el tablero mural, varias pantallas en un archivo y una firma en el archivo. Un archivo es JSON corriente, así que léalo antes de importar uno que le hayan enviado.
