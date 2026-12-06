---
title: "Los pasos de archivos"
description: "Los pasos que leen, escriben, listan y mueven archivos, crean CSV o Excel y leen un PDF, limitados a un directorio y desactivados hasta que lo configure."
---

:::note[Incluye lo que viene]
Esta página también cubre algunas cosas más nuevas que HotLoop Cascade 1.6.3, la última versión. Es posible que parte de ello no esté en lo que tiene instalado. Las [notas de versión](/es/releases/) dicen qué cambió.
:::

Los pasos de archivo (leer, escribir, listar, mover, borrar, crear un archivo CSV o Excel, leer Excel o el texto de un PDF, y el disparador para un archivo que aparece) trabajan en un solo directorio, `HOTLOOP_CASCADE_FILES_DIR`, y no pueden llegar a nada fuera de él. Están activados: si no se indica ninguno, trabajan en `files/` dentro del directorio de datos, y el chart les da un volumen propio montado en `/files`. Ponga la variable en `off` para desactivarlos.
