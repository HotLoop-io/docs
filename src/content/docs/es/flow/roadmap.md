---
title: "Hoja de ruta de Flow"
description: "Lo que Flow ofrece hoy, del historial y la reversión a la espera en caliente y FlowLab, y lo que hará después."
---

Flow cablea la planta y le deja revisarla como código. Cada despliegue se compara, se prueba y está a un clic de la reversión. Cuando algo sale mal a las 3 de la madrugada, ve exactamente por qué camino fue un mensaje y cómo era en cada salto. Corre en un único binario estático, lo bastante pequeño para una placa, y lee su `flows.json` actual sin cambios.

Todo lo que figura en Disponible hoy está en Flow hoy. Lo siguiente es lo que hará cada elemento cuando llegue.

## Disponible hoy

- **Historial, comparación y reversión.** Cada despliegue es un registro que puede comparar y devolver, con MFA y registro de auditoría desde la primera versión.
- **Pruebas de flujo junto a los flujos.** Un flujo viaja con las pruebas que lo demuestran, y cada despliegue las ejecuta.
- **Traza de mensajes y repetición.** Haga clic en un mensaje de depuración, vea adónde fue y cómo era en cada salto, y repítalo en un borrador.
- **Estado duradero.** Cables duraderos que sobreviven a un kill, un almacén de contexto en SQLite sin cgo y cifras medidas en una placa ARM económica real: memoria, tiempo de arranque y rendimiento sostenido.
- **La planta.** Sesiones de instrumentos por sockets y serie, nodos de análisis, subdiagramas, repetición de una ejecución terminada, un `postgres out` duradero y el envío a estaciones, que lleva un archivo de flujo a cada instalación de Flow que un inquilino ejecuta en EmberNet.
- **Plugins sin npm.** Los plugins firmados solo se cargan cuando están firmados.
- **Cables tipados y acceso para agentes.** Flujos como herramientas de agentes, con MCP en ambos sentidos.
- **El editor, reescrito.** Un editor nuevo en Astro y FlowLab para diagramas, bancos de pruebas y registradores de datos.
- **Espera en caliente.** Activo y en espera con un arrendamiento y un número de vallado, de modo que el que espera retiene sus escrituras hasta que toma el relevo y el equipo nunca oye a dos escritores.
- **Flujos existentes, sin cambios.** Un `flows.json` se carga y se guarda byte por byte.

## Lo siguiente

- **Cifras de placas ARM económicas más pequeñas.** Memoria, tiempo de arranque, rendimiento y escrituras por hora en la tarjeta SD, publicadas junto a los resultados de la primera placa.
- **Adquisición de datos de NI.** El cliente de adquisición de datos ejecutado contra el servidor de NI y un dispositivo.
- **Un día en una placa económica.** Una ejecución de un día en una placa económica, publicada con sus cifras.
