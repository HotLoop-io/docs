---
title: "Notas de versión: HotLoop core 4.24.4"
description: "Qué trae HotLoop core 4.24.4, qué cambia al actualizar y qué leer antes de tocar una planta en marcha."
sidebar:
  label: "4.24.4"
---

Las pantallas que usted construye en HotLoop tienen nombre: Glass. El menú dice Glass, y cada etiqueta, título, estado vacío y texto de ayuda que llamaba dashboard a una pantalla dice pantalla Glass, y se lee igual en los catorce idiomas, porque Glass es el nombre del producto y sigue siendo Glass dondequiera que se lea. Compilada solo para amd64; la compilación multiarquitectura llega como la versión siguiente.

## Qué cambió

- **HotLoop Glass.** La entrada Dashboards del menú es Glass, con sus botones Nuevo, Ajustes, Exportar e Importar, sus estados vacíos y su texto de ayuda. Las palabras que lo rodean se traducen con sencillez al español, francés, italiano, alemán, noruego, búlgaro, griego, coreano, japonés, vietnamita, hindi, chino y árabe. La aplicación instalada en un teléfono ofrece un acceso directo a Glass junto a Alarmas. Vea [HotLoop Glass](/es/iot/dashboards/), que conserva su nombre para que todos los enlaces sigan funcionando.
- **Los mensajes también dicen Glass.** La línea del Logbook que dice quién creó, guardó, importó o eliminó una pantalla, el motivo que deja un botón de escritura en el registro de auditoría (`Glass screen <id> / <card>`), los errores con que responde un guardado o una importación y las descripciones de las herramientas MCP que crean, cambian, exportan e importan una pantalla usan todos el nombre nuevo. Vea [Acceso para agentes](/es/iot/mcp/) y [Archivos de pantalla](/es/iot/screen-file/).

## Migraciones

Ninguno.

## Cambios en la API

Ninguno. No cambió ninguna ruta, permiso, ajuste, tabla de base de datos ni archivo de pantalla. `/api/dashboards`, `dashboards.read` y `dashboards.write`, la dirección `#dashboards` de la pantalla, el sujeto `dashboard:<id>` del Logbook y el formato de archivo `hotloop-screen` son los de siempre, así que todo script, marcador, dirección de panel y pantalla guardada sigue funcionando.

## Actualizar desde la 4.24.3

Un simple `helm upgrade`. Sin migración y sin ningún secreto nuevo. La redacción de una línea del Logbook o de un motivo de auditoría escrita antes de la actualización no cambia; las nuevas dicen pantalla Glass.

## Qué no está probado

- El texto de pantalla en los trece idiomas distintos del inglés sigue el glosario común de HotLoop. Un lector nativo de cada idioma no lo ha revisado.
