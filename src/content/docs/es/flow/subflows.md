---
title: "Subflujos: cree un nodo una vez y reutilícelo"
description: "Envuelva un conjunto de nodos en un único nodo reutilizable con sus propias propiedades, y vea qué comparte un subflujo con el flujo que lo rodea."
---

Envuelva un conjunto de nodos una vez y reutilícelo en cualquier parte, con cada instancia configurada por separado. Cada instancia recibe su propia copia de los nodos de la plantilla, su propio contexto de flujo y sus propias propiedades resueltas. La misma plantilla muestra `4.2 bar` en una instancia y `4.2 kPa` en la siguiente. Esto se verifica de extremo a extremo con un despliegue real, no se afirma en una prueba unitaria.

La expansión produce un **grafo separado** en lugar de reescribir los flujos analizados. Esa única decisión de diseño deja intacto el archivo de flujo, así que el viaje de ida y vuelta idéntico byte a byte sigue en pie. El grafo expandido es un grafo corriente. El planificador, el enrutado de Catch, las métricas y los eventos de estado funcionan dentro de un subflujo sin casos especiales.

El anidamiento funciona. Un error que nadie captura dentro de un subflujo sale hasta el nodo Catch de la pestaña que lo llama. Ningún error desaparece. Un nodo de configuración declarado dentro de una plantilla es **compartido** por todas las instancias en vez de copiado. Un broker MQTT dentro de un subflujo significa que el autor quiere una sola conexión. Copiarlo abriría una conexión por instancia contra algo que casi seguro las cuenta.
