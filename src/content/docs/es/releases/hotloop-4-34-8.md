---
title: "Notas de versión: HotLoop core 4.34.8"
description: "Qué trae HotLoop core 4.34.8, qué cambia al actualizar y qué leer antes de tocar una planta en marcha."
sidebar:
  label: "4.34.8"
---

El túnel Flux que funciona junto a HotLoop conserva su certificado poscuántico en cada reinicio. Ahora funciona desde un pequeño volumen propio, así que el certificado ML-DSA que se le emite se queda con él cuando se recrea el pod, y cada enlace inicia sesión con claves poscuánticas.

Un destino del historiador cuya base de datos acepta conexiones y nunca responde mantiene como máximo tres intentos en espera, sigue Caído y dice por qué, donde una caja de planta solía añadir uno cada minuto más o menos mientras durara la caída.

La lista de alarmas se lee en lenguaje claro: «activa, sin reconocer» y «borrada, sin reconocer» donde antes imprimía la palabra de estado que envía el servidor.

HotLoop añade un controlador de impresoras Bambu Lab sobre el propio MQTT local de la impresora, comprobado contra la CA de Bambu, con cada estado, temperatura, trabajo y ranura AMS como tag y cinco tags de control que se arman a demanda. El trabajo, el filamento y el aviso de una impresora se muestran como texto en toda tarjeta Glass, y una ranura AMS dice qué hay en ella con palabras.

Ejecute un simple `helm upgrade`, y cada ajuste y cada lectura se conservan. No hay migraciones nuevas.
