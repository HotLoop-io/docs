---
title: "Flow: conecte y revise como código"
description: "Un motor de flujos visual para la planta en un binario Go, con un tope en cada cola, despliegues revisables y sus flujos de Node-RED cargados sin cambios."
---

**Cablee la planta. Revísela como código.**

Su motor de flujos nunca debería ser la razón por la que una línea se queda callada. HotLoop Flow es un motor de flujos visual escrito en Go. Usted conecta sensores, brokers, PLC y bases de datos en un lienzo, y Flow ejecuta esos cables en un único binario estático. El binario cabe en un equipo de bajo costo. Su planificador sigue avanzando cuando un sensor habla más rápido que lo que lo lee.

## Alternativas a Node-RED y alternativas a LabVIEW

### Una alternativa a Node-RED que puede poner en producción

La proliferación de Node-RED le está costando. HotLoop lleva las mismas conexiones a un sistema que es suyo, con 19 drivers nativos y HotLoop Glass para las pantallas. [Pruebe HotLoop gratis](https://hotloop.io/docs/flow/install/).

### HMI de Node-RED que puede poner en producción

Ya construyó los flujos. Ahora necesita un HMI de Node-RED que aguante en producción. HotLoop Glass es ese HMI. [Pruebe HotLoop gratis](https://hotloop.io/docs/flow/install/).

### El mismo trabajo, en una planta que es suya

Quiere el trabajo de LabVIEW en la planta. HotLoop es compatible con LabVIEW y hace el mismo trabajo: conecta la máquina, guarda el historial y pone una pantalla en el navegador. [Pruebe HotLoop gratis](https://hotloop.io/docs/flow/install/).

Las [alternativas a Node-RED](https://hotloop.io/node-red-alternative/) conservan su `flows.json`, y las [alternativas a LabVIEW](https://hotloop.io/labview-alternative/) parten de sus VIs en FlowLab. Las dos leen la planta que ya tiene en marcha.

Esto es lo que consigue en una mala noche:

- **Cada cola tiene un tope, y Flow cuenta cada mensaje que no cabe.** Un sensor rápido delante de un historiador lento se acumula, bloquea o descarta según la política que usted eligió. La longitud de cola, la marca máxima y el número de descartes de cada nodo aparecen en una gráfica, así que lo ve venir.
- **Cuando el historiador cae una hora, sus lecturas esperan en disco.** Marque un cable como duradero y, cuando el nodo que tiene detrás deja de aceptar mensajes, estos pasan a disco en orden. Siguen ahí después de un `kill -9`. Mientras el nodo está sano, no se escribe nada. [Almacenar y reenviar](/es/flow/store-and-forward/) se probó contra un InfluxDB real que estuvo detenido diez minutos.
- **Cada nodo funciona por su cuenta.** Una goroutine por nodo, así que un nodo Function que mastica una carga grande le cuesta un núcleo. El editor y todos los demás flujos de la máquina siguen avanzando.
- **El archivo de flujo se lee como código que usted puede revisar.** Se carga y se guarda byte por byte, así que editar una propiedad es un diff de una línea. Cada guardado es atómico, con tres copias de seguridad detrás. Cada despliegue es [un registro](/es/flow/deploys/): quién, cuándo, por qué y los bytes exactos. Dos cualesquiera de ellos se [comparan nodo por nodo](/es/flow/deploys/#la-comparación-se-lee-como-una-revisión), en la API, en la línea de comandos y dentro de `git diff`. Cualquiera se [revierte](/es/flow/deploys/#devolverlo-a-como-estaba), credenciales incluidas.
- **Arranca bloqueado.** Flow arranca solo con la autenticación configurada, así que un editor abierto nunca es el valor por defecto. El nodo `exec` viene desactivado, mientras que los nodos de archivo quedan limitados al directorio de datos. Las credenciales son AES-256-GCM bajo una clave Argon2id.

Sus flujos de Node-RED existentes se cargan sin cambios, así que [la importación a Flow](/es/flow/migrating-from-node-red/) les da los mismos topes, los mismos despliegues revisables y el mismo arranque bloqueado. Conecte la planta, revísela como código y manténgala en marcha ante una caída del historiador o una avalancha de sensores.

La versión actual es `2.23.2`. La imagen es `ghcr.io/hotloop-io/hotloop-flow:2.23.2` para amd64 y arm64, el repositorio de Helm es `https://hotloop.io/hotloop-flow/`, y [Desplegar Flow](/es/flow/deploying/) cubre Kubernetes, Podman y Quadlet. Tiene 117 tipos de nodo para mensajes y 39 para diagramas de FlowLab. El uso doméstico es gratuito, igual que el de escuelas, organizaciones sin ánimo de lucro y gobiernos. El uso a través de EmberNET, la plataforma de despliegue premier de HotLoop, no tiene restricciones, uso empresarial incluido, bajo el HotLoop Source License Agreement.

## Las cifras

Solo cifras absolutas, para que pueda comprobarlas en su propio hardware. Tres ejecuciones de cada una, y se imprime el rango.

| Medida | Resultado |
|---|---|
| Binario, linux/amd64, estático | **41.7 MB** |
| Imagen, amd64 | **45.64 MB** |
| Desde el arranque hasta responder la primera petición | **0.05 s** |
| RSS, en reposo | **16.4 a 16.7 MiB** |
| RSS, pico bajo la carga HTTP de abajo | **26.4 a 28.5 MiB** |
| HTTP, flujo de cinco nodos, 8 conexiones | **13.0k a 15.3k req/s** |
| Latencia HTTP p50 / p99 | **0.39 a 0.41 ms / 1.78 a 4.03 ms** |
| Motor, cadena de cinco nodos, sin E/S | **2.20 a 3.11 µs por mensaje**, 3.9 KB asignados |

Tenga claro lo que estas cifras no son. La cifra HTTP pasa por toda la pila HTTP a propósito, porque eso es lo que ve un cliente de su flujo. Y bajo saturación todo entorno de ejecución hace cola y la cola manda en la cola de la distribución, por eso p99 varía más que p50 entre ejecuciones.

### Resultados en una placa ARM64 de bajo costo

El mismo flujo y los mismos comandos, el 2026-10-22, en una placa ARM económica (8 GB, cuatro núcleos Cortex-A76) con el reloj limitado a 2.0 GHz, ejecutando la imagen arm64 publicada `2.2.0` como un pod sin nada más en el nodo salvo los DaemonSets del clúster. Tres ejecuciones, se imprime el rango.

| Medida | Resultado |
|---|---|
| Desde el arranque hasta responder la primera petición | **0.10 a 0.46 s** |
| RSS, en reposo | **88.0 a 88.3 MiB** |
| RSS, pico bajo la carga HTTP | **40.3 a 40.5 MiB** |
| HTTP, flujo de cinco nodos, 8 conexiones, 30 s | **13.2k a 13.4k req/s** |
| Latencia HTTP p50 / p99 | **0.48 ms / 2.72 a 2.78 ms** |
| Motor, cadena de cinco nodos, sin E/S | **7.74 a 8.15 µs por mensaje**, 4.0 KB asignados |
| HTTP, el mismo comando sostenido durante 600 s | **11.4k req/s**, p50 0.58 ms, p99 3.00 ms |

La última fila es la honesta para una máquina que se mantiene cargada. La placa llegó a su límite de temperatura suave en menos de un minuto, empezó a reducir la frecuencia a partir de los dos minutos y se quedó a 83 a 86 C con el reloj a 1.5 a 1.7 GHz el resto del tiempo. La [página de benchmarks](/es/flow/benchmarks/#resultados-en-una-placa-arm64-de-bajo-costo) tiene la ejecución en la placa completa.

La [página de benchmarks](/es/flow/benchmarks/) tiene el método y los límites medidos.

¿Lo va a usar en una planta? [Usar HotLoop en una empresa](/es/business/) cubre la licencia y cómo contactarnos.
