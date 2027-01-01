---
title: "Integraciones guiadas"
description: "Apunte HotLoop a un dispositivo con dirección conocida, vea lo que hay de verdad y conserve los puntos que quiera. SNMP, BACnet/IP y OPC UA, solo lectura."
---

Usted conoce la dirección de un dispositivo y quiere sus lecturas en una pantalla Glass esta misma tarde. Una integración las lleva hasta allí. Apunta HotLoop al dispositivo, responde unas preguntas y ve lo que hay en él. Después se queda con los puntos que quiere, y la integración crea el dispositivo y sus tags. Las entidades salen de los tags igual que con cualquier tag. Los puntos nuevos están en la API de entidades, en las automatizaciones y en las pantallas Glass un minuto después.

Hay tres formas de que un dispositivo entre en HotLoop, y están pensadas para convivir:

| <span class="sr-only">Detalles</span> | Quién la inicia | Qué necesita |
|---|---|---|
| [Descubrimiento MQTT](/es/iot/mqtt-discovery/) | El dispositivo, anunciándose en un broker | Un publicador que hable uno de los formatos |
| [Descubrimiento de red](/es/iot/network-discovery/) | La red, por estar a la escucha | Nada del dispositivo; le dice lo que oyó y cómo podría hablar con él HotLoop |
| **Integraciones** (esta página) | Usted, con una dirección | Un dispositivo que responda a su propio protocolo |

Una integración nunca escribe en el dispositivo mientras se configura. Nada de lo que crea está armado. Un punto que se encontró es un punto del que nadie ha decidido todavía que se pueda mandar. Por eso todo tag que crea una configuración es de solo lectura hasta que alguien lo arma. Los tags se arman uno a uno en el editor de tags, como un tag de cualquier otro origen. Cuando una persona ha armado uno, se escribe por Safe writes como cualquier tag.

## Se incluyen cuatro integraciones, cada una probada contra un servidor real

| Integración | Protocolo | Verificada con |
|---|---|---|
| Servidor OPC UA (`opcua`) | [OPC UA](/es/iot/protocols/#opc-ua) | Un servidor OPC UA real |
| Dispositivo SNMP (`snmp`) | [SNMP](/es/iot/protocols/#snmp) | Un agente SNMP real, v1, v2c y v3 |
| Dispositivo BACnet/IP (`bacnet`) | [BACnet/IP](/es/iot/protocols/#bacnetip) | Una pila BACnet independiente |
| PLC CODESYS (`codesys`) | [CODESYS](/es/iot/protocols/#codesys) | CODESYS Control for Linux SL 4.22.0.0, con dos programas PLC reales, uno mucho más grande |

Se añaden más sobre este marco a medida que se pueden probar con un servidor real.

## Envíe las lecturas de HotLoop hacia fuera en vez de traer un dispositivo

Una integración trae un dispositivo. Para enviar las lecturas y los eventos de HotLoop a un broker Kafka, consulte [el flujo de eventos de la API Kafka](/es/iot/historian-targets/#api-de-kafka-flujo-de-eventos) en destinos del historiador. Cubre Apache Kafka y Redpanda con TLS, SASL, certificados de cliente, Kerberos y OAuth. Añade un registro de esquemas si usted tiene uno, con las lecturas en un tema y el registro del sistema en otro.

Para enviarlas como OPC UA PubSub (UADP sobre UDP), o para leer las de un publicador, consulte [OPC UA PubSub](/es/iot/protocols/#opc-ua-pubsub-uadp). Leer una es un dispositivo con el protocolo `opcua-pubsub`. No tiene flujo de configuración, porque un datagrama lleva posiciones de campos y no nombres.

## SNMP

Úsela para un conmutador, un SAI, una PDU, un medidor de energía o cualquier cosa que ejecute un agente SNMP. Las preguntas siguen la versión, y no hay comunidad por defecto:

* La versión 2c pide una comunidad.
* La versión 3 pide un usuario y solo las frases de paso que necesita su nivel de seguridad.

El sondeo recorre el grupo system, las tablas de interfaces, los recursos del host, la tabla de carga y las salidas extend de un agente SNMP. Esos son los objetos que HotLoop puede nombrar. El sondeo muestra cada uno con lo que el agente dijo que contiene ahora mismo. **Sugiere** los que quiere una persona que apunta a un dispositivo nuevo:

* El nombre, la ubicación y el tiempo en marcha del dispositivo, mostrado en segundos y no en las centésimas del agente.
* El estado operativo y los recuentos de errores de cada interfaz.
* Los contadores de bytes de cada interfaz, los de 64 bits cuando el agente los tiene.
* Los promedios de carga.
* Cualquier fila extend.

Las notas del sondeo dicen cuántos de los puntos sugeridos son contadores, porque un contador en un gráfico necesita una tasa.

Todo lo demás que tenga el agente sigue siendo legible. Configúrelo a mano como un tag cuya dirección es el OID. [El driver SNMP](/es/iot/protocols/#snmp) explica en qué se convierte un tag y qué pasa con un objeto que falta. También explica por qué una comunidad v2c incorrecta parece un dispositivo muerto.

La configuración solo lee. Un tag que usted arma se escribe con un SET de SNMP, por Safe writes: consulte [el driver SNMP](/es/iot/protocols/#snmp).

## BACnet/IP

Úsela para un controlador de automatización de edificios, un medidor, un termostato o cualquier cosa de la red IP que hable BACnet. Las preguntas son:

* La dirección del dispositivo.
* La instancia del dispositivo, si la conoce. HotLoop entonces rechaza que otro dispositivo responda en esa dirección.
* Desde qué tarjeta de red enviar, si la máquina tiene dos.

El sondeo pregunta al dispositivo quién es y lee su lista de objetos. Después lee:

* Cada objeto analógico, binario y multiestado que encuentra.
* Los valores entero, analógico grande, acumulador y cadena de caracteres.

De cada uno lee el nombre, la descripción, las unidades, el valor actual y los indicadores de estado. Muestra cada uno con lo que leyó ahora mismo, y sugiere los primeros cien. Las unidades llegan como una etiqueta y, cuando significan una, una clase de dispositivo. Por eso una entrada `degrees-celsius` es una temperatura en `°C`.

Las notas del sondeo dicen cuántos objetos informan de un fallo y cuántos están fuera de servicio. Un objeto con fallo se lee como malo hasta que el dispositivo lo borra. Un objeto fuera de servicio se lee como incierto, porque su valor es el que se le escribió. La descripción de un objeto multiestado lista sus estados, y su muestra enseña el estado además del número.

La configuración solo lee. Un tag que usted arma se escribe con WriteProperty, por Safe writes, con la prioridad que nombra su dirección. HotLoop no llega a un dispositivo que está detrás de un router BACnet. Consulte [el driver BACnet/IP](/es/iot/protocols/#bacnetip) para saber qué está cubierto y qué no.

## CODESYS

Úsela para un PLC que ejecuta un runtime CODESYS Control. Las preguntas son las de OPC UA. Son la dirección, la seguridad y un nombre de usuario y contraseña si la gestión de usuarios del PLC está activada. Otras tres son opcionales:

* La parte de la aplicación que se lista.
* Los nombres del PLC y de la aplicación.
* Cuántos elementos de un array se listan.

El sondeo se conecta al servidor OPC UA del runtime y encuentra el PLC y su aplicación. Lista las variables que exporta la aplicación (su Symbol Configuration) con los nombres que escribió el programador. Cada una viene con su tipo y si se puede escribir. Sugiere las variables propias de la aplicación y no los elementos de sus búferes. Sus notas dicen cuántos arrays listó en parte. A un PLC sin nada exportado se le dice cómo exportar algo.

Un dispositivo CODESYS se lee una vez por segundo. Es la frecuencia con la que el driver pide al servidor OPC UA del runtime que mire cada variable. Por eso una pantalla va como mucho un segundo por detrás del PLC. El valor por defecto propio del runtime es de cinco segundos, y eso es lento para una pantalla. Una bomba arranca y la página lo dice cinco segundos después. Cambie el intervalo de sondeo del dispositivo, o su `samplingIntervalMs`, para pedir más. El mínimo al que se somete todo dispositivo y los OperationLimits del servidor siguen aplicándose.

Añada `"dashboard": true` a la petición de configuración, y los puntos que conserve recibirán también una pantalla Glass. Lleva el nombre del dispositivo y tiene:

* Un encabezado.
* Una tendencia de los números que se mueven.
* Las alarmas del dispositivo.
* Una ficha de valor por cada punto, bajo un encabezado para su lista de variables. Es una primera pantalla hecha a partir del programa tal como está, y se edita como cualquier pantalla Glass. Nada en ella manda nada, y todo tag sigue siendo de solo lectura hasta que se arma.

Un PLC con un runtime que se reinicia o un programa nuevo descargado se recupera solo. Consulte [el driver CODESYS](/es/iot/protocols/#codesys).

## Tres llamadas le llevan de una dirección a un dispositivo con tags

Las dos primeras llamadas no guardan nada.

1. **Preguntar.** `GET /api/integrations` lista cada integración y sus preguntas. Cada pregunta tiene un tipo (`text`, `number`, `bool`, `choice` o `secret`), un valor por defecto y si es obligatoria. Cuando solo importa después de otra respuesta, tiene `showWhen`. Una pantalla se dibuja a partir de eso y de nada más, por lo que una integración nueva no necesita una pantalla nueva.
2. **Mirar.** `POST /api/integrations/{id}/probe` toma las respuestas y las comprueba. Se conecta al dispositivo real con el driver propio de la integración e informa de lo que es y de lo que tiene. El informe contiene un nombre sugerido, lo que el dispositivo dice de sí mismo y notas que conviene leer. También contiene cada punto encontrado como un registro con forma de tag, con una `sample` de lo que leyó. Puede compararla con el número de la pantalla propia de la máquina.
3. **Conservar.** `POST /api/integrations/{id}/setup` toma las mismas respuestas y los nombres de los puntos que se conservan.
   * Si no se nombra ninguno, conserva los marcados como `suggested`.
   * Crea el dispositivo y sus tags y recarga el runtime, así que el dispositivo queda habilitado y sondeando.
   * Una integración que puede componer una primera pantalla Glass (CODESYS) lo hace cuando la petición lleva `"dashboard": true`. Entonces responde con el id de la pantalla Glass.

La configuración vuelve a mirar el dispositivo en lugar de fiarse del sondeo. La idea que tiene un cliente de lo que encontró hace un minuto es una afirmación. Los puntos se comprueban contra el dispositivo tal como está cuando se crea. Un nombre que no está en él es un `400`, no un punto omitido, porque alguien lo pidió por su nombre.

Una configuración que falla a medias, con el dispositivo guardado y los tags no, elimina el dispositivo que acaba de crear. Un dispositivo que ya existe se rechaza con un `400` y nunca se sobrescribe. Para añadir puntos a un dispositivo que ya tiene, use su Explorar e Importar.

## Las respuestas se comprueban antes de intentar nada

El framework comprueba cada respuesta contra su pregunta antes de que la vea una integración, y comunica todos los problemas a la vez. Un formulario se arregla una vez, no una por cada error:

* Una pregunta obligatoria en blanco es «X es obligatorio».
* Un número debe ser un entero dentro del rango de la pregunta.
* Una opción debe ser una de sus opciones.
* Un bool debe ser un bool.
* Una respuesta a una pregunta que la integración no hace se rechaza, no se ignora. Un `pasword` mal escrito que se descarta sin una palabra es un dispositivo que no consigue iniciar sesión sin ninguna pista de por qué.
* Un secreto no puede ser el marcador `[redacted]` que muestra la API en lugar de uno guardado. Devolverlo guardaría el marcador como contraseña.
* Una pregunta que no se muestra (`showWhen`) se ignora y no es obligatoria.

Las credenciales se guardan como las de un dispositivo. Se sellan en reposo cuando HotLoop tiene una clave de sellado, y se ocultan en toda respuesta de la API y en todo error. Un sondeo nunca guarda lo que recibió.

## Un dispositivo que no responde recibe el mensaje propio del driver

La respuesta es un `502` con lo que salió mal, y dice «could not reach the device: ...» cuando no se conectó nada, y «connected, but could not list its points: ...» cuando se conectó y luego no respondió. Esa es la respuesta del dispositivo que hay que leer, no un fallo de HotLoop ni una petición incorrecta. Un puerto cerrado, una comunidad incorrecta o un cortafuegos terminan aquí, y el mensaje es el del propio driver.

## Quién puede sondear y configurar

Todo producto lleva dos permisos:

* `devices.write` para sondear y configurar, que llegan por la red desde la caja de HotLoop. Guardar un dispositivo también lo necesita.
* `devices.read` para listar.

Las rutas están en [la API HTTP](/es/iot/api/#integraciones).

## Añada una integración para un protocolo que pueda probar contra un servidor real

Una integración es un tipo de Go con tres métodos y una llamada `Register` en su `init`:

* `Info()` dice lo que es: id, nombre, el protocolo del driver, cómo pedir la dirección y las preguntas.
* `Configure()` convierte las respuestas comprobadas en una dirección y en el bloque de configuración propio del driver. Rechaza lo que una pregunta no puede expresar.
* `Discover()` llega al dispositivo real e informa de lo que hay en él.

Al arrancar, el framework rechaza una integración que no pueda ser una entrada del catálogo. Estos son los casos:

* Un id duplicado.
* Un protocolo que el modelo no declara.
* Una pregunta sin etiqueta.
* Una opción sin opciones.
* Un valor por defecto que no es una respuesta válida.
* Un `showWhen` que nombra una pregunta que no existe.

Una prueba también obliga a toda integración a usar un protocolo con un driver compilado.

Donde no hay un servidor real que ejecutar, no hay integración. La [hoja de ruta](/es/roadmap/) dice cuáles esperan hardware.
