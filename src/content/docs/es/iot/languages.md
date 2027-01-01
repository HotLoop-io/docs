---
title: "Idiomas de la interfaz web"
description: "La interfaz web en inglés y trece idiomas más, con el árabe de derecha a izquierda, que se elige en la barra superior o en la tarjeta de inicio de sesión."
---

Un operador que lee la pantalla en su propio idioma comete menos errores en el panel. La interfaz web de HotLoop IoT, Edge y Gateway viene en inglés y en 13 idiomas más. HotLoop for CODESYS ejecuta la interfaz de Edge, así que también. Los idiomas son:

* Español (es), francés (fr), italiano (it) y alemán (de).
* Noruego bokmål (nb), búlgaro (bg), griego (el) y coreano (ko).
* Japonés (ja), vietnamita (vi), hindi (hi) y chino simplificado (zh-Hans).
* Árabe (ar), dispuesto de derecha a izquierda.

Elija uno en el selector de idioma de la barra superior o en la tarjeta de inicio de sesión. La elección se guarda en este navegador. Si no se elige nada, la página usa el primero de los idiomas del navegador que HotLoop tenga, e inglés si ninguno coincide. Un idioma aparece en el selector solo cuando su archivo está completo.

El idioma establece más que las palabras:

* Cada palabra de cada pantalla.
* El orden y los signos de los números, como la coma decimal en alemán, francés y español.
* Fechas y horas, con reloj de 24 horas.
* Las formas del plural. El árabe tiene seis.
* La dirección de la página.

Los nombres de productos y protocolos (HotLoop, Modbus, OPC UA, MQTT, Sparkplug, CODESYS, UniFi) se quedan como están escritos. Los valores de la planta se muestran tal cual. Eso abarca nombres de tags, nombres de dispositivos, mensajes de alarma que alguien tecleó y el texto de error que devuelve el servidor.

## Cada pantalla está completa en cada idioma del selector

* Cada pantalla se dibuja a partir de un mensaje por frase. Un idioma nunca es media página con palabras propias y media en inglés. Aparece en el selector solo cuando todas las pantallas están completas.
* Los plurales siguen las reglas CLDR de Unicode para cada idioma. «1 dispositivo», «2 dispositivos» y las seis formas del árabe se leen como espera un hablante nativo.
* Los números y las fechas vienen del formato del propio navegador para el idioma que eligió. Un lector alemán ve 1.234,5 y uno estadounidense ve 1,234.5.
* Cambiar de idioma redibuja todas las pantallas a la vez, sin recargar, mientras que el inglés se carga con la página. Cada uno de los demás idiomas se descarga solo cuando alguien lo elige. Una planta que trabaja en un idioma nunca descarga los otros doce.
* La disposición se invierte sola para el árabe. Los márgenes, la alineación y el espaciado se voltean con el idioma.

Una prueba de navegador de la suite completa lo demuestra en la página real. Abre HotLoop en cada idioma con un ancho de escritorio y otro de teléfono y recorre todas las pantallas. Comprueba estas cosas:

* La dirección es la correcta.
* Nada se desplaza hacia los lados.
* Ningún mensaje aparece como marcador de posición.
* Los números se leen como los lee el idioma.
* La elección sobrevive a una recarga.

## El texto del servidor, los docs y los valores del chart se quedan con sus propias palabras

* El texto que envía el servidor: los mensajes de error de la API, los mensajes de notificación y de alarma, y la CLI. La interfaz los muestra tal como llegan.
* La documentación, los nombres del servidor OPC UA, el broker MQTT y los valores del chart de Helm.
