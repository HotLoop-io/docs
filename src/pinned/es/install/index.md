---
title: "Instale HotLoop y lea su PLC hoy"
description: "Instale cualquier producto HotLoop con Helm en k3s o con Podman Quadlet en un equipo, y deje que cada equipo siga la etiqueta stable y se actualice solo."
sidebar:
  label: "Instalación"
---

Quiere que HotLoop lea sus equipos sin una larga puesta en marcha, y dos vías de instalación reales se lo permiten. Use Helm en k3s o en cualquier Kubernetes, o use Podman con Quadlet en un equipo que no está en un clúster. Las dos siguen funcionando cuando la shell que las lanzó ya no existe. Un `podman run` sencillo sirve para probar, y la página de Flow lo dice, pero no es una instalación.

## Elija la vía de instalación que encaja con su equipo

| Usted tiene | Use | Página |
|---|---|---|
| Un clúster k3s o Kubernetes | Helm | [k3s y Helm](/es/install/helm/) |
| Una placa, un NUC o un PC industrial pequeño, sin clúster | Podman Quadlet | [Podman Quadlet](/es/install/quadlet/) |
| Cualquiera de los dos, y quiere saber cómo se comportan las actualizaciones | | [Actualizaciones seguras](/es/install/auto-update/) |

## Instale hoy cualquiera de los ocho productos

| Producto | Última versión | Helm | Quadlet | Empiece aquí |
|---|---|---|---|---|
| [HotLoop IoT](/es/iot/overview/) | {{hotloop}} | Sí | Sí | [Instalar IoT](/es/iot/install/) |
| [HotLoop Edge](/es/edge/overview/) | {{hotloop}} | Sí | Sí | [Instalar Edge](/es/edge/install/) |
| [HotLoop Gateway](/es/gateway/overview/) | {{hotloop}} | Sí | Sí | [Instalar el Gateway](/es/gateway/install/) |
| [HotLoop Relay](/es/relay/overview/) | {{hotloop}} | Sí | Sí | [Instalar el Relay](/es/relay/install/) |
| [HotLoop Flow](/es/flow/overview/) | {{flow}} | Sí | Sí | [Instalar Flow](/es/flow/install/) |
| [HotLoop Cascade](/es/cascade/overview/) | {{cascade}} | Sí, sin inicio de sesión | Sí, sin inicio de sesión, vea [Cascade con Podman Quadlet](/es/cascade/quadlet/) | [Ejecutar Cascade](/es/cascade/running/) |
| [HotLoop for CODESYS](/es/codesys/overview/) | {{codesys}} | Sí, o la App Store de EmberCORE | No | [Instalar HotLoop for CODESYS](/es/codesys/install/) |
| [HotLoop Transmitter](/es/transmitter/overview/) | 1.3.0 | No, es una biblioteca CODESYS | No, es una biblioteca CODESYS | [Instalar Transmitter](/es/transmitter/install/) |

HotLoop IoT, Edge, Gateway y Relay salen de una misma etiqueta, en bloque, así que comparten número de versión. Flow, Cascade, HotLoop for CODESYS y Transmitter tienen el suyo. Las unidades Quadlet de IoT, Edge y Gateway necesitan Podman 5.0 o superior, y la de Relay se ejecutó en Podman 4.9.3. Debian Bookworm trae Podman 4.3, que no tiene Quadlet, así que un equipo de bajo coste necesita Trixie o posterior.

## Instale desde el App Store de EmberNET en 1 minuto y 7 segundos

En EmberNET, la instalación es el App Store. Ejecuta por usted el mismo chart de Helm en el nodo que elija, así que se ahorra el chart, el archivo de valores y la línea de comandos. Lo cronometramos en un nodo real: 1 minuto y 7 segundos desde que abre el App Store hasta ver lecturas en vivo en el tablero.

<figure>
<video controls preload="none" playsinline width="1920" height="1080" poster="/embernet-install/poster.webp" aria-label="Installing HotLoop Gateway from the EmberNET App Store, start to live data in 1 minute 7 seconds" style="width:100%;height:auto;aspect-ratio:16/9">
<source src="/embernet-install/install-hotloop-on-embernet.mp4" type="video/mp4" />
<source src="/embernet-install/install-hotloop-on-embernet.webm" type="video/webm" />
Su navegador no puede reproducir este vídeo. <a href="/embernet-install/install-hotloop-on-embernet.mp4">Descargarlo</a>.
</video>
<figcaption>One take, real time. The clock runs from the moment the App Store opens until HotLoop is reading data, and the wait for the install is shown at four times speed.</figcaption>
</figure>

1. En EmberCORE, abra el **App Store**.

   ![El App Store de EmberCORE con los filtros de categoría, publicador y orden](/embernet-install/hotloop-install-01-app-store.webp)

2. Elija la categoría **HotLoop** y pulse **Desplegar** en HotLoop Gateway. Cada producto de HotLoop tiene su propia tarjeta en esta categoría.

   ![El App Store filtrado por la categoría HotLoop, con las tarjetas de HotLoop Cascade, Edge, Relay, Flow, Gateway e IoT](/embernet-install/hotloop-install-02-hotloop-apps.webp)

3. Elija el nodo y pulse **Desplegar** otra vez.

   ![El cuadro de diálogo para desplegar HotLoop Gateway con un nodo elegido](/embernet-install/hotloop-install-03-choose-node.webp)

4. EmberCORE confirma la instalación, y HotLoop Gateway aparece en **Aplicaciones en ejecución** con su versión y su dirección de Flux.

   ![El aviso de EmberCORE de que HotLoop Gateway se está instalando en el nodo](/embernet-install/hotloop-install-04-installing.webp)

   ![Aplicaciones en ejecución con HotLoop Gateway en marcha, su versión, su dirección de Flux en línea y los botones Iniciar, Abrir, Shell del pod, Shell del dispositivo y Quitar](/embernet-install/hotloop-install-05-running.webp)

5. Pulse **Iniciar**. EmberCORE le da acceso, y HotLoop se abre con el estado de la propia máquina ya en lectura, así que lo primero que ve son datos en vivo.

   ![HotLoop Gateway abierto en EmberCORE y con la sesión iniciada, con un dispositivo, 4 de 4 etiquetas informando y sin alarmas, con Glass en el menú](/embernet-install/hotloop-install-06-hotloop-signed-in.webp)

6. Fije las etiquetas que le importan y se convierten en indicadores en vivo en el tablero.

   ![El cuadro para fijar etiquetas en el tablero, con las etiquetas de CPU, memoria y disco del nodo](/embernet-install/hotloop-install-07-pin-a-tag.webp)

   ![El tablero de HotLoop con indicadores en vivo de CPU, memoria y disco del nodo, con Glass en el menú](/embernet-install/hotloop-install-08-board-live.webp)

La documentación de EmberNET recorre la misma instalación página por página: [HotLoop Gateway en EmberNET](https://embernet.ai/docs/app-store/hotloop).

## Proteja sus datos antes de que una planta real dependa de ellos

- Lea [la puerta de escritura](/es/gateway/write-gate/). Es igual en todos los productos, y por ella nada mueve una máquina que usted no armó.
- En un equipo de bajo coste, ponga la base de datos en un SSD USB y no en la tarjeta SD. El historial escribe todo el día, todos los días, y las tarjetas SD se desgastan justo por eso.
- Haga copia de la clave de contraseñas de dispositivos. Vive fuera de la base de datos y fuera de una copia de seguridad, así que forma parte de sus datos. [Copias de seguridad](/es/iot/backup/) explica cómo.
- Haga una copia de seguridad antes de subir un sitio a otro producto o de actualizar entre versiones, y llévela fuera del equipo.
