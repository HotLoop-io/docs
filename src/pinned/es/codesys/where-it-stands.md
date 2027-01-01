---
title: "HotLoop for CODESYS: probado de verdad"
description: "Vea contra qué se ha ejecutado HotLoop for CODESYS, desde un runtime CODESYS en vivo en un nodo k3s hasta bare metal, y qué está publicado."
sidebar:
  label: "Estado"
---

Antes de poner HotLoop junto a un PLC, quiere saber contra qué se ha ejecutado de verdad. Esta página enumera lo que está publicado y lo que se ha probado.

## Descargue el chart publicado y la imagen del aprovisionador

- **El chart.** `hotloop-codesys` {{codesys}} está en el índice de `{{codesysChartRepo}}`, publicado el 2026-12-20, con cada versión anterior a su lado. Envuelve HotLoop {{codesysNeeds}}. [Las notas de versión](/es/releases/codesys-0-3-5/) dicen qué cambió cada chart, así que sabe qué se movió antes de instalar {{codesys}}.
- **La imagen del aprovisionador.** `ghcr.io/hotloop-io/hotloop-provision` en la 0.3.3 se descarga sin inicio de sesión para amd64 y arm64, y el chart la ejecuta.
- **La ficha del App Store.** El App Store de EmberCORE la lista, y EmberNET la instala en su tenant.

## Contra qué se ha ejecutado: un runtime real en un nodo k3s

El chart se ejecutó en un nodo k3s con valores de forma Store. El mismo nodo ejecutó un runtime real CODESYS Control for Linux SL 4.22.0.0 con un programa de demo y una imagen de HotLoop Edge. Entregó todo esto:

- El dispositivo, sus tags (ninguno escribible), su alarma y su pantalla aparecieron sin ningún paso manual.
- Todos los valores se leyeron bien y se movieron.
- Los pods volvieron tras borrar un pod.
- Durante un reinicio del runtime, la instalación se leyó como mala con el motivo "el runtime del PLC no responde". Volvió por sí sola unos 88 segundos después.
- Un inicio de sesión firmado desde el panel identificó a una persona como operador o administrador. Una app equivocada, un tenant equivocado, uno caducado, un emisor equivocado y uno manipulado fueron rechazados cada uno.
- El chart publicado se renderiza desde el índice en vivo con Helm.

El controlador CODESYS del núcleo de HotLoop es el conector que hay debajo. Está verificado en vivo contra un runtime CODESYS Control for Linux SL 4.22.0.0 para lecturas y escrituras. Todo ello se ha ejecutado también en bare metal (2026-11-17).

## Un perfil crea una pantalla y uno o varios dispositivos

Un perfil crea una pantalla, y crea un dispositivo desde `device` o varios de cualquier protocolo desde `devices`. [La hoja de ruta](/es/codesys/roadmap/) dice qué viene después.
