---
title: "Convertir CODESYS WebVisu a HTML5 en HotLoop"
description: "Convierta CODESYS WebVisu a HTML5 en HotLoop: exporte la visualización desde el IDE e impórtela como una pantalla Glass sobre las mismas variables del PLC."
sidebar:
  label: "WebVisu a HotLoop"
---

Sus operadores ya tienen una pantalla de CODESYS. Así se convierte CODESYS WebVisu a HTML5: la pantalla se ejecuta en HotLoop, en cualquier navegador y fuera del runtime, sobre las mismas variables del PLC.

## Antes de empezar

HotLoop tiene que leer el PLC. [HotLoop for CODESYS](/es/codesys/overview/) lo hace a través del propio servidor OPC UA del runtime, sin instalar nada en CODESYS. El PLC publica las variables con una Symbol Configuration en el IDE, y la pantalla las lee por los nombres que les dio el programador.

## 1. Exportar desde el IDE

Seleccione la visualización en el árbol del proyecto y use **Proyecto, Exportar**, que escribe un archivo `.export`. No use **Exportar PLCopenXML**, que no lleva ninguna visualización, y HotLoop lo dice si lo elige. Un archivo `.TcVIS` de TwinCAT pasa por el mismo conversor.

## 2. Leer el archivo

En la pantalla Glass elija **Importar**, seleccione el archivo `.export` y pulse **Leer el archivo**. Antes de guardar nada, le dice:

- la visualización que encontró, y le pregunta cuál si el archivo contiene varias,
- cada tag que la pantalla lee y que esta instalación no tiene,
- **conviene revisar**: cada elemento que no pudo poner en la pantalla, con el motivo.

## 3. Asignar las variables

Las variables llegan como `plc/<GVL>.<variable>`. Asigne el dispositivo `plc` al dispositivo de HotLoop en el que está el PLC y todos los tags se mueven a la vez, o asígnelos uno por uno.

## 4. Importar

No se guarda nada hasta que no haya nada en el camino. Un botón o una consigna sobre un tag que no está marcado como escribible se rechaza, igual que en una construcción, así que la pantalla nunca tiene un control que la puerta de escritura rechazaría.

## Lo que obtiene

Pasan indicadores, etiquetas, lámparas, interruptores, botones, medidores y las tuberías y recipientes que hay detrás, cada elemento en su lugar en píxeles y la pantalla dibujada como una sola imagen escalada, así que conserva su forma en un panel de pared y en un teléfono. Las variables Invisible y Toggle color se convierten en reglas sobre los símbolos. [Importación de pantallas CODESYS](/es/iot/codesys-screen-import/) trae la tabla completa y la lista de lo que no pasa, dicho en una línea cada uno en la importación y nunca descartado en silencio.

## Después

Abra la pantalla, compruebe los indicadores contra la planta y ponga las tarjetas de consigna y de botón donde sus operadores las esperan. A partir de aquí, una pantalla importada y una hecha a mano son iguales: se exporta como [archivo de pantalla](/es/iot/screen-file/), guarda versiones en cada guardado y llega a otra instalación de la misma manera.
