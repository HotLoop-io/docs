---
title: "Alarmas de un PLC CODESYS"
description: "Vea las alarmas propias de un PLC CODESYS en la lista de alarmas de HotLoop. Reconozca una en HotLoop y el gestor de alarmas del PLC la recibe."
---

:::note[Incluye lo que está por llegar]
Esta página también cubre algunas cosas más nuevas que HotLoop core 4.33.1, la última versión. Puede que partes de ella no estén en lo que usted tiene instalado. Las [notas de versión](/es/releases/) dicen qué se movió.
:::

Su PLC CODESYS ya sabe qué alarmas están activas y cuáles esperan un reconocimiento. HotLoop las pone en su lista de alarmas junto a todas las demás, así que los operadores trabajan desde una sola lista. Un reconocimiento hecho en HotLoop vuelve al gestor de alarmas del PLC. Un dispositivo CODESYS lee las alarmas de su PLC desde el momento en que se conecta, así que no hay nada que activar. Un PLC que no tiene ninguna se deja en paz.

Un proyecto CODESYS puede tener una configuración de alarmas: grupos, clases y alarmas que vigilan una variable. El gestor de alarmas guarda alarmas activas, alarmas que esperan un reconocimiento y alarmas reconocidas mientras la condición se mantiene.

## Un bloque en el proyecto y las alarmas del PLC llegan a HotLoop

El proyecto necesita la biblioteca HotLoop Alarms (`hotloop-transmitter/alarms`, instalada en el repositorio de bibliotecas de CODESYS). También necesita un bloque de ella:

```iecst
// a global variable list, with the symbol attributes already in the library's block
VAR_GLOBAL
    {attribute 'symbol' := 'readwrite'}
    Alarms : HLAL.FB_HLAL_Alarms;
END_VAR

// PLC_PRG, once per cycle
GVL_HLAL.Alarms(bEnable := TRUE);
```

Añada la lista de variables globales a la Symbol Configuration, como cualquier variable que HotLoop lee. El bloque es un cliente del gestor de alarmas y lee sus propias interfaces. No interviene código generado, y no hace falta ninguna biblioteca de conector de alarmas OPC UA. Copia las alarmas activas a una tabla de variables simples (`aAlarms`, 64 filas). El servidor OPC UA del runtime exporta esa tabla como cualquier otra.

HotLoop encuentra el bloque por lo que contiene, una variable `aAlarms` y una variable `udiAckRequest` en un mismo objeto. Busca bajo las listas de variables globales y los programas de la aplicación. En un proyecto grande puede nombrar el bloque en una opción del dispositivo, para que la búsqueda no se ejecute:

```json
{ "alarmSymbol": "GVL_HLAL.Alarms" }
```

## HotLoop crea una alarma para cada una y devuelve su reconocimiento

Una vez por segundo la sincronización de alarmas pide a cada dispositivo CODESYS su tabla. El driver la lee solo cuando el PLC informa de un cambio (`udiChanges`). Así, un PLC tranquilo cuesta dos variables. HotLoop crea una alarma propia la primera vez que ve cada una. Tiene la condición `plc`, aparece en la lista con las demás, y se aplaza y se notifica como cualquiera. Se nombra con el mensaje del gestor de alarmas. Cuando el proyecto no da ninguno, se nombra con el grupo y el número de alarma.

| El gestor de alarmas del PLC dice | HotLoop muestra |
|---|---|
| Activa (2) | activa, sin reconocer |
| Activa y reconocida (4) | activa, reconocida |
| A la espera de confirmación (3), o inactiva y sin reconocer (5) | vuelta a la normalidad, a la espera de ser reconocida, se haya reconocido o no mientras estaba activa |
| no está en la tabla | normal |

Un reconocimiento hecho en HotLoop se escribe en las variables de comando del bloque. Puede venir de la lista de alarmas, de un botón de notificación o de la herramienta MCP. El bloque lo ejecuta a través del gestor de alarmas. Llama a `SetAcknowledge` sobre la alarma, encontrada por su número interno. Una confirmación o un reconocimiento hecho en el PLC llega como el estado de arriba. Una tabla de alarmas de WebVisu es un lugar donde ocurre. HotLoop lo registra como reconocido por `plc`.

El reconocimiento es del operador, así que no pasa por Safe writes. Necesita el derecho a reconocer alarmas, y que las variables de comando del bloque estén exportadas de lectura y escritura en la Symbol Configuration. Si no, el runtime rechaza la escritura y HotLoop registra el motivo.

La clase de alarma decide qué estados existen. Una clase que no reconoce nada devuelve una alarma a normal en el momento en que su condición desaparece. Es el valor por defecto de una clase hecha a mano, así que el PLC no tiene nada que reconocer. Una clase con un método de reconocimiento (`ACK_REP_ACK`) da los estados de arriba.

## Las marcas de tiempo en cualquier unidad llegan como la hora correcta

El gestor de alarmas marca con un CODESYS TIMESTAMP, y su ayuda no da ninguna unidad. Es el mismo tipo de número que la hora del sistema. Un runtime 4.22 marca en pasos de 100 nanosegundos desde 1601, como hace una hora de archivo de Windows. HotLoop lee la unidad por el tamaño del número. Así, también se leen segundos, milisegundos, microsegundos y nanosegundos desde 1970.

## Contra qué se ha ejecutado

Un runtime real de CODESYS Control for Linux SL 4.22.0.0 ejecutó dos alarmas digitales en una clase con el método `ACK_REP_ACK`. La biblioteca HotLoop Alarms se instaló como la tiene un cliente. La primera alarma recorrió todo el camino. HotLoop la levantó cuando su variable saltó, y un reconocimiento en HotLoop se leyó en la tabla del PLC como activa y reconocida. Tras el reinicio, HotLoop la mostró esperando su confirmación. Una confirmación en HotLoop vació la tabla del PLC mientras HotLoop mostraba normal. La segunda alarma siguió el orden contrario.
