---
title: "El editor de Cascade"
description: "El editor viene en el binario de Cascade: carpetas, lienzo con ejecutar hasta aquí, ejecuciones paso a paso, credenciales, proyectos, usuarios y auditoría."
---

El editor viene integrado en el binario, así que no hay nada más que ejecutar y no descarga nada de ningún sitio. Abra la dirección en la que escucha el servidor e inicie sesión. Es una aplicación Astro con islas Svelte, compilada a archivos estáticos al construir la imagen. Usa los mismos colores y la misma tipografía que cualquier otra pantalla de HotLoop, y sigue a su sistema, claro u oscuro, hasta que usted elija.

![Flujos de trabajo, en carpetas](/synced/cascade/docs/screenshots/workflows.png)

Los workflows viven en proyectos. Los workflows de un proyecto viven en carpetas que se anidan tan hondo como su planta, del área a la línea y a la celda. Un workflow se mueve entre carpetas desde su propia fila.

![El lienzo, con un paso seleccionado y sus ajustes al lado](/synced/cascade/docs/screenshots/editor.png)
![Lo mismo, en oscuro](/synced/cascade/docs/screenshots/editor-dark.png)

El lienzo está donde siempre. Arrastre de una salida a una entrada, mueva un paso, pulse `Ctrl+S` para guardar y pulse `Delete` para quitar un paso. Run to here ejecuta lo que hay en pantalla, sin guardar, hasta el paso que eligió. Muestra lo que el paso produjo como tabla, como campos o como JSON. Puede fijar esa salida para que el paso deje de ejecutarse mientras construye los siguientes. Cada campo admite una expresión y muestra a qué equivale según la última ejecución de prueba. Un guardado sobre el de otra persona se avisa, no se obedece.

![Una ejecución fallida, dibujada tal como se ejecutó](/synced/cascade/docs/screenshots/run.png)

Una ejecución se dibuja con el resultado de cada paso. Puede reintentarla desde el paso que falló o desde cualquier otro, o depurarla en el editor frente a los cambios. Los pasos anteriores al que vuelve a ejecutar conservan lo que hicieron, así que una escritura que ya ocurrió no ocurre dos veces. Una persona puede dejar después en una ejecución un pulgar arriba o abajo, una nota y etiquetas. La lista de ejecuciones las encuentra por ellos.

![Ejecuciones, con lo que dijeron las personas sobre ellas](/synced/cascade/docs/screenshots/executions.png)
![Análisis de los últimos siete días](/synced/cascade/docs/screenshots/insights.png)
![Roles](/synced/cascade/docs/screenshots/roles.png)
![Políticas de redacción](/synced/cascade/docs/screenshots/redaction.png)

El resto del trabajo de gobernanza está en Settings. Incluye los roles y quién los tiene, las políticas de redacción (un workflow elige una en sus ajustes, desde el editor), los proveedores externos de secretos, la transmisión de registros, y el inicio de sesión y SCIM. Los cambia un propietario o un administrador. Todos los demás leen lo que se les permite y nunca se les ofrece un botón que el servidor rechazaría, y el servidor lo rechazaría igualmente.

Cuatro pantallas acompañan a los workflows. Las credenciales se crean, abren, cambian, comparten con otros proyectos y eliminan en su propio proyecto. Un campo secreto se introduce una vez y la pantalla solo dice que está definido. Projects guarda quién está en cada uno y con qué rol, y las claves de cuenta de servicio con las que inicia sesión una integración permanente. Su cuenta (la dirección de la barra superior) crea y revoca sus claves de API, con las que inician sesión la API REST y el servidor MCP. También cambia su contraseña. Para propietarios y administradores, Settings tiene los ajustes generales (segundo factor, el workflow de error). Users crea personas, las desactiva y deja que un propietario elimine a una, de modo que sus inicios de sesión y claves desaparecen mientras sus workflows permanecen. El registro de auditoría se lee, se filtra y se comprueba contra manipulaciones allí mismo. El inicio de sesión es el mismo editor, en `/login`, y conserva el inicio de sesión único, el inicio de sesión de directorio, las passkeys y los códigos de recuperación.

![Credenciales, sin mostrar nunca el secreto](/synced/cascade/docs/screenshots/credentials.png)
![Proyectos y quién está en uno](/synced/cascade/docs/screenshots/projects.png)
![El registro de auditoría y la comprobación de que está íntegro](/synced/cascade/docs/screenshots/audit.png)
![Su cuenta y sus claves de API](/synced/cascade/docs/screenshots/account.png)

Para usted, esto significa que todo lo que Cascade puede hacer es algo que usted puede hacer desde esta pantalla, en un equipo de planta sin internet, sin una línea de curl.

El editor habla el idioma de quien lo tiene delante. El selector de la barra superior (y de la página de inicio de sesión) lista cada idioma con su propio nombre. Recuerda la elección en ese navegador y, la primera vez, empieza en el idioma de su navegador. Los títulos de los pasos y su ayuda, los tipos de credencial, los botones, los rechazos que envía el servidor, las fechas, los números y las duraciones aparecen en el idioma elegido. El árabe se escribe de derecha a izquierda, y el lienzo de workflows se sigue dibujando de izquierda a derecha, como para todos. Un idioma se ofrece solo cuando están todas sus palabras. `web/src/i18n/check.mjs` hace fallar la compilación cuando falta una línea, un marcador o una forma plural, y `web/scripts/i18n-scan.mjs` la hace fallar con el texto escrito directamente en una pantalla. Las palabras viven en `web/src/i18n/locales/<language>/`. Una prueba de Go comprueba contra ellas cada tipo de paso o rechazo que gana el servidor. La salida propia de una ejecución, y lo que dijo cualquier programa al que llamó un paso, se muestra tal como se registró.

Para usted, esto significa que sus operadores leen la pantalla en su propio idioma, y que una pantalla nueva no puede salir con una línea en inglés que nadie tradujo.
