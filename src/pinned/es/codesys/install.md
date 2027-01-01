---
title: "HotLoop for CODESYS junto a un runtime"
description: "Instale HotLoop for CODESYS desde el App Store de EmberCORE o con Helm, y vea qué necesita el nodo, qué hace solo y cómo comprobarlo."
sidebar:
  label: "Instalar"
---

Puede tener pantallas junto a su runtime CODESYS en una sola instalación. HotLoop for CODESYS es un chart de Helm, `hotloop-codesys`, que instala HotLoop Edge y un aprovisionador en el mismo nodo que el runtime. El chart está publicado en `{{codesysChartRepo}}`, con {{codesys}} como el más reciente, y la imagen del aprovisionador se descarga sin inicio de sesión. En EmberNET es una app del App Store, y en cualquier otro sitio es Helm en k3s.

## Compruebe cuatro cosas en el nodo antes de instalar

- **Un runtime CODESYS en el mismo nodo que publique su servidor OPC UA en el puerto 4840.** El aprovisionador obtiene la dirección del propio nodo desde Kubernetes y lee `<node address>:4840`. El chart del propio runtime publica ese puerto en el host.
- **Una Symbol Configuration en el programa del PLC** con *Support OPC UA features* activado, que liste las variables que quiere ver, o `{attribute 'symbol' := 'read'}` en ellas dentro de la declaración. Un PLC sin Symbol Configuration responde a la puesta en marcha con un mensaje que le dice que añada una. Es el único cambio en el proyecto del PLC.
- **HotLoop {{codesysNeeds}}**, que el chart envuelve. El conector de CODESYS llegó con HotLoop 4.19.4. El chart depende del chart `hotloop-edge` en la línea `~{{codesysNeeds}}`.
- **Un perfil.** Un Secret con una clave. [La página del perfil](/es/codesys/profile/) tiene su forma.

## Desde el App Store de EmberCORE

El chart está marcado para el personal, así que el Store lo lista para el personal de EmberNET, que lo instala en el tenant del cliente. Pídaselo a quien cuide de su tenant y lo hace por usted. El Store escribe el perfil en el namespace del tenant como `<release>-profile`. También pasa al chart el nodo que eligió y las etiquetas del tenant, y pasa la clave pública del panel para el inicio de sesión. Después no queda nada por hacer.

## Instale con Helm en k3s

```bash
kubectl -n <namespace> create secret generic <release>-profile --from-file=profile.json
helm repo add hotloop-codesys {{codesysChartRepo}}
helm repo update
helm install <release> hotloop-codesys/hotloop-codesys --version {{codesys}} -n <namespace>
```

Llame al Secret `<release>-profile`, o cambie lo que busca el chart con `profile.existingSecret` (el Secret) y `profile.key` (la clave, `profile.json` de forma predeterminada). Para fijar la instalación al nodo del runtime, defina `nodeSelector`. Para HotLoop solo, sin perfil, para configurarlo a mano, instale con `--set provisioner.enabled=false`.

## Ejecute el runtime en la red del nodo

Un runtime instalado desde su chart con `network.hostNetwork=true` ocupa el puerto 8080 del host para WebVisu, así que la página de HotLoop no puede escuchar también en el 8080 allí. El chart hace que la página de HotLoop escuche en el 8090 dentro del pod. Mantiene el Service en el 8080, así que el icono del App Store y el aprovisionador llegan a ella como antes. Instale con la red del host activada en ambos:

```bash
helm install <release> hotloop-codesys/hotloop-codesys --version {{codesys}} -n <namespace> \
  --set hotloop-edge.hostNetwork=true --set hotloop-edge.service.targetPort=8090
```

Los oyentes OPC UA PubSub de HotLoop enlazan un puerto UDP de forma exclusiva, así que dos oyentes en un mismo puerto no pueden conectarse a la vez. El aprovisionador rechaza un perfil que lo pida, y dice por qué.

## Vea cómo la instalación se configura sola

1. HotLoop Edge arranca en ese nodo con SQLite en el almacenamiento local-path del nodo. Sin pod de base de datos, una réplica, y la estrategia de actualización es `Recreate`.
2. El aprovisionador arranca en el mismo nodo. Lee el perfil montado en cada pasada, así que un perfil más nuevo llega a una instalación en marcha. Espera a HotLoop y al runtime CODESYS del propio nodo, y luego configura el dispositivo, las variables, las alarmas y la pantalla del perfil.
3. Vuelve a mirar cada cinco minutos y mantiene el dispositivo al día según cambia el programa del PLC. Las variables que un perfil lista y que el PLC ya tiene se añaden, y una que el PLC ya no tiene se lee como mala con el motivo del servidor.
4. Los dos pods toleran `node.kubernetes.io/unreachable` y `not-ready` sin `tolerationSeconds`, así que un nodo que pierde su plano de control los conserva. El chart lo lleva consigo y no depende del ajuste del clúster.

El servidor OPC UA, el broker integrado, la publicación edge con almacenar y reenviar, y las copias de seguridad están activos desde el primer arranque. Todas las funciones de HotLoop Edge están ahí junto al runtime, y los valores de `hotloop-edge` cambian cualquiera de ellas.

## Confirme que lee su PLC

```bash
kubectl -n <namespace> logs deploy/<release>-provision
```

Un buen arranque dice que el dispositivo se configuró con sus variables, ninguna escribible, y que se crearon las alarmas y la pantalla. Abra el servicio de HotLoop, inicie sesión como `admin` y mire Dispositivos y Glass. La contraseña de admin está en el Secret de la versión, igual que en cualquier chart de HotLoop.

## Inicie sesión de las personas desde el panel

Desde HotLoop 4.19, el chart de Edge inicia sesión a una persona a partir de la aserción firmada del panel de EmberCORE (los valores `embernetSignin`, cuatro variables `HOTLOOP_AUTH_ASSERTION_*` y la anotación de Service `embernet.ai/signin: assertion`). Este chart hereda todo eso del subchart `hotloop-edge`, y el Store le pasa la clave pública. El aprovisionador usa la cuenta de administrador del chart, que el inicio de sesión local sigue permitiendo. En un clúster de pruebas, una aserción buena inició sesión a una persona como operador o administrador. Una app equivocada, un tenant equivocado, una caducada, un emisor equivocado y una manipulada fueron rechazadas cada una.

## Ejecútelo en bare metal, y generado desde el índice en vivo

Se ha ejecutado en hardware físico (2026-11-17), y el chart se renderiza desde el índice en vivo con Helm. [Dónde está](/es/codesys/where-it-stands/).

