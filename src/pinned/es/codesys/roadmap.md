---
title: "Hoja de ruta de HotLoop for CODESYS"
description: "Vea qué entrega hoy HotLoop for CODESYS, del chart y el aprovisionador a las ejecuciones en bare metal, y qué viene después."
sidebar:
  label: "Hoja de ruta"
---

Esto es lo que HotLoop for CODESYS entrega hoy y lo que viene después, para que pueda planificar su instalación. [Dónde estamos](/es/codesys/where-it-stands/) tiene las pruebas.

## Entregado hoy: lo que puede instalar ahora

- Un chart alrededor de HotLoop Edge con valores predeterminados para un runtime en un nodo: SQLite, una réplica, tolerancias que conservan ambos pods ante la pérdida del plano de control.
- Un provisioner que aplica un perfil y lo mantiene correcto, con una revisión que protege lo que una persona cambió.
- Un perfil que lleva una lista de dispositivos de cualquier protocolo que HotLoop habla, de modo que un listener vuelve configurado sin necesidad de PLC.
- El dispositivo, los tags, la alarma y la pantalla creados sin pasos manuales, contra un runtime CODESYS Control for Linux SL 4.22.0.0 en un contenedor.
- Recuperación tras un reinicio del runtime sin intervención, en unos 88 segundos.
- Un inicio de sesión firmado desde el panel de EmberCORE, con sus rechazos.
- HotLoop {{codesysNeeds}}, la versión que envuelve el chart.
- El chart publicado en `{{codesysChartRepo}}`, siendo {{codesys}} el más reciente.
- La imagen del provisioner pública, para que se descargue sin iniciar sesión, 0.3.3.
- Una imagen multiarquitectura del provisioner, amd64 y arm64, desde 0.3.3 y el chart 0.3.8.
- Dos listeners OPC UA PubSub en un mismo puerto UDP, con HotLoop 4.22.0 y el chart 0.3.7.
- [Notas de la versión](/es/releases/codesys-0-3-10/) de cada chart, de 0.3.0 a 0.3.10.
- Ejecutado en hardware sin sistema operativo (2026-11-17), incluida una instalación desde la página real del App Store tal como la hace el personal, k3s v1.35.7, un nodo que realmente pierde su enlace con el plano de control manteniendo los pods, una descarga desde el IDE de CODESYS con el runtime en marcha, un runtime en la red propia del host junto al pod de HotLoop en un nodo, y un runtime con gestión de usuarios activada y un endpoint OPC UA protegido con certificado.

## Siguiente: más de una pantalla por perfil

- **Varias pantallas en un perfil.** Un perfil llevará varias pantallas, cada una creada sin ningún paso manual.
