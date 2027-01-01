---
title: "El broker MQTT integrado"
description: "Un broker en el mismo proceso, para que una caja pequeña sea toda la instalación, con sus listeners, cuentas y los ajustes que lo activan."
---

:::note[Incluye lo que está por llegar]
Esta página también cubre algunas cosas más nuevas que HotLoop core 4.33.1, la última versión. Partes de ella pueden no estar en lo que tiene instalado. Las [notas de la versión](/es/releases/) dicen qué cambió.
:::

Una instalación pequeña no debería necesitar un segundo equipo solo para MQTT. Por eso HotLoop ejecuta su propio broker MQTT en el mismo proceso, desde la 4.11.0. Está activado por defecto (`HOTLOOP_BROKER_ENABLED`), en el binario y en el chart de Helm. Escucha en :1883.

El Service de los charts de Helm siempre publica 1883, y 8883 con TLS activado. Los puertos son `broker.service.port` y `broker.tls.service.port`, y ambos apuntan a los puertos con nombre del contenedor. ¿Su nodo ya ejecuta un broker en 1883? Fije `broker.port` para que el pod escuche en otro puerto. Se sigue alcanzando en `<release>-broker:1883`.

Si otro broker ocupa el puerto, el broker integrado queda inactivo y lo dice en el registro. HotLoop arranca igualmente. Fije `HOTLOOP_BROKER_LISTEN_ADDR` a una dirección libre, o desactívelo. Un puerto que usted eligió y que no se puede enlazar sigue siendo un error. Un despliegue que ya ejecuta Mosquitto o EMQX no tiene nada a lo que apuntar esto. Un segundo broker junto a uno existente no es un valor por defecto seguro que convenga inventar.

## Por qué HotLoop ejecuta un broker por sí mismo

La publicación en el edge y la gestión de flota se conectan ambas hacia fuera a un broker MQTT mediante `BrokerAddress`. La publicación en el edge es el Gateway actuando como nodo de borde de Sparkplug, y la gestión de flota sigue a los relays registrados. Ninguna de las dos ha ejecutado nunca un broker por sí misma, lo cual está bien cuando un despliegue ya tiene uno. Puede ser una instancia de Mosquitto existente, o una que corre junto a HotLoop por otros motivos. No está bien como única opción. HotLoop existe para reducir las piezas móviles de las que depende una planta. Una segunda pieza de infraestructura solo para el centro Sparkplug de un Gateway devuelve una pieza móvil por la puerta de atrás.

Con `HOTLOOP_BROKER_ENABLED=true`, el mismo proceso escucha conexiones MQTT en su propia dirección. Apunte la publicación en el edge, la gestión de flota o el `HOTLOOP_EDGE_PUBLISH_BROKER` de un relay externo a `localhost:1883` en su lugar. Dentro del clúster, use la dirección del Service del propio Gateway.

## Elija el broker integrado o uno dedicado

**Úselo** para un solo Gateway, un puñado de relays y un tráfico que un broker integrado pueda absorber. Comparte proceso con el historiador, el motor de alarmas y la API HTTP. Es el caso común al que apunta todo este proyecto: una planta, un equipo, infraestructura mínima.

**Use uno dedicado** cuando necesite escala real. Eso significa varias aplicaciones host de Sparkplug independientes, una difusión muy alta, puenteo entre sitios, clustering o escalado horizontal. También significa las herramientas operativas propias de un broker: métricas detalladas, ACL dinámicas, ecosistemas de plugins. Ejecute Mosquitto, EMQX u otro broker dedicado. Apunte a él el `EdgePublishConfig` y el `FleetConfig` del propio Gateway, como en cualquier otro despliegue. El broker integrado es para los despliegues que de otro modo no tendrían ningún broker.

## Inicios de sesión y a qué puede acceder cada uno

Entran tres tipos de inicio de sesión, y no son iguales.

**Los inicios de sesión creados en HotLoop** (Settings, MQTT, o `/api/broker/logins` en [La API HTTP](/es/iot/api/)) llevan reglas: los topics en los que el inicio de sesión puede publicar y los topics a los que puede suscribirse. `%u` en una regla es el nombre del propio inicio de sesión y `%p` el prefijo de discovery. Parten de un perfil y usted puede editarlos después:

| Perfil | Publicar | Suscribirse | Para |
|---|---|---|---|
| `shelly` | `%u/#`, `shellies/announce` | `%u/#`, `shellies/command`, `%p/status` | un Shelly Gen2 o posterior, con el login con el nombre del prefijo de su topic MQTT |
| `esphome` | `%u/#`, `%p/+/%u/+/config`, `esphome/discover/%u` | `%u/#`, `%p/status`, `esphome/discover` | un nodo ESPHome, con el login con el nombre del nodo |
| `tasmota` | `tele/%u/#`, `stat/%u/#`, `tasmota/discovery/+/config`, `tasmota/discovery/+/sensors` | `cmnd/%u/#`, `cmnd/tasmotas/#` | un dispositivo Tasmota, con el login con el nombre de su topic |
| `zigbee2mqtt` | `%u/#`, `%p/#` | `%u/#`, `%p/status` | un puente Zigbee2MQTT, con el login con el nombre de su topic base |
| `integration` | nada | `#` | un panel, un historiador, usted con MQTT Explorer |
| `full` | `#` | `#` | cualquier cosa, toda la planta |

Ponga a un Shelly un login con el nombre de su prefijo de topic y se anuncia y reporta como él mismo. No puede publicar en `cmnd/boiler/POWER`. No puede anunciar un dispositivo a nombre de otro. No puede suscribirse a `#` y leer la planta. El broker comprueba cada publicación, cada suscripción y cada mensaje saliente, así que un comodín ingenioso no puede estirar una regla. También comprueba el testamento (last will) cuando el cliente se conecta. La librería del broker publica los testamentos sin preguntar a nadie. Por eso un login cuyo testamento apunta a un sitio donde no puede publicar no entra. Si no, un enchufe barato dejaría un `ON` retenido en la caldera y se desconectaría solo de la corriente.

Un cambio en un login surte efecto con el siguiente paquete de ese cliente. Si lo restringe, el dispositivo conectado pierde esos topics en ese momento. Si lo borra, el cliente que siga conectado no puede hacer nada y no puede volver a conectarse. Las contraseñas son hashes bcrypt en `broker_logins`, que está en todas las copias de seguridad, y la API nunca responde con ninguna de las dos cosas.

Zigbee2MQTT es el caso raro. Un puente anuncia todos los dispositivos de su radio, así que su perfil publica en cualquier sitio bajo el prefijo. Ese es el trabajo del puente, y por eso la pantalla Discovered muestra quién anunció qué.

**`HOTLOOP_BROKER_USERS`** es la lista antigua de pares `user:password`. Solo el primer dos puntos separa, así que una contraseña puede contener uno. Cada uno puede hacer cualquier cosa, en cualquier topic, exactamente como en la 4.16 y la 4.17. Nadie actualiza a una planta cuyo tráfico Sparkplug de pronto rebota contra una ACL que nunca escribió. También convierte cada uno de esos logins en una llave de toda la planta. Pase los dispositivos a logins creados en HotLoop. Conserve los de variable de entorno para lo que necesita todo: la flota, un relay, el publicador edge. HotLoop los comprueba en tiempo constante y rechaza un usuario con la contraseña equivocada.

**Anónimo** permite que cualquiera que llegue al puerto haga cualquier cosa. Su ajuste es `HOTLOOP_BROKER_ALLOW_ANONYMOUS`, por defecto `false`. Usted lo activa por despliegue, para una LAN de confianza o un banco de pruebas. HotLoop nunca decide por su cuenta que está bien, y la pantalla Discovered lo dice en rojo mientras está activo. No afloja nada para un cliente que envía un usuario: una contraseña equivocada sigue siendo una contraseña equivocada.

Un broker sin `HOTLOOP_BROKER_USERS` y con el modo anónimo desactivado arranca sin problema. Hasta que alguien cree un login en HotLoop, lo único que puede conectarse es HotLoop.

Otros brokers aplican sus propias ACL, el mismo límite que traza [la gestión de flota](/es/gateway/fleet/). En Mosquitto o EMQX, [el descubrimiento MQTT](/es/iot/mqtt-discovery/) tiene una ACL para el propio login de HotLoop.

## Descubra dispositivos en el broker, con el login propio de HotLoop

Con el broker activado, HotLoop escucha en él a los dispositivos que se anuncian (vea [el descubrimiento MQTT](/es/iot/mqtt-discovery/)). El broker anota qué login y qué cliente publicó cada configuración de discovery, y la pantalla Discovered lo muestra. Un dispositivo aceptado desde un login y anunciado por otro queda retenido para que lo revise una persona. El registro lleva una advertencia: "Kitchen re-announced by login garage-node; it was accepted from kitchen-node". O alguien movió el dispositivo a un login nuevo, o un login se hace pasar por un dispositivo que no es. Una persona decide cuál.

El cliente propio de HotLoop en este broker es el oyente de discovery y los controladores de los dispositivos descubiertos. Entra con un login que el broker crea en cada arranque y que solo guarda en memoria. Puede hacer cualquier cosa. No hay nada que configurar para él, nada en disco y nada en una copia de seguridad. Es uno distinto después de cada reinicio.

## Cifre las conexiones del broker con TLS

Un listener TCP sin cifrar (`HOTLOOP_BROKER_LISTEN_ADDR`, por defecto `:1883`) está siempre disponible en cuanto se activa el broker. Fije `HOTLOOP_BROKER_TLS_ENABLED=true` para añadir un segundo listener independiente. Apunte `HOTLOOP_BROKER_TLS_CERT_FILE` y `HOTLOOP_BROKER_TLS_KEY_FILE` a su certificado y su clave. El listener es `HOTLOOP_BROKER_TLS_LISTEN_ADDR`, por defecto `:8883`. Ambos listeners funcionan a la vez cuando TLS está activado, y nada cierra el de texto plano. Para permitir solo TLS, aplíquelo en la capa de red, con una NetworkPolicy o una regla de firewall. El chart deja la exposición de red más amplia a `networkPolicy.ingress` de la misma manera.

Un broker que acepta credenciales solo en texto plano tiene el mismo problema que un canal SMTP que hace lo mismo. Aquí el problema es más directo, porque este proceso es quien pide la contraseña. El listener TLS es un segundo socket, separado. Mosquitto, EMQX y la mayoría de los brokers MQTT usan la misma forma para un puerto de texto plano junto a uno TLS. Encaja con MQTT, que no tiene una actualización en banda ampliamente implementada propia.

HotLoop no genera ningún certificado propio, ni autofirmado ni de otro tipo, porque nada aguas abajo confiaría en uno que se inventara. Usted aporta un certificado real, de una CA interna, de `cert-manager` o de cualquier otra fuente.

## Apague y encienda el broker sin reiniciar

Un administrador apaga o vuelve a encender el broker en Settings, Built-in services. El `save_settings` de MCP hace lo mismo con `ui.brokerEnabled`, true o false. Apagarlo cierra el puerto MQTT y desconecta a todos los clientes. Los dispositivos que llegaron por el broker se leen como bad, diciendo que su broker no está funcionando aquí. Encenderlo abre de nuevo el puerto con un login interno nuevo. Discovery vuelve a escuchar y esos dispositivos se reconectan, sin reiniciar. Los logins creados en HotLoop se conservan. La elección se guarda en la base de datos y prevalece sobre `HOTLOOP_BROKER_ENABLED`. Persiste a través de un reinicio y de una actualización. La variable es solo el valor por defecto de una instalación que nunca ha elegido. La entrada muestra si el broker está en marcha. Cuando está activado y no en marcha, dice por qué, por ejemplo que otro broker del equipo ocupa su puerto. Cada cambio queda en el registro del sistema con quién lo hizo.

## Ajustes que controlan el broker

| Variable | Por defecto | <span class="sr-only">Detalles</span> |
|---|---|---|
| `HOTLOOP_BROKER_ENABLED` | `true` | Activado en el binario y en el chart; `false` desactiva el broker. Una elección hecha en Ajustes prevalece |
| `HOTLOOP_BROKER_LISTEN_ADDR` | `:1883` | El listener TCP en claro |
| `HOTLOOP_BROKER_TLS_ENABLED` | `false` | Añade un segundo listener TLS independiente |
| `HOTLOOP_BROKER_TLS_LISTEN_ADDR` | `:8883` | Solo se usa cuando TLS está activado |
| `HOTLOOP_BROKER_TLS_CERT_FILE` / `_KEY_FILE` | n/a | Obligatorios cuando TLS está activado |
| `HOTLOOP_BROKER_ALLOW_ANONYMOUS` | `false` | Opción por despliegue; nunca lo active por defecto |
| `HOTLOOP_BROKER_USERS` | ninguno | `user:password,user2:password2`. Cada uno puede hacer cualquier cosa; vea más arriba. Los logins con reglas se crean en HotLoop |
| `HOTLOOP_BROKER_DISCOVERY` | `true` | Escucha a los dispositivos que se anuncian; vea [el descubrimiento MQTT](/es/iot/mqtt-discovery/) |
| `HOTLOOP_BROKER_DISCOVERY_PREFIX` | `homeassistant` | El prefijo de topic bajo el que llegan los anuncios |

## Contra qué se ha ejecutado

HotLoop se ha ejecutado con equipos reales y servidores reales, y en hardware real el 2026-11-17.
