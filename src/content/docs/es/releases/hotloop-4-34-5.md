---
title: "Notas de versión: HotLoop core 4.34.5"
description: "Qué trae HotLoop core 4.34.5, qué cambia al actualizar y qué leer antes de tocar una planta en marcha."
sidebar:
  label: "4.34.5"
---

Tras un corte de luz, su pantalla de planta muestra «HotLoop está arrancando» y dice qué está esperando. Antes, un error del navegador se quedaba ahí durante minutos. La página se convierte en la pantalla real en cuanto HotLoop responde, y a los dos minutos nombra el paso lento. Habla los 14 idiomas de la interfaz.

Su registro de actividad se mantiene ligero en un equipo grande. El feed en vivo lee solo las líneas escritas desde su última consulta. Cada mes del registro tiene un índice sobre su hora. El feed espera cuando una consulta se alarga. En un mes de 39 millones de líneas, la consulta bajó de 4 segundos a 12 milisegundos. Un dispositivo que se cae cada pocos segundos ya no escribe una línea por cada salto entre desconocido y no disponible, así que su registro guarda lo que pasó en la planta.

Se incluyen tres archivos de pantalla listos para importar: una línea de operador, una máquina de mantenimiento y el uso por contenedor. Una planta parte de un diseño que ya funciona y lo adapta.

Una base de datos del historian que acepta la conexión y deja de responder ahora aparece como Down tras el tiempo de espera de escritura. El destino dice por qué y lo reintenta con una conexión nueva, donde antes se quedaba en Starting sin avisar. Las lecturas esperan en su cola y salen en cuanto la base de datos responde.

Ejecute un simple `helm upgrade`, y cada ajuste y cada lectura se conservan. No hay migraciones nuevas.
