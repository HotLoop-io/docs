---
title: "Cada escritura Modbus deja un registro"
description: "Cada escritura Modbus de un flujo pasa por la puerta de escritura: interruptor general, indicador, rango y una fila de auditoría antes de enviar el valor."
---

:::note[Cubre lo que viene]
Esta página también cubre algunas cosas más nuevas que HotLoop Flow 2.23.2, la última versión. Partes de ella pueden faltar en lo que usted tiene instalado. Las [notas de la versión](/es/releases/) dicen qué cambió.
:::

Cada escritura Modbus y Siemens S7 que hace un flujo pasa por la puerta de escritura que usa HotLoop Gateway. Ningún valor llega a sus equipos sin un registro. La puerta comprueba el interruptor general y luego la marca de escritura y el rango del destino. Escribe una fila de auditoría antes de enviar el valor, la completa después y registra una negativa como una negativa. Una petición de escritura es una fila de auditoría, sea cual sea el número de registros que lleve. La fila nombra el dispositivo: la unidad en Modbus, el rack y la ranura en S7. Nombra el destino, como `holding:100:float32` o `DB2.DBW50`, y el valor o la lista. También nombra el flujo y el nodo que lo pidió.

Un destino se arma la primera vez que un flujo escribe en él, así que todo flujo que escribía antes sigue escribiendo. La base de datos de estado guarda dos tablas: `write_tag`, que guarda el interruptor y los límites de cada destino, y `write_audit`. En `write_tag`, ponga `writable` a 0 para apagar un destino. Fije `has_range`, `min_value` y `max_value` para rechazar un número fuera de sus límites. El interruptor general es `writes.enabled`, activado por defecto. Write through HotLoop en un nodo de escritura sigue enviando el valor por la puerta propia de HotLoop.
