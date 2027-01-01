---
title: "HotLoop Transmitter: resumen"
description: "Publique valores del PLC en la red como OPC UA PubSub (UADP) con una sola biblioteca CODESYS en Structured Text. Sin otra biblioteca ni configurador."
---

HotLoop Transmitter pone los valores del PLC en la red como OPC UA PubSub, según la Parte 14. Es una biblioteca que se suelta en el proyecto CODESYS. Es un transmisor en el sentido del lazo de instrumentación: pone el valor de proceso en el cable para que cualquiera lo lea.

Está escrita en Structured Text sobre UDP de `SysSocket`. No necesita otra biblioteca, ni licencia adicional, ni configurador. Usted añade la biblioteca y llama a un bloque de función una vez por ciclo. Un NetworkMessage UADP sale entonces en cada intervalo de publicación, hacia una dirección unicast o un grupo multicast.

Unas pocas líneas de Structured Text bastan para que un PLC CODESYS alimente a cualquier suscriptor de OPC UA PubSub, HotLoop incluido. Cada mensaje lleva una marca de tiempo del reloj del PLC, y `bTimestamp` la desactiva.

## Se ejecuta dentro del propio ciclo de su PLC, en Structured Text

La biblioteca se ejecuta dentro del propio ciclo del PLC, en el runtime IEC 61131-3, y el proyecto la referencia. Un runtime CODESYS ejecuta Structured Text, y por eso la biblioteca está escrita en él. Las pruebas y herramientas que la rodean (la herramienta de captura y el verificador) están en Go.

## Publique sus primeros valores en dos pasos

1. Instale `HotLoopTransmitter-1.3.0.library` desde Tools, Library Repository, Install, o instale `HotLoopTransmitter-1.3.0.package` con CODESYS Installer. Después añádala al Library Manager del proyecto. La [página de instalación](/es/transmitter/install/) tiene las descargas y los detalles.
2. Declare un publicador, añada una vez al arrancar las variables que quiere publicar, y llámelo en cada ciclo:

```iecst
PROGRAM PLC_PRG
VAR
    pub : HLTX.FB_HLTX_Publisher;
    bInit : BOOL;
END_VAR

IF NOT bInit THEN
    bInit := TRUE;
    pub.sDestination := '239.0.0.22';        // a unicast host or a multicast group
    pub.uiPort := 4840;
    pub.uiPublisherId := 1;
    pub.uiWriterGroupId := 1;
    pub.uiDataSetWriterId := 1;
    pub.tPublishingInterval := T#100MS;
    pub.AddReal(ADR(GVL.rTemperature));
    pub.AddBool(ADR(GVL.bRunning));
    pub.AddArray(ADR(GVL.aValues), HLTX.E_HLTX_Type.REAL_T, 250);
END_IF
pub.bEnable := TRUE;
pub();
```

La [página de la API](/es/transmitter/api/) enumera cada entrada, salida y método. La [página del formato de trama](/es/transmitter/wire-format/) muestra el paquete byte a byte, con las secciones de la especificación que definen cada byte.

## Su ciclo conserva su tiempo

* Nunca bloquea. El socket no es bloqueante y el mensaje se construye en un búfer fijo.
* Una llamada cuesta la construcción de un mensaje, y solo en los ciclos que envían. En una tarea de 20 ms con dos publicadores y marcas de tiempo activadas, añade unos 9,6 us por ciclo de media. Los ciclos que envían añaden de 10 a 100 us, y el ciclo más largo de la prueba fue de 81 us. Un host muy cargado ha estirado un único envío hasta milisegundos. La [página de tiempos](/es/transmitter/timing/) tiene las cifras medidas y sus límites.
* Un error de socket, una dirección incorrecta o una lista de campos demasiado grande nunca provocan un fallo de la aplicación. El bloque informa de un `eState` y un `eError`, cuenta el fallo y el programa sigue ejecutando su ciclo.
* Cada mensaje cabe en un paquete, como máximo 1472 bytes, así que nada se fragmenta. Una lista de campos que no cabe deja el bloque en `ConfigError` y no envía nada.

## Prueba: funcionó en CODESYS Control para Linux y en hardware real

Funcionó en CODESYS Control for Linux SL 4.22.0.0 y en hardware real (2026-11-17). La [página de tiempos](/es/transmitter/timing/) y la [página de pruebas](/es/transmitter/proof/) muestran qué se ejecutó y qué se leyó de vuelta.

¿Lo va a usar en una planta? [Usar HotLoop en una empresa](/es/business/) explica las licencias y cómo contactarnos.

## Licencia

El HotLoop Source License Agreement 1.0, igual que todos los productos de HotLoop. Bajo el HotLoop Source License Agreement 1.0, es de uso gratuito y de código disponible. Cada versión pasa a AGPL-3.0 o posterior cuatro años después de su publicación. Su sección 5 le permite integrar la biblioteca en sus propios proyectos de PLC y entregar o vender el resultado compilado, nunca la biblioteca en sí. La [página de licencia](https://hotloop.io/license/) tiene el texto.
