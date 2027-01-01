---
title: "Descubrimiento MQTT"
description: "Apunte ESPHome, Zigbee2MQTT, Tasmota o un Shelly al broker y aparece solo, de solo lectura hasta que un admin lo acepta y arma cada punto."
---

:::note[Incluye lo que está por llegar]
Esta página también cubre algunas cosas más nuevas que HotLoop core 4.33.1, la última versión. Partes de ella pueden no estar en lo que tiene instalado. Las [notas de la versión](/es/releases/) dicen qué cambió.
:::

Apunte un dispositivo al broker de HotLoop y aparece. Sus sensores leen, sus interruptores muestran su estado, sus entidades tienen los nombres, unidades y clases que anunció. Nadie teclea una lista de tags.

El descubrimiento nunca ordena nada por sí mismo. Cada punto que crea es de solo lectura, y sigue así hasta que un administrador acepta el dispositivo. Entonces el administrador arma cada punto a mano, mirando el topic exacto al que irá el comando. Un dispositivo que se anuncia es un dispositivo que le dice qué es. Eso es útil. No le da derecho a accionar un relé de su planta.

Esa es la regla para una planta, y es la predeterminada. Una casa es el único lugar donde se invierte: vea [El perfil doméstico](#el-perfil-doméstico).

## El perfil doméstico

Una instalación doméstica (`profile: home` en el chart, `HOTLOOP_PROFILE=home`) no sigue la regla anterior. Acepta todos los dispositivos que encuentra y arma todos los puntos que aceptan un comando, cerraduras y puertas incluidas, y activa las escrituras (`HOTLOOP_ALLOW_WRITES` es true por defecto allí; un despliegue que dice false mantiene false).

Por qué. La regla es correcta donde alguien en una planta sabe cuál de los puntos de un dispositivo mueve acero. En una casa, quien enchufa la luz es quien habría hecho clic en aceptar y armar en ella, para cada punto de cada dispositivo, y a un propietario que tiene que buscar una pantalla antes de que "apagar la luz" funcione no se le ha dado un hogar. Así que una instalación doméstica controla todos los dispositivos que encuentra.

Lo que hace, exactamente:

- Todo dispositivo descubierto que se ha convertido en dispositivo (una fuente con `autoCreate`, como lo es el broker embebido) se acepta, como el actor `home profile`, a los pocos segundos de su primer anuncio.
- Todo punto de un componente que tiene un tópico de comando se arma, con la misma llamada al almacén que hace el editor de etiquetas, y aparece su entidad de control. Un sensor sin tópico de comando no tiene nada que armar y sigue siendo de solo lectura.
- Cada etiqueta se arma una sola vez. Un punto que una persona desactiva sigue desactivado, y un dispositivo que una persona aceptó por sí misma se le deja a ella.
- Cada una de estas acciones es una línea de auditoría sobre el dispositivo, "home profile armed N point(s)", y las escrituras en sí pasan por la misma puerta de escritura, con las mismas comprobaciones de rango y la misma auditoría que cualquier otra.

Lo que no cambia: una planta, una caja Edge y toda instalación sin el perfil mantienen la regla anterior. También mantienen `safety.allowWrites: false`. Lo que una persona puede ordenar sigue siendo cosa de los roles de HotLoop. Un niño sigue sin poder abrir la puerta, porque el rol solo contiene `light`, `fan` y `switch` ([Autenticación y usuarios](/es/iot/authentication/)). El perfil arma los puntos, y el rol de la persona decide quién puede usarlos.

## Qué dispositivos se anuncian solos

El formato es el de topics como `homeassistant/sensor/kitchen/power/config`. Lleva el nombre del proyecto que lo definió. HotLoop lo habla porque los fabricantes lo publican, y esa es toda la relación.

| Publicador | Cómo llega aquí | Contra qué lo probamos |
|---|---|---|
| **ESPHome** (su componente `mqtt:`) | por componente, activado por defecto, retenido | salida grabada de nodos reales (véase abajo) |
| **Zigbee2MQTT** | por componente, con plantillas en casi todo | salida grabada de instalaciones reales |
| **Tasmota** | su propio formato, abajo | salida grabada de nueve dispositivos reales |
| **Shelly** (Gen2, Gen3, Gen4) | ningún anuncio; se aprende de los estados que publica, abajo | salida grabada de quince conjuntos de mensajes reales y la documentación del fabricante |
| Cualquier otra cosa que publique el formato | lo mismo | las reglas del propio formato |

ESPHome se somete a grabaciones de nodos reales, igual que Zigbee2MQTT.

Las grabaciones son mensajes que publicó una instalación real. Quien la ejecutaba las capturó, con el fabricante, la versión y el dispositivo anotados y sin cambiar nada salvo los espacios en blanco del JSON.

## Tasmota

El Tasmota actual no publica el formato `homeassistant/`, porque su documentación dice que se eliminó de todas las compilaciones. Lo que publica, retenido, es lo suyo:

- `tasmota/discovery/<MAC>/config`: el dispositivo (su topic, su patrón de full topic, sus relés y luces, sus palabras de encendido y apagado, sus palabras de última voluntad);
- `tasmota/discovery/<MAC>/sensors`: lo que leen sus sensores en ese momento.

Ambos los escribe `TasDiscovery` en `xdrv_12_discovery.ino` de Tasmota (leído en arendst/Tasmota `development` 5c295fb, 2026-10-12). HotLoop convierte los dos en los mismos componentes que crea cualquier otro publicador. Todo lo que sigue es un único camino de código: la pantalla Discovered, aceptar, armar, Safe writes y la lectura. La MAC es la identidad del dispositivo. Un dispositivo que además se anuncia en el formato `homeassistant/` (un firmware antiguo con SetOption19) es el mismo dispositivo.

| Tasmota dice | HotLoop crea |
|---|---|
| un relé (`rl` 1) | un interruptor: lee `stat/<topic>/POWER` (`POWER1`, `POWER2` y así cuando hay más de uno), con las palabras de encendido y apagado del propio dispositivo; ordena `cmnd/<topic>/POWER[n]` con ON u OFF |
| una luz (`rl` 2) | una luz: encendido y apagado igual. Con un regulador, su nivel es la clave `Dimmer` de `tele/<topic>/STATE`, de 0 a 100, y se fija con `cmnd/<topic>/Dimmer` |
| cada número del mensaje de sensores | un sensor cada uno, leído de `tele/<topic>/SENSOR` por su ruta (`ENERGY` `Power`, `SCD40` `CarbonDioxide`), con la unidad y la clase que Tasmota da a ese nombre. La matriz de un medidor trifásico es un sensor por fase |
| su última voluntad | disponibilidad: `tele/<topic>/LWT`, con las palabras Online y Offline del propio dispositivo |

Los topics se construyen como los construye Tasmota: su full topic con `%prefix%` y `%topic%` rellenados. Un dispositivo cuyo dueño cambió el full topic lee y recibe comandos en los topics que realmente usa. Ejemplos son `tasmota/35D7A0/%prefix%/` y `bi/test/%topic%/%prefix%`.

HotLoop dice lo que no lee, en los problemas de la fuente, y nunca lo calla. Eso incluye persianas, una entrada de interruptor, un botón, un iFan y una cámara. También incluye los colores de una luz de color y el brillo de un dispositivo con más de una luz. Nada en las grabaciones muestra que alguno de ellos funcione, así que aquí nada afirma leerlos.

**Preguntar.** Tasmota informa de un relé cuando cambia y de todo cada cinco minutos. Por eso, cuando un dispositivo empieza a leerse, HotLoop envía un mensaje vacío a `cmnd/<topic>/POWER`. Tasmota responde con el estado de cada relé y no mueve nada. Sin él, un dispositivo que no ha cambiado lee desconocido hasta cinco minutos después de que HotLoop arranque. El mensaje está vacío y va a un topic que termina en `POWER`. Una fuente de solo escucha no envía nada.

**El brillo de una luz** llega con la telemetría de Tasmota, cada cinco minutos salvo que el `TelePeriod` del dispositivo sea más corto. No llega en el momento en que cambia. El encendido y el apagado llegan al instante.

**En cada broker** el formato es un interruptor (`tasmota` en el broker, en Settings, MQTT). Un broker añadido ahora lo tiene activado, y el broker integrado siempre lo tiene. Un broker que ya existía sigue escuchando exactamente como antes, así que se queda desactivado hasta que alguien lo active. Desactivado significa que HotLoop ni siquiera se suscribe a `tasmota/discovery/#` ahí.

Una configuración no es de fiar, como cualquier otra. HotLoop rechaza cada uno de estos casos con el motivo y no crea nada:

- un mensaje publicado bajo una MAC que no es la que nombra;
- un full topic sin `%topic%`, o con un comodín;
- un topic con una barra dentro;
- una palabra de encendido con una comilla dentro;
- una versión que no conoce.

 Un nombre de sensor con una comilla dentro nunca llega a una plantilla.

**Contra qué se probó.** Mensajes reales de nueve dispositivos, capturados de la propia consola de Tasmota:

| Grabación | Dispositivo | Fuente |
|---|---|---|
| esp32-8relay-13.4.0 | placa ESP32, 8 relés, Tasmota 13.4.0 | github.com/arendst/Tasmota/issues/20953 |
| esp32-zigbee-gateway-reboots-15.3.0.1 | ESP32 sin relés, tres arranques | github.com/arendst/Tasmota/issues/24487 |
| esp8266-sps30-scd40-airsensor-14.1.0 | sensor de CO2 y partículas, 14.1.0 | github.com/arendst/Tasmota/issues/24780 |
| esp8266-sps30-scd40-airsensor-15.4.0-invalid-json | la misma caja con 15.4.0, cuyo firmware publicaba JSON con una coma final | la misma incidencia |
| nous-a1t-energy-plug-14.5.0 | enchufe NOUS A1T con medición de energía | github.com/arendst/Tasmota/issues/23094 |
| olimex-esp32-poe-counter-custom-fulltopic-14.5.0 | contadores y un medidor trifásico, full topic cambiado | github.com/arendst/Tasmota/issues/23775 |
| shelly-dimmer2-15.3.0.3 | Shelly Dimmer 2 con Tasmota | github.com/arendst/Tasmota/issues/24560 |
| tuyamcu-energy-meter-custom-fulltopic-14.5.0 | medidor de energía TuyaMCU, full topic cambiado | github.com/arendst/Tasmota/issues/23165 |
| wemos-2relay-15.1.0.1 | dos relés, del registro de la propia consola del autor de Tasmota | github.com/arendst/Tasmota/issues/24006 |

Hoy esto se verifica contra grabaciones de la salida de dispositivos reales. Las grabaciones dejan fuera dos cosas. Una es el brillo, porque la línea `tele/STATE` del propio dimmer estaba corrupta en su registro de origen. Su clave `Dimmer` está en el `STATUS11` de la misma grabación, que Tasmota construye con la misma función. La otra es que se responda a la consulta de energía. Las grabaciones muestran la pregunta y la respuesta desde la consola de Tasmota. No muestran a HotLoop preguntando, así que ese paso no está probado aquí.

## Shelly

Un Shelly Gen2, Gen3 o Gen4 no anuncia nada. No hay un topic de configuración que esperar. Con MQTT activado y las notificaciones de estado activadas, el dispositivo publica el estado completo de cada componente en `<prefix>/status/<component>` cada vez que cambia. Los componentes son `switch:0`, `cover:0`, `light:0`, `input:0` y un `boolean:200` virtual. Su last will va en `<prefix>/online`. Así HotLoop conoce el dispositivo por lo que dice. Son los componentes que ha publicado, los campos que ha llevado cada uno y la MAC de su estado `sys`. El prefijo es por defecto el id del dispositivo (`shellyplus2pm-485519968144`), que es su modelo y su MAC. Un dispositivo con su prefijo por defecto no espera a `sys`. Un dispositivo con un prefijo que alguien escribió (`ShellyLichtGarten`) tiene que publicar `sys` primero. Hasta entonces HotLoop no puede distinguirlo de otro, así que los problemas de la fuente lo nombran y HotLoop no crea nada.

Lo aprendido se guarda por prefijo y solo crece. Un componente que se queda callado no se ha quitado. Un estado con menos contenido que el anterior no quita nada. Así que un reinicio no hace que un dispositivo pierda partes. Todo lo que viene después sigue el camino que toma cualquier otro publicador. Eso es la pantalla Discovered, aceptar, armar cada punto, Safe writes y la lectura.

| Shelly dice | HotLoop crea |
|---|---|
| `switch:n` con un `output` | un interruptor: lee `output` de `<prefix>/status/switch:n`; ordena `<prefix>/command/switch:n` con `on` u `off` |
| `light:n` | una luz igual, con `set,true` y `set,false`; con `brightness` en su estado, un nivel de 0 a 100, enviado como `set,true,<level>` |
| `cover:n` | una persiana: lee `state` (open, closed, opening, closing, stopped) y envía `open`, `close` y `stop`. Una persiana que dice `pos_control` está calibrada, así que también lee `current_pos` y se le envía `pos,<n>`; una que no lo está solo abre y cierra |
| `apower`, `voltage`, `current`, `freq`, `pf`, `aenergy.total`, `temperature.tC` en un switch, light o cover | un sensor cada uno, en W, V, A, Hz, Wh y grados C, con la clase que les da la documentación de Shelly |
| `input:n` | un sensor binario de su `state` |
| `devicepower:n`, `voltmeter:n`, `illuminance:n`, `presencezone:n` | sensores y sensores binarios de batería, alimentación externa, tensión, nivel de luz, presencia y número de objetos |
| `boolean:n`, `number:n`, `enum:n` (componentes virtuales) | sensores de solo lectura. Fijar un componente virtual es una llamada RPC, que esto no hace, y cada uno se dice en los problemas de la fuente |
| su última voluntad `online` | disponibilidad, con los `true` y `false` propios de Shelly |

La página MQTT del fabricante lista estos comandos en MQTT Control, y las pruebas obligan a HotLoop a ceñirse a esa lista. Un interruptor acepta `on`, `off` y `toggle`. Una luz acepta `set,<bool>,<brightness>`, y una cubierta acepta `open`, `close`, `stop` y `pos,<n>`. Cada uno es una escritura por la puerta, armada por una persona.

**Preguntar.** Un Shelly publica un componente cuando cambia, así que un dispositivo sin cambios leería desconocido hasta entonces. Cuando un dispositivo empieza a leerse, HotLoop envía `status_update` a `<prefix>/command`. La misma página dice que eso hace que el dispositivo publique el estado de sus componentes y no mueve nada. Es esa sola palabra, enviada a un topic que termina en `/command`, mientras una fuente de solo escucha no envía nada. Ocurre cada vez que empieza la lectura del dispositivo, así que armar varios puntos seguidos pregunta varias veces.

**Qué necesita el dispositivo activado.** Active MQTT, con la dirección del broker, y las notificaciones de estado (`status_ntf`), y para los comandos active el control (`enable_control`). El broker propio de HotLoop tiene un perfil de acceso `shelly`, con el nombre del prefijo del dispositivo. Permite que el dispositivo publique sus estados y oiga `<prefix>/command`, y nada más.

**Qué no lee.** Los problemas de la fuente lo dicen, y HotLoop nunca lo calla. Eso incluye un componente de un tipo que no se le ha mostrado. Ejemplos son `lora:100` en un Gen4 con el complemento LoRa, un `pm1` y un `em`. Incluye un interruptor o una cubierta que ha omitido el campo del que se lee. También incluye el ajuste de un componente virtual. Los eventos de entrada (una doble pulsación, una pulsación larga) llegan por el topic de notificaciones RPC, `<prefix>/events/rpc`. HotLoop no los lee, y lee solo el `state` de una entrada. Un prefijo con más de dos niveles (`home/garage/boiler`) no se escucha; uno o dos sí. No se envía nada por RPC.

**En cada broker** es un interruptor (`shelly` en el broker, en Settings, MQTT). Un broker añadido ahora lo tiene activado, y el broker integrado siempre lo tiene. Un broker que ya existía sigue escuchando exactamente como antes, así que se queda desactivado hasta que alguien lo active. Es un interruptor porque los topics en los que escucha, `+/status/+`, son amplios. Un broker que lleva otra cosa bajo `*/status/*` lo quiere desactivado. Desactivado significa que HotLoop no se suscribe a ellos ahí.

No es de fiar, como cualquier otro topic. HotLoop ignora cada uno de estos casos:

- un prefijo que no son letras, dígitos y `_.-`;
- un componente que no es `kind:number`;
- una carga útil que no es un objeto, o que pasa de 64 KiB;
- un dispositivo que dice tener más de 64 componentes;
- más de 512 dispositivos aprendiéndose a la vez.

Rechaza una estructura guardada bajo un prefijo que dice ser de otro.

**Contra qué se probó.** Quince conjuntos de mensajes reales y la documentación del propio fabricante.

| Grabación | Dispositivo | Fuente |
|---|---|---|
| plus-1-fw1.4.2-switch-rpc | Plus 1, firmware 1.4.2 | github.com/iobroker-community-adapters/ioBroker.shelly/issues/1055 |
| plus-2pm-cover-mode | Plus 2PM como persiana enrollable, calibrada | el mismo repositorio, issues/1088 |
| 1pm-mini-gen3-fw2.0.0-switch | 1PM Mini Gen3, 2.0.0 | el mismo, issues/1592 |
| 2pm-gen3-fw2.0.1-beta3-switch | 2PM Gen3, 2.0.1-beta3, dos canales | el mismo, issues/1627 |
| 2pm-gen4-lora-addon | 2PM Gen4 con el complemento LoRa | el mismo, issues/1349 |
| plug-s-gen3-fw2.0.1-beta1-switch | Plug S Gen3 | el mismo, issues/1594 |
| pro4pm-gen2-fw2.0.1-switch-set | Pro 4PM, 2.0.1, con la MAC del autor ocultada | el mismo, issues/1640 |
| pro-dimmer-2pm-fw1.3.0-light | Pro Dimmer 2PM | el mismo, issues/974 |
| dimmer-gen3-light-sys | Dimmer Gen3 | github.com/enesbcs/shellyteacher4domo/issues/65 |
| pill-gen3-fw1.8.99 | Pill, 1.8.99, con un voltímetro | el repositorio de ioBroker, issues/1232 |
| presence-gen4-fw2.1.99-dev | Presence Gen4, tres zonas | el mismo, issues/1228 |
| frankever-sprinkler-virtual-components | un controlador de riego con prefijo propio, componentes virtuales | el mismo, issues/1207 |
| official-docs-component-status | los ejemplos de componentes del fabricante: Plus 1PM, Plus 2PM, H&T, Pro 1, WDUS | shelly-api-docs.shelly.cloud |
| official-docs-mqtt-control | los comandos MQTT Control del fabricante | el mismo |
| official-docs-mqtt-page, official-docs-notifications | la página MQTT del fabricante y sus ejemplos de notificaciones | el mismo |

Dos de ellos no se pueden construir como dispositivo, y las pruebas lo dicen. El prefijo del Pro 4PM lleva el tachado de quien lo publicó (`xxxx`) y ningún `sys`. El de la luz del jardín es un prefijo propio, también sin `sys`. Ambos esperan a su MAC, como haría uno real.

**Esto se verifica contra grabaciones y la documentación, no contra un Shelly en el banco.** Todavía no hay ninguno aquí, así que los estados son lo que publicaron dispositivos reales. Los topics que lee HotLoop son topics que usaron esos dispositivos. Los comandos están en las formas que documenta el fabricante. Las grabaciones no muestran un comando moviendo un relé ni una cubierta yendo a una posición. Tampoco muestran la respuesta a `status_update`. Cuando haya un Shelly en el banco, esas son las tres cosas que probar primero.

## Qué ocurre cuando algo se anuncia

1. **Aparece.** En el broker integrado, un dispositivo que se anuncia es un dispositivo de HotLoop enseguida. Tiene el protocolo `mqtt` y no está colocado en el árbol. Se nombra con lo que él mismo se llamó (`kitchen-plug`, y luego `-2` si hay colisión). Lee. Sus tags se nombran con lo que anunció (`power`, `relay`). Sus entidades reciben el nombre, la clase de dispositivo, la clase de estado, la unidad, la categoría y el icono que les dio la configuración. Una entidad que la configuración marca como desactivada por defecto empieza desactivada.
2. **Nada está armado.** Cada tag se crea de solo lectura. Un interruptor, un número o un texto recibe su entidad de control al instante, sin armar (`armed: false`). Una pantalla o una automatización puede nombrar `switch.kitchen_plug_relay` desde el primer día. Empieza a funcionar en el momento en que una persona arma el punto, y no antes.
3. **Un admin decide.** Devices, Discovered. La página muestra quién lo anunció (en el broker integrado, el acceso y el id de cliente que publicaron su configuración). Lista cada componente que crearía el dispositivo y cada topic que lee. Da cada topic de comando completo y en qué fijarse:

   - un topic de comando fuera de los topics que lee el componente (una "lámpara" cuyos comandos van a `cmnd/boiler/POWER`);
   - un topic de comando dentro del prefijo de descubrimiento, o uno que otro dispositivo también reclama;
   - una configuración que pide comandos retenidos, porque un comando retenido se repite cada vez que el dispositivo se reconecta;
   - plantillas que HotLoop no puede evaluar, y claves de configuración que el formato no define.

   **Accept** lo mantiene leyendo y hace que sus puntos se puedan armar, uno a uno, en el editor de tags. No arma nada. Si el dispositivo sugirió un área y un nodo del árbol tiene exactamente ese nombre, el diálogo de aceptar lo rellena. Un publicador no se archiva solo bajo Boiler Room; eso lo hace una persona al aceptar. **Ignore** descarta el dispositivo, los tags y las entidades (el historial se queda, como el de cualquier dispositivo) y lo mantiene descartado cuando vuelve a anunciarse. Borrar un dispositivo descubierto es lo mismo que ignorarlo, porque uno que sigue anunciándose simplemente volvería.

## Qué pasa cuando un dispositivo cambia su anuncio

**Un acceso distinto se retiene para revisión, diga lo que diga.** En el broker integrado, un dispositivo recuerda el acceso con el que fue aceptado. Si otro acceso anuncia el mismo dispositivo, se retiene para revisión, con los dos accesos lado a lado. Eso vale incluso cuando la configuración es palabra por palabra la misma, y el registro recibe una advertencia. O alguien movió el dispositivo a un acceso nuevo, o un acceso está anunciando un dispositivo que no es suyo. Con Apply, el nuevo acceso pasa a ser aquel desde el que se acepta. Con Reject, ese acceso que anuncia lo mismo sigue rechazado.

**Una configuración que cambia bajo un dispositivo aceptado se retiene para revisión.** La configuración aceptada sigue funcionando. La pantalla Discovered muestra el cambio campo por campo, en uso frente a anunciado, y un admin lo aplica o lo rechaza. Una unidad que pasa de °C a °F es como un número equivocado gana una cara de confianza. También lo es un topic de estado apuntado a otro sitio. Aplicar un cambio nunca cambia si un punto está armado: eso fue decisión de una persona y lo sigue siendo.

Una actualización de firmware, un nombre de dispositivo nuevo, un modelo nuevo o un icono distinto se aplican solos. Nadie debería tener que pulsar nada por un cambio de versión.

Antes de que nadie acepte un dispositivo, el anuncio más reciente siempre se aplica: todavía nadie ha construido sobre él.

**Una configuración vacía retira un componente.** Sus puntos leen malo, con "withdrawn by the publisher at 14:02", y no se borra nada. Una alarma sobre ese punto conserva su objetivo y dice por qué lee malo. Si el mismo componente vuelve, se restablece. Hasta que envía un valor nuevo, lee "announced again after a withdrawal; waiting for its next value". Nunca hace pasar por actual el valor de antes de irse. Un dispositivo que nadie aceptó y que retira todos sus componentes desaparece, porque nadie construyó sobre él.

**Cuando Zigbee2MQTT renombra un dispositivo**, borra sus topics de configuración antiguos y anuncia otros nuevos con los mismos ID únicos. HotLoop identifica los componentes por el ID único. Así que es una retirada y un restablecimiento con un segundo de diferencia, y no se pierde nada.

## Cómo lee un dispositivo descubierto

Un estado pasa por la plantilla de valor del componente, si la tiene, y luego por la correspondencia propia del componente: un sensor binario usa `payload_on`/`payload_off` (`ON`/`OFF` por defecto). Un interruptor usa `state_on`/`state_off`. Un número se lee como número, y un select se lee como una de sus opciones. **Todo lo que no encaja es una lectura mala con el motivo**, mostrado en la ficha:

- `"CLOSE" is neither payload_on "CLOSED" nor payload_off "OPEN"`
- `value_json has no key 'temperature'`
- `"unavailable" is not a number`
- `the publisher sent no value` (envió `None`, `null`, nada o `unknown`)
- `no update for 300 s (expire_after)`

El primero es real: Zigbee2MQTT 1.41.0 anuncia así el sensor de ventana de un Avatto TRV07. Quien lo capturó abrió una incidencia porque la ventana nunca aparecía. HotLoop lo muestra como malo y dice por qué en lugar de adivinar.

**La disponibilidad** es el enlace del dispositivo, no una lectura. Mientras el dispositivo dice que está offline en su topic de disponibilidad, aparece desconectado. Lo dice con sus propias palabras: "the device says it is offline (plug/status = offline)". Sus entidades no están disponibles. Hasta que llega el primer mensaje de disponibilidad, un dispositivo con disponibilidad configurada no está disponible. Es la regla del formato, y es la correcta. La sesión del broker no se derriba por eso: se comparte con todos los demás dispositivos de ese broker.

`expire_after` hace que un valor sea malo tras esos segundos sin actualización. `off_delay` apaga un sensor binario tras esos segundos. La configuración dice que el dispositivo nunca envía el apagado. Los atributos JSON llegan a la entidad, hasta 64 claves y 8 KiB. Los atributos propios de HotLoop (`friendly_name`, `source`, `armed` y el resto) siempre ganan.

Un componente sin topic de estado lee mal para siempre. HotLoop nunca supone un estado a partir de un comando.

## Arme un comando, punto por punto

No se ordena nada hasta que se cumplen tres cosas, en este orden:

1. **Una persona aceptó el dispositivo.** Hasta entonces el editor de tags no arma un punto de él, y dice "accept the device first". Safe writes también rechaza sus comandos, así que una fila editada a mano o una copia de seguridad antigua con puntos armados no llega a ninguna parte.
2. **Una persona armó el punto**, en el editor de tags, de uno en uno. Antes de la casilla, el editor dice adónde van los comandos y qué envían: "Commands go to `plug/relay/set`, sending ON or OFF."
3. **Safe writes deja pasar el comando**, como cualquier otra escritura. Eso exige escrituras activadas y el interruptor MCP para un agente. También exige el rango del tag, las comprobaciones propias de la entidad y una sesión activa. La llamada se audita con su id de llamada, rechazada o no, y la prueba en seco hace exactamente las mismas preguntas.

Lo que sale es lo que dice la configuración. Un interruptor envía `payload_on` y `payload_off`, un botón envía `payload_press` y un select envía la opción. Un número o un texto envía el valor. Un entero sale como entero (`5`, no `5.0`), y la plantilla de comando de la configuración se aplica cuando la tiene. Un botón se pulsa una vez. Su "soltar" sería un segundo comando que el dispositivo nunca pidió, así que un botón descubierto es de un solo disparo.

Una luz recibe `payload_on`/`payload_off`, y una luz con esquema JSON recibe `{"state":"ON"}`. El brillo va a su topic de comando de brillo, en porcentaje, escalado al `brightness_scale` propio de la luz y redondeado. Una luz con esquema JSON recibe `{"state":"ON", "brightness":128}`. Una cubierta recibe `payload_open`, `payload_close` o `payload_stop`. También recibe una posición, escalada de porcentaje a su propio `position_closed`..`position_open` mediante `set_position_template`. Una válvula recibe sus cargas de abrir y cerrar. Una que informa una posición recibe además `position_open` y `position_closed`, una posición en su topic de comando y `payload_stop` una vez. El stop de una válvula descubierta es de un solo disparo, como un botón. Una carga que la configuración desactiva con `null` es un comando que la puerta rechaza, con el motivo. Una cubierta sin stop es una de ellas.

La puerta rechaza un comando, con el motivo, cuando:

- nadie ha aceptado el dispositivo;
- el broker en el que está es de solo escucha;
- el publicador retiró el componente;
- su plantilla de comando está fuera del subconjunto ("command template not supported: filter `regex_replace` is not supported at column 12"). Nunca es "enviar el valor sin procesar";
- su configuración no tiene topic de comando;
- su configuración no tiene carga para lo que se pidió. Ejemplos son un stop en una cubierta cuya configuración dice `payload_stop: null`. Otros son una opción que un select no tiene y un brillo por encima del 100 %. La carga se renderiza en la comprobación, así que la prueba en seco también dice que no.

**Los comandos retenidos siguen a la configuración.** Si una configuración pide `retain: true`, HotLoop publica retenidos los comandos de ese componente. Lo dice en cada lugar donde una persona decide sobre ello. La pantalla Discovered lo marca, y el editor de tags lo dice con palabras claras. Entienda lo que eso significa antes de armar uno. El broker guarda el último comando y se lo entrega al dispositivo cada vez que se reconecta. Eso puede ser a las tres de la madrugada, sin que nadie toque nada. El comando pasó igualmente por la puerta y sigue en el rastro de auditoría con un nombre. Solo que vuelve a ocurrir.

No existe en ninguna parte un "publish this to that topic": ni en automatizaciones, ni en scripts, ni en MCP. Sería una puerta lateral alrededor de la puerta con un nombre más amable. En el código, dos cosas en discovery publican: la escritura del driver, a la que solo llega la puerta, y el nacimiento. Una prueba de guarda comprueba los tipos del paquete del driver. Hace fallar la compilación si cualquier otra cosa llama a cualquiera de las dos, y un desvío plantado prueba que la prueba muerde.

## Plantillas

Sin Python, sin motor Jinja. Cubre búsquedas, un condicional, un dict usado como tabla de consulta y unos pocos filtros. Sin bucles, así que una plantilla cuesta lo que cuesta su longitud.

`{% set name = value %}` está incluido, y solo esa forma. Zigbee2MQTT escribe el modo de cada termostato como `{% set values = {'manual':'heat', ...} %}` y luego lo busca. No se puede confiar en un termostato cuyo modo no se puede leer. No hay namespace, ni desempaquetado, ni forma de bloque. `.keys()` está incluido, pero solo como lado derecho de `in`, porque ahí es donde esas plantillas lo usan.

| <span class="sr-only">Detalles</span> | <span class="sr-only">Detalles</span> |
|---|---|
| Estructura | texto, `{{ expr }}`, `{% if %}` / `{% elif %}` / `{% else %}`, `{% set name = value %}`, `{# comments #}`, control de espacios con `-` |
| Variables | plantillas de valor: `value`, `value_json` (solo cuando la carga es JSON), `entity_id`, `name`; plantillas de comando: `value`, `entity_id`, `name` |
| Expresiones | literales, `.attr`, `['key']`, `[0]`, rebanadas, `+ - * / // % **`, `~`, comparaciones, `and or not`, `in`, `x if c else y`, `.get(key, default)` en un mapa, `in mapping.keys()` |
| Pruebas | `defined`, `undefined`, `none`, `number`, `integer`, `float`, `boolean`, `string`, `mapping`, `sequence`, `true`, `false`, `eq`, `ne`, `lt`, `le`, `gt`, `ge`, `in`, `odd`, `even`, `divisibleby` |
| Filtros | `float`, `int`, `round`, `bool`, `default`/`d`, `string`, `lower`, `upper`, `capitalize`, `title`, `trim`, `replace`, `truncate`, `abs`, `length`/`count`, `min`, `max`, `tojson`, `to_json`, `from_json`, `is_defined`, `iif` |
| Funciones | `float()`, `int()`, `bool()`, `iif()`, `min()`, `max()` |

Donde el formato documenta un filtro de forma distinta al Jinja estándar, HotLoop sigue al formato. El que importa: **`float` e `int` sin valor por defecto fallan** ante algo que no es un número. El Jinja estándar devuelve `0` en silencio. Es el cero que dice que el depósito está vacío cuando el sensor dejó de responder.

Los valores se representan como los representa el `str()` de Python, porque contra eso se escribieron las configuraciones de todos los publicadores: `True`, `None`, `21.0` sigue siendo `21.0`. No es cosmético. El sensor de contacto de Zigbee2MQTT anuncia `payload_on: false` y coincide con el `False` representado.

**Una clave ausente es un error salvo que la haya tratado.** Sin `temperature` en la carga, `{{ value_json.temperature }}` es una lectura mala que lo dice. Nunca es una cadena vacía. Use `default`, `is defined` o un simple `{% if value_json.x %}` para tratarlo.

**Fuera del subconjunto, se rechaza cuando llega la configuración**, con el lugar: "value template not supported: filter `regex_findall_index` is not supported at column 12". El componente se crea igualmente, para que vea que existe, y lee malo con ese motivo. No hay renderizado parcial de mejor esfuerzo ni un "use la carga sin procesar". Se rechazan dos plantillas reales. Una es `now()`, porque su valor depende de cuándo la evaluó HotLoop, no del dispositivo. La otra es una plantilla de evento de Zigbee2MQTT que construye patrones regex con namespaces y `regex_findall`.

Límites: 4 KiB de plantilla, anidamiento de 32 niveles, 64 KiB de salida y enteros de 64 bits. Un desbordamiento es un error, nunca una vuelta.

Los propios filtros del formato, que no son Jinja estándar, tienen casos escritos a mano que citan el comportamiento documentado al que cada uno nos obliga. Cada plantilla de las grabaciones tiene que analizarse.

## Qué construye HotLoop a partir de qué

| Componente | Tag | Entidades |
|---|---|---|
| `sensor` | `float` cuando tiene unidad, clase de estado o una clase de dispositivo numérica, si no `string` | sensor |
| `binary_sensor` | `bool` | binary_sensor |
| `switch` | `bool` | binary_sensor, y una entidad de control switch, sin armar |
| `number` | `float`, con el `min`/`max` de la configuración como rango del tag | sensor, y una entidad de control number, sin armar, con mínimo, máximo y paso |
| `text` | `string` | sensor, y una entidad de control text, sin armar |
| `select` | `string`, que lee solo una de sus opciones | sensor, y un select con las opciones de la configuración, sin armar |
| `button` | `string`, que acepta una pulsación y no lee nada | un botón de un solo disparo, sin armar (la entidad de lectura del propio tag se crea oculta) |
| `light` | `bool` encendido/apagado; `float` brillo de 0 a 100 % cuando lo tiene | una luz, sin armar |
| `cover` | `string` de estado, que también acepta `open`, `close` y `stop`; `float` posición de 0 a 100 % cuando la tiene | una persiana, sin armar |
| `valve` | `string` de estado; `float` posición de 0 a 100 % si informa de una; `bool` de comando (abrir o cerrar) y `bool` de parada, ordenados y nunca leídos | una válvula, sin armar, con su parada de un solo disparo |
| `event` | `string`, el tipo de evento | un evento |
| `device_automation` (un disparador) | `string`, `<type>_<subtype>` cuando llega su carga | un evento, uno por disparador |
| `lock` | `string`, leído con sus propias palabras y que acepta `lock`, `unlock`, `open` | una cerradura, sin armar |
| `fan` | `bool` encendido/apagado; `float` velocidad de 0 a 100 %; `string` preajuste y dirección; `bool` oscilación, cada uno cuando lo tiene | un ventilador, sin armar |
| `siren` | `bool` | una sirena, sin armar |
| `scene` | `bool`, una pulsación | un botón de un solo disparo, sin armar |
| `notify` | `string`, un mensaje, ordenado y nunca leído | un notificador, sin armar |
| `update` | `string` de versiones instalada y más reciente | una actualización: activa cuando difieren. Su comando de instalación nunca se envía |
| `device_tracker` | `string`, `home`, `not_home` o una zona | un rastreador |
| `tag` | `string`, el id del tag cuando se escanea uno | un evento |
| `climate` | `string` de modo; `float` de consigna, consignas baja y alta y consigna de humedad, cada una con el `min_temp`/`max_temp` de la configuración (o `min_humidity`/`max_humidity`) como rango; `float` de temperatura y humedad de la sala; `string` de modos de ventilador, oscilación y preajuste y de acción; `bool` de encendido, ordenado y nunca leído; cada uno cuando lo tiene | un termostato, sin armar |
| `humidifier` | `bool` encendido/apagado; `float` consigna de humedad en su rango; `string` de modo y acción; `float` de humedad de la sala | un humidificador, sin armar |
| `water_heater` | `string` de modo; `float` consigna en su rango y temperatura actual; `bool` de encendido, ordenado y nunca leído | un calentador de agua, sin armar |
| `alarm_control_panel` | `string` de estado, leído con las palabras del formato y que acepta las acciones que lista su `supported_features`, cada una con su propia carga | un panel de alarma, sin armar |
| `vacuum` | `string` de estado, que acepta las acciones que lista su `supported_features`; `float` de batería; `string` de velocidad del ventilador, cada uno de su estado JSON | una aspiradora, sin armar |
| `lawn_mower` | `string` de actividad; `bool` de iniciar el corte, pausar y volver a la base, cada uno una pulsación en su propio topic, ordenado y nunca leído | un cortacésped, sin armar |
| `camera` | `string`, un hash corto de la última imagen; la imagen en sí se guarda en memoria | una cámara |
| `image` | lo mismo, para una imagen en `image_topic`; o `string`, la URL de `url_topic` | una imagen |

Una luz, una cubierta, una válvula, un evento, un disparador y las filas que siguen ocultan las entidades propias de los tags. La cosa es una sola entidad en las pantallas. Cada tag se sigue armando por separado. Así, una cubierta de cuya posición usted se fía y de cuyo abrir y cerrar no, puede ser exactamente eso. Una cosa que gana un valor después de aceptarse es un cambio para revisión. Un ejemplo es un firmware que empieza a informar un brillo. Cuando una persona aplica el cambio, la entidad recibe el rol junto con el tag.

Los mensajes de estado de una luz con esquema JSON se combinan, porque el esquema envía lo que cambió. Un mensaje con solo un brillo, o el `last_seen` de Zigbee2MQTT solo, deja la luz encendida. Su color, temperatura de color y efecto se muestran como atributos y no se comandan. Encendido, apagado y brillo se comandan. La pantalla Discovered lo dice para una luz con color. Los topics de color de una luz de esquema por defecto son iguales: no se leen, no se comandan y se listan. El esquema de plantilla no se admite y lo dice. La inclinación de una cubierta no se lee ni se comanda, y lo dice.

Un disparador de dispositivo se activa solo con su propio `payload`: Zigbee2MQTT pone todas las acciones de un botón en un topic, y cada disparador es una de ellas. Un disparador sin `payload` se activa con cualquier cosa en su topic.

La velocidad de un ventilador se lee en el `speed_range_min`..`speed_range_max` propio de la configuración, como hace el formato. El primer paso por encima de apagado es el primer porcentaje. Un nivel que la configuración dice que no puede darse es una lectura mala que lo dice. Un ventilador ESPHome que anuncia cuatro pasos e informa 25 es uno, y nunca se lee como 625 por ciento.

La pantalla Discovered lista cada topic al que pueden ir los comandos de un componente. Eso incluye el topic de brillo de una luz y el topic de velocidad de un ventilador, además del principal. Marca cada topic que queda fuera de lo que lee el componente, dentro del prefijo o reclamado por otro dispositivo.

El rango de consigna de un termostato o un calentador de agua es el de la propia configuración. Cuando la configuración no da ninguno, se aplica el del formato. Son 7 a 35 °C para un termostato y 43,3 a 60 °C para un calentador de agua. Está en °F cuando la configuración dice `temperature_unit: F`. Es el rango del tag. Así, la puerta rechaza 31 °C a una válvula de radiador que llega hasta 30, antes de enviar nada. Sus modos son la lista de la configuración, y un modo que no lista se rechaza igual. Las pantallas ofrecen exactamente esos, y cuando un cambio aplicado trae un modo nuevo, las pantallas también lo reciben.

El `code` de un panel de alarma es lo que la pantalla de un consumidor pide antes de enviar nada. En HotLoop, la puerta decide quién puede armar o desarmar. Una persona arma el tag y cada comando se audita, así que la acción sale como dice la configuración. Un panel cuya plantilla de comando quiere el código (`{{ code }}`) no se puede comandar: HotLoop no tiene un código que poner ahí, y la pantalla Discovered lo dice. El `send_command_topic` de una aspiradora no se usa: un comando arbitrario es exactamente lo que HotLoop no puede comprobar contra la configuración.

La imagen de una cámara o de un image se guarda en memoria, la más reciente por componente, hasta 4 MiB. La sirve `GET /api/entities/{entity_id}/image`. HotLoop la conserva solo cuando los bytes son un JPEG, PNG, GIF o WebP, diga lo que diga el `content_type` de la configuración. Un SVG ejecuta script, y una "imagen" que ejecuta script en quien abra la pantalla Glass es un agujero. Su tag guarda un hash corto, así que el historial dice cuándo cambió la imagen sin una base de datos llena de JPEG. Un image anunciado por URL es un enlace, que HotLoop solo muestra cuando es http o https y nunca descarga. Un servidor que descarga cualquier dirección que un dispositivo nombre se puede apuntar a cualquier cosa de la red. Ninguno de los dos se registra en el diario; una cámara cambia cada segundo y tag_history ya tiene cada cambio.

Cada componente que define el formato se convierte en algo. Un componente que no define (un `kettle`) se guarda con lo que anunció y se lista como que no crea nada. El formato no tiene componente de fecha, hora ni fecha y hora, así que esta lista tampoco.

Los ID de entidad son de HotLoop, hechos con el dispositivo y el tag. HotLoop ignora el `object_id` y el `default_entity_id` de una configuración, porque una configuración no elige su propio nombre. Una hostil elegiría `switch.boiler_main` en el espacio de nombres de HotLoop.

## Todo anuncio es de poco fiar hasta que una persona lo acepta

Todo lo que dice una configuración vino de quien pueda publicar en el prefijo. Por eso:

- los nombres y textos tienen un tope y se les quitan los caracteres de control, y la pantalla los muestra como texto, nunca como HTML;
- HotLoop rechaza un topic con comodín, un topic `$` y una `~` sin base donde ponerla. Da el motivo;
- HotLoop rechaza una configuración de más de 64 KiB. Un dispositivo tiene como máximo 512 componentes, y como máximo 256 dispositivos esperan una decisión en un broker. Los mensajes de configuración por encima de 200 por segundo se descartan y se cuentan. Cada rechazo se cuenta y se muestra en la pantalla Discovered, nunca se descarta sin una palabra;
- HotLoop se suscribe a `<prefix>/+/+/config` y `<prefix>/+/+/+/config`, nunca a `#` bajo el prefijo. Un topic profundo perdido no puede hacer que analice nada;
- una carga de estado de más de 256 KiB, o que no sea UTF-8, es una lectura mala.

Con conexiones anónimas en el broker integrado, cualquiera en la red puede anunciar dispositivos y publicar en cualquier topic de comando. La pantalla Discovered lo dice en rojo. Dé a cada dispositivo su propio acceso, creado en HotLoop a partir de su perfil y con el nombre de su topic ([El broker MQTT integrado](/es/iot/broker/)). Entonces puede anunciarse a sí mismo y nada más, y no puede tocar el topic de comando de otro dispositivo.

## Configure el lado del broker

Discovery corre en el broker integrado (vea [el broker MQTT integrado](/es/iot/broker/)), activado por defecto siempre que el broker lo esté. El cliente propio de HotLoop inicia sesión con un acceso creado en cada arranque y guardado solo en memoria. No hay nada que configurar y nada en una copia de seguridad que pueda filtrarse. Publica una sola cosa propia, el nacimiento (`<prefix>/status` = `online`). Los publicadores que lo escuchan se anuncian de nuevo.

| Variable | Por defecto | <span class="sr-only">Detalles</span> |
|---|---|---|
| `HOTLOOP_BROKER_DISCOVERY` | `true` | Escuchar anuncios en el broker integrado |
| `HOTLOOP_BROKER_DISCOVERY_PREFIX` | `homeassistant` | El prefijo de topic bajo el que llegan |

Un cliente por broker, `hotloop-disc-embedded`, compartido por el oyente y el driver de cada dispositivo descubierto. Un ayudante `--mcp-stdio` no abre ninguno. Un segundo cliente con el mismo id echaría al del Gateway del broker cada pocos segundos. Con varias réplicas sobre una base de datos, solo escucha la que tiene el bloqueo de discovery.

## Use un broker distinto al de HotLoop

Muchas plantas ya tienen un broker: un Mosquitto que es el UNS, el que trajo una caja Zigbee2MQTT, y HotLoop también escucha esos. Vaya a Settings, MQTT, y añada un broker. Toma un id, que nombra al broker en cada dispositivo que vino de él. También toma la dirección del broker, un acceso y el prefijo bajo el que anuncian sus publicadores. El broker no tiene que estar activado, y HotLoop no necesita el integrado para hacer esto.

Tres cosas son distintas del broker propio de HotLoop:

- **Los dispositivos esperan en la bandeja.** Un broker de planta ocupado puede mostrar trescientos dispositivos nuevos antes del almuerzo. Por eso un dispositivo anunciado aparece en la pantalla Discovered, sin nada creado y sin nada leyendo, hasta que alguien lo acepta. Entonces se crea, lee, y sus puntos se pueden armar como cualquier otro. Un broker en el que confía lo bastante como para dejar que le vuelque todo se puede poner en "devices appear on their own".
- **Sin last will.** HotLoop se conecta sin uno. Un will `offline` en un broker compartido diría a todos los demás publicadores que algo se fue. Solo sería HotLoop. Las pruebas comprueban el propio paquete CONNECT y cortan la conexión para probar que no se dice nada.
- **Sus ACL son suyas.** HotLoop no puede ver quién publicó qué en el broker de otro. Así que allí no hay "announced by login". Lo que cada acceso puede tocar es asunto de ese broker. Dé a HotLoop un acceso que lea el prefijo y los topics de los dispositivos que acepta. Escribe el nacimiento y los topics de comando, y nada más. Para Mosquitto:

  ```
  user hotloop
  topic read homeassistant/+/+/config
  topic read homeassistant/+/+/+/config
  topic write homeassistant/status
  # the devices you accept, for example a Zigbee2MQTT bridge:
  topic read zigbee2mqtt/#
  topic write zigbee2mqtt/+/set
  ```

**Listen-only** es para un broker en el que HotLoop no debe hablar: el UNS de producción, la planta de otro. HotLoop nunca publica nada allí, ni un nacimiento ni un comando. Es la regla de la sesión, no de la pantalla, porque su publicación rechaza. Safe writes rechaza todos los comandos a sus dispositivos con "the broker plant-uns is listen-only". Eso incluye una prueba en seco, y vale incluso para un dispositivo que alguien aceptó y un punto que alguien armó. Su acceso no necesita más que líneas `topic read`.

La contraseña se sella con la clave de credenciales de dispositivo (`HOTLOOP_SECRET_KEY_FILE`), como la de una consola UniFi. Nunca vuelve a salir de la API. Sin clave, un broker con contraseña se rechaza, no se guarda en claro. Una copia de seguridad la lleva sellada y se restaura bajo la misma regla que las credenciales de un dispositivo ([Copias de seguridad y restauración](/es/iot/backup/)). Un broker cuya contraseña no se puede abrir aparece en la lista, sin conectar, y dice por qué.

Cambie un broker y el oyente y cada dispositivo suyo se reconectan con los nuevos ajustes. Desactive uno y sus dispositivos se quedan, leyendo mal y diciendo que su broker no está en ejecución aquí. Eliminar uno se lleva consigo la bandeja, y se rechaza, nombrándolos, mientras sigan existiendo dispositivos que alguien aceptó de él.

## Ejecute discovery en un Relay

Un Relay también descubre, con el mismo código. No tiene base de datos donde guardar una decisión ni pantalla donde tomarla. Así que toma lo que oye, lo lee y lo reenvía por Sparkplug. Nada de lo que encuentra se puede armar, porque sus tags son de solo lectura y sus dispositivos nunca se aceptan. El Relay no tiene ninguna ruta de escritura. Nombre los brokers en su archivo de dispositivos; vea la [referencia de Relay](/es/relay/reference/#discovery-41810). Un dispositivo que quiera comandar toma el otro camino. Lo acepta y lo arma en un Gateway, en un archivo que el Gateway envía. Olvida lo que oyó cuando se detiene, y lo vuelve a oír del broker.

## Reinicios y repeticiones

Los dispositivos aceptados funcionan desde sus filas de dispositivo. HotLoop no necesita ni un solo mensaje retenido para volver a arrancar con su planta.

El broker integrado no conserva nada tras un reinicio, así que después "falta" cada configuración. **Una configuración ausente no es una retirada**: solo lo es una vacía explícita. Cualquier otra cosa retiraría toda la planta cada vez que la caja se reinicie. Hasta que un dispositivo envía su siguiente estado, sus entidades leen desconocido. Nunca muestran el valor de antes del reinicio como actual.

Un broker que reproduce cientos de configuraciones retenidas de golpe es un solo lote. HotLoop espera dos segundos de calma, y luego hace una pasada y una recarga. Una reproducción de lo que ya consta no cambia nada y no recarga nada.

## Copias de seguridad

Cada copia de seguridad contiene tres tablas:

- `mqtt_devices` registra quién aceptó e ignoró qué.
- `mqtt_configs` guarda cada configuración tal como llegó, byte a byte.
- `mqtt_discovered` guarda cada componente, normalizado.

Las decisiones son la parte que ningún dispositivo puede anunciar de vuelta.

## La API

Bajo `/api/discovery`. Véase [la API HTTP](/es/iot/api/#descubrimiento-mqtt).

## Encontrado en la red

La misma pantalla lista los dispositivos que HotLoop oyó en la red de la planta por mDNS, SSDP y DHCP. Usted decide sobre ellos de la misma forma. Vea [Descubrimiento de red](/es/iot/network-discovery/).
