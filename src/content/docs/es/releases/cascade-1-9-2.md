---
title: "Notas de versión: HotLoop Cascade 1.9.2"
description: "Qué trae HotLoop Cascade 1.9.2, qué cambia al actualizar y qué conviene leer antes de tocar una planta en marcha."
sidebar:
  label: "1.9.2"
---

## Qué es esto

La 1.9.2 termina la IA privada para la planta. La instancia de Cascade de un cliente busca en sus propios documentos, recuerda una conversación y lee un plano. Responde mientras el modelo aún escribe y demuestra que un cambio funciona antes de ponerlo en vivo. Todo corre en un modelo que el cliente posee, y cada llamada se cuenta, tiene presupuesto y queda registrada.

## Responda mientras el modelo aún escribe

Una burbuja de chat o una respuesta de voz que espera la última palabra pierde a la persona que espera. Active **Stream** en un agente y envía cada trozo de texto según se escribe. Cada herramienta que empieza o termina, y cada aprobación que necesita, sale también. Un webhook que responde con `stream` mantiene la petición abierta y los pasa como eventos enviados por el servidor, así que las primeras palabras llegan en el primer segundo.

En una instalación dividida, los pods del webhook sostienen a quienes llaman mientras los workers ejecutan los turnos, así que un chat en vivo nunca espera detrás de una ejecución masiva en cola. La ejecución se sigue guardando tras cada turno terminado. Un reinicio continúa desde el último, y quien cuelga deja una ejecución terminada con un registro completo.

## Sepa que un cambio funciona antes de ponerlo en vivo

Un prompt, un modelo o una herramienta nuevos cambian lo que responde un workflow, y un eval le dice cuánto. Guarde un conjunto de datos junto al workflow con una línea por caso: la entrada y lo que contiene una buena respuesta. **Evals: test a workflow** ejecuta el workflow una vez por cada caso y puntúa cada respuesta. Las comprobaciones cubren coincidencia exacta, contiene, una expresión regular y un JSON Schema. También cubren las llamadas a herramientas que hizo un agente, en orden, y la nota de un modelo según su rúbrica.

Cada versión muestra su puntuación. Puede puntuar un cambio antes de guardarlo, y los conjuntos de datos viajan en Git junto a sus workflows. En una instancia protegida, un Git pull retiene un workflow cambiado hasta que su eval alcanza la puntuación de su proyecto.

## Busque en sus propios documentos con el filtro de permisos activo

Convierta manuales, procedimientos y tickets en pasajes con **Cut text into passages**. Añada vectores con **AI: turn text into vectors** y guárdelos en su propio PostgreSQL con **AI: store passages and vectors**. Después pregunte con **AI: find passages for a question**. Cada búsqueda lleva los grupos de acceso de quien pregunta, así que una persona ve solo los pasajes que puede abrir. Un reranker pone primero el mejor pasaje. Los escaneos y los archivos de Office se convierten a Markdown mediante un servidor docling que usted ejecuta.

## Recuerde, vea y manténgase dentro del presupuesto

Un chat o un agente con una clave de conversación continúa donde quedó el último mensaje. Pasados los turnos que elija, los más antiguos se resumen. Adjunte un plano, la foto de una etiqueta o un PDF y un modelo de visión lo lee.

Cada llamada es una fila con sus tokens y su precio. El presupuesto diario o mensual de un proyecto lanza una alerta en el límite blando. En el límite duro detiene la ejecución, o la aparca hasta que el periodo se reinicia. Cuando el servidor del modelo está caído o arrancando, responde en su lugar una credencial de respaldo. **GPU: start, stop or wait for a deployment** levanta una GPU alquilada para una ejecución y la apaga cuando nadie la necesita.

Un chat o un agente que tiene que esperar espera en la base de datos y no ocupa ningún worker. Eso incluye una conversación que otra ejecución mantiene y un presupuesto que tiene que reiniciarse. Un agente también puede pedir a una persona que apruebe una llamada antes de que uno de sus propios workflows envíe, pague o escriba.

## Las personas siguen conectadas durante un parpadeo de la base de datos

Cuando la base de datos parpadea, un inicio de sesión responde "inténtelo en un momento" con un 503 y un Retry-After, la misma respuesta que ya recibe cada petición con sesión iniciada. Un navegador o un balanceador espera y reintenta, quien ya está conectado sigue conectado, y una contraseña incorrecta sigue siendo un 401. El editor lo dice en su idioma.

## Un perfil para cada cliente

Cada instancia de cliente recibe su propio namespace, su propia base de datos, su propia clave y su inicio de sesión mediante Vord. Una política de red le deja llegar solo al modelo y a los sistemas de ese cliente. `docs/CUSTOMER-INSTANCE.md` tiene el archivo de valores.

## Actualizar y volver atrás

La 1.9.2 añade tablas para conversaciones, uso del modelo y presupuestos, arrendamientos de GPU, conjuntos de datos de eval, ejecuciones y puertas, y los eventos de una ejecución en streaming. Ejecute `helm upgrade` a la 1.9.2, o deje que `:stable` actualice las unidades Quadlet, y las migraciones se ejecutan una vez al arrancar. Las migraciones solo avanzan, así que volver a la 1.8.2 exige la copia de seguridad de la base de datos que hizo antes de actualizar.
