---
title: "Los pasos de archivos"
description: "Los pasos que leen, escriben, listan y mueven archivos, crean CSV o Excel y leen un PDF, limitados a un directorio y desactivados hasta que lo configure."
---

Los pasos de archivo (leer, escribir, listar, mover, borrar, crear un archivo CSV o Excel, leer Excel o el texto de un PDF, y el disparador para un archivo que aparece) trabajan en un solo directorio, `HOTLOOP_CASCADE_FILES_DIR`, y no pueden llegar a nada fuera de él. Están activados: si no se indica ninguno, trabajan en `files/` dentro del directorio de datos, y el chart les da un volumen propio montado en `/files`. Ponga la variable en `off` para desactivarlos.
