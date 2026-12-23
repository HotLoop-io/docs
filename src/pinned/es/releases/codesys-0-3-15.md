---
title: "Notas de versión: HotLoop for CODESYS 0.3.15"
description: "Los tiempos de ciclo de su runtime CODESYS llegan a EmberCORE sin cambiar el perfil."
sidebar:
  label: "0.3.15"
---

## Qué cambió

- El aprovisionador 0.5.0 conserva cada variable HLTX_Task que tiene el PLC, junto a las del perfil.

- EmberCORE lista las tareas como los tiempos de ciclo de ese runtime: ciclo actual, medio y más largo, y jitter.

- El chart sigue envolviendo HotLoop 4.28.0.

Vea cuánto tarda cada tarea de su runtime CODESYS. Un programa que llama al bloque FB_HLTX_TaskInfo de HotLoop Transmitter ya muestra sus tiempos de ciclo sin editar el perfil.

Nada que añadir a mano. El aprovisionador encuentra las variables HLTX_Task que exporta el PLC y las mantiene en el dispositivo, y EmberCORE las muestra. Funcionó contra un runtime CODESYS real junto a HotLoop 4.28.0.

Instálalo desde hotloop.io/hotloop-codesys/ o desde el App Store de EmberCORE.
