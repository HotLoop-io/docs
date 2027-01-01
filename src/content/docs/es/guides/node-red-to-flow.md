---
title: "Alternativas a Node-RED para sus flows"
description: "Alternativas a Node-RED que ejecutan su flows.json: HotLoop Flow añade un tope en cada cola, registros de despliegue, trazado y pantallas Glass listas."
sidebar:
  label: "De Node-RED a Flow"
---

Lo construyó en Node-RED y funciona. Ejecute el mismo flows.json en HotLoop Flow. Usted ve en su escritorio lo que necesita su mano, antes de que una línea se lo descubra.

## Una alternativa a Node-RED que puede poner en producción

El desorden de Node-RED le está costando. HotLoop lleva las mismas conexiones a un sistema que es suyo, con 20 controladores nativos y pantallas HotLoop Glass. [Configure una demo gratis](https://hotloop.io/free-demo/).

## Un HMI de Node-RED que puede poner en producción

Usted construyó los flujos y ahora necesita un HMI de Node-RED que aguante en producción. HotLoop Glass es ese HMI. [Configure una demo gratis](https://hotloop.io/free-demo/).

## Alternativas a Node-RED que conservan sus flujos

Flow lee el flows.json v1 de Node-RED, el arreglo JSON plano que hay detrás de cada exportación de Node-RED y de cada entrada de la biblioteca de flujos. Apúntelo a su archivo y se ejecuta. Un tipo de nodo desconocido para esta versión sobrevive a una carga y un guardado con todas sus propiedades intactas. Puede ejecutar un flujo aquí y devolvérselo después a Node-RED.

Pasamos los 62 flujos de ejemplo grabados del propio Node-RED por ambos runtimes. Flow da lo que da Node-RED en los 62. Flow enumera cada nodo que omitirá antes de desplegar, así que toda sorpresa ocurre en su escritorio.

[Lea la guía de migración.](/es/flow/migrating-from-node-red/)

## Un HMI de Node-RED que llega listo

Un HMI de Node-RED significa construir la pantalla usted mismo. Las tarjetas Glass llegan listas: indicadores, tendencias, botones de escritura y listas de alarmas. Un mismo diseño se pliega desde un PC de panel hasta un teléfono. Cada escritura que hace un botón pasa por Safe writes, así que la pantalla nunca ordena nada a una máquina por su cuenta.

[Vea cómo funciona Glass.](https://hotloop.io/features/#glass)

## 1. Tome el archivo de flujos

Flow lee el `flows.json` v1 de Node-RED, el arreglo JSON plano que hay detrás de cada exportación de Node-RED y de cada entrada de la biblioteca de flujos. Lo carga y lo guarda byte por byte, así que el archivo en git no cambia cuando se reinicia un pod. Un cambio de una propiedad es un diff de una línea.

## 2. Ejecute el informe de importación

```bash
hotloop-flow import flows.json
```

El informe enumera cada tipo de nodo del archivo, incluidos los que están dentro de subflujos. Los separa en compatibles, parcialmente compatibles con la carencia explicada y no compatibles. Un nodo que apunta a un nodo de configuración ausente o de tipo equivocado se nombra con el id que buscaba.

## 3. Lea las carencias frente a la matriz de compatibilidad

Cada nodo dice cómo se compara con Node-RED: completo, parcial, divergente o solo de Flow. Una prueba hace fallar la compilación si un nodo declara compatibilidad parcial sin indicar qué falta. La matriz completa es [Compatibilidad con Node-RED](/es/flow/compatibility/).

Las divergencias son deliberadas. Cada destinatario de una difusión recibe su propia copia. El nodo `exec` se ejecuta desde una lista de permitidos sin shell, y los nodos de archivo están acotados. Toda cola tiene un tope, como explica [Contrapresión, a la vista](/es/flow/back-pressure/).

## 4. Conserve los nodos de la comunidad en los que se apoya una planta

Flow ejecuta de forma nativa en Go los tipos de Node-RED para Modbus, dashboard (dibujado como HotLoop Glass), PostgreSQL y correo electrónico. Cada uno conserva su propio nombre de tipo, y un flujo que los usa se carga y se ejecuta sin cambios.

Otros nodos de la comunidad necesitan Node.js porque son paquetes npm. Cada uno falla por sí solo con su tipo nombrado, y el resto del flujo arranca. Para lo que escriba usted mismo, los [plugins WebAssembly firmados](/es/flow/plugins/) ocupan el lugar de un paquete npm.

## 5. Traiga sus credenciales y fije la cuenta de administrador

El `flows_cred.json` de Node-RED se importa en solo lectura. Todo lo leído así se vuelve a cifrar con cifrado autenticado la próxima vez que guarde. Fije la cuenta de administrador y el secreto de credenciales que Flow necesita antes del primer arranque, como muestra el [inicio rápido](/es/flow/quick-start/).

## 6. Compruebe las programaciones, JSONata y Link Call, y luego despliegue

- **Programaciones.** Un Inject con crontab se dispara en el mismo minuto que lo haría el de Node-RED. Se comprobó con 22 620 disparos en seis zonas horarias, a ambos lados de cambios de hora reales.
- **JSONata.** El motor propio de Flow supera 1 673 de los 1 686 casos de prueba publicados. Los 13 fallos están fijados en una prueba con el motivo de cada uno. `$moment` le dice qué usar en su lugar en vez de fallar en silencio.
- **Link Call.** Funciona, con el modo de retorno de Link Out.

Después, despliegue. El despliegue muestra el cambio en el lienzo y con palabras. Pide una nota y guarda un registro que puede comparar y revertir. [Traiga sus flujos de Node-RED](/es/flow/migrating-from-node-red/) tiene la versión larga de cada paso. [Instale HotLoop Flow](/es/flow/install/) pone en marcha un runtime.

## Respuestas a las preguntas que los compradores hacen primero

### ¿Cuál es la mejor alternativa a Node-RED para la automatización industrial?

HotLoop Flow conserva sus flujos. Ejecuta el mismo flows.json. Añade un tope en cada cola, un registro de cada despliegue, trazado, repetición y un nodo Function sellado.

### ¿Puedo importar mis flujos de Node-RED a HotLoop Flow?

Sí. Flow lee el flows.json plano en el que se escribe cada exportación de Node-RED y lo ejecuta. Un archivo se carga y se guarda byte por byte, así que un cambio de una propiedad sigue siendo un diff de una línea en git.

### ¿Existe un HMI de Node-RED que funcione nada más sacarlo de la caja?

Sí. HotLoop Glass le da indicadores, tendencias, botones de escritura y listas de alarmas como tarjetas listas, así que se ahorra construir la pantalla. Cada escritura pasa por Safe writes.
