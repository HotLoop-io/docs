---
title: "Importación de pantallas CODESYS"
description: "Exporte una visualización de CODESYS desde el IDE e impórtela como pantalla de HotLoop sobre las variables del PLC, con los elementos no colocados primero."
---

:::note[Incluye lo que está por llegar]
Esta página también cubre algunas cosas más nuevas que HotLoop core 4.33.1, la última versión. Puede que partes de ella no estén en lo que usted tiene instalado. Las [notas de versión](/es/releases/) dicen qué se movió.
:::

Sus operadores ya conocen su pantalla CODESYS, así que se viene con usted. Expórtela desde el IDE e impórtela en HotLoop. Se abre como una pantalla de HotLoop sobre las variables del mismo PLC. Este es el camino para salir de WebVisu. El PLC sigue ejecutando su programa mientras HotLoop lo lee por el conector OPC UA, y la pantalla es de HotLoop. HotLoop for CODESYS ejecuta el Edge, así que esta es también su importación.

## Exporte la pantalla, importe el archivo y lea lo que encontró antes de que se guarde nada

En el IDE de CODESYS, seleccione la visualización en el árbol del proyecto y use **Project, Export**. Es la exportación nativa de CODESYS, un archivo `.export`. Deje en paz **Export PLCopenXML**, porque ese archivo no tiene ninguna visualización. HotLoop se lo dice si lo elige.

En la pantalla Glass, elija **Import**, elija el archivo `.export` y elija **Read the file**. Le dice:

* la visualización que encontró (un archivo con varias le pregunta cuál),
* cada tag que la pantalla lee y que esta instalación no tiene. Las variables llegan como `plc/<GVL>.<variable>`, así que asigne el dispositivo `plc` a su dispositivo de HotLoop y todos los tags se mueven a la vez. En su lugar puede asignar los tags uno por uno,
* **worth a look**: cada elemento que no puso en la pantalla, con el motivo, antes de que se guarde nada.

No se guarda nada hasta que nada estorba. Importar necesita `dashboards.write`. Un botón o una consigna en un tag que no es escribible se rechaza, como en una compilación. Así la pantalla nunca tiene un control que la puerta rechazaría.

Por la API es `POST /api/dashboards/import`. Envíe `codesys` (el texto del archivo) en lugar de `file`, y `visualization` para nombrar una entre varias:

```json
{"codesys": "<ExportFile>...", "visualization": "Overview", "dryRun": true,
 "remap": {"devices": {"plc": "line-3"}}}
```

El informe tiene los habituales `problems`, `warnings` y `remapped`. Añade una `conversion` con `mapped` (cada elemento y en qué se convirtió) y `unmapped` (cada elemento y por qué no).

## Cada elemento conserva su lugar, y la mayor parte de la caja de herramientas llega

| Elemento de CODESYS | En HotLoop |
|---|---|
| Rectángulo, rectángulo redondeado, elipse con texto y una variable (`Temperature: %2.1f C`) | una lectura: el tag de la variable, el texto anterior como título, el texto posterior como unidad y los decimales del formato |
| Lo mismo con texto y sin variable | una etiqueta |
| Lámpara | una lámpara, encendida por la variable y coloreada con el color propio de la lámpara (rojo es un fallo, amarillo una advertencia, azul información, cualquier otro una lámpara de marcha). `NOT x` lee el tag al revés |
| Medidor, potenciómetro | una lectura de la variable. Un mando que fijaba un valor recibe además una tarjeta de consigna con la escala del dial como límites |
| Interruptor basculante, interruptor de palanca, pulsador | una lámpara que muestra el estado y una tarjeta de botón: encendido y apagado para un interruptor, el valor único para una pulsación |
| Polígono, polilínea y formas sin texto y sin variable (las tuberías, el recipiente, los marcos) | la imagen de fondo de los símbolos, dibujada a partir de sus puntos y colores |
| Grupo | sus miembros, colocados desde la esquina del grupo |
| La variable **Invisible** de un elemento (`bInvisible`), o la de su grupo | una regla `show` en el símbolo: se dibuja solo mientras la variable dice que el elemento sería visible (`NOT x` lo invierte) |
| La variable **Toggle color** de un elemento | una regla `colors` en el símbolo: mientras la variable está activa se pinta con el tono más cercano al color de alarma del propio elemento (el rojo es `bad`, el amarillo y el naranja `warn`, el azul `info`, el verde `ok`; un elemento sin color de alarma propio es `bad`, igual que el marco de alarma por defecto de CODESYS es rojo) |

Cada elemento conserva su lugar en píxeles. La página es la tarjeta de símbolos, dibujada como una sola imagen escalada. Así la pantalla mantiene su forma en cualquier tamaño y en un teléfono.

## Lo que no llega se lista en la importación, una línea cada uno

Nada se descarta en silencio. La importación lista cada uno de estos con su motivo, para que sepa exactamente qué colocar a mano:

* **Los elementos sin símbolo de HotLoop** se listan con su motivo, así que usted coloca una tarjeta de HotLoop para cada uno. Eso cubre una traza, una tabla, un deslizador, un elemento de imagen y el resto de la caja de herramientas.
* **Una variable que es una expresión** (`Temp * 2`, `a AND b`, un elemento de array). HotLoop muestra un tag, así que añada un tag para la expresión y apunte una lectura hacia él.
* **Una variable de invisible o de cambio de color en una forma dibujada en la imagen de fondo** (una tubería, un recipiente, un marco). La imagen es una sola imagen, así que la forma sigue dibujada y conserva su color. La importación lo dice con la variable.
* **Cualquier otro ajuste gobernado por un valor del PLC** se lista. Eso cubre una variable de color para el relleno, el marco o el texto, un movimiento, un parpadeo y una lista de textos. El símbolo se dibuja como estaba, y la regla se informa cuando su variable es simple.
* **Una curva bezier** se dibuja como líneas rectas entre sus puntos. Un elemento girado conserva su lugar y se dibuja sin girar.
* **El tamaño de página**, que la exportación no contiene. La página es tan grande como el elemento más exterior, más un margen.
* **El texto de más de 40 caracteres** se corta, y los diales llegan como números.

Los estilos de texto, las fuentes y los colores del estilo CODESYS son los de HotLoop: la pantalla sigue el tema de HotLoop.

## Cómo lee el archivo, para que ninguna pantalla se importe como completa cuando no lo es

CODESYS documenta que la exportación nativa existe y es XML. No documenta lo que hay en el archivo. El lector de aquí sigue lo que escribe el propio IDE (CODESYS 3.5 SP22, Visualization 4.10). Cada elemento guarda sus ajustes como una lista de miembros numerados. El número es el CRC-32 de la ruta del miembro en la descripción del elemento, como `m_StaticPosition.iX`.

Los árboles de elementos del propio IDE listan cada ruta con su id (`ITypeNode.CompletePath` y `CRCIdNumber`). Los ids de dos variables salen de ahí: 2880254039 para la variable de invisible (`m_pStateVariables..State.bInvisible`) y 1999528970 para la variable de cambio de color (`m_pColorVariables..ToggleColor`). El primero es el id donde el ejemplo Refrigerator de CODESYS guarda el `NOT Glob_Var.DoorOpen` de su grupo.

El lector se comprueba con valores leídos de la propia exportación del IDE. El ejemplo Refrigerator de CODESYS, su Live_Visu, se importa con 23 de 27 elementos colocados. Los 4 que informa son polígonos cuyo grupo oculta la variable de la puerta. Se quedan en la imagen de fondo, cada uno dicho en la importación con su motivo. Un ajuste que lleva una variable y no se lee se informa como arriba, así que una pantalla nunca se importa como completa cuando no lo es.

## Compruebe las lecturas con la planta y ponga los controles donde los operadores los esperan

Abra la pantalla y compruebe las lecturas con la planta. Ponga las tarjetas de consigna y de botón donde sus operadores las esperan. Una pantalla que hizo a mano y una que importó son lo mismo desde aquí. Se exporta como [archivo de pantalla](/es/iot/screen-file/) y se versiona con cada guardado. Va a otra instalación de la misma manera.

## Traiga una pantalla TwinCAT .TcVIS de la misma manera

Un archivo `.TcVIS` de TwinCAT es la misma visualización en el XML de archivo de objetos del IDE. Tiene los mismos tipos de elemento y los mismos ids de miembro, así que pasa por el mismo conversor. Se comprueba con el ejemplo real de TwinCAT PackML (Beckhoff-USA-Community/PackML_PLC_Example, MIT), con sus tres pantallas.

- Botones: cada asignación simple en la acción de entrada de un botón se convierte en una tarjeta de botón que escribe ese valor en X. Ejemplos son `X := 5`, `X := TRUE` y `X := E_PMLCommand.ePMLCommand_Start`. El rótulo llega como una etiqueta. Una entrada Toggle configurada se convierte en el par de botones, encendido y apagado. El código que es más que una asignación (una condición, una llamada, aritmética) se informa con su texto.
- Enumeraciones: los miembros OMAC PackML (`E_PMLCommand`, `E_PMLUnitMode`) son conocidos. Sus números salen de la configuración PackML_HMI_Example de Beckhoff y de la declaración `E_PMLUnitMode` de SPT-Libraries. Cualquier otra enumeración va en los `enums` de la importación (`{"E_Own.eOwn_Go": 7}`). Un miembro sin número conocido se escribe con su nombre, y el informe lo dice.
- Expresiones: la variable de una lámpara y una variable de invisible pueden comparar un tag con un número, TRUE, FALSE o un miembro de enumeración. Los operadores son `=`, `<>`, `<`, `<=`, `>` y `>=`. También pueden usar NOT, AND y OR, con paréntesis. Se convierten en una regla de símbolo. Vea DASHBOARDS.md para la regla `lit` de una lámpara y las reglas `show` y `colors` de un símbolo, que pueden combinar reglas con `all` y `any`. Una comparación de dos tags, la aritmética y las llamadas se informan con la parte que la regla no puede decir.
- Marcos: un marco muestra otra visualización, así que envíe con la primera los demás archivos del proyecto. En la API eso es `codesysRelated`, y en el diálogo se eligen varios archivos y el primero es la pantalla. La visualización del marco se coloca en el marco, y cada entrada que toma se enlaza a la variable que se le dio al marco. Así el `HMI` de V_Module pasa a ser `MAIN.VFFSDemo.Sealer.PackMLBaseModule_HMI`. Un marco cuya visualización no está entre los archivos se comunica con su nombre.

El conjunto PackML (V_Main con V_Module y V_MachineModule) asigna 60 elementos, y ninguno queda sin asignar.
