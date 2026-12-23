---
title: "Notas de versión: HotLoop core 4.30.0"
description: "Qué trae HotLoop core 4.30.0, qué cambia al actualizar y qué leer antes de tocar una planta en marcha."
sidebar:
  label: "4.30.0"
---

Traiga el historiador antiguo con usted, inicie sesión en Kafka como de verdad lo quiere el broker de una planta y hable con MQTT Engine de Ignition como debe ser.

- **Importe un historiador heredado.** Settings, Import history, o `POST /api/import/history`. Lee las tablas de historiador SQL de Ignition, el protocolo de líneas de InfluxDB y CSV anotado, los valores registrados de PI Web API, las exportaciones de AVEVA Historian y PI, y cualquier CSV, largo o ancho. La tendencia continúa a través de la unión, un informe cubre el año y nadie mantiene encendido el servidor antiguo para consultar algo. Las horas sin zona se leen en la zona que usted indique, porque la exportación de un historiador antiguo casi siempre está en hora local, y la importación le dice la primera y la última lectura para que pueda comprobarla con la tendencia antigua. Vea docs/HISTORIAN-IMPORT.md.
- **Kafka que inicia sesión como el broker de una planta.** El destino de historiador Kafka ahora acepta un certificado de cliente (TLS mutuo), Kerberos con contraseña o con keytab, o un token OAuth, y escribe a través de un registro de esquemas con Avro, JSON Schema o Protobuf. Los secretos se sellan y nunca se leen de vuelta. Un broker que le rechaza se muestra caído con sus propias palabras. Vea [Destinos del historiador](/es/iot/historian-targets/#api-de-kafka-flujo-de-eventos).
- **El publicador de edge habla MQTT Engine.** Métricas tipadas con unidades y rangos, las escrituras de un host pasan por la misma puerta de escritura que cualquier otra y se declara el rebirth. Lo ejecuté contra MQTT Engine en Ignition, y lo que ve un host es lo que ve una persona.
- **Pruebas que no necesitan internet.** La prueba del catálogo de protocolos lee una instantánea servida en local y no 26 paquetes de hotloop.io, y la prueba del libro de registro pagina hasta agotar los datos.
- **Actualizar desde la 4.29.0.** Un simple `helm upgrade`. Sin migración y sin secreto nuevo.
