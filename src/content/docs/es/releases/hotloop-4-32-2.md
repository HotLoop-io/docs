---
title: "Notas de versión: HotLoop core 4.32.2"
description: "Qué trae HotLoop core 4.32.2, qué cambia al actualizar y qué leer antes de tocar una planta en marcha."
sidebar:
  label: "4.32.2"
---

Cada pantalla Glass tiene teclado. Esta es la primera versión que lo trae; los números de versión 4.32.0 y 4.32.1 nunca se publicaron.

- **Salte a cualquier sitio.** Ctrl+K abre una paleta de pantallas, / salta al buscador de la pantalla en la que está y ? muestra cada tecla en su idioma.
- **Escape suelta.** Cierra el diálogo, el cajón o el selector de más arriba y devuelve el foco a donde estaba.
- **Construya con las teclas.** Ponga el foco en una tarjeta y muévala, duplíquela, bórrela, cópiela, péguela, deshaga, rehaga y guárdela sin el ratón.
- **Los enlaces de espacio de nombres llenan el árbol.** Un enlace escrito desde un tema del broker con el nodo edge delante ahora coloca la etiqueta también en el publicador y en el historiador.
- **Rebirth de Ignition.** Un Gateway que es host Sparkplug pide a sus nodos un rebirth al conectarse, y `docs/EDGE-VS-IGNITION-EDGE.md` compara Edge con Ignition Edge función por función.
- **Una sola aplicación HotLoop para Android.** Glass, alarmas que llegan y se reconocen desde el móvil, tendencias, Flow y Cascade en una aplicación nativa para móvil y tableta.
- **HotLoop TV en Samsung y LG.** Empaquetado para Tizen y webOS con el logotipo de HotLoop en cada pantalla.
- **Los standbys arrancan desde la copia más reciente.** Un traspaso planificado pide primero una copia de seguridad y arranca el standby desde ella, conservando los datos antiguos, y un pod que se reinicia nunca restaura sobre lo que ya tiene.
- **Pegue un archivo.** Ctrl+V pone un archivo en el campo de archivo que se muestra.
- **Actualizar desde la 4.31.3.** Un simple `helm upgrade` sobre el chart que instaló. Sin migración y sin secreto nuevo.

Las notas completas están en el README.
