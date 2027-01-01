---
title: "PLC Gateway, historiador de PLC y de MQTT"
description: "Guarde cada lectura con un historiador de PLC y MQTT en un solo equipo, más gestión de alarmas ISA-18.2 y una pasarela de PLC con veinte controladores nativos."
sidebar:
  label: "Resumen"
---

:::note[{{hotloop}} ya está disponible]
Cuatro productos salen de una misma etiqueta: [IoT](/es/iot/overview/), [Edge](/es/edge/overview/), el Gateway y el [Relay](/es/relay/overview/), cada uno con su propia imagen y su propio chart. Los cuatro se compilan para amd64 y arm64 en {{hotloop}}. Los tres pequeños se compilan también para arm/v7. El Gateway conserva `ghcr.io/hotloop-io/hotloop:{{hotloop}}` y el chart `hotloop` de `https://hotloop.io/hotloop`, y ambos se descargan sin inicio de sesión. [Instale el Gateway](/es/gateway/install/).

Actualizar conserva sus datos, y la vía depende de dónde empiece. Desde la 4.18.11 es un `helm upgrade`, y los agentes pueden escribir después, así que lea los dos cambios. Desde la 4.17.0 es un `helm upgrade` sencillo. Omita `--reuse-values`, porque un par de valores predeterminados cambiaron. Desde la 4.16.0 o la 4.3.1 pasa primero por la 4.17.0. [Lea antes la página de actualización](/es/gateway/upgrading/) y se enterará aquí de lo que de otro modo le diría un despliegue atascado.
:::

Un historiador, un servidor de alarmas, un motor de reglas y un montón de código de enlace son cuatro sistemas con cuatro ritmos distintos, y usted pasa las noches averiguando cuál se detuvo. HotLoop Gateway los sustituye por un solo chart. Consulta PLC y servidores en sus propios protocolos y guarda cada lectura con su calidad en un historiador. Genera alarmas ISA-18.2 que avisan a un teléfono, ejecuta automatizaciones sobre todo ello y entrega la planta entera a los agentes por MCP. Un sitio ejecuta el Gateway y su base de datos, y nada más.

El Gateway también puede dar órdenes a los equipos, así que cada valor con destino a un dispositivo pasa por [una sola puerta de escritura](/es/gateway/write-gate/). Cada tag es de solo lectura hasta que alguien lo arma. Un valor fuera de su rango se rechaza en lugar de recortarse. Cada intento se audita antes de tocar el cable, rechazos incluidos.

Está escrito en Go desde cero, como un único binario estático sobre una base distroless, sin sidecar y sin intérprete. Se ejecuta con un usuario sin privilegios y con todas las capacidades retiradas, sobre un sistema de archivos raíz de solo lectura.

## Guarde el historial del PLC junto a la máquina con un software de historiador industrial

El historial pertenece junto al PLC, así que el software de historiador industrial del Gateway guarda cada lectura con su calidad. No necesita clave de licencia ni un servidor aparte, y el indicador de calidad le dice en qué valores confiar. [Instale HotLoop gratis y empiece a registrar](/es/iot/install/).

## Registre cada tema MQTT y cada evento de alarma en el mismo equipo

El historiador de MQTT guarda cada tema. La gestión de alarmas ISA-18.2 mantiene cada evento en el registro, así que la gestión de alarmas deja de vivir en una hoja de cálculo. El software industrial de gestión de alarmas que lleva ese registro forma parte del mismo equipo. [Descargue HotLoop](/es/iot/install/) y empiece a registrar.

## Empiece por la página que corresponde a su trabajo

Estas páginas valen para {{hotloop}} y para cada versión hasta la 4.16.0:

- [Instalación](/es/gateway/install/) cubre Helm desde el chart publicado o Podman Quadlet en un equipo. Cubre también la clave de la que hacer copia y los pocos valores que ajustar antes de que lo vea una planta real.
- [Actualización](/es/gateway/upgrading/) es el procedimiento que conserva sus datos desde la 4.17.0, la 4.16.0 o la 4.3.1. Enumera cada cambio de API en el que tropezará un script.
- [La puerta de escritura](/es/gateway/write-gate/) enumera cada comprobación entre una petición y una máquina, en el orden en que el código las ejecuta, y qué responde cada rechazo.
- [Controladores nativos](/es/iot/protocols/) enumera los veinte, y los ocho protocolos más que entran por el modo pasarela.
- [Automatizaciones](/es/iot/automations/) cubre disparadores, condiciones y acciones. Explica también por qué una regla se compila al guardarla y no cuando se dispara a las 3 de la madrugada.
- [Acceso para agentes](/es/iot/mcp/) es el Gateway como servidor y cliente MCP, y cómo un solo Gateway lee todos los sitios.

Novedades de la 4.19.4, que no estaban en la 4.18.11:

- Los agentes escriben por la misma puerta que la pantalla (MCP está activo en todos los productos, y el endpoint siempre tiene un token).
- Un valor escrito en un tag escalado llega al registro como usted lo pensó.
- Un runtime CODESYS se lee por los nombres de su Symbol Configuration.
- Un flujo de eventos Kafka se suma a los destinos del historiador.
- OPC UA PubSub sobre UADP se suscribe y publica, y `hostNetwork` es un ajuste del chart.

La 4.19.5 es su compilación multiarquitectura. La 4.19.8 añade una corrección del Logbook y selectores de tags que buscan en toda la planta. [Las notas de versión](/es/releases/hotloop-4-19-4/) dicen qué aporta cada una y qué cuesta.

Novedades de la 4.18.11, que no estaban en la 4.18.10: la base de datos es PostgreSQL 17 con una actualización que se ejecuta sola. SNMP y BACnet/IP llegan por un único flujo de integraciones. Además tiene inicio de sesión en quiosco con bloqueo, escalado de alarmas y una interfaz que se instala en el teléfono. [Las notas de versión](/es/releases/hotloop-4-18-11/) dicen qué aporta cada una y qué cuesta.

Novedades de la 4.18.10, que no estaban en la 4.17.0: la gama de cuatro productos y la posibilidad de elegir la base de datos. Además tiene MQTT, descubrimiento de red, destinos del historiador y equipos que se actualizan solos. [Las notas de versión](/es/releases/hotloop-4-18-10/) dicen qué aporta cada una.

Novedades de 4.17.0 respecto a 4.16.0:

- [Recetas](/es/iot/recipes/), [Scripts](/es/iot/scripts/), [Blueprints](/es/iot/blueprints/), [Ayudantes](/es/iot/helpers/), [Registro de actividad](/es/iot/logbook/) y [UniFi Network](/es/iot/unifi/). [Las notas de la versión](/es/releases/hotloop-4-17-0/) dicen qué aporta cada cambio.

## Cada lectura, alarma y entidad conserva su significado

**Historiador.** El Gateway usa TimescaleDB de forma predeterminada (sobre PostgreSQL 17 desde la 4.18.11), y también sirven PostgreSQL simple o un archivo SQLite, porque [la base de datos es un ajuste](/es/releases/hotloop-4-18-10/). La tabla de historial es una hypertable cuando está la extensión y está particionada por rango de forma nativa cuando no, así que PostgreSQL simple funciona en lugar de fallar. Fije una banda muerta por tag. Un sensor que vibra en su último bit escribiría una fila en cada ciclo, y mil tags consultados cada segundo son unos 86 millones de filas al día.

**Alarmas.** El Gateway sigue ISA-18.2, incluido el estado que la mayoría de los sistemas caseros olvida: `rtn-unack`, una alarma que se despejó sola antes de que nadie la viera. Reconocida y vuelta a la normalidad son ejes separados. El disparo transitorio de las 03:00 sigue en la lista cuando entra el turno de la mañana, en lugar de desvanecerse sin que nadie lo vea. Las bandas muertas asimétricas y los retardos de activación y desactivación evitan que un valor límite haga vibrar la lista hasta convertirla en ruido que nadie lee. El aplazamiento tiene un tope de 24 horas, porque aplazar sin fin es una supresión que nadie anotó.

**Calidad.** Cada lectura lleva buena, dudosa o mala, y mala significa que el valor no se conoce, nunca cero. Las alarmas mantienen su estado ante una lectura mala en lugar de evaluarla, así que un instrumento muerto se ve como un instrumento muerto y no como una alteración del proceso. Las tendencias y los informes agregan solo lecturas buenas y cuentan lo que dejaron fuera. Un periodo sin ninguna lectura buena no recibe valor alguno. Cero es una lectura (una válvula cerrada, un caudal nulo), y nadie tomó esta.

**Entidades.** Usted trabaja con la bomba de entrada, no con el registro 40001. Cada tag recibe una entidad sin esfuerzo. Un motor, una válvula o un lazo PID es una entidad construida con los tags que de verdad lo componen, y todo cuelga de un único árbol de planta ISA-95. Las reglas, las pantallas y los agentes se leen como la planta y no como un mapa de registros. Un motor está en marcha cuando su contacto de marcha lo dice, nunca porque nosotros le dijimos que arrancara.

**Avisos.** El Gateway avisa por ntfy, Gotify, Discord, webhook y correo. Pulse Reconocer en su teléfono y la alarma queda reconocida en el Gateway, mediante un enlace firmado, que caduca y funciona una sola vez. El bot de Discord se ha probado contra un sustituto que aplica el protocolo documentado de Discord.

## Maneje la planta desde pantallas que dicen la verdad

**Board** es la pantalla que se deja en una pared. Los tags fijados son indicadores con sus límites de alarma dibujados donde caen de verdad sobre el arco, y el último minuto de historial debajo. La disposición se guarda con la planta y no en un navegador, así que el PC de panel en planta y el portátil de la oficina muestran el mismo tablero.

**Entidades** es la planta como la cuenta la gente, cada cosa bajo su lugar en el árbol. La calidad se dibuja antes que el valor. Una lectura mala muestra su último valor bueno en gris y rayado, así que nada en lo que no pueda confiar parece algo en lo que sí. Un operador que se fía de un número viejo es como se desborda un depósito. **Planta** es el editor del árbol.

**Resumen, Dispositivos, Tags, Tendencias, Alarmas, Automatizaciones y Protocolos** son las pantallas de trabajo. 4.17.0 añade cuatro: **Libro de registro** es la línea de tiempo, **Scripts** ejecuta secuencias con nombre y un formulario para sus campos, **Recetas de consignas** aplica un conjunto de consignas y muestra exactamente lo que salió (un valor que no se leyó de vuelta se ve en ámbar, nunca en verde), y **Blueprints de reglas** convierte una regla con huecos en una regla real, con **Comprobar antes** para ver qué haría antes de que exista. Desde 4.18.10, **Dispositivos** también lista lo que encontró el descubrimiento, en solo lectura hasta que un administrador lo acepta. **Sitios** lee de varias plantas, y un sitio que no responde aparece como inaccesible, con el motivo, y queda fuera del resumen. Contar como cero alarmas una planta a la que no se llega es como una oficina central decide que todo va bien en la peor noche del año.

**Ajustes** muestra con qué está funcionando realmente el Gateway: cada ajuste, su valor efectivo y si vino de la base de datos, de una variable de entorno o del valor predeterminado. Cuando hace algo inesperado, aquí descubre por qué. Los interruptores de seguridad son de solo lectura allí, porque el control maestro de si este proceso puede dar órdenes a los equipos está fuera de la sesión del navegador que emite las escrituras.

## Empiece pequeño y crezca hasta el Gateway sin rehacer nada

HotLoop es una sola base de código que se entrega como cuatro productos, todos publicados juntos desde una misma etiqueta: IoT, Edge, el Gateway y el Relay. El Gateway es la cima de la gama. Tiene todo lo de IoT y Edge, más gestión de flota, consolidación de varios sitios e informes programados. Las funciones separan los productos, pero los protocolos nunca lo harán. Cada producto habla todos los protocolos que tenemos, así que nadie compra un escalón superior para leer el PLC de su banco de pruebas. Instale el Gateway y un solo chart sustituye al historiador, al servidor de alarmas, al motor de reglas y al código de enlace. [La gama](/es/products/) dice qué lleva cada uno.

Los cuatro se pueden instalar hoy, todos en {{hotloop}}. El Relay es su propia imagen y su propio chart, de unos 20 MB frente a los 70 del Gateway, sin base de datos ni interfaz. La Gestión de flota del Gateway sigue y ordena a cada Relay registrado por la API y MCP (`/api/fleet`).

¿Lo va a usar en una planta? [Usar HotLoop en una empresa](/es/business/) explica las licencias y cómo contactarnos.

## Vea qué aportó cada versión

Cada versión tiene sus propias notas, y las notas reúnen el detalle en un solo lugar.

- [4.25.0](/es/releases/hotloop-4-25-0/): un proyecto de Ignition Perspective llega como Glass que maneja la línea, los niveles de seguridad deciden quién puede hacer que qué equipo escriba, el servidor OPC UA acepta escrituras a través de Safe writes, una copia de seguridad se restaura en un Gateway en marcha y las claves de OPC UA PubSub rotan solas. Esta compilación es solo amd64, y la 4.25.1 es el pequeño salto que compila las imágenes arm.
- [4.24.6](/es/releases/hotloop-4-24-6/): cada función tiene un solo nombre en el menú, las pantallas y el texto de ayuda, en los catorce idiomas. Esta versión es solo para amd64, y 4.24.7 es el pequeño paso que compila las imágenes arm.
- [4.24.0](/es/releases/hotloop-4-24-0/): las pantallas son P&ID, con depósitos, bombas y válvulas unidos por tuberías que trazan solas su ruta en ángulos rectos, llevan un medio y se re-enrutan cuando se mueve un símbolo; las alarmas propias de un PLC de CODESYS aparecen en la lista de alarmas y un reconocimiento vuelve al PLC; una ejecución de script siempre termina, y el volumen de datos de una máquina siempre se lee. Esta compilación es solo amd64, y la siguiente versión es el pequeño ajuste que genera las imágenes arm.
- [4.23.6](/es/releases/hotloop-4-23-6/): UniFi Protect, Access y las salidas de PDU, un dispositivo Shelly, la seguridad y los metadatos de OPC UA PubSub, un dispositivo Modbus en silencio que marca como erróneo cada punto, y las funciones terminadas activadas desde el primer arranque, con los canales de alarma y el publicador del edge esperando un destino en Ajustes. Incluye también los cambios de 4.23.4 y 4.23.5, porque ninguna de las dos se publicó. Esta compilación es solo amd64, y la siguiente versión es el pequeño ajuste que genera las imágenes arm.
- [4.23.3](/es/releases/hotloop-4-23-3/): cualquier símbolo de cualquier pantalla puede mostrarse y pintarse según una regla sobre un tag, y una pantalla WebVisu conserva sus ocultaciones y sus colores de alarma al importarse. Esta compilación es solo amd64.
- [4.23.2](/es/releases/hotloop-4-23-2/): una visualización de CODESYS se importa como pantalla, la máquina informa de su propio estado al panel de EmberNET tras un inicio de sesión que puede leer y nada más, y un medidor de energía puede llevar un cargo por demanda. Esta compilación es solo amd64, y la siguiente versión es el pequeño ajuste que genera las imágenes arm.
- [4.23.1](/es/releases/hotloop-4-23-1/): estaciones meteorológicas y contadores de energía, la interfaz web en trece idiomas más, paneles que se exportan a un archivo y se importan en otra instalación, y los primeros comandos hacia una consola UniFi. 4.23.0 se etiquetó y nunca se publicó, así que esta versión incluye lo que listan sus notas. Esta compilación es solo amd64.
- [4.22.1](/es/releases/hotloop-4-22-1/): la compilación multiarquitectura de 4.22.0, sin cambios en el producto.
- [4.22.0](/es/releases/hotloop-4-22-0/): una página de panel llena la pantalla de borde a borde a cualquier tamaño, la pantalla Alarmas importa un archivo Export Alarms de CODESYS, y los dispositivos OPC UA PubSub en una misma dirección y puerto comparten un socket. Esta compilación es solo amd64, y 4.22.1 es la pequeña versión que genera las imágenes arm.
- [4.21.1](/es/releases/hotloop-4-21-1/): la compilación multiarquitectura de 4.21.0, sin cambios en el producto.
- [4.21.0](/es/releases/hotloop-4-21-0/): un cliente puede iniciar sesión en el servidor OPC UA con un certificado X.509 que un administrador asignó a un usuario (desactivado hasta `HOTLOOP_OPCUA_SERVER_ALLOW_X509=true`), entran las contraseñas OPC UA de 65 a 72 bytes, y las políticas de seguridad obsoletas `Basic128Rsa15` y `Basic256` quedan desactivadas por defecto, también al actualizar (`HOTLOOP_OPCUA_SERVER_ALLOW_DEPRECATED_POLICIES=true` las devuelve para un cliente antiguo). La importación de alarmas de CODESYS lee una alarma Outside range como un lo y un hi. Una migración, 0027, que solo añade una tabla.
- [4.20.2](/es/releases/hotloop-4-20-2/): un dispositivo EtherNet/IP con dos o más tags en un lote ya no hace entrar en pánico su sondeo, y `version` muestra la versión sin necesidad de configuración. La primera versión del núcleo bajo la EmberNET Source License 1.0.
- [4.20.1](/es/releases/hotloop-4-20-1/): la compilación multiarquitectura de 4.20.0, sin cambios en el producto.
- [4.20.0](/es/releases/hotloop-4-20-0/): la nueva interfaz web es la página de `/` y la antigua desaparece, con las mismas pantallas y controles, los colores de HotLoop, las pantallas agrupadas en Operar, Planta, Construir y Sistema, y una barra de cinco en el teléfono. MCP puede cambiar todo lo que puede leer: 128 herramientas, sesenta y cuatro que cambian la configuración y treinta y siete para las funciones propias del administrador, cada una es una ruta de la API ejecutada con su propio manejador y el permiso de esa ruta, un motivo obligatorio y el agente en la línea de auditoría, detrás de `allowMcpWrites`. Esta compilación es solo amd64, y la siguiente versión genera las imágenes arm.
- [4.19.11](/es/releases/hotloop-4-19-11/): las tarjetas de panel de consigna y de página de símbolo, una escritura en un tag CODESYS u OPC UA releída desde el PLC, un dispositivo CODESYS leído una vez por segundo, alarmas importadas desde un proyecto CODESYS, las pantallas UniFi que dibujan una traza antes del número, y un destino Kafka o Redpanda que dice por qué un broker rechaza las escrituras. Esta compilación es solo amd64, y la siguiente versión es la pequeña que genera las imágenes arm.
- [4.19.10](/es/releases/hotloop-4-19-10/): la compilación multiarquitectura de 4.19.8, sin cambios en el producto. No existe 4.19.9.
- [4.19.8](/es/releases/hotloop-4-19-8/): el botón Entradas anteriores del Libro de registro conserva su página, y todos los selectores de tags buscan en toda la planta. Incluye también los cambios de 4.19.6 y 4.19.7, porque ninguna se publicó.
- [4.19.5](/es/releases/hotloop-4-19-5/): la compilación multiarquitectura de 4.19.4, sin nada más.
- [4.19.4](/es/releases/hotloop-4-19-4/): escrituras de agentes y un token en cada endpoint MCP, escrituras escaladas que aterrizan bien, CODESYS por nombre de símbolo, un flujo de eventos Kafka, OPC UA PubSub sobre UADP y `hostNetwork`. No hay de 4.19.0 a 4.19.3, y las notas explican por qué.
- [4.18.11](/es/releases/hotloop-4-18-11/): PostgreSQL 17 con una actualización que se ejecuta sola (lea esta antes de actualizar una planta en marcha), SNMP y BACnet/IP mediante un único flujo de integraciones, inicio de sesión en quioscos con bloqueo, escalado de alarmas y una interfaz que se instala en el teléfono.
- [4.18.10](/es/releases/hotloop-4-18-10/): la gama de cuatro productos, la elección de base de datos, MQTT y descubrimiento de red, destinos del historiador y equipos que se actualizan solos. No hay de 4.18.0 a 4.18.9, y las notas explican por qué.
- [4.17.0](/es/releases/hotloop-4-17-0/): recetas, scripts, blueprints, ayudantes, el libro de registro y UniFi Network, solo lectura.

## Use el Gateway gratis con la HotLoop Source License

HotLoop Gateway está bajo la HotLoop Source License Agreement 1.0, como todos los productos de HotLoop. Bajo el HotLoop Source License Agreement 1.0, es de uso gratuito y de código disponible. Cada versión pasa a AGPL-3.0 o posterior cuatro años después de su publicación. El uso doméstico es gratuito, y también el de escuelas, organizaciones sin ánimo de lucro y organismos públicos para su propia actividad. No hay claves de licencia ni nada que se desbloquee en tiempo de ejecución. [La página de licencia](/es/license/) incluye el texto, y [Usar HotLoop en una empresa](/es/business/) explica las dos formas de ejecutarlo en el trabajo.
