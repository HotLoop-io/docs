---
title: "HotLoop for CODESYS: pantallas junto al PLC"
description: "Dé a su PLC CODESYS pantallas, alarmas e historial junto al runtime, leídos por su propio servidor OPC UA, sin instalar nada en CODESYS."
sidebar:
  label: "Resumen"
---

Sus operadores necesitan una pantalla, y el PLC no necesita ninguna descarga para dársela. HotLoop for CODESYS es HotLoop ejecutándose en el mismo nodo que un runtime CODESYS. Lee las variables del PLC por el servidor OPC UA del propio runtime. Las pone en pantallas para un PC de panel, un teléfono o una pared. Lanza alarmas sobre ellas y guarda el historial. No se instala nada en CODESYS y nada escribe en el PLC. Es la pantalla que de otro modo construiría en CODESYS WebVisu, dibujada fuera del runtime. Los operadores tienen una pantalla sin descarga al PLC, y el PLC gana un segundo par de ojos que no depende de nada más en el nodo.

Es uno de los ocho productos HotLoop, con su propia línea de versiones. El chart más reciente es {{codesys}}, publicado el 2026-12-20. Debajo está HotLoop Edge, así que todo lo de las [páginas de Edge](/es/edge/overview/) vale también aquí.

![La pantalla Glass de Line 2: cuatro tarjetas de valor, un indicador, una tendencia de quince minutos y una lista de alarmas](/codesys/screen.png)
![Lo mismo, en oscuro](/codesys/screen-dark.png)

Estas pantallas salen de una ejecución real: la interfaz predeterminada de HotLoop leyendo un runtime CODESYS Control for Linux SL 4.22.0.0. El programa del PLC es la demo de HotLoop, así que las cifras son las de la demo. El [perfil](/es/codesys/profile/) aporta las etiquetas (Line 2, Mixer temperature, Riverside Bottling).

## Tres piezas le dan una pantalla que funciona

| Parte | Qué es | Dónde está |
|---|---|---|
| El chart, `hotloop-codesys` | Un envoltorio de `hotloop-edge` con valores predeterminados para un runtime en un nodo: SQLite, una réplica, y cada función de HotLoop Edge activada. Todas las correcciones de los charts de HotLoop le llegan. | `{{codesysChartRepo}}` |
| El provisioner | Un único binario estático en Go que aplica un perfil a HotLoop y lo mantiene correcto. No guarda ningún perfil. | `ghcr.io/hotloop-io/hotloop-provision` |
| Un perfil | Un archivo JSON: el dispositivo, las variables que conservar, las alarmas y una pantalla. La única entrada que usted da. | Un Secret en el espacio de nombres de la instalación, [descrito aquí](/es/codesys/profile/) |

## Lea cada variable por el nombre que le dio su programador

CODESYS documenta una sola forma de que un tercero lea las variables de un controlador, y es el propio servidor OPC UA del runtime. El PLC publica lo que usted quiere ver con una Symbol Configuration en el IDE. HotLoop lee esas variables por los nombres que les dio el programador, como `Application.GVL_Line.rTemp`, y no por un id de nodo. La Symbol Configuration es el único cambio en el proyecto del PLC. El protocolo de canal del CODESYS Gateway no está documentado para terceros, así que HotLoop usa OPC UA.

El conector CODESYS del núcleo de HotLoop hace la lectura. Es el controlador OPC UA más lo que un PLC CODESYS necesita encima. Descubre lo que exporta la aplicación y los tipos que tiene, y recorre arrays y estructuras hasta un punto por campo. Se reconecta solo tras un reinicio o una descarga, y ajusta cada petición a los límites que publica el runtime. La [página de protocolos](/es/iot/protocols/) lleva la referencia del conector desde HotLoop 4.19.4, y dice contra qué se verificó el conector y contra qué no.

## El aprovisionador mantiene sus pantallas al día por sí solo

En cuanto HotLoop y el runtime del propio nodo responden, el aprovisionador crea el dispositivo, las variables, las alarmas y la pantalla del perfil, y luego vuelve a mirar cada cinco minutos. Una variable que el PLC haya ganado desde entonces se añade, y una que el PLC ya no tenga se lee como mala con el motivo del servidor. La pantalla y las alarmas se crean si faltan. Solo se reemplazan cuando la `revision` del perfil es mayor que la de quien las creó, así que un cambio hecho por una persona se conserva hasta que llegue un perfil más nuevo.

## Solo lectura por diseño, sin añadir nada al runtime

- **Su PLC sigue en solo lectura.** Cada tag que el aprovisionador crea es de solo lectura, y el perfil no marca ninguno como escribible. Cuando alguien arma un tag más tarde, la [puerta de escritura](/es/gateway/write-gate/) y los propios derechos de símbolo del PLC tienen voz.
- **El runtime queda intacto.** HotLoop no añade ninguna biblioteca, tarea ni agente.
- **Su nodo sigue ligero.** HotLoop usa SQLite en el almacenamiento propio del nodo con una réplica, así que no hay pod de base de datos.
- **Sus pantallas sobreviven a un enlace perdido.** Ambos pods toleran un nodo inalcanzable o no listo sin límite de tiempo, y las tolerancias están en el chart. [Dónde estamos](/es/codesys/where-it-stands/) dice qué se ha ejecutado en un nodo real.

## Ponga hoy pantallas junto a su PLC

HotLoop se sitúa junto al runtime y lo lee por su propio servidor OPC UA. Su proyecto de PLC cambia solo por la Symbol Configuration. [Instale HotLoop for CODESYS](/es/codesys/install/), lea qué contiene un [perfil](/es/codesys/profile/), o vea [dónde estamos](/es/codesys/where-it-stands/) y la [hoja de ruta](/es/codesys/roadmap/). ¿Lo ejecuta en una planta? [Usar HotLoop en una empresa](/es/business/) explica la licencia y cómo contactarnos.
