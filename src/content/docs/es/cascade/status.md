---
title: "Dónde está Cascade"
description: "Cascade se publica: qué contiene y dónde viven la imagen y el chart, con todas las versiones publicadas."
---

Cascade 1.9.7 es la versión de hoy, para amd64 y arm64, y 1.9.6, 1.9.5, 1.9.4, 1.9.2, 1.8.2, 1.8.1, 1.8.0, 1.7.3, 1.7.1, 1.6.3, 1.6.2, 1.6.1, 1.6.0, 1.5.1, 1.5.0, 1.4.2, 1.4.1, 1.4.0, 1.3.1, 1.3.0, 1.2.1, 1.2.0, 1.1.1, 1.1.0, 1.0.2, 1.0.1 y 1.0.0 son las veintisiete anteriores. Esto es lo que añadió cada paso.

- **1.0.0** es la primera con el trabajo de identidad y gobernanza, cada pieza probada contra el servidor real con el que habla: SAML, LDAP y Active Directory, SCIM, roles personalizados, secretos externos, transmisión de registros, variables, carpetas, análisis, anotaciones de ejecución, políticas de redacción, y almacenes de blobs S3 y Azure. También trae un editor nuevo, de modo que cada una de esas piezas tiene su pantalla.
- **1.0.1** la mantiene con la sesión iniciada durante una breve caída de la base de datos. Cascade indica que vuelva a intentarlo y conserva la sesión.
- **1.0.2** permite que un workflow firme y verifique con una clave HMAC guardada como credencial. También permite que un formulario público de otro sitio web llame a un webhook desde el navegador.
- **1.1.0** añade el servidor MCP y las pantallas que le faltaban al editor: credenciales, proyectos, usuarios, el registro de auditoría, los ajustes y su cuenta. El inicio de sesión es ahora la página propia del editor.
- **1.2.0** da al servidor MCP sus últimas cuatro herramientas.
- **1.3.0** pone el editor en inglés y en otros trece idiomas.
- **1.4.0** espera a la base de datos al arrancar, conserva las ejecuciones terminadas el tiempo que usted diga y limpia sus archivos. Puede limitar la frecuencia con la que una clave de API hace llamadas, y hace copias de seguridad y las restaura.
- **1.4.2** da a la página de inicio de sesión un aspecto más limpio.
- **1.5.0** permite que un propietario elimine a una persona, desde Users, la API y el servidor MCP.
- **1.6.0** añade aprobaciones que se responden desde un teléfono, pasos de IA con su propio modelo, control de código fuente con Git con instancias protegidas, y conectores que son archivos.
- **1.6.2** nombra Credential vault y Safe writes en cada pantalla y en cada idioma.
- **1.7.1** convierte a Cascade en cliente MCP. Un paso de agente puede llamar a las herramientas de los servidores MCP que usted añada, y un paso llama a una sola herramienta.
- **1.8.0** da al editor un teclado de verdad. Ctrl+K va a cualquier parte, ? lista todas las teclas en su idioma y Escape cierra lo que está encima. Los pasos se copian, pegan, duplican, deshacen, rehacen y desplazan con el teclado.
- **1.8.1** hace que el cliente MCP ofrezca ML-KEM-1024 como su único intercambio poscuántico.
- **1.9.2** completa la IA privada. Un agente responde mientras el modelo sigue escribiendo, y las evaluaciones puntúan un workflow antes de que un cambio entre en producción. Usted busca en sus propios documentos con un filtro de permisos y conserva la memoria de la conversación. Un modelo de visión acepta imágenes y archivos. El uso y los presupuestos del modelo, un modelo de respaldo y una GPU que arranca y se detiene con el trabajo están todos ahí. Un inicio de sesión durante una caída de la base de datos responde que lo intente de nuevo en un momento.
- **1.9.5** hace que la imagen guarde sus datos en `/data`, de modo que un volumen montado allí simplemente funciona. Una instalación con su base de datos en la carpeta antigua sigue leyéndola.
- **1.9.6** abre Cascade dentro del panel de EmberNET con su sesión ya iniciada.

Cada una de 1.1.1, 1.2.1, 1.3.1, 1.5.1, 1.6.1, 1.6.3, 1.7.3, 1.8.2, 1.9.4 y 1.9.7 añade la imagen arm64 a la versión inmediatamente anterior de esta lista. No migra nada entre 1.0.0 y 1.5.1. 1.6.0 añade tres tablas, 1.7.1 ninguna, 1.8.0 no añade tablas y 1.9.2 añade nueve.

Lo que Cascade hará después está en <a href="/es/cascade/roadmap/">la hoja de ruta</a>.

El repositorio es privado. La imagen y el chart son públicos y se descargan sin iniciar sesión. La imagen es `ghcr.io/hotloop-io/hotloop-cascade`, con las etiquetas `1.9.7`, `1.8`, `1`, `latest` y `stable`, para amd64 y arm64.
