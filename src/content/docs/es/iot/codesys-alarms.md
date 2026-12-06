---
title: "Alarmas de un PLC CODESYS"
description: "Vea las alarmas propias de un PLC CODESYS en la lista de alarmas de HotLoop. Reconozca una en HotLoop y el gestor de alarmas del PLC la recibe."
---

Un proyecto CODESYS puede tener una configuración de alarmas: grupos y clases de alarma, y alarmas que vigilan una variable. El gestor de alarmas del PLC guarda las alarmas activas. Guarda las que esperan ser reconocidas. Guarda las que se reconocieron mientras la condición sigue. HotLoop las muestra en su lista de alarmas. Un reconocimiento hecho en HotLoop vuelve al gestor de alarmas del PLC. No hay nada que activar. Un dispositivo CODESYS lee las alarmas de su PLC desde el momento en que se conecta. Un PLC que no tiene ninguna que dar se deja en paz.

## Qué necesita el PLC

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

Añada la lista de variables globales a la configuración de símbolos, como cualquier variable que HotLoop lea. El bloque es un cliente del gestor de alarmas. Lee las interfaces propias del gestor, así que no interviene código generado. No hace falta una biblioteca de conector de alarmas OPC UA. Copia las alarmas activas del gestor en una tabla de variables simples (`aAlarms`, 64 filas). El servidor OPC UA del runtime exporta esa tabla como cualquier otra.

HotLoop encuentra el bloque por lo que contiene: una variable `aAlarms` y una variable `udiAckRequest` en el mismo objeto. Busca bajo las listas de variables globales y los programas de la aplicación. Una opción del dispositivo lo nombra cuando un proyecto es tan grande que la búsqueda no debería ejecutarse:

```json
{ "alarmSymbol": "GVL_HLAL.Alarms" }
```

## Qué hace HotLoop con ellas

Una vez por segundo, la sincronización de alarmas pide a cada dispositivo CODESYS su tabla. El controlador lee la tabla solo cuando el PLC dice que cambió (`udiChanges`). Así un PLC tranquilo cuesta dos variables. Para cada alarma, HotLoop crea una alarma propia la primera vez que la ve. Tiene la condición `plc`, se lista con las demás y se puede aplazar y notificar como cualquiera. Se nombra con el mensaje del gestor de alarmas. Cuando el proyecto no da ninguno, se nombra con el grupo y el número de alarma.

| El gestor de alarmas del PLC dice | HotLoop muestra |
|---|---|
| Activa (2) | activa, sin reconocer |
| Activa y reconocida (4) | activa, reconocida |
| A la espera de confirmación (3), o inactiva y sin reconocer (5) | vuelta a la normalidad, a la espera de ser reconocida, se haya reconocido o no mientras estaba activa |
| no está en la tabla | normal |

Un reconocimiento hecho en HotLoop se escribe en las variables de comando del bloque. Eso incluye la lista de alarmas, un botón de notificación y la herramienta MCP. El bloque lo lleva a cabo a través del gestor de alarmas: `SetAcknowledge` sobre la alarma, localizada por su número interno. Un reconocimiento o una confirmación hechos en el PLC (una tabla de alarmas de WebVisu) llegan en sentido contrario. Llegan como el estado de arriba, y HotLoop lo registra como reconocido por `plc`.

El reconocimiento es cosa del operador, por lo que no pasa por Safe writes. Necesita el derecho a reconocer alarmas. También necesita que las variables de comando del bloque estén exportadas de lectura y escritura en la configuración de símbolos. El runtime rechaza la escritura en caso contrario, y HotLoop registra el motivo.

La clase de alarma decide qué estados existen. Una clase que no reconoce nada devuelve una alarma a normal en el momento en que su condición desaparece. Ese es el valor por defecto de una clase creada a mano. No hay nada que reconocer en el PLC. Una clase con un método de reconocimiento (`ACK_REP_ACK` en las pruebas) da los estados de arriba.

## Horas

El gestor de alarmas marca la hora con un TIMESTAMP de CODESYS. Su ayuda dice que es el mismo tipo de número que la hora del sistema, y no indica unidad. Un runtime 4.22 marca pasos de 100 nanosegundos desde 1601, como una hora de archivo de Windows. HotLoop lee la unidad por el tamaño del número. Así también se leen segundos, milisegundos, microsegundos y nanosegundos desde 1970.

## Contra qué se ha ejecutado

Un runtime real CODESYS Control for Linux SL 4.22.0.0 con una configuración de alarmas de dos alarmas digitales. Tiene una clase de alarma con el método `ACK_REP_ACK`. La biblioteca HotLoop Alarms está instalada como la tiene un cliente. La primera alarma recorrió todo el camino. HotLoop la levantó cuando su variable se disparó. Un reconocimiento en HotLoop se leyó de vuelta como activa y reconocida en la tabla del PLC. Tras el reinicio, HotLoop la mostró a la espera de su confirmación. Una confirmación en HotLoop vació la tabla del PLC, y HotLoop mostró normal. La segunda alarma hizo el recorrido en el otro orden.
