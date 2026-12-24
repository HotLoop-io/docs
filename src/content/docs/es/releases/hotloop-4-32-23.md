---
title: "Notas de versión: HotLoop core 4.32.23"
description: "Qué trae HotLoop core 4.32.23, qué cambia al actualizar y qué leer antes de tocar una planta en marcha."
sidebar:
  label: "4.32.23"
---

Una máquina inactiva ya no llena tu pantalla Glass de tarjetas vacías, y cada relay que apuntas a Gateway aparece sin configurar nada. Pantallas que se ajustan. Las tarjetas de Glass miden lo que mide su contenido y se acomodan juntas, así que una tarjeta corta nunca deja un hueco junto a una alta. Lo vacío se pliega. Un grupo vacío o una cuadrícula de bits toda apagada se convierte en una sola línea que se abre con un clic, así que lees la página y no los espacios en blanco. Gestión de flota activada. La gestión de flota está activada en Gateway y escucha en el broker que Gateway ya ejecuta, así que cada relay que apuntas a él aparece sin configurar nada. Las importaciones de Perspective cobran vida. Una importación lee los enlaces de Tag y las etiquetas entre llaves en las expresiones, así que las pantallas de una copia de un gateway muestran valores en vivo. Los números de Modbus coinciden con tus planos. Con el direccionamiento desde uno activado, 40021 lee el registro 20, así que los números de tus planos sirven tal como están escritos.

Ejecuta un simple `helm upgrade` y cada ajuste y cada lectura se conservan.
