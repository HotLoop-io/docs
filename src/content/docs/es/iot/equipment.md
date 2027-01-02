---
title: "Árbol de planta"
description: "Un árbol ISA-95 de empresa, sitio, área, línea, celda, unidad y equipo, más etiquetas, para que reglas y agentes hablen de la bomba, no del registro 40001"
---

Una planta ya se organiza sola, y todo SCADA, MES e historiador que posee usa ISA-95. Los niveles son empresa, sitio, área, línea, celda, unidad y equipo. HotLoop usa ese único árbol, y no una lista aparte para las plantas, otra para las áreas y una tercera para los dispositivos. Consulte [Entidades](/es/iot/entities/) para ver qué cuelga de él.

## Siete niveles cubren desde la empresa hasta un motor

| Nivel | Qué suele ser |
|---|---|
| `enterprise` | La empresa |
| `site` | Una planta |
| `area` | Un departamento o un edificio: Empaquetado, Servicios auxiliares, Parque de tanques |
| `line` | Una línea de producción |
| `cell` | Una celda de trabajo de una línea, o una celda de proceso en una planta por lotes |
| `unit` | Una unidad de producción: un reactor, un enfriador, un horno |
| `equipment` | Una máquina o una parte de ella: una bomba, un skid, un motor |

Un hijo siempre es de un nivel inferior al de su padre, así que un sitio nunca va debajo de una línea. Puede saltarse niveles: una unidad directamente bajo un área es correcto, y también lo es una línea directamente bajo un sitio en una planta sin áreas. La única excepción es `equipment` dentro de `equipment`, porque un skid contiene bombas y una bomba contiene un motor. ISA-95 deja de dar nombre a los niveles mucho antes de que una planta deje de anidar cosas. Un nodo puede estar en la raíz en cualquier nivel, y la mayoría de las plantas empiezan en `site`.

Dos hermanos con el mismo nivel y el mismo nombre son el mismo lugar, así que el árbol rechaza el segundo.

Un nodo nunca puede ser su propio ancestro, así que mover un nodo debajo de sí mismo o de cualquier cosa que cuelgue de él se rechaza. La única forma de obtener un bucle es editar a mano la tabla `equipment`. Si alguien lo hace, nada de lo que recorre el árbol se cuelga. Cambiar un nodo del bucle se rechaza. El mensaje nombra los nodos y le indica que ponga a NULL el `parent_id` de uno de ellos.

## El texto de sitio, área y línea sigue funcionando y se mantiene sincronizado con el árbol

Todo dispositivo tiene campos de texto libre `site`, `area` y `line` desde antes de que existiera el árbol. No desaparecen. El editor de dispositivos de la 4.15 los escribe. `list_devices` y `describe_device` los leen, y también lo hacen todos los agentes y scripts que alguien haya escrito contra ellos. Por eso HotLoop mantiene el texto y el árbol sincronizados, en ambos sentidos, en la misma transacción que el cambio.

**Guardar un dispositivo con texto y sin `equipmentId`** busca el sitio, el área y la línea que nombra el texto, o los crea. Cada uno va debajo del anterior, y el dispositivo queda en el más profundo. Dos dispositivos con el mismo texto quedan en el mismo nodo, y nunca se duplica nada. El texto que usted envió es exactamente el que se guarda. Un cliente que no sabe nada del árbol recibe lo que siempre recibió, más un `equipmentId` que puede ignorar.

**Guardar un dispositivo con un `equipmentId` que lo mueve** toma el texto de la ruta del nodo. Todo texto que viniera con él se sustituye. Ponga un dispositivo en una celda bajo `Plant A / Packing / Line 2`. Su texto pasa a ser `Plant A`, `Packing` y `Line 2`.

Dos detalles lo hacen seguro para los clientes que no conocen el árbol:

* El texto que sigue diciendo lo que dice el nodo actual del dispositivo mantiene el dispositivo donde está. El texto solo tiene tres columnas. Por eso un dispositivo en una celda o en una máquina por debajo de su línea solo puede decir la línea. Guardarlo con ese mismo texto no lo sube a la línea.
* Un cliente puede leer un dispositivo y devolverlo entero, `equipmentId` incluido, con el texto editado. Recibe la edición del texto. El `equipmentId` que devolvió es el que el dispositivo ya tenía, así que no es un movimiento. Decide el texto.

Un sitio se encuentra esté donde esté, no solo en la raíz. Poner `Plant A` bajo una empresa no hace que el siguiente dispositivo que diga `Plant A` cree un segundo sitio.

**Renombrar o mover un nodo** reescribe el texto de todos los dispositivos que cuelgan de él, en la misma transacción. Si algo de eso falla, nada ocurrió. Mantener ambos sincronizados buscaba evitar un árbol que dice una cosa y un texto de dispositivo que dice otra. La respuesta y el registro del sistema listan todos los dispositivos cuyo texto cambió.

### La actualización construye el árbol a partir del texto que ya tiene

La actualización construye el árbol a partir del texto que ya lleva cada dispositivo existente:

* Un sitio por cada nombre de sitio distinto.
* Un área por cada nombre de área distinto bajo su sitio.
* Una línea por cada línea distinta bajo su área.
* Cada dispositivo en el nodo más profundo que nombra su texto.

Un dispositivo con área y sin sitio recibe un área raíz. Un dispositivo con línea y sin área recibe una línea directamente bajo su sitio. El texto que son solo espacios no nombra nada.

La actualización usa el texto exactamente como está guardado, con espacios y mayúsculas incluidos. Los nombres del árbol son lo que después reescribe el texto. Recortar durante la actualización renombraría en silencio todos los dispositivos que tuvieran un espacio suelto. El texto de ningún dispositivo cambia en la actualización. Todo dispositivo que la actualización colocó, guardado de nuevo sin tocar, se queda donde está y no añade nada al árbol.

## Un nodo con algo debajo no se puede borrar

**Un nodo con algo debajo se rechaza**, sean nodos hijos o dispositivos colocados en él. Muévalos primero. El rechazo nombra lo que estorba.

La alternativa era reasignar los hijos al padre del nodo borrado. Eso mueve todos los dispositivos de debajo y reescribe su texto, bajo un nodo que nadie tocó. También puede poner una línea directamente bajo un sitio sin ningún área en medio, y nadie dibujó ese árbol. Desubicar los dispositivos dejaría su texto nombrando un lugar que ya no existe. El siguiente guardado de cualquiera de ellos volvería a crear el nodo en silencio. Las dos opciones dan sorpresas, y un rechazo que dice qué mover no es una sorpresa.

Las entidades colocadas en un nodo borrado pierden la ubicación y vuelven a seguir a su dispositivo.

## Las entidades también están en el árbol, así que un tag puede estar en el horno mientras su PLC está en Servicios auxiliares

Toda respuesta de entidad lleva tres campos más:

| Campo | Qué |
|---|---|
| `equipment_id` | Dónde está colocada la propia entidad, o null cuando va simplemente donde va su dispositivo |
| `area_id` | El `area` más cercano en el nodo de la entidad o por encima de él, o el nodo de su dispositivo cuando no tiene ninguno. Todo lo que agrupa por área lee este campo. Es null cuando no hay ningún área por encima |
| `labels` | Los label_ids de la entidad |

El lugar propio de una entidad gana al de su dispositivo. Eso importa para un dispositivo que es un PLC entero. Su tag de temperatura pertenece al horno, y su tag del enfriador pertenece a Servicios auxiliares. Coloque una entidad con `PUT /api/entities/{entity_id}`:

```json
{ "equipment_id": 42, "labels": ["critical"] }
```

`"equipment_id": null` vuelve a seguir al dispositivo, y `labels` sustituye el conjunto entero. Ambos necesitan `entities.write`, como cualquier otro campo del registro.

## Las etiquetas marcan dispositivos y entidades con los nombres que su equipo ya usa

Una etiqueta es un tag en el sentido corriente, como `critical`, `line 1 utilities` o `calibrate quarterly`. Los dispositivos y las entidades llevan cuantas quieran.

Una etiqueta tiene un `label_id` y un `name`. HotLoop crea el `label_id` a partir del nombre la primera vez, con letras minúsculas, dígitos y guiones bajos. Una colisión recibe `_2`, luego `_3`. Nunca cambia, porque las automatizaciones y las pantallas se refieren a él. El nombre puede cambiar cuando quiera. También puede elegir usted mismo el `label_id` al crear una.

Borrar una etiqueta la quita de todo lo que la lleva.

Las etiquetas de un dispositivo se establecen con `PUT /api/devices/{id}/labels`, no con `POST /api/devices`. Todo cliente que hoy guarda un dispositivo envía el dispositivo entero sin etiquetas, y las borraría en cada guardado.

## Todas las rutas de equipos y etiquetas, con su permiso

Los endpoints de equipos y etiquetas usan nombres de campo en snake_case, como los endpoints de entidades. El árbol es el registro de áreas del modelo de entidades, con la forma que necesitan los mismos consumidores. El campo nuevo del dispositivo es `equipmentId`, en camelCase, como el resto de la API de dispositivos.

| Endpoint | Permiso | Qué |
|---|---|---|
| `GET /api/equipment` | `equipment.read` | Todos los nodos, con su `path` de nombres desde la raíz. Filtro: `?level=` |
| `GET /api/equipment/{id}` | `equipment.read` | `{"equipment", "children", "devices", "entities"}`: el nodo, los nodos que cuelgan directamente de él y lo que está colocado directamente en él |
| `POST /api/equipment` | `equipment.write` | `{"parent_id", "level", "name", "description"}` |
| `PUT /api/equipment/{id}` | `equipment.write` | Cualquiera de `name`, `description`, `level`, `parent_id` (null para la raíz). Responde `{"equipment", "devices_rewritten"}` |
| `DELETE /api/equipment/{id}` | `equipment.write` | Se rechaza con 409 mientras haya algo debajo |
| `GET /api/labels` | `equipment.read` | Todas las etiquetas |
| `GET /api/labels/{label_id}` | `equipment.read` | `{"label", "devices", "entities"}` que la llevan |
| `POST /api/labels` | `equipment.write` | `{"label_id"?, "name", "color", "icon", "description"}` |
| `PUT /api/labels/{label_id}` | `equipment.write` | Nombre, color, icono y descripción. Nunca el label_id |
| `DELETE /api/labels/{label_id}` | `equipment.write` | La quita de todo |
| `PUT /api/devices/{id}/labels` | `equipment.write` | `{"labels": [...]}`, el conjunto completo |
| `POST /api/devices` | `devices.write` | Incorpora el `equipmentId` opcional, como se explicó |
| `GET /api/devices/{id}` | `devices.read` | Incorpora `labels` junto a `device` y `tags` |

Dos permisos gobiernan las rutas:

* Todos los roles tienen `equipment.read`, porque el sitio y el área de un dispositivo ya le decían a un visor dónde están las cosas.
* Solo admin tiene `equipment.write`, porque renombrar o mover un nodo es configuración. Reescribe el sitio, el área y la línea de todos los dispositivos que cuelgan de él.

Todo cambio queda en el registro del sistema, categoría `config`, sujeto `equipment:<id>` o `label:<label_id>`.

## Los agentes MCP ven el mismo texto de siempre, más el árbol

`list_devices` y `describe_device` responden a partir del texto, como siempre, y su salida no cambia. Puede reorganizar el árbol alrededor de un dispositivo sin mover nada de lo que ve un agente. Ponga una empresa por encima de su sitio, una celda por debajo de su línea o añada una etiqueta. Cuando el árbol sí cambia el texto, como hace un renombrado, el agente ve el texto nuevo. Es lo mismo que si alguien lo hubiera escrito en el dispositivo.

`list_entities` es donde los agentes ven el árbol. Filtra por un nodo y todo lo que cuelga de él, y da el lugar de cada entidad. Consulte [Acceso de agentes](/es/iot/mcp/#entidades).

## Las copias de seguridad incluyen el árbol, y las antiguas siguen restaurándose

`equipment`, `labels`, `entity_labels` y `device_labels` están en la copia de seguridad, y también las nuevas columnas `equipment_id`. `equipment` se referencia a sí misma (`parent_id`), lo que una restauración no puede ordenar. Después de que un nodo se mueve, un padre puede quedar guardado después de su hijo con facilidad. La restricción es `DEFERRABLE INITIALLY DEFERRED`, así que se comprueba cuando la restauración confirma, una vez que están todas las filas. Lo mismo vale para cualquier otra cosa que reescriba el árbol en más de una sentencia.

Una copia de seguridad hecha antes de esta versión sigue restaurándose, aunque sus archivos `devices` y `entities` tengan una columna menos. Una columna nueva siempre se añade al final, así que la restauración los carga en las primeras columnas de la tabla. La nueva toma su valor por defecto. Después la restauración coloca cada dispositivo restaurado en el árbol según su texto, como habría hecho la actualización.

## Construya el árbol en la pantalla Planta

La pantalla Planta muestra el árbol a un lado, con una tarjeta para el nodo elegido. La tarjeta contiene su ruta, los dispositivos que hay en él, las entidades colocadas en él y lo que cuelga de él. Un administrador puede:

* Añadir un nodo en la raíz o bajo el elegido.
* Renombrar un nodo, cambiar su nivel, moverlo o borrarlo.
* Colocar un dispositivo en un nodo o sacarlo de él.
* Establecer las etiquetas de un dispositivo.

La lista de niveles ofrece solo los niveles que permiten las reglas, tanto respecto al padre como respecto a los hijos que ya cuelgan de él. Un movimiento ofrece solo los padres bajo los que puede ir un nodo de ese nivel. Nunca ofrece el propio nodo ni nada que cuelgue de él. El servidor lo comprueba todo otra vez. Un rechazo, como borrar algo que aún tiene cosas debajo, se muestra tal como lo escribió el servidor. Mover un dispositivo es el mismo guardado que hace el editor de dispositivos, con un `equipmentId`. El texto sigue al árbol como se describió arriba.

Las etiquetas se gestionan al pie de la pantalla. Cada una tiene un nombre, un color y una descripción, y el `label_id` se elige una sola vez y queda fijo. Las entidades reciben su lugar y sus etiquetas desde su cajón en la pantalla Entidades.

Todos los demás ven la misma pantalla sin nada que pulsar.
