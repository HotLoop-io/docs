---
title: "Dispositivos Shelly"
description: "Añada un Shelly de cualquier generación por su dirección. Cada interruptor, luz, persiana, entrada, medidor y sensor se convierte en un tag, sin nube."
---

Enchufe un Shelly y dé a HotLoop su dirección. Cada interruptor, luz, persiana, entrada, medidor de potencia y sensor que tiene aparece como un tag. No hay broker ni nube de por medio. Accione un relé en la pared y HotLoop lo ve en ese mismo instante.

Funcionan todas las generaciones. Los dispositivos Gen2, Gen3 y Gen4 hablan la conexión nativa de HotLoop, que es una llamada HTTP y un websocket en vivo. Los Gen1 originales se leen por su propia interfaz HTTP. Eso cubre el Shelly 1, 1PM, 2.5, Plug S, Dimmer y el resto de la primera gama.

## Añada un Shelly en tres pasos

1. Añada un dispositivo con el protocolo `shelly` y el nombre de host o la dirección IP del Shelly.
2. Si configuró un acceso en él, ponga `{"password":"..."}` en las opciones del dispositivo. El usuario es `admin`. Un dispositivo Gen2 o posterior responde con su propio acceso digest, y uno Gen1 con Basic.
3. Los tags se añaden solos en el siguiente sondeo. No se arma nada para escribir hasta que lo arma una persona.

## Cada componente se convierte en los tags que espera

| Componente | Tags |
|---|---|
| Interruptor (Gen2+) | `switch:0.output`, `.apower`, `.voltage`, `.current`, `.freq`, `.pf`, `.aenergy.total`, `.temperature.tC` |
| Relé (Gen1) | `relay:0.output`, `.overpower` |
| Medidor de energía | `meter:0.power`, `.total` (Gen1), `pm1:0.apower` y `em:0.total_act_power` (Gen2+), `emeter:0.power` para un EM o 3EM Gen1 |
| Luz y regulador | `light:0.output`, `.brightness` |
| Persiana o cubierta | `cover:0.current_pos` (Gen2+), `roller:0.current_pos` (Gen1) |
| Entrada | `input:0.state`, y `event_cnt` en Gen1 |
| Sensores | `temperature`, `humidity`, `illuminance`, `smoke`, `flood`, nivel de batería |
| El dispositivo | `sys.uptime`, `wifi.rssi` |

Un campo que el dispositivo no envía no se convierte en tag. Así, un Shelly sin medidor de energía no tiene tags de potencia.

Los contadores de energía de un dispositivo Gen1, que cuentan vatios-minuto, se dan en Wh como todos los demás.

## Arme un tag y HotLoop envía el comando por Safe writes

Arme un tag para escribir y HotLoop envía el comando por Safe writes como cualquier otra escritura. Eso cubre el `output` de un interruptor o relé y el `output` y el `brightness` de una luz. Cubre el `current_pos` de una persiana y el objetivo de un termostato. Escribir un valor que el dispositivo rechazaría, como un brillo de 140, se rechaza antes de salir.

## Un cambio llega al tag en el momento en que ocurre

Un Shelly Gen2 o posterior mantiene un websocket abierto hacia HotLoop. Un cambio en cualquier componente llega al tag al instante. La pulsación de un botón ("input:0 double push") queda en el registro de actividad bajo el dispositivo. Mientras el websocket está activo, el sondeo regular no cuesta nada al Shelly. Si el websocket se cae, HotLoop lee el dispositivo por HTTP hasta que vuelva. Así un tag nunca se queda desactualizado por una razón que nadie vio.
