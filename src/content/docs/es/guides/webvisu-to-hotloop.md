---
title: "Convertir CODESYS WebVisu a HTML5 en HotLoop"
description: "Convierta CODESYS WebVisu a HTML5 en HotLoop: exporte la visualización desde el IDE e impórtela como una pantalla Glass sobre las mismas variables del PLC."
sidebar:
  label: "WebVisu a HotLoop"
---

Sus operarios ya tienen una pantalla CODESYS. Convierta CODESYS WebVisu a HTML5 y ejecute esa pantalla en HotLoop, fuera del runtime, sobre las mismas variables del PLC. Se abre en cualquier navegador.

## Antes de empezar: deje que HotLoop lea el PLC

[HotLoop for CODESYS](/es/codesys/overview/) lee el PLC a través del propio servidor OPC UA del runtime, sin instalar nada en CODESYS. El PLC publica las variables con una Symbol Configuration en el IDE. La pantalla las lee por los nombres que les puso el programador.

## 1. Exportar desde el IDE

Seleccione la visualización en el árbol del proyecto y use **Project, Export**, que escribe un archivo `.export`. **Export PLCopenXML** no contiene ninguna visualización, y HotLoop se lo dice si elige ese. Un archivo `.TcVIS` de TwinCAT pasa por el mismo conversor.

## 2. Lea el archivo y vea lo que llega antes de guardar nada

En la pantalla Glass elija **Importar**, seleccione el archivo `.export` y pulse **Leer el archivo**. Antes de guardar nada, le dice:

- la visualización que encontró, y le pregunta cuál si el archivo contiene varias,
- cada tag que la pantalla lee y que esta instalación todavía necesita,
- **Vale la pena revisar**: cada elemento que dejó fuera de la pantalla, con el motivo.

## 3. Asigne las variables del PLC a sus tags de una sola vez

Asigne el dispositivo `plc` al dispositivo HotLoop donde está su PLC y todos los tags se mueven con él. También puede asignarlos uno por uno. Las variables llegan como `plc/<GVL>.<variable>`.

## 4. Importe cuando nada estorbe

No se guarda nada mientras algo esté en el camino. Un botón o una consigna sobre un tag no marcado como escribible se rechaza, igual que en una compilación. La pantalla nunca tiene un control que la puerta de escritura rechazaría.

## Qué obtiene: la pantalla completa, en su posición exacta en píxeles

Llegan los indicadores, etiquetas, lámparas, interruptores, botones, medidores, y las tuberías y depósitos que hay detrás. Cada elemento queda en su posición en píxeles, y la pantalla se dibuja como una sola imagen escalada. Mantiene su forma en un panel de pared y en un teléfono. Las variables de visibilidad y de cambio de color se convierten en reglas sobre los símbolos. [La importación de pantallas CODESYS](/es/iot/codesys-screen-import/) tiene la tabla completa y la lista de lo que no llega. La importación lo dice en una línea para cada caso y nunca descarta ninguno en silencio.

## Después abra la pantalla y hágala suya

Abra la pantalla. Compare los indicadores con la planta y después coloque las tarjetas de consigna y de botón donde sus operarios las esperan. A partir de ahí, una pantalla importada y una hecha a mano son lo mismo. Cada una se exporta como [archivo de pantalla](/es/iot/screen-file/) y guarda una versión con cada guardado. Cada una pasa a otra instalación de la misma forma.
