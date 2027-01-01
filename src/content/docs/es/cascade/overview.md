---
title: "Cascade: trabajos que sobreviven al reinicio"
description: "Haga que la planta hable con todo lo demás con workflows con puntos de control, donde un reintento es una fila en la base de datos, en un binario Go estático."
---

Cascade hace que la planta hable con todo lo demás y la mantiene hablando cuando un enlace se rompe. Una alarma, un webhook, una programación, una fila nueva o una ráfaga de MQTT se convierte en un lote de elementos. Los elementos pasan por pasos que llaman a sistemas reales con credenciales reales. Si el equipo se reinicia o un worker muere a mitad de camino, otro worker retoma el trabajo en el siguiente paso sin terminar. Cada paso terminado tiene un punto de control, así que el trabajo se reanuda en menos de un minuto. Un paso que se interrumpió se ejecuta de nuevo con la misma clave de idempotencia. Si una API no responde, un paso con política de reintento espera y vuelve a intentarlo. Cada reintento es una fila en la base de datos, así que sobrevive a un reinicio.

Es un único binario Go estático. Ejecútelo sobre SQLite en un equipo de bajo costo, o sobre Postgres con tantos workers de k3s como quiera. Postgres es también la cola, así que un clúster de planta no tiene un Redis que mantener.

## Lo que Cascade mantiene seguro y abierto

Cascade mantiene a la planta hablando con todo lo demás, y cuatro decisiones lo hacen seguro para sus equipos y su personal.

**Sus equipos se mueven solo a través de Safe writes.** Cascade lee y se suscribe, mientras que todo lo que mueve una válvula o cambia una consigna pasa por Safe writes de HotLoop. Así, la auditoría de la puerta ve cada escritura, sea cual sea el workflow que la inició. Su registro de auditoría se mantiene honesto porque ningún workflow tiene una puerta trasera al PLC.

**Las expresiones siguen siendo pequeñas, seguras y finitas.** Las expresiones de campo usan expr, el mismo lenguaje pequeño que usan las automatizaciones de HotLoop. Siempre termina y no toca el sistema operativo, la red ni el sistema de archivos, así que expr es seguro en cada campo. JavaScript vive en un único lugar. El paso Code lo ejecuta en un proceso aislado aparte, sin secretos, sin red y sin sistema de archivos. Mantener JavaScript fuera de todos los demás campos mantiene fuera de ellos la ejecución remota de código.

**Cada función llega a todos.** SSO, MFA obligatorio, RBAC, auditoría, historial de versiones, claves de API con alcance y workers de alta disponibilidad llegan a todos. No hay ninguna comprobación de licencia en el código, así que nada se retira más adelante.

**Cascade funciona sin la nube.** No hay servidor de licencias ni dependencia de la nube. Las únicas conexiones que salen del equipo son las llamadas de sus pasos y el endpoint OTLP que usted indique. Cada llamada de un paso pasa por una única política de salida. No se envía nada a ningún sitio hasta que usted lo indique.

## Ponga Cascade a trabajar en su planta

Cada paso terminado tiene un punto de control, así que un trabajo retoma donde se detuvo después de una caída. [Ejecute Cascade](/es/cascade/running/), ejecútelo [con Podman Quadlet](/es/cascade/quadlet/) o lea [la hoja de ruta de Cascade](/es/cascade/roadmap/). ¿Lo va a usar en una planta? [Usar HotLoop en una empresa](/es/business/) explica las licencias y cómo contactarnos.
