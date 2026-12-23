---
title: "Notas de versión: HotLoop core 4.32.6"
description: "Qué trae HotLoop core 4.32.6, qué cambia al actualizar y qué leer antes de tocar una planta en marcha."
sidebar:
  label: "4.32.6"
---

HotLoop lee una subestación. El nuevo driver IEC 61850 trae a HotLoop los relés y los interruptores de una subestación por MMS, y con él llega un IED de software para que pueda probarlo sin una subestación. HotLoop TV ahora funciona en Roku además de Android TV, dibujado de forma nativa desde el mismo emparejamiento, la misma lista de reproducción y el mismo flujo en vivo. Settings tiene una tarjeta Wall TVs donde un admin escribe el código que muestra una tele, le pone nombre, elige sus pantallas Glass, y ve, renombra y desempareja cada tele emparejada.

Los eventos de la consola ahora llegan siempre al libro de registro, en orden, archivados bajo el switch al que se unió un cliente, incluso con la base de datos ocupada. Cerrar un cajón o un aviso ya no mueve la página. Actualice con un simple `helm upgrade`. Sin migración y sin secreto nuevo.

La 4.32.5 se etiquetó pero nunca se compiló, así que esta versión trae todo lo que ella debía traer.
