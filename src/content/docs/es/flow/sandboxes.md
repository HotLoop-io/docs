---
title: "Dos sandboxes en HotLoop Flow"
description: "Cómo se acotan el nodo Function y el sandbox de WebAssembly, qué puede tocar cada uno y cómo se ejecuta un plugin en el segundo."
---

El nodo Function se ejecuta en el intérprete de JavaScript (consulte [Postura de seguridad](/es/flow/security/)). Una llamada cuesta de 11.6 a 13.7 µs, pero no es una frontera frente a la memoria. Una función que reserva memoria en un bucle hace crecer el heap de Go hasta que el pod muere, y lo único que el intérprete de JavaScript puede hacer es un tiempo de espera por reloj.

Su memoria lineal tiene un techo duro, y un invitado que reserva más allá recibe una trampa mientras el anfitrión sigue sin inmutarse. Eso cuesta de 184 a 196 µs por llamada, de quince a dieciséis veces una llamada del intérprete de JavaScript. Merece la pena justo cuando ejecuta código en el que no confía del todo, y no en otro caso.

Un flujo ejecuta un invitado WASM mediante un plugin. Un plugin es un módulo firmado con un descriptor a partir del cual el editor dibuja su diálogo, y obtiene acceso al anfitrión solo cuando lo pide y usted dice que sí. La memoria tiene un tope por nodo y un mensaje tiene un tiempo de espera. Un invitado que supera cualquiera de los dos cae en una trampa y llega a un nodo Catch con el motivo, sin derribar nada más. Todo está en [Plugins sin npm](/es/flow/plugins/), incluido cómo confiar en la clave de un editor y qué dicen las negativas. Node-RED necesita npm y una instalación completa de Node.js para este trabajo. Flow lo ejecuta como un archivo aislado que puede verificar antes de cargarlo.

Un plugin se puede escribir en Rust, TinyGo, Zig o AssemblyScript en lugar de JavaScript. El procesamiento de señal que un flujo OT realmente necesita se ejecuta entonces compilado, con un techo de memoria que no admite discusión.

La ABI del invitado son tres exportaciones, dos de ellas ganchos del asignador, y es tan pequeña. Cada exportación es superficie de ataque, y una cosa más que cada autor de invitados tiene que hacer bien.

| Exportación | Firma | Obligatoria |
|---|---|---|
| `hotloop_flow_process` | `(ptr i32, len i32) -> i64` | sí |
| `hotloop_flow_alloc` | `(size i32) -> i32` | sí |
| `hotloop_flow_free` | `(ptr i32, size i32)` | no |

El resultado `i64` empaqueta un desplazamiento en los 32 bits altos y una longitud en los 32 bajos. Apunta a una respuesta JSON en la memoria propia del invitado. Todo cruza como JSON, así que un invitado en cualquier lenguaje puede producirla sin un compilador de esquemas compartido.

Los límites son pequeños. Esto se ejecuta en hardware de borde junto a los flujos que de verdad importan, así que un nodo que necesita más tiene que decirlo:

| Límite | el intérprete de JavaScript | WASM |
|---|---|---|
| Tiempo límite por llamada | 5 s | 5 s |
| Techo de memoria | ninguno exigible | 16 MiB por nodo salvo que el plugin diga otra cosa, 64 MiB como máximo salvo que suba `plugins.maxMemoryMiB`, estricto |
| Salida máxima | 16 MiB | 8 MiB |

Ambos entornos de ejecución son Go puro, sin cgo. Incorpore una sola dependencia cgo y el binario estático y la imagen distroless se van con ella.
