---
title: "Prueba: cuatro lectores coinciden"
description: "Cómo se compiló la biblioteca, se ejecutó y se leyó de vuelta con cuatro lectores independientes, y el único punto donde dos de ellos difieren."
---

Esta página cubre la ejecución de la 1.0.0. La ejecución de la 1.1.0, con marcas de tiempo y el `.package`, está en las [notas de la versión 1.1.0](/es/releases/transmitter-1-1-0/). Desde entonces la biblioteca se ha ejecutado en hardware real (2026-11-17).

## Compila limpio: 0 errores, 0 advertencias

* Biblioteca: compila con 0 errores y 0 advertencias en el ScriptEngine de CODESYS 3.5.22.30 (SP22 Patch 3).
* La aplicación de ejemplo compila contra la biblioteca instalada con 0 errores y 0 advertencias, lista para descargar. Tiene como destino el dispositivo CODESYS Control for Linux SL (4102, 0000 0005, 4.20.0.0).

## Se carga y se ejecuta en CODESYS Control for Linux SL 4.22.0.0

CODESYS Control for Linux SL 4.22.0.0 carga la aplicación como proyecto de arranque. Informa `Application started` y `CODESYS Control ready`. Funciona en modo demo, porque no hay licencia de runtime.

## Cuatro lectores independientes leen cada valor directamente del cable

La aplicación de ejemplo tiene dos publicadores. El grupo de escritores 1 y el escritor de conjunto de datos 1 usan la codificación Variant (1142 bytes). El grupo de escritores 2 y el escritor de conjunto de datos 2 usan la codificación RawData (1144 bytes). Diecisiete campos cada uno: uno de cada tipo que admite la biblioteca, un arreglo REAL de 250 elementos, un arreglo INT de 4 elementos y dos contadores.

Lo leyeron cuatro lectores independientes.

| Lector | Qué es | Variant | RawData |
|---|---|---|---|
| Un decodificador escrito a partir de la especificación | escrito solo a partir de OPC 10000-14 y 10000-6, que además lee las mismas variables del servidor OPC UA del runtime y las compara | todos los campos iguales a los del PLC, sin huecos en las secuencias de NetworkMessage y DataSetMessage durante la captura | lo mismo |
| Una pila OPC UA PubSub independiente | un suscriptor con metadatos de DataSet de los 17 campos | los 15 valores comprobados son iguales, incluidos la cadena, ambos arrays y el TIME | los 11 escalares numéricos son iguales. Esa pila no lee cadenas RawData de ninguna longitud ni arrays RawData |
| El suscriptor UADP de HotLoop core | el driver de HotLoop core 4.19.4 y de todas las versiones posteriores, ejecutado contra un runtime activo y con el diseño RawData indicado en sus tipos de DataSet | 21 valores comprobados iguales, incluidos la cadena, el TIME y los elementos 0, 1, 124 y 249 del array REAL de 250 y los cuatro del array INT, y ambos contadores avanzando entre dos lecturas separadas 3 segundos | los mismos 21 valores y los mismos dos contadores. 62 key frames recibidos, ninguno rechazado |
| Un segundo decodificador | el decodificador UADP de nuestro propio código receptor, ejecutado sobre 222 datagramas capturados con el diseño de los 17 campos | los 111 mensajes decodificados, todos los valores comprobados correctos | los 111 mensajes decodificados, todos los valores comprobados correctos, los arrays con su longitud Int32 y su relleno |

## Los arreglos y cadenas RawData siguen el texto de la especificación

Esta biblioteca escribe un recuento de elementos Int32 antes de cada arreglo RawData. Escribe una cadena como una longitud Int32, sus bytes y después relleno con ceros hasta MaxStringLength. Es lo mismo que hace la pila de referencia de la OPC Foundation. Sigue el texto de la especificación: OPC 10000-14 7.2.4.5.11 («se trata como un tipo de dato Structure», con relleno «hasta el tamaño máximo indicado por ArrayDimensions o MaxStringLength») con OPC 10000-6 5.2.5 («los arreglos de una dimensión se codifican como una secuencia de elementos precedida por el número de elementos codificado como un valor Int32»).

El suscriptor del núcleo de HotLoop y el segundo decodificador leen los arreglos RawData de esta forma, con la longitud y el relleno. Ambos decodifican el RawData de esta biblioteca.

Una diferencia con la pila de referencia: esta lanza una excepción cuando una cadena es más larga que MaxStringLength. Esta biblioteca corta la cadena en un límite de carácter, porque una tarea de PLC no tiene adónde lanzar la excepción.

## Qué comprobar en su propio controlador

* La ejecución fue en CODESYS Control for Linux SL 4.22.0.0 sobre x86-64. La biblioteca es Structured Text, y el manejo del orden de bytes para un destino big endian está escrito. Compruébelo en su propio controlador.
* Multicast: el bloque fija el TTL, el loopback y la interfaz de envío para un grupo multicast. Compruebe el grupo en su propia red.
* El bloque cuenta los fallos de envío y espera más antes de reintentar cuando la red se cae o falta una dirección. El programa sigue ejecutando su ciclo.
* En modo demo el runtime se detiene al final de su ventana de dos horas, tal como dice CODESYS.
