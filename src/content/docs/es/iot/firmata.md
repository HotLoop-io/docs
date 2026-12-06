---
title: "E/S con Arduino"
description: "Conecte un Arduino y sus pines se convierten en tags. Lea un interruptor, active un relé, regule un LED, mueva un servo o lea I2C, por USB o TCP."
---

Un Arduino en un cable USB pasa a formar parte de la planta. Cargue el sketch StandardFirmata que viene con el Arduino IDE. Añada la placa a HotLoop y sus pines son tags. Lea un interruptor, active un relé, regule un LED, mueva un servo o lea un sensor del bus I2C. En el equipo no se ejecuta nada más que HotLoop.

Funciona con el Arduino Uno y con cualquier otra placa que ejecute un firmware Firmata. Conecte por serie USB, o por un socket TCP para placas en red.

## Cómo añadir una placa

1. Cargue StandardFirmata en la placa (Archivo, Ejemplos, Firmata, StandardFirmata).
2. Añada un dispositivo con el protocolo `firmata`. La dirección es el puerto serie, como `/dev/ttyACM0` o `serial:/dev/ttyUSB0`. Para una placa en la red, use `host:port`.
3. Las opciones, todas opcionales: `{"baudRate":57600,"samplingMs":19,"bootWaitMs":5000}`. 57600 es la velocidad de StandardFirmata. Los sketches más nuevos usan 115200. `bootWaitMs` es el tiempo de espera para una placa que se reinicia al abrir su puerto.

HotLoop pregunta a la placa qué tiene. Crea un tag de solo lectura para cada pin digital (`D2`, `D3`, ... según la numeración de la placa). También crea uno para cada entrada analógica (`A0` a `A5` en un Uno). Los pines 0 y 1 son la línea serie y no se tocan.

## Pines

| Dirección | Qué es |
|---|---|
| `D13` | un pin digital: una entrada hasta que una persona lo habilita para escribir y escribe, y entonces una salida |
| `D2:in`, `D2:pullup` | una entrada, con el pull-up activado cuando se pide |
| `D13:out` | una salida desde el principio, que conserva su valor tras una reconexión |
| `D9:pwm` | una salida PWM, de 0 al valor máximo del pin (255 en un Uno) |
| `D10:servo` | un servo, de 0 a 180 grados |
| `A0` | una entrada analógica, la lectura sin procesar (0 a 1023 en un Uno); la escala del tag la convierte en voltios o grados |
| `I2C:0x48:0x00:2` | 2 bytes del registro 0 del dispositivo I2C en 0x48, como un solo número |

Las escrituras I2C envían el registro y el valor con ese número de bytes. Habilite `I2C:0x40:0x01:1` para escribir y escriba 126 para poner el registro 1 en 0x7E. Omita el registro (`I2C:0x48::2`) para un dispositivo que no tiene. Un dispositivo que no responde da calidad mala con la dirección en el motivo, nunca un número antiguo.

## Siempre con la verdad

Una entrada digital solo informa cuando cambia, así que un pin tranquilo y una placa muerta se parecen. HotLoop pide a la placa su versión de protocolo en cada sondeo. La placa siempre responde, de modo que una placa que ha desaparecido se ve como ausente en un solo sondeo. Una placa que se reinicia sola se detecta (informa de su firmware sin que se lo pidan) y HotLoop vuelve a configurar todos los pines.

Toda escritura pasa por Safe writes como cualquier otra, y un pin que no habilitó nunca se acciona.
