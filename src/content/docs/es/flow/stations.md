---
title: "Envío a las estaciones de un tenant"
description: "Un archivo de flujos y sus diagramas FlowLab en cada instalación de Flow de un tenant, una a una, con comprobación y reversión si falla."
---

Un tenant de EmberNET puede ejecutar varias instalaciones de HotLoop Flow, una en cada planta o línea. Llamamos estación a cada una. Esta página pone un mismo archivo de flujos, y con él un mismo conjunto de diagramas FlowLab, en todas ellas, comprueba cada una y devuelve a su estado anterior la estación que falle.

En resumen, `hotloop-flow stations push -tenant acme -file flows.json` envía el archivo a las estaciones que EmberNET muestra en ejecución para `acme`, una por una. Si una estación no queda bien después, esa estación vuelve a lo que tenía y el envío se detiene. Si el archivo reiniciaría un registrador en marcha, no pasa nada hasta que usted confirme el reinicio.

## De dónde salen las estaciones

Nadie escribe una estación a mano. La lista es la que el panel de EmberNET muestra en ejecución para el tenant, la misma de su página Running Apps. Incluye cada app con la etiqueta `hotloop-flow` que esté en ejecución y pertenezca al tenant. A una estación se llega por su dirección Flux cuando el panel informa de una, y por su dirección de clúster en caso contrario. Ejecute el envío desde un lugar donde esa dirección se resuelva.

El tenant se nombra siempre, y un envío es solo para ese tenant. Al panel se le consulta con su token del panel, y este le limita a los tenants que usted puede ver. La respuesta se vuelve a comprobar: una fila que llega de cualquier otro tenant se descarta y se cuenta, y nunca se usa. Un tenant sin ningún Flow en ejecución responde con un error.

## El comando

```bash
hotloop-flow stations list -tenant acme
hotloop-flow stations push -tenant acme -file flows.json -note "new line 3 logger"
```

La dirección del panel sale de `-dashboard` o de `HOTLOOP_FLOW_DASHBOARD_URL`, y su token de `-dashboard-token-file` o de `HOTLOOP_FLOW_DASHBOARD_TOKEN`. El token que aceptan las estaciones sale de `-token-file` o de `HOTLOOP_FLOW_TOKEN`, igual que en `hotloop-flow deploy`. Créelo con `hotloop-flow token` y entregue a cada estación ese token como token de API con `flows.read`, `flows.write` y `status.read`. Un token de despliegue normal solo tiene los dos primeros, y la comprobación necesita el tercero para leer los diagramas de cada estación. Las estaciones de un mismo tenant usan el mismo token.

| Opción | Qué hace |
|---|---|
| `-dry-run` | Planifica todas las estaciones y no cambia ninguna. Muestra qué hay en vivo, qué reiniciaría cada una y cuáles no se pudieron planificar. |
| `-confirm-restart` | Usted acepta que este envío reinicie los registradores en marcha. |
| `-window 02:00-04:00` | Las horas en que se acepta un reinicio por adelantado, en `-window-zone` (un nombre IANA, UTC si se omite). Un envío dentro de la ventana sigue adelante. Puede pasar de medianoche, `22:00-02:00`. |
| `-settle 5s` | Cuánto tiempo tienen los diagramas de una estación para arrancar antes de que la comprobación los dé por no en ejecución. |
| `-json` | El informe en JSON. |

El código de salida 0 significa que todas las estaciones están listas. El 3 significa que una estación falló y el envío se detuvo, y el 4 que el envío espera a que usted acepte los reinicios. El 5 significa que se omitieron estaciones porque no respondieron o no se pueden planificar.

## Qué hace un envío

Primero planifica todas las estaciones sin cambiar ninguna. De cada estación lee el archivo de flujos y la revisión en vivo, encuentra el registro de despliegue al que puede volver y enumera sus diagramas. Después calcula qué registradores en marcha reiniciaría el archivo. Luego, si nada requiere un sí, avanza estación por estación en orden alfabético de nombre.

1. **Desplegar** el archivo con la revisión que vio el plan, de modo que un despliegue hecho por otra persona entretanto se rechaza y nunca se sobrescribe. Solo se reinicia lo que cambió. Las credenciales nunca viajan. Cada estación conserva sus propias contraseñas, y las escrituras a un instrumento siguen desactivadas hasta que alguien en esa estación las active.
2. **Comprobar.** La estación debe responder con la revisión que todas las estaciones han de tener. La revisión sale del contenido del archivo, así que el mismo archivo es la misma revisión en todas partes. El envío indica cuál es antes de empezar. Todo diagrama del archivo que arranca solo debe estar en la estación, sin problemas, y en ejecución o terminado dentro del tiempo de estabilización. Un nodo que no arrancó también hace fallar la comprobación.
3. **Una estación que no supera la comprobación vuelve atrás.** Se revierte al despliegue en el que estaba, como un despliegue propio, y luego se comprueba que está en su revisión anterior. El envío se detiene ahí.

El informe dice qué pasó con cada estación:

| Estado | Significado |
|---|---|
| `done` | Desplegada y con la comprobación superada. |
| `unchanged` | Ya está en esta revisión, y sus diagramas están como deben. |
| `failed` | No desplegada (la estación lo rechazó, u otra persona desplegó entre medias), o ya en esta revisión y no correcta. No se cambió nada. |
| `reverted` | No superó la comprobación y ha vuelto a la revisión que tenía. |
| `revert-failed` | No superó la comprobación y no se pudo devolver. Esta necesita a una persona. |
| `skipped` | Sin tocar. No respondió, o no tiene registro de despliegue de su revisión en vivo, de modo que un envío fallido no se habría podido deshacer allí. Despliegue en ella una vez a mano, o arregle el enlace, y vuelva a enviar. |
| `not-started` | El envío se detuvo antes de esta estación. Está como estaba. |
| `planned` | La respuesta de una simulación. |

Las estaciones omitidas no detienen el envío. Un envío se puede repetir: una estación que ya está en la revisión figura como `unchanged`, así que un segundo envío termina solo lo que el primero no hizo.

## Reinicios

Un diagrama que arranca solo es un registrador. Desplegar uno modificado lo reinicia, y uno eliminado se detiene. Un envío que haría eso a un registrador en ejecución se detiene antes de tocar nada. El informe nombra cada estación y cada registrador. Después, una de estas tres cosas le da paso:

- usted responde sí en el aviso, cuando el comando se ejecuta en un terminal;
- usted pasa `-confirm-restart`;
- la hora está dentro de la ventana que indicó con `-window`.

Nada se reinicia sin una de ellas. Un diagrama que no cambió conserva su ejecución, y uno nuevo simplemente arranca.

## Desde una instancia, y para un agente

Una instancia puede enviar a las estaciones de su propio tenant mediante su API de administración, y las herramientas MCP `list_stations` y `push_to_stations` usan esa ruta. Configure las cuatro siguientes, en el archivo de configuración bajo `stations:` o por variables de entorno. Entonces aparecen las rutas `GET /stations` y `POST /stations/push`. Sin ellas, no existen.

| Ajuste | Entorno | Qué es |
|---|---|---|
| `stations.dashboardUrl` | `HOTLOOP_FLOW_STATIONS_DASHBOARD_URL` | El panel de EmberNET que conoce las instalaciones del tenant. |
| `stations.tenant` | `HOTLOOP_FLOW_STATIONS_TENANT` | El único tenant para el que esta instancia envía. Una solicitud no puede nombrar otro. |
| `stations.dashboardTokenFile` | `HOTLOOP_FLOW_STATIONS_DASHBOARD_TOKEN_FILE` | Un archivo que contiene el token del panel. |
| `stations.deployTokenFile` | `HOTLOOP_FLOW_STATIONS_DEPLOY_TOKEN_FILE` | Un archivo que contiene el token de despliegue que aceptan las estaciones. |

En el chart son `stations.dashboardUrl`, `stations.tenant`, `stations.dashboardTokenSecret` y `stations.deployTokenSecret`, cada Secret con un solo token y montado como archivo. Con Podman y Quadlet son las cuatro variables de entorno y los dos secretos montados de [Despliegue de Flow](/es/flow/deploying/). Configure las cuatro o ninguna: un render del chart con solo algunas se rechaza, y un arranque con solo algunas también.

`POST /stations/push` requiere `flows.write` y acepta `{flows, note, confirmRestart, window, windowZone, dryRun}`. Si omite `flows`, envía lo que ejecuta esta instancia. Responde con el mismo informe más `ok`, y el envío queda en el registro de auditoría como `stations.push`. `GET /stations` requiere `flows.read`. Un envío que espera un sí responde con `needsConfirm` en true y no ha cambiado nada. Vuelva a enviarlo con `confirmRestart` o con una ventana.

## Contra qué se ha ejecutado

Un sustituto sirvió la respuesta del panel, porque el panel necesita a una persona con sesión iniciada y un clúster. La forma de la lista del panel se leyó del panel real para un tenant real. Compruebe con `stations list` y `-dry-run` que la dirección que da el panel es accesible desde donde ejecuta el envío.
