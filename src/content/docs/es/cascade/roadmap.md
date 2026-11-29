---
title: "Hoja de ruta de Cascade"
description: "Lo que Cascade ofrece hoy, de la identidad y las aprobaciones a Git y los pasos de IA, y lo que hará después."
---

Cascade es automatización de flujos de trabajo para la planta, en un solo binario. Todo aquí es gratis, sin nivel de pago y sin ninguna comprobación de licencia en el código. Todo lo que figura en Disponible hoy está en Cascade hoy. Lo siguiente es lo que hará cada elemento cuando llegue.

## Disponible hoy

- **El motor.** Ejecuciones duraderas, una cola en Postgres y workers, expresiones, un paso Code en su propia jaula, una bóveda de credenciales con OAuth2, webhooks, programaciones y disparadores MQTT.
- **Identidad y gobierno.** Usuarios con MFA obligatoria, OIDC, SAML, LDAP y Active Directory, SCIM, roles personalizados, proyectos y RBAC, auditoría, historial de versiones, secretos externos, envío de registros, variables, carpetas, estadísticas y políticas de redacción de ejecuciones.
- **El editor en 14 idiomas.** Inglés, español, francés, italiano, alemán, noruego bokmål, búlgaro, griego, coreano, japonés, vietnamita, hindi, chino simplificado y árabe, con el árabe escrito de derecha a izquierda. Fechas, números y duraciones siguen el idioma.
- **Un servidor MCP.** Un agente maneja Cascade desde fuera, con herramientas para las pantallas del editor y para eliminar a una persona.
- **Formularios con aprobación humana.** Un paso Ask for approval detiene una ejecución y pregunta a una persona en su teléfono, y luego continúa desde Aprobado o Rechazado con quién respondió, cuándo y qué dijo.
- **Git, entornos e instancias protegidas.** Los flujos de trabajo de un proyecto viven en un repositorio Git, uno por archivo. Push y pull desde una pantalla, la API o MCP, y una instancia protegida recibe sus flujos de trabajo solo desde Git.
- **Conectores como archivos.** Describa cualquier API web en un archivo y cada llamada se convierte en un paso, con las herramientas para escribir, probar, publicar e instalar uno.
- **Pasos de IA.** Ask a model y Run an agent, con su propio modelo, local o alojado con su clave.
- **Escala.** Un rol de webhook, un límite de concurrencia por flujo de trabajo y muchos principales contra una base de datos que disparan cada franja programada exactamente una vez.
- **Un editor nuevo.** Reescrito en Astro con islas de Svelte, incrustado en el único binario, con los colores de HotLoop y el modo claro u oscuro de su sistema.

## Lo siguiente

- **Un constructor de flujos de trabajo con su propio modelo.** Describa un flujo de trabajo con palabras sencillas y deje que su propio modelo lo construya, sin nada alojado.
