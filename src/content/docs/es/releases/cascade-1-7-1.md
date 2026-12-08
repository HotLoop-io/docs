---
title: "Notas de versión: HotLoop Cascade 1.7.1"
description: "Qué trae HotLoop Cascade 1.7.1, qué cambia al actualizar y qué conviene leer antes de tocar una planta en marcha."
sidebar:
  label: "1.7.1"
---

## Qué es esto

1.7.1 convierte a Cascade en cliente MCP. Hasta ahora un agente podía manejar Cascade desde fuera, a través del servidor MCP. Ahora un flujo puede llegar en el otro sentido: un paso de agente de IA puede usar las herramientas de servidores MCP que gestiona otra persona, como un historiador, un sistema de mantenimiento o el servicio de un proveedor, igual que usa sus otros flujos.

## Añadir un servidor, elegir sus herramientas

Un servidor MCP es un nuevo tipo de credencial, Servidor MCP. Su dirección y su token viven en la bóveda de credenciales como cualquier otro secreto, sellados, sin mostrarse nunca más y sin pasar nunca a un registro. Habla los transportes MCP actuales sobre TLS, sale por la política de salida como cada llamada que hace un flujo, y admite un certificado de CA si el servidor usa su propia autoridad.

En el paso del agente, añada el servidor y pulse Cargar las herramientas. Cascade se conecta, lista lo que ofrece el servidor y usted marca las herramientas que el agente puede usar, o deja todas activas. Actualizar vuelve a preguntar al servidor. Una herramienta que no eligió nunca se ofrece, y si el modelo la pide igualmente se le dice que no existe y nunca se llama al servidor.

## Una persona puede decir que sí primero

Para cada servidor elige cuándo espera una llamada: nunca, para cada herramienta, para cada herramienta que cambia algo, o para las herramientas que marque. Una llamada que espera detiene la ejecución como lo hace Pedir aprobación, en la misma página, con la herramienta, el servidor y los argumentos exactos delante del aprobador. Si aprueba, la llamada sale. Si rechaza, o deja que caduque, al agente se le dice que fue rechazada y sigue. Con un no no se llama a nada.

Cada llamada es una fila del registro de auditoría: qué servidor, qué herramienta, cómo terminó y quién la aprobó. Nombra los argumentos y nunca sus valores.

## Una herramienta desde un flujo

El nuevo paso MCP: call a tool llama a una sola herramienta con los argumentos que usted da, sin ningún modelo de por medio, y pone la respuesta en el elemento. Ponga un paso Pedir aprobación delante cuando deba decidir una persona.

## También en esta versión

Todo esto está en el editor en los catorce idiomas. El servidor MCP ahora marca como de solo lectura las herramientas que solo leen, de modo que una plataforma de agentes que pregunta antes de un cambio pueda distinguirlas. La API tiene una ruta nueva, `POST /api/v1/credentials/{credential}/mcp-tools`, y el servidor MCP tiene una herramienta nueva, `list_mcp_tools`, con lo que son 92. La página de MCP tiene toda la mitad del cliente.

## Actualizar y volver atrás

Sin migraciones. Haga `helm upgrade` a 1.7.1, o deje que `:stable` actualice las unidades Quadlet. Volver a la 1.6.3 es seguro, porque nada cambió en la base de datos, aunque un flujo que use un servidor MCP no se ejecutará allí.
