---
title: "Alarmas de un PLC CODESYS"
description: "Vea las alarmas propias de un PLC CODESYS en la lista de alarmas de HotLoop. Reconozca una en HotLoop y el gestor de alarmas del PLC la recibe."
---

:::note[Incluye lo que está por llegar]
Una parte de esta página es más nueva que HotLoop core 4.33.1, así que las [notas de versión](/es/releases/) dicen qué contiene su instalación.
:::

Su PLC CODESYS ya sabe qué alarmas están activas y cuáles esperan un reconocimiento. HotLoop las pone en su lista de alarmas junto a todas las demás, así que los operadores trabajan desde una sola lista. Un reconocimiento hecho en HotLoop vuelve al gestor de alarmas del PLC. Un dispositivo CODESYS lee las alarmas de su PLC desde el momento en que se conecta, así que no hay nada que activar. Un PLC que no tiene ninguna se deja en paz.

Un proyecto CODESYS puede tener una Configuración de alarmas: grupos y clases de alarmas, y alarmas que vigilan una variable. El gestor de alarmas del PLC guarda las alarmas activas. Guarda las que esperan a ser reconocidas. Guarda las que se reconocieron mientras la condición sigue vigente. HotLoop las muestra en su lista de alarmas. Un reconocimiento hecho en HotLoop vuelve al gestor de alarmas del PLC. No se activa nada. Un dispositivo CODESYS lee las alarmas de su PLC desde el momento en que se conecta. Un PLC que no tiene ninguna que dar se deja en paz.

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

Añada la lista de variables globales a la Symbol Configuration, como cualquier variable que lee HotLoop. El bloque es un cliente del gestor de alarmas. Lee las interfaces propias del gestor de alarmas, así que no interviene código generado. No hace falta ninguna biblioteca de conector de alarmas OPC UA. Copia las alarmas activas del gestor de alarmas en una tabla de variables simples (`aAlarms`, 64 filas). El servidor OPC UA del runtime exporta esa tabla como cualquier otra.

HotLoop encuentra el bloque por lo que contiene: una variable `aAlarms` y una variable `udiAckRequest` en el mismo objeto. Busca bajo las listas de variables globales y los programas de la aplicación. Una opción del dispositivo lo nombra cuando un proyecto es tan grande que la búsqueda no debería ejecutarse:

```json
{ "alarmSymbol": "GVL_HLAL.Alarms" }
```

## HotLoop crea una alarma para cada una y devuelve su reconocimiento

Una vez por segundo, la sincronización de alarmas pide su tabla a cada dispositivo CODESYS. El driver lee la tabla solo cuando el PLC dice que cambió (`udiChanges`). Así, un PLC tranquilo cuesta dos variables. Para cada alarma, HotLoop crea una alarma propia la primera vez que la ve. Tiene la condición `plc`, se lista con las demás, y se aplaza y se notifica como cualquiera. Lleva el nombre del mensaje del gestor de alarmas. Cuando el proyecto no da ninguno, se nombra a partir del grupo y del número de alarma.

| El gestor de alarmas del PLC dice | HotLoop muestra |
|---|---|
| Activa (2) | activa, sin reconocer |
| Activa y reconocida (4) | activa, reconocida |
| A la espera de confirmación (3), o inactiva y sin reconocer (5) | vuelta a la normalidad, a la espera de ser reconocida, se haya reconocido o no mientras estaba activa |
| no está en la tabla | normal |

Un reconocimiento hecho en HotLoop se escribe en las variables de comando del bloque. Puede venir de la lista de alarmas, de un botón de notificación o de la herramienta MCP. El bloque lo ejecuta a través del gestor de alarmas. Llama a `SetAcknowledge` sobre la alarma, encontrada por su número interno. Una confirmación o un reconocimiento hecho en el PLC llega como el estado de arriba. Una tabla de alarmas de WebVisu es un lugar donde ocurre. HotLoop lo registra como reconocido por `plc`.

El reconocimiento es del operador, así que no pasa por Safe writes. Necesita el derecho a reconocer alarmas. Necesita también que las variables de comando del bloque estén exportadas en lectura y escritura en la Symbol Configuration. Si no, el runtime rechaza la escritura, y HotLoop registra por qué.

La clase de alarma decide qué estados existen. Una clase que no reconoce nada devuelve una alarma a normal en el momento en que se va su condición. Ese es el valor por defecto de una clase creada a mano. No hay nada que reconocer en el PLC. Una clase con un método de reconocimiento (`ACK_REP_ACK` en las pruebas) da los estados de arriba.

## Las marcas de tiempo en cualquier unidad llegan como la hora correcta

El gestor de alarmas sella con un TIMESTAMP de CODESYS. Su ayuda dice que es el mismo tipo de número que la hora del sistema, y no da ninguna unidad. Un runtime 4.22 sella en pasos de 100 nanosegundos desde 1601, como hace la hora de archivo de Windows. HotLoop lee la unidad por el tamaño del número. Así también se leen segundos, milisegundos, microsegundos y nanosegundos desde 1970.

## Contra qué se ha ejecutado

Un runtime real de CODESYS Control for Linux SL 4.22.0.0 ejecutó dos alarmas digitales. Están en una clase con el método `ACK_REP_ACK`. La biblioteca HotLoop Alarms se instaló como la tiene un cliente. La primera alarma recorrió todo el camino. HotLoop la levantó cuando su variable saltó. Un reconocimiento en HotLoop se leyó en la tabla del PLC como activa y reconocida. Tras el reinicio, HotLoop la mostró esperando su confirmación. Una confirmación en HotLoop vació la tabla del PLC mientras HotLoop mostraba normal. La segunda alarma siguió el orden contrario.
