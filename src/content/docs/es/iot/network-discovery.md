---
title: "Descubrimiento de red"
description: "HotLoop escucha con mDNS, SSDP y DHCP y muestra lo que hay en la red de la planta, y no envía nada salvo que usted indique una red que sondear."
---

El dispositivo que alguien enchufó y olvidó es el que le muerde a las tres de la madrugada. HotLoop escucha la red de la planta y le dice lo que hay en ella:

* El nodo ESPHome del patio.
* El Shelly del compresor.
* El servidor OPC UA de la línea 3.
* La caja UPnP que nadie recuerda.
* Lo que acaba de pedir una dirección.

Cada uno aparece en Dispositivos, Descubiertos, bajo los dispositivos que se anunciaron por MQTT ([Descubrimiento MQTT](/es/iot/mqtt-discovery/)). Viene con lo que es y cómo habla HotLoop con él.

Después decide una persona. Nada de lo que se oye en la red se añade nunca solo, y nada se arma nunca.

## Escuche, no escanee: HotLoop no envía nada hasta que usted indica una red

En una red OT se lee, no se escanea. Un barrido de puertos ha tumbado más de un PLC que respondió a un paquete que nunca esperaba. «Es solo descubrimiento» no consuela a las tres de la madrugada. Por eso, por defecto, HotLoop no envía absolutamente nada:

* **mDNS** (activado): los dispositivos anuncian sus servicios al arrancar. Toda respuesta a la pregunta de cualquiera se difunde por multicast a todo el segmento. Un teléfono que abre una app o un portátil que busca una impresora pregunta, y HotLoop lo oye de rebote.
* **SSDP** (activado): los dispositivos UPnP difunden `NOTIFY ssdp:alive` al unirse y cada pocos minutos después. HotLoop también oye esos.
* **DHCP** (desactivado, vea más abajo): un dispositivo que se une a la red difunde una petición de dirección. La petición lleva su MAC y normalmente su nombre.

Preguntar es **sondear**. El despliegue lo activa por red, y un botón nunca lo hace:

| Variable | Por defecto | <span class="sr-only">Detalles</span> |
|---|---|---|
| `HOTLOOP_NETDISC_MDNS` | `true` | escuchar mDNS |
| `HOTLOOP_NETDISC_SSDP` | `true` | escuchar SSDP |
| `HOTLOOP_NETDISC_DHCP` | `false` | escuchar peticiones DHCP en el UDP 67 |
| `HOTLOOP_NETDISC_PROBE_NETWORKS` | vacío | las redes en las que está activado el sondeo, como CIDR: `10.20.0.0/24,192.168.7.0/24` |
| `HOTLOOP_NETDISC_PROBE_INTERVAL` | `15m` | cada cuánto se ejecuta un sondeo allí |

En una red de la lista, un sondeo hace cuatro cosas:

* Envía una pregunta mDNS por cada tipo de servicio, incluidos los tipos para los que HotLoop tiene nombre.
* Vuelve a preguntar por cada tipo que apareció.
* Envía un `M-SEARCH` SSDP.
* Lee del dispositivo la descripción de cada dispositivo UPnP (su nombre, fabricante y modelo).

En cualquier otra red no envía nada, y el botón Sondear ahora se rechaza donde no hay nada en la lista. Indique las redes que quiere. Una /8 son 16 millones de direcciones, y HotLoop preguntará en ella si se lo dice.

## Con qué sabe hablar

| Oído | Es | Al aceptarlo |
|---|---|---|
| mDNS `_opcua-tcp._tcp` | un servidor OPC UA (OPC 10000-12 Anexo C: el endpoint es la dirección y el puerto del SRV más el `path` del TXT) | crea un dispositivo OPC UA en ese endpoint, anónimo y sin seguridad al principio, sin tags. Explórelo con Discover tags y configure su seguridad antes de que lleve algo que importe |
| mDNS `_shelly._tcp`, o `_http._tcp` con `gen` | un Shelly, Gen2 o posterior (su TXT `gen`, `app` y `ver`) | crea un dispositivo HTTP que lee `http://<it>/rpc/Shelly.GetStatus`, la propia llamada de estado de Shelly, solo lectura, sin tags. Discover tags lista todos los valores. Un Shelly con el inicio de sesión activado quiere autenticación digest, que el driver HTTP no hace |
| mDNS `_esphomelib._tcp` | un nodo ESPHome (su TXT: `friendly_name`, `version`, `mac`, `platform`, `board`, `network`) | lo registra como conocido y no crea nada. HotLoop lee ESPHome por MQTT: dé al nodo un bloque `mqtt:` que apunte al broker de HotLoop y se anuncia solo, y la tarjeta lo dice (emparejado por MAC) |
| mDNS `_mqtt._tcp` | un broker MQTT | lo registra. Añádalo en Settings, MQTT para oír lo que se anuncia en él |
| mDNS `_http._tcp`, cualquier otro | una página web, o un servicio para el que HotLoop no tiene palabra | lo registra |
| SSDP | un dispositivo UPnP, por su uuid: tipos de dispositivo, `SERVER` y, con el sondeo activado, su descripción | lo registra |
| DHCP | un dispositivo que pide una dirección: MAC, nombre de host, clase de proveedor | lo registra |
| una búsqueda UDP en el 48899 (con el sondeo activado) | un servidor serie: un USR IoT USR-W610 (palabra clave `www.usr.cn`, que responde con IP, MAC, MID y versión, según Search in LAN del manual del USR-W610) o un módulo Hi-Flying como el Elfin EW11 (`HF-A11ASSISTHREAD`, que responde `ip,mac,model`, como lo usa el descubrimiento de otros proyectos) | lo registra y no crea ningún dispositivo: HotLoop no puede saber qué hay conectado a la línea serie del adaptador. La tarjeta dice cómo añadir el dispositivo (protocolo `serialdef`, dirección `tcp://` o `rfc2217://` y la definición del equipo, véase [Dispositivos serie y de texto](/es/iot/serial-protocols/)) |

«Lo registra» sigue mereciendo un clic. En una red de planta, toda caja debería ser una que alguien conoce. Un hallazgo aceptado es una decisión con un nombre y una hora. Lo desconocido siguiente destaca.

Una ficha dice cuándo dos hallazgos son la misma caja. Un ejemplo es la MAC mDNS de un nodo ESPHome y su anuncio MQTT. Otro es una petición DHCP y un host mDNS en la misma dirección.

Aceptar no arma nada. Un dispositivo que crea aceptar no tiene tags hasta que alguien los elige. Todo punto de él es de solo lectura hasta que alguien lo arma en el editor de tags. Armar pasa por el mismo Safe writes que todo lo demás. La dirección de la propuesta salió del propio anuncio del dispositivo. El diálogo de aceptación la muestra, para que pueda comprobar que es la caja que cree.

**Ignorar** oculta un hallazgo y lo mantiene oculto cuando se vuelve a oír. **Dejar de ignorar** lo recupera.

## Ningún paquete es de fiar, así que se limpia toda cadena

Cualquiera que pueda poner un paquete en el segmento puede afirmar ser cualquier cosa. Por eso HotLoop trata todo como no fiable:

* Toda cadena se recorta y se le quitan los caracteres de control. La pantalla la pone en la página como texto, nunca como HTML.
* Una descripción UPnP solo se lee de la dirección de la que vino el anuncio. Solo se lee en una red de sondeo, nunca a través de una redirección y nunca más de 64 KiB. Un `NOTIFY` falsificado que apunte `LOCATION` a la página web de un PLC, o a HotLoop mismo, no consigue que se pida nada.
* Cada escucha admite 500 datagramas por segundo y descarta y cuenta el resto.
* El registro guarda 1024 hallazgos. Los nuevos que pasen de ahí se descartan y se cuentan hasta que alguien se ocupe de algunos, y la pantalla lo dice.
* Una pregunta en el cable es la pregunta de alguien, no un anuncio. Las respuestas conocidas que lleva son lo que cree quien pregunta, y no se hace nada con ellas.

## HotLoop tiene que estar en el segmento de la planta para oír algo

El multicast y el broadcast no cruzan un router, un NAT ni una red de contenedores. HotLoop oye el segmento en el que está, y nada más:

* **Una caja en la red de la planta** (el binario, o Podman con `--network host`) lo oye todo.
* **Kubernetes con una red de pods** no oye nada de la planta. La pantalla Descubiertos muestra las interfaces en las que escucha, y así se entera. Dé al pod `hostNetwork: true`, o una segunda interfaz en el segmento de la planta, y oirá la planta. La segunda interfaz es Multus con macvlan. El chart no hace ninguna de las dos cosas por usted. Poner un pod en la red del host es una decisión sobre el nodo y no un valor por defecto.

mDNS (5353) y SSDP (1900) son puertos corrientes por encima del 1024, así que no necesitan privilegios. HotLoop los comparte con lo que ya los tenga, incluido un avahi-daemon del host.

## DHCP necesita dos cosas que un contenedor no recibe por defecto

Escuchar DHCP es viable, y está desactivado por defecto porque necesita dos cosas:

1. **Las difusiones de la planta.** Una petición DHCP va a 255.255.255.255, así que HotLoop tiene que estar en el segmento. Eso significa red del host o una interfaz en él, igual que arriba.
2. **El puerto UDP 67**, que está por debajo del 1024. La imagen de HotLoop se ejecuta con el uid 65532. Puede dar al binario `CAP_NET_BIND_SERVICE` con `setcap cap_net_bind_service=+ep /hotloop`. O poner el `net.ipv4.ip_unprivileged_port_start` del host en 67 o menos. En Kubernetes, añadir `NET_BIND_SERVICE` a las capacidades de un contenedor sin root no lo hace efectivo por sí solo. Lo hace la capacidad del archivo o el sysctl.

HotLoop nunca necesita un socket raw ni un contenedor privilegiado. Un socket UDP corriente en el puerto 67 recibe las difusiones. Nunca responde, nunca ofrece una dirección y nunca envía un solo byte. Comparte el puerto, así que un servidor DHCP en el mismo host que también lo comparta sigue funcionando. Un servidor que se queda el puerto para sí hace fallar la escucha de HotLoop. La pantalla dice por qué, y el servidor queda intacto.

La escucha DHCP no puede ver las renovaciones, que van por unicast al servidor. HotLoop oye a un dispositivo cuando se une, y no cada hora después.

## Varias réplicas comparten una sola escucha

Solo la réplica que tiene el bloqueo de descubrimiento de red escucha y sondea. Las demás lo intentan de nuevo cada 30 segundos, así que una toma el relevo si la titular falta. Dos sondeando preguntarían dos veces a cada dispositivo.

## Las copias de seguridad conservan quién aceptó o ignoró qué

`net_finds` y `net_finds_adapters` están en cada copia de seguridad, y los servidores serie tienen una tabla propia. Ambas contienen lo que se oyó, y quién aceptó o ignoró qué. Las decisiones son la parte que la red no vuelve a decir.

## El descubrimiento se ha ejecutado en redes reales con anunciantes reales

El descubrimiento se ha ejecutado en redes reales con anunciantes reales. Los anunciantes eran nodos ESPHome, Shelly y OPC UA, un servidor multimedia UPnP y clientes DHCP. También se ha ejecutado en hardware real, el 2026-11-17.
