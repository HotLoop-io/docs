---
title: "Pruebas de rendimiento"
description: "Arranque, memoria, rendimiento y latencia medidos de Flow en un escritorio y en una caja económica, lo que esas cifras no son y cómo repetir la prueba."
---

Cada cifra de aquí es absoluta, porque una tabla comparativa cambia cada vez que cambia la caja.

Flow responde a unas 15,000 peticiones por segundo en un equipo de escritorio y a unas 13,000 por segundo en una placa ARM económica. Lo hace con menos de 30 MiB de memoria en el escritorio y 42 MiB en la placa, que es justo el sentido de un motor de flujos lo bastante pequeño para la caja de la planta.

## El flujo

Cinco nodos: un endpoint HTTP, tres ediciones de propiedades y una respuesta. Es la forma de un flujo real pequeño, que es de lo que debe tratar un benchmark de un motor de flujos. El generador de carga es de bucle cerrado. Cada cliente envía la siguiente petición cuando vuelve la anterior, así que mide lo que el otro extremo puede absorber y nunca produce la latencia engañosa que informa un generador de bucle abierto cuando el destino se queda atrás.

## Pruébelo usted mismo

`hotloop-flow bench` se incluye en el binario. `-launch` inicia el binario y mide cuánto tarda hasta que el flujo responde (arranque en frío). Lee la memoria residente del proceso dos segundos después (en reposo), luego la muestrea durante la carga y se queda con el pico. `-target` sin `-launch` maneja una instancia que ya está en ejecución, un contenedor o un pod, por HTTP. Mide el rendimiento y la latencia.

```bash
hotloop-flow bench -mode http -launch ./hotloop-flow -target http://127.0.0.1:18897 -path /bench -duration 30s -warmup 5s -connections 8
hotloop-flow bench -mode engine -chain 5 -messages 200000
```

## Resultados

Medido en un equipo de escritorio x86 (24 CPU), con el binario estático nativo, tres ejecuciones de cada una.

| <span class="sr-only">Detalles</span> | Ejecución 1 | Ejecución 2 | Ejecución 3 |
|---|---|---|---|
| Arranque en frío | 0.05 s | 0.05 s | 0.05 s |
| RSS, en reposo | 16.7 MiB | 16.7 MiB | 16.4 MiB |
| RSS, pico bajo carga | 26.4 MiB | 26.4 MiB | 28.5 MiB |
| Rendimiento HTTP | 15.0k req/s | 15.3k req/s | 13.0k req/s |
| Latencia HTTP p50 / p95 / p99 | 0.39 / 1.22 / 1.82 ms | 0.39 / 1.20 / 1.78 ms | 0.41 / 1.49 / 4.03 ms |
| Motor, por mensaje | 2.61 µs | 3.11 µs | 2.20 µs |
| Motor, memoria asignada por mensaje | 3,868 bytes | 3,869 bytes | 3,868 bytes |

## Resultados en una placa ARM64 de bajo costo

Medido en una placa ARM económica con 8 GB, con el reloj limitado a 2.0 GHz, como pod en k3s, sola en el nodo. El mismo flujo, tres ejecuciones, cada una en un pod nuevo.

| <span class="sr-only">Detalles</span> | Ejecución 1 | Ejecución 2 | Ejecución 3 |
|---|---|---|---|
| Arranque en frío | 0.46 s | 0.15 s | 0.10 s |
| RSS, pico bajo carga | 40.3 MiB | 40.5 MiB | 40.3 MiB |
| Rendimiento HTTP | 13.2k req/s | 13.4k req/s | 13.3k req/s |
| Latencia HTTP p50 / p95 / p99 | 0.48 / 1.45 / 2.78 ms | 0.48 / 1.42 / 2.72 ms | 0.48 / 1.44 / 2.74 ms |
| Motor, por mensaje | 8.15 µs | 7.74 µs | 7.89 µs |

Mantenida a plena carga durante 600 segundos, el mismo comando en la misma placa se estabiliza en 11.4k req/s con p50 de 0.58 ms y p99 de 3.00 ms. La placa funciona con un disipador desnudo sin refrigeración activa y reduce la frecuencia bajo tanta carga, así que esa es la cifra para planificar una caja que se mantiene cargada.

### Qué miden estas cifras

**El rendimiento HTTP incluye la pila HTTP.** Es lo que experimenta un cliente de su flujo, y las filas del motor miden el planificador sin ninguna E/S en el camino.

**Una forma de flujo, un tamaño de carga, una concurrencia.** Un flujo con E/S real, una publicación MQTT o una escritura en base de datos, está dominado por la E/S. Estas cifras son la sobrecarga propia del entorno de ejecución en una carga de trabajo.

**La cola se mueve más que la mediana.** Bajo saturación todo hace cola y la cola manda en p99. La mediana es donde aparece el costo de atender una petición.

**Este es el flujo del benchmark.** El almacén detrás de un cable duradero y las escrituras en tarjeta SD se miden en la página de estado duradero.

## Memoria

RSS es la memoria residente del propio proceso, leída de `/proc`. `podman stats` informa de lo que el kernel carga al contenedor, que puede ser bastante menos de lo que el proceso realmente retiene.