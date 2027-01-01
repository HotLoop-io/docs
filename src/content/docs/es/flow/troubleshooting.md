---
title: "Arregle un rechazo de arranque de Flow"
description: "Lea cada rechazo de arranque que da Flow, qué significa y la corrección de una línea."
---

Más allá de los errores de configuración simples, como un error tipográfico en el YAML o un puerto incorrecto, Flow se niega a arrancar por cinco motivos. Cada rechazo protege la planta. Cada uno imprime la corrección en lugar de un volcado de pila. Quien mira un CrashLoopBackOff lee la respuesta en el registro.

| Rechazo | Solución |
|---|---|
| La autenticación está desactivada | Configure un usuario. O, si la red de verdad está aislada y ha decidido asumirlo, defina `HOTLOOP_FLOW_INSECURE=true` en el entorno. `auth.enabled: false` en el archivo no basta por sí solo. (Hasta 2.0.4 inclusive la variable no hacía nada y se obtenía este rechazo igualmente. Corregido en 2.0.5.) |
| La autenticación está activada sin usuarios | Defina `auth.users`, o `HOTLOOP_FLOW_ADMIN_USER` y `HOTLOOP_FLOW_ADMIN_PASSWORD_HASH`. |
| Un `passwordHash` que no es bcrypt | Ejecute `hotloop-flow hash-password`. Esta comprobación existe para que una contraseña en texto plano nunca acabe en un ConfigMap por accidente. |
| Sin secreto de credenciales | Defina `HOTLOOP_FLOW_CREDENTIAL_SECRET`. O `HOTLOOP_FLOW_ALLOW_PLAINTEXT_CREDENTIALS=true` si esta instancia no guarda ningún secreto. |
| `discovery` o `exec` activados con una lista de permitidos vacía | Enumere lo que se permite, o desactive la función. Una lista de permitidos vacía leída de forma permisiva es exactamente cómo una capacidad estrecha se convierte en un shell. |

Un nodo defectuoso nunca impide que Flow arranque. Un flujo con un solo nodo roto ejecuta todos los demás nodos y registra el fallo. Ejecutar 40 nodos de 41 y decirlo vale más que parar una línea por un error tipográfico en un cuadro de diálogo. Una lista de permitidos de exec que nombra algo que aún no está en el `PATH` avisa al arrancar. Vuelve a resolverse cuando un flujo lo usa, ya que un volumen montado puede incorporarlo después del arranque.

Si el archivo de flujo no se puede analizar, Flow prueba las copias de seguridad de la más nueva a la más antigua. Conserva el archivo dañado a su lado como `.corrupt` y registra exactamente a qué copia recurrió. Si ninguna se puede analizar, se detiene ahí. Nunca arranca vacío aparentando estar sano mientras todos sus flujos han desaparecido. Un despliegue escribe el archivo de flujo *antes* de detener el runtime anterior. Si falla el guardado, sus flujos anteriores siguen funcionando. Ese orden es deliberado, y una prueba falla si alguien lo invierte.
