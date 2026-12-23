---
title: "Notas de versión: HotLoop Transmitter 1.4.0"
description: "Vea cuánto tarda en ejecutarse cada tarea de cada runtime CODESYS, desde un bloque en el programa. Actual, promedio, máximo y jitter, en pantalla en EmberCORE."
---

## Novedades

- FB_HLTX_TaskInfo lee las estadísticas propias de una tarea en variables simples, los números que muestra el monitor de tareas de CODESYS.

- Nombre la instancia `HLTX_Task<name>` y HotLoop for CODESYS la conserva sin cambiar su perfil.

- EmberCORE lista cada tarea en los tiempos de ciclo de su runtime: ciclo actual, medio y más largo, y jitter.

- Un proyecto en 1.3.0 se comporta como antes. El bloque solo está cuando lo declara.

Ahora puede ver cuánto tarda cada tarea de cada runtime CODESYS, sin sesión de traza. Un bloque pone las estadísticas de tareas del propio runtime en variables simples, y HotLoop y EmberCORE las leen. Un proyecto en 1.3.0 envía los mismos bytes que antes.

Instala la nueva `.library`, o abre el `.package` con el CODESYS Installer. Cambia la versión de la biblioteca en el Library Manager de tu proyecto a 1.4.0.0 y compila. HotLoop Alarms 1.0.0.0 viene incluida sin cambios.

Descarga la `.library`, la `.compiled-library` o el `.package` de Transmitter. Añade la `.library` o la `.compiled-library` de HotLoop Alarms. Ambos están en [hotloop.io/hotloop-transmitter/1.4.0/](https://hotloop.io/hotloop-transmitter/1.4.0/HotLoopTransmitter-1.4.0.library). Comprueba los archivos con `SHA256SUMS` en la misma carpeta. La [página de instalación](https://hotloop.io/docs/transmitter/install/) tiene el resto.
