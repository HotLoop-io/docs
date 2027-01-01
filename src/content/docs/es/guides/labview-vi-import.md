---
title: "Alternativas a LabVIEW: importe sus VI"
description: "Alternativas a LabVIEW que leen sus VI: importe el VI, ejecute el banco sobre el diagrama y abra el panel en un teléfono. HotLoop FlowLab es gratis."
sidebar:
  label: "Importar VI de LabVIEW"
---

Usted tiene programas de LabVIEW, y FlowLab ejecuta el mismo tipo de banco de pruebas. Importe un VI y FlowLab lo abre y enumera lo que contiene y lo que todavía necesita su mano. Usted parte del cableado propio del VI, nunca de una página en blanco.

## Haga el trabajo de LabVIEW en una planta que es suya

Usted quiere el trabajo de LabVIEW en la planta. HotLoop es compatible con LabVIEW y hace el mismo trabajo. Conecta la máquina, guarda el historial y pone una pantalla en el navegador. [Configure una demo gratis](https://hotloop.io/free-demo/).

## Alternativas a LabVIEW que piensan en flujo de datos

En un diagrama de FlowLab cada nodo se ejecuta una vez, cuando todas sus entradas conectadas tienen un valor. Dos nodos sin cable entre ellos se ejecutan al mismo tiempo. Así piensa un banco: leer un dispositivo, analizarlo, comprobar que es estable, mostrarlo, anotarlo.

Los bucles while y for llevan un valor de una pasada a la siguiente. Un error viaja por un cable propio. Una barra de ejecución le da highlight execution, sondas, puntos de interrupción y paso a paso. FlowLab tiene 37 tipos de nodo propios.

[Abra FlowLab en la documentación.](/es/flow/flowlab/)

## Traiga sus VI de LabVIEW y conserve su cableado

Importe un .vi y FlowLab lo abre como una pestaña de diagrama con los cables propios del VI. Obtiene las constantes con sus valores y cada terminal del panel frontal como control o indicador. Las llamadas a otros VI llegan por nombre, y los bucles y las estructuras case llegan con sus cuerpos.

Los 425 VI del editor de iconos de NI, con licencia MIT, pasaron por el lector. El recuento de cables coincidió con el del lector de referencia independiente en cada uno. Una primitiva llega como un nodo con nombre, conectado donde estaba. Cámbiela por el nodo de FlowLab que hace el mismo trabajo y el diagrama se ejecuta. El diálogo de importación enumera lo que llegó antes de añadir nada.

[Importe un VI de LabVIEW, paso a paso.](/es/guides/labview-vi-import/)

## Importe un VI desde el editor de Flow o la API de administración

En el editor de Flow, elija **Importar** y seleccione el archivo `.vi`. El diálogo enumera cada carencia, y no se añade nada hasta que pulsa **Importar**. Leer un VI no guarda ni despliega nada.

Por la API de administración, llame a `POST /flows/import-vi` con el nombre del archivo y el VI en base64. Un agente llama a la herramienta `import_vi`.

## Vea exactamente qué llega

- La descripción del VI y la versión de LabVIEW que lo guardó.
- Los nombres del panel frontal, en el orden en que los guarda el archivo.
- El diagrama de bloques, como una pestaña de diagrama de FlowLab con los cables propios del VI.
- Las constantes con sus valores leídos por tipo, y cada terminal del panel frontal como control o indicador.
- Las llamadas a otros VI por nombre, los bucles y las estructuras case, y el diagrama de cada estructura como una pestaña propia.
- Las etiquetas libres y los comentarios del diagrama.

El resultado llega como flujos. Un comentario en el primero lo dice todo, así que un VI importado nunca pasa por un diagrama que usted dibujó.

## Lo que termina a mano

LabVIEW numera sus primitivas, y la tabla de lo que hace cada número se queda dentro de LabVIEW. Una primitiva llega como un nodo LabVIEW con nombre, conectado donde estaba. Sustitúyala por el nodo de FlowLab que hace el mismo trabajo y el diagrama se ejecuta. La lista de errores nombra cada una.

FlowLab nunca adivina en su lugar. Una suposición da números que parecen correctos y no lo son, la peor respuesta en un banco de pruebas.

Cada vez, el diálogo enumera lo que el lector deja sin tocar:

- los ajustes dentro de los nodos,
- los valores por defecto, los rangos y los formatos de los controles del panel frontal,
- la disposición del panel frontal,
- el contenido de los VI a los que llama.

Cada VI llamado es su propio archivo, así que impórtelo también.

## Prueba: el lector se ejecutó sobre más de 425 VI reales

El lector se ejecutó sobre los 425 VI del editor de iconos de NI con licencia MIT, guardados por LabVIEW. En cada uno, su recuento de cables es igual al número de señales que encuentra el lector independiente pylabview en el mismo archivo. Ningún cable carece de origen o de propietario, y ningún VI se rechaza. [FlowLab](/es/flow/flowlab/) tiene el resto del modelo de diagrama. El [inicio rápido de Flow](/es/flow/quick-start/) le da un runtime donde importar.

## Respuestas a las preguntas que los ingenieros de pruebas hacen primero

### ¿Cuáles son las mejores alternativas a LabVIEW para un banco de pruebas?

HotLoop FlowLab conserva sus VI y dibuja el flujo de datos en un navegador. Importa un .vi, se ejecuta en Linux y escribe un registro TDMS que usted abre con las propias herramientas de NI.

### ¿Puede FlowLab abrir un VI de LabVIEW?

Sí. Elija el .vi en el diálogo Importar del editor de Flow. FlowLab lee los nombres del panel frontal y el diagrama de bloques. Eso abarca constantes, terminales, llamadas a otros VI, bucles, estructuras case y los cables entre ellos. Enumera lo que llegó antes de añadir nada.

### ¿Hay una alternativa gratuita a LabVIEW para Linux?

Sí. FlowLab se ejecuta en Linux y se abre en un navegador. El uso doméstico de HotLoop es gratuito, y también el de escuelas, organizaciones sin ánimo de lucro y organismos públicos. El uso empresarial pasa por EmberNET, donde también es gratuito.
