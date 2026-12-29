---
title: "Cada escritura Modbus deja un registro"
description: "Cada escritura Modbus de un flujo pasa por la puerta de escritura: interruptor general, indicador, rango y una fila de auditoría antes de enviar el valor."
---

Toda escritura Modbus que hace un flujo pasa por la puerta de escritura que usa HotLoop Gateway. Ningún valor llega a su equipo sin un registro. La puerta comprueba el interruptor general, luego el indicador de escritura y el rango del destino. Escribe una fila de auditoría antes de enviar el valor, la completa después y registra un rechazo como rechazo. Una solicitud de escritura es una fila de auditoría, sea cual sea el número de registros que lleve. La fila nombra el dispositivo y la unidad, el destino (como `holding:100:float32`) y el valor o la lista. También nombra el flujo y el nodo que lo pidió.

Un destino se arma la primera vez que un flujo escribe en él, así que todo flujo que escribía antes sigue escribiendo. La base de datos de estado guarda dos tablas: `write_tag`, que guarda el interruptor y los límites de cada destino, y `write_audit`. En `write_tag`, ponga `writable` a 0 para apagar un destino. Fije `has_range`, `min_value` y `max_value` para rechazar un número fuera de sus límites. El interruptor general es `writes.enabled`, activado por defecto. Write through HotLoop en un nodo de escritura sigue enviando el valor por la puerta propia de HotLoop.
