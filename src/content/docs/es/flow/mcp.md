---
title: "MCP, en las dos direcciones"
description: "Un agente puede llamar a un flujo como herramienta, y un flujo a una herramienta de cualquier servidor MCP, con tres nodos y uno de ajustes."
---

Un agente que habla el Model Context Protocol puede llamar a un flujo como herramienta. Un flujo también puede llamar a una herramienta de cualquier servidor MCP, incluido el propio de HotLoop. Lo hacen tres nodos y un nodo de configuración. `mcp tool` y `mcp result` sirven un flujo, y `mcp client` sobre una conexión `hotloop-flow-mcp-server` llama hacia fuera. Si solo conecta sensores a paneles, puede saltarse todo esto. Un flujo que no usa ninguno de estos nodos nunca hace una llamada MCP, y las únicas herramientas que Flow sirve por sí mismo son las que leen y cambian sus flujos ([abajo](#las-herramientas-propias-de-flow)).

El protocolo es el del SDK de Go (`github.com/modelcontextprotocol/go-sdk` v1.8.0, con licencia permisiva y algunos archivos aún bajo MIT mientras el proyecto termina de cambiar la licencia). Lo mantiene el proyecto MCP. Habla la revisión actual de la especificación, 2026-07-28, que no tiene handshake y lleva la versión en cada petición. Las revisiones con handshake hasta 2025-11-25 funcionan en el mismo endpoint. Un cliente recibe la que abre, así que no hay nada que configurar.

## Flujos como herramientas

Un nodo `mcp tool` declara una herramienta con un nombre, una descripción para el modelo que la lee y un esquema de entrada. Mientras el flujo está desplegado, Flow la sirve en `/mcp` (bajo la raíz de administración, si la movió). Una llamada se convierte en un mensaje que sale del nodo. `msg.payload` son los argumentos de la llamada y `msg.topic` es el nombre de la herramienta. `msg.mcp` contiene `tool`, `caller` y `callId`. Un nodo `mcp result` más adelante envía la respuesta, igual que `http response` responde a `http in`. Todo lo que hay entre ambos es un flujo como cualquier otro.

```json
[
  {"id": "t1", "type": "tab", "label": "Line"},
  {"id": "tool", "type": "mcp tool", "z": "t1", "toolName": "line_status",
   "description": "Status of a production line: its state and speed.",
   "schema": "{\"type\":\"object\",\"properties\":{\"line\":{\"type\":\"string\",\"enum\":[\"L1\",\"L2\",\"L3\"]}},\"required\":[\"line\"],\"additionalProperties\":false}",
   "x": 100, "y": 100, "wires": [["status"]]},
  {"id": "status", "type": "function", "z": "t1", "name": "status", "outputs": 1,
   "func": "msg.payload = {line: msg.payload.line, state: 'running', askedBy: msg.mcp.caller};\nreturn msg;",
   "x": 300, "y": 100, "wires": [["answer"]]},
  {"id": "answer", "type": "mcp result", "z": "t1", "x": 500, "y": 100, "wires": []}
]
```

**El esquema se comprueba antes de que el flujo se ejecute.** Es JSON Schema, leído como lo lee el nodo `json`. El borrador es 2020-12 salvo que el esquema nombre otro, y un `$ref` a otra URL es un error. Un esquema no válido, una raíz que no es un objeto, un nombre de herramienta que MCP no permite o dos nodos que sirven el mismo nombre hacen fallar el despliegue de ese nodo. El despliegue da el motivo. Una llamada cuyos argumentos no encajan se responde como un error de herramienta que nombra el campo incorrecto, `arguments.line: value must be one of "L1", "L2", "L3"`. El modelo puede corregirlo y reintentar, y el flujo nunca ve la llamada incorrecta. Una carga de objeto vuelve como objeto y como su texto JSON, y el texto vuelve como texto. Un `mcp result` alimentado por un nodo Catch, o con "The work failed" marcado, responde como un error de herramienta con las palabras del propio error. Una llamada que nada responde recibe ese aviso tras el tiempo de espera de respuesta, 30 segundos si no lo cambia. El error va a un nodo Catch. Un redespliegue espera a las llamadas en curso.

**Un agente es un llamador como cualquier otro.** `/mcp` acepta los mismos tokens que la API de administración, un token de sesión o un token de API. Cada llamada tiene un llamador. Sin token es un 401, un token que Flow no conoce es un 401 y un token sin el permiso `mcp.call` es un 403, todo antes de que el protocolo vea la petición. Una instancia que se ejecuta con `HOTLOOP_FLOW_INSECURE` responde 403 a toda petición `/mcp`, porque una llamada a una herramienta necesita un llamador que poner en el registro de auditoría. Un token para un agente es un token como cualquier otro:

```yaml
auth:
  tokens:
    - name: agent
      hash: sha256:...          # from: hotloop-flow token -name agent
      permissions: ["mcp.call"]
      rateLimit: {calls: 60, per: 1m}   # optional; no rateLimit, no limit
```

La llamada se ejecuta con los derechos de esa identidad, así que todo llamador necesita `mcp.call` (o `mcp.*`, o `*`). Ponga otro permiso en el cuadro "Extra permission" de una herramienta, por ejemplo `mcp.line3`. Entonces el llamador necesita también ese, y sin él no ve la herramienta en la lista. Dos agentes pueden compartir un Flow y ver herramientas distintas.

**Un token puede limitarse a un número fijo de llamadas.** `rateLimit` en un token de API dentro de `auth.tokens` es `calls` en una ventana, `per`, y la ventana es de un minuto si no la indica. La ventana empieza con la primera llamada del token. Una llamada por encima del número se rechaza hasta que termina la ventana, y entonces el recuento vuelve a empezar. Una llamada rechazada nunca llega al flujo. Se responde como un error de herramienta que dice cuántos segundos esperar, de modo que a un agente en bucle se le pide que vaya más despacio con palabras que lee. La especificación no nombra ningún error para esto, así que Flow usa el error de herramienta que ya define para una llamada que no se puede hacer. Un token sin `rateLimit` nunca se limita, y un token de sesión tampoco, porque es de una persona. Cada token cuenta por su cuenta y el recuento vive en memoria, así que un reinicio lo empieza de nuevo. Un rechazo es una fila `mcp.refused` con el motivo `rate limit exceeded`, de modo que una avalancha también se ve en el registro de auditoría.

**Cada llamada queda en el registro de auditoría, con el nombre del llamador.** `mcp.call` se escribe antes de que el flujo se ejecute, con la herramienta, el nodo y un id de llamada. `mcp.result` le sigue, con el resultado y los milisegundos. `mcp.refused` registra un token incorrecto, un token sin el permiso, una herramienta que no puede llamar o argumentos que no encajaban. Los argumentos en sí nunca se escriben. Una petición sin ningún token tampoco se escribe, porque no hay nadie al otro lado a quien nombrar. `GET /audit?event=mcp.` lo lee todo, y `?user=token:agent` lo acota a un agente.

Pruébelo con el inspector del propio proyecto MCP, que no necesita nada de Flow:

```bash
npx @modelcontextprotocol/inspector@2.12.0 --cli http://localhost:1880/mcp \
  --transport http --header "Authorization: Bearer $TOKEN" \
  --method tools/call --tool-name line_status --tool-arg line=L3
```

Una prueba de flujo pone el mensaje que habría producido una llamada donde está el nodo `mcp tool`. `mcp result` entrega a la prueba lo que habría respondido como `{isError, text, structuredContent}`, de modo que el flujo se prueba sin servidor.

## Las herramientas propias de Flow

Un agente también necesita ver y cambiar los flujos, así que Flow sirve 45 herramientas propias en el mismo `/mcp`, junto a las de los flujos. Leen y escriben. Siete son sobre los flujos, en la tabla de abajo, y el resto son las demás rutas de la API de administración. Cubren los ajustes, la paleta, el registro de auditoría, el detalle y las diferencias de los despliegues, la exportación, las pruebas de flujo, las trazas de mensajes, las cifras del runtime y el restablecimiento del segundo factor. También cubren los diagramas e instrumentos: listar y leer un diagrama, ejecutarlo y detenerlo, manejar su depurador, fijar un control de su panel y activar o desactivar las escrituras de un instrumento. La página de MCP tiene cada herramienta, su ruta y su permiso, y las pocas rutas que no son herramientas y por qué.

| Herramienta | Qué hace | Permiso |
|---|---|---|
| `list_flows` | cada pestaña y subflujo: id, etiqueta, desactivado, número de nodos y la revisión | `flows.read` |
| `get_flows` | todo el conjunto desplegado tal como lo lee el editor, con la revisión | `flows.read` |
| `get_flow` | una pestaña o subflujo con sus nodos, por id | `flows.read` |
| `deploy_flows` | **deploy**: sustituye todo el conjunto, con la revisión que leyó y una nota | `flows.write` |
| `list_deployments` | el historial de despliegues, del más reciente al más antiguo | `flows.read` |
| `rollback_deployment` | **roll back** a un despliegue anterior, como uno nuevo | `flows.write` |
| `inject_node` | **press** de un nodo inject, con un mensaje propio | `inject.write` |

Ninguna es una segunda implementación. Cada una ejecuta el propio manejador de la API de administración para el mismo trabajo, como el llamador que el endpoint autenticó. Un despliegue se encuentra, por tanto, con todo lo que se encuentra un despliegue desde el editor. El documento tiene que analizarse y la revisión tiene que ser la actual (una vacía sobrescribe). Los cables que no coinciden sobre lo que viaja por ellos se rechazan, los plugins no permitidos se rechazan y las pruebas de flujo que fallan rechazan el despliegue, cada uno con las palabras de la propia ruta. El historial de despliegues registra al llamador y la nota. El registro de auditoría tiene la fila `deploy` o `inject` con el nombre del llamador, junto a las filas `mcp.call` y `mcp.result` que deja cada llamada a una herramienta. Un llamador necesita `mcp.call` y el permiso propio de la herramienta, y una herramienta que no puede llamar no aparece en su lista. Las herramientas permanecen tras un despliegue, que solo elimina las herramientas de los flujos. Un flujo no puede servir ninguno de sus nombres.

`deploy_flows` sustituye todo el conjunto, así que un agente lee primero `get_flows`. Devuelve el conjunto cambiado, con la `rev` que recibió.

## Llamar a herramientas de otros servidores

Un nodo `mcp client` llama a una herramienta cuando llega un mensaje, sobre una conexión `hotloop-flow-mcp-server`. La conexión guarda la dirección MCP del servidor, un token bearer si lo pide y un tiempo de espera. La herramienta y sus argumentos son entradas tipadas, así que ambos pueden venir del mensaje. `msg.payload` es la respuesta estructurada de la herramienta cuando la tiene, el texto cuando todo lo que dijo fue texto, y el contenido tal como llegó cuando era otra cosa. `msg.mcp` tiene el servidor, la herramienta y la respuesta completa. La otra operación, "List the tools", pone en `msg.payload` cada herramienta del servidor con su descripción y su esquema de entrada.

Una herramienta que informa de un error lanza uno con las palabras del servidor, así que un nodo Catch ve lo que habría visto el modelo. **Una llamada nunca se envía dos veces.** Una herramienta puede mover equipos, y una conexión caída no dice si el servidor la ejecutó. El error dice que la conexión falló, y el siguiente mensaje vuelve a conectar. El token va a la dirección que usted dio y a ningún otro sitio, así que no se sigue una redirección y un error nunca repite el token. La conexión confía en las raíces de certificados del sistema y en nada más.

Para HotLoop es la dirección de su `/mcp` y el `mcp-token` del Secret de su release. Todas las herramientas de la documentación MCP de HotLoop están ahí:

```json
{"id": "plant", "type": "mcp client", "z": "t1", "server": "hotloop",
 "tool": "get_plant_status", "toolType": "str", "arguments": "{}", "argumentsType": "json",
 "x": 300, "y": 100, "wires": [["use"]]}
```

HotLoop ve la llamada como la de un cliente MCP, bajo sus propias reglas. MCP lee y escribe por la misma barrera que todos los demás. Un `write_tag` a un tag armado dentro de rango pasa cuando las escrituras propias de HotLoop están activadas. Uno que HotLoop rechaza, por ejemplo un tag que nadie marcó como escribible, vuelve como el error del nodo con las palabras de HotLoop. Para escribir por la barrera de HotLoop desde un flujo sin MCP, use los nodos de HotLoop de arriba.

## Contra qué se probó

**El servidor** se prueba con el propio cliente del SDK de Go sobre HTTP real, en ambas épocas. Las pruebas cubren listar, llamar, argumentos rechazados, un permiso rechazado, un token rechazado, las filas de auditoría y una herramienta que desaparece cuando su nodo se detiene. También ejecutan todo el servidor de administración delante, con tokens reales de API y de sesión y el registro de auditoría en disco. El Inspector CLI 2.12.0 del proyecto MCP listó las herramientas de un Flow en ejecución y las llamó. Flow lo rechazó sin token y con uno inventado. El nodo `mcp client` se ejecutó contra un HotLoop 4.18.10 real (la imagen IoT publicada). Listó sus 27 herramientas, llamó a `get_plant_status`, `list_devices` y `get_states`, y usó las respuestas. HotLoop lo rechazó con un token incorrecto y sin token, y dio su propio error para una herramienta que no existe y para una escritura que MCP no tiene permitido hacer. Una herramienta de Flow llamada por el Inspector ejecutó un flujo que llamó al MCP de HotLoop y respondió con lo que este dijo.

Un token bearer es la vía de entrada, en ambas direcciones. HotLoop 4.18.10 habla las revisiones con handshake, así que el nodo lo encuentra así. Un servidor con handshake que olvida una sesión, como tras un reinicio, hace fallar la primera llamada posterior, una vez. La siguiente vuelve a conectar. La limitación de frecuencia es por token de API y empieza cuando la configura. Un token sin `rateLimit` queda acotado por las colas, que ya tienen un techo, y por el tamaño de la petición, 4 MiB.
