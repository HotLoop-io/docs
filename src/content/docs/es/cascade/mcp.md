---
title: "El servidor MCP"
description: "Cascade tiene un servidor MCP que lee y escribe: 106 herramientas, cada una es una ruta de la API con su propio manejador, permiso, motivo y fila de auditoría."
---

MCP funciona en ambas direcciones en Cascade, y esta página tiene las dos mitades. El [servidor](#el-servidor) es donde un agente se conecta a Cascade. El [cliente](#cascade-como-cliente-mcp) es donde un paso de agente dentro de un workflow llama a herramientas de servidores MCP que ejecuta otra persona.

## El servidor

Cascade tiene un servidor MCP, y lee y escribe. Viene activado, en `/mcp` en la misma dirección que la API y el editor. Un agente que se conecta a él puede hacer lo que puede hacer la persona detrás de su clave, y nada más. No tiene un modo de solo lectura que haya que rodear. Un servidor que un agente puede mirar pero no tocar es una página de estado, y usted ya tiene una.

106 herramientas, y cada una de ellas es una ruta de la API REST. Una llamada pasa por la ruta y nunca a su lado. El propio manejador de la ruta comprueba el permiso, valida el cuerpo, hace el cambio y escribe la fila de auditoría. No se copió nada al servidor MCP que pueda desviarse, y no se dejó fuera nada que pueda saltarse.

Un agente con su clave puede cambiar todo lo que usted puede cambiar desde el editor: un flujo de trabajo, una credencial, un proyecto o una persona. Trabaja dentro de los límites de su rol, y el registro de auditoría dice que fue un agente y cuál.

### Conectar

Cree una clave. En el editor está en su cuenta, o con la API:

```sh
curl -s -X POST https://cascade.plant.example/api/v1/api-keys \
  -H "X-CSRF-Token: $CSRF" -b cookies.txt -H 'Content-Type: application/json' \
  -d '{"name":"line 4 agent","scopes":["*"],"days":30}'
```

El token vuelve una sola vez, y empieza por `hlc_`. Una clave hace lo que puede hacer su titular, recortado a sus ámbitos. Dé a un agente `["workflow.read","execution.read"]` y podrá mirar y no tocar. Una clave de cuenta de servicio funciona igual, con un proyecto, un rol y un administrador de proyecto que la creó. Es la clave adecuada para una integración permanente.

Después apunte el cliente a `/mcp` y envíe la clave como token bearer. El transporte que habla es HTTP en streaming:

```json
{
  "mcpServers": {
    "cascade": {
      "type": "http",
      "url": "https://cascade.plant.example/mcp",
      "headers": { "Authorization": "Bearer hlc_..." }
    }
  }
}
```

Una petición recibe un 401 antes de llegar a una herramienta cuando no tiene clave, tiene una clave incorrecta o una clave revocada o caducada. Recibe el mismo 401 cuando se ha desactivado a la persona de la clave. Una clave que se revoca en mitad de una sesión deja de funcionar en su siguiente llamada.

### Las reglas

**Los permisos son los de la ruta.** `whoami` dice qué proyectos puede ver la clave y su rol en cada uno. Una herramienta que la clave no puede usar se rechaza con el motivo propio de la ruta. Eso es 403 para un permiso que le falta y 404 para algo que no puede ver. La API REST da las mismas respuestas. Ambas son decisiones, no fallos que haya que rodear.

**Una escritura necesita un motivo.** Toda herramienta que cambia algo recibe un `reason` y se niega sin él. Se escribe en el registro de auditoría con su clave y el nombre que se dio su cliente.

**Los secretos se quedan donde están.** Ninguna herramienta devuelve el campo secreto de una credencial a ninguna clave. Una credencial creada por MCP tiene sus secretos sellados en la bóveda según llegan, y `get_credential` es la misma vista sin secretos que tiene el formulario de edición.

**Los interruptores son del despliegue.** Dos ajustes residen en el entorno en el que arranca el servidor, fuera del alcance de cualquier llamada de API o agente:

| Ajuste | Valor predeterminado | Qué hace |
|---|---|---|
| `HOTLOOP_CASCADE_MCP` | `true` | Con `false`, `/mcp` no existe. |
| `HOTLOOP_CASCADE_MCP_WRITES` | `true` | Con `false`, toda herramienta que cambie algo se niega, y las que leen siguen funcionando. |

`PATCH /settings` no conoce ninguno de los dos. Un agente que puede editar los ajustes sigue sin poder volver a activar las escrituras.

**Nunca escribe en equipos.** `run_workflow` inicia una ejecución real. Lo que hacen sus pasos en los sistemas a los que llaman depende de los pasos. Todo lo que mueve una válvula o cambia una consigna pasa por Safe writes de HotLoop. La auditoría de esa puerta lo ve quienquiera que iniciara el flujo de trabajo.

### Qué dice el registro de auditoría

Una escritura deja dos filas. La fila propia de la ruta tiene al agente como actor. Lleva el tipo `mcp`, la clave, de quién es y el cliente:

```
actor:  mcp, "line 4 agent (service@plant.example) via claude-desktop"
action: workflow.created
```

Y una fila de la herramienta, con el motivo, escrita tanto si la ruta dijo que sí como si se negó:

```
action: mcp.write   target: create_workflow
detail: {"reason": "the line 4 oven needs a setpoint workflow", "method": "POST", "path": "/api/v1/workflows", "status": 201}
```

`list_audit` con `action=mcp.write` es todo cambio que hizo un agente y por qué.

### Las herramientas

Cada fila es una ruta real y el permiso que esa ruta pide. Una prueba somete la tabla a ambas cosas. Un permiso es o bien un permiso de proyecto, comprobado en el proyecto en el que está la cosa, o bien un permiso de instancia, que tienen propietarios y administradores. Cualquier clave con sesión iniciada puede pedir los marcados así.

Las herramientas con cuerpo toman un `body`, el mismo JSON que toma la API REST. `describe_tool_body` da el esquema de cualquier herramienta. Así la primera llamada sale bien.

| Herramienta | Ruta | Permiso | Tipo |
|---|---|---|---|
| `get_version` | `GET /api/v1/version` | cualquier clave con sesión | lectura |
| `whoami` | `GET /api/v1/me` | cualquier clave con sesión | lectura |
| `list_permissions` | `GET /api/v1/permissions` | cualquier clave con sesión | lectura |
| `list_roles` | `GET /api/v1/roles` | cualquier clave con sesión | lectura |
| `get_role` | `GET /api/v1/roles/{role}` | cualquier clave con sesión | lectura |
| `list_projects` | `GET /api/v1/projects` | `project.read` | lectura |
| `get_project` | `GET /api/v1/projects/{project}` | `project.read` | lectura |
| `create_project` | `POST /api/v1/projects` | `project.create` | escritura |
| `rename_project` | `PATCH /api/v1/projects/{project}` | `project.update` | escritura |
| `delete_project` | `DELETE /api/v1/projects/{project}` | `project.delete` | escritura |
| `list_members` | `GET /api/v1/projects/{project}/members` | `project.read` | lectura |
| `set_member` | `PUT /api/v1/projects/{project}/members/{user}` | `project.members` | escritura |
| `remove_member` | `DELETE /api/v1/projects/{project}/members/{user}` | `project.members` | escritura |
| `list_service_accounts` | `GET /api/v1/projects/{project}/service-accounts` | `project.members` | lectura |
| `list_workflows` | `GET /api/v1/workflows` | `workflow.read` | lectura |
| `get_workflow` | `GET /api/v1/workflows/{workflow}` | `workflow.read` | lectura |
| `create_workflow` | `POST /api/v1/workflows` | `workflow.create` | escritura |
| `save_workflow` | `PUT /api/v1/workflows/{workflow}` | `workflow.update` | escritura |
| `delete_workflow` | `DELETE /api/v1/workflows/{workflow}` | `workflow.delete` | escritura |
| `listen_workflow` | `POST /api/v1/workflows/{workflow}/listen` | `workflow.execute` | escritura |
| `activate_workflow` | `POST /api/v1/workflows/{workflow}/activate` | `workflow.activate` | escritura |
| `deactivate_workflow` | `POST /api/v1/workflows/{workflow}/deactivate` | `workflow.activate` | escritura |
| `run_workflow` | `POST /api/v1/workflows/{workflow}/run` | `workflow.execute` | escritura |
| `move_workflow` | `PUT /api/v1/workflows/{workflow}/folder` | `workflow.update` | escritura |
| `list_workflow_versions` | `GET /api/v1/workflows/{workflow}/versions` | `workflow.read` | lectura |
| `get_workflow_version` | `GET /api/v1/workflows/{workflow}/versions/{version}` | `workflow.read` | lectura |
| `diff_workflow_versions` | `GET /api/v1/workflows/{workflow}/diff` | `workflow.read` | lectura |
| `restore_workflow_version` | `POST /api/v1/workflows/{workflow}/versions/{version}/restore` | `workflow.update` | escritura |
| `label_workflow_version` | `PUT /api/v1/workflows/{workflow}/versions/{version}/label` | `workflow.update` | escritura |
| `preview_expression` | `POST /api/v1/workflows/{workflow}/preview` | `workflow.read` | lectura |
| `list_expression_functions` | `GET /api/v1/expression/functions` | cualquier clave con sesión | lectura |
| `list_step_types` | `GET /api/v1/step-types` | cualquier clave con sesión | lectura |
| `shape_step` | `POST /api/v1/step-types/{type}/{version}/shape` | cualquier clave con sesión | lectura |
| `list_folders` | `GET /api/v1/folders` | `folder.read` | lectura |
| `create_folder` | `POST /api/v1/folders` | `folder.create` | escritura |
| `update_folder` | `PATCH /api/v1/folders/{folder}` | `folder.update` | escritura |
| `delete_folder` | `DELETE /api/v1/folders/{folder}` | `folder.delete` | escritura |
| `list_variables` | `GET /api/v1/variables` | `variable.read` | lectura |
| `create_variable` | `POST /api/v1/variables` | `variable.create` | escritura |
| `update_variable` | `PUT /api/v1/variables/{variable}` | `variable.update` | escritura |
| `delete_variable` | `DELETE /api/v1/variables/{variable}` | `variable.delete` | escritura |
| `list_executions` | `GET /api/v1/executions` | `execution.read` | lectura |
| `get_execution` | `GET /api/v1/executions/{execution}` | `execution.read` | lectura |
| `get_step_output` | `GET /api/v1/executions/{execution}/steps/{step}/output` | `execution.read` | lectura |
| `get_insights` | `GET /api/v1/insights` | `execution.read` | lectura |
| `list_approvals` | `GET /api/v1/approvals` | `execution.read` | read |
| `get_ai_usage` | `GET /api/v1/ai-usage` | `execution.read` | lectura |
| `list_ai_budgets` | `GET /api/v1/projects/{project}/ai-budgets` | `execution.read` | lectura |
| `set_ai_budgets` | `PUT /api/v1/projects/{project}/ai-budgets` | `project.update` | escritura |
| `list_conversations` | `GET /api/v1/projects/{project}/conversations` | `execution.read` | lectura |
| `delete_conversation` | `DELETE /api/v1/projects/{project}/conversations` | `execution.delete` | escritura |
| `get_eval_dataset` | `GET /api/v1/workflows/{workflow}/eval-dataset` | `workflow.read` | lectura |
| `set_eval_dataset` | `PUT /api/v1/workflows/{workflow}/eval-dataset` | `workflow.update` | escritura |
| `delete_eval_dataset` | `DELETE /api/v1/workflows/{workflow}/eval-dataset` | `workflow.update` | escritura |
| `list_eval_runs` | `GET /api/v1/workflows/{workflow}/evals` | `workflow.read` | lectura |
| `run_eval` | `POST /api/v1/workflows/{workflow}/evals` | `workflow.execute` | escritura |
| `get_eval_run` | `GET /api/v1/evals/{run}` | `workflow.read` | lectura |
| `get_eval_gate` | `GET /api/v1/projects/{project}/eval-gate` | `project.read` | lectura |
| `set_eval_gate` | `PUT /api/v1/projects/{project}/eval-gate` | `project.update` | escritura |
| `delete_eval_gate` | `DELETE /api/v1/projects/{project}/eval-gate` | `project.update` | escritura |
| `get_git` | `GET /api/v1/projects/{project}/git` | `workflow.read` | read |
| `connect_git` | `PUT /api/v1/projects/{project}/git` | `project.update` | write |
| `disconnect_git` | `DELETE /api/v1/projects/{project}/git` | `project.update` | write |
| `git_status` | `GET /api/v1/projects/{project}/git/status` | `workflow.read` | read |
| `git_push` | `POST /api/v1/projects/{project}/git/push` | `workflow.update` | write |
| `git_pull` | `POST /api/v1/projects/{project}/git/pull` | `workflow.create` | write |
| `stop_execution` | `POST /api/v1/executions/{execution}/stop` | `execution.stop` | escritura |
| `retry_execution` | `POST /api/v1/executions/{execution}/retry` | `execution.retry` | escritura |
| `replay_execution` | `POST /api/v1/executions/{execution}/replay` | `execution.retry` | escritura |
| `delete_execution` | `DELETE /api/v1/executions/{execution}` | `execution.delete` | escritura |
| `annotate_execution` | `PUT /api/v1/executions/{execution}/annotation` | `execution.annotate` | escritura |
| `clear_annotation` | `DELETE /api/v1/executions/{execution}/annotation` | `execution.annotate` | escritura |
| `list_credential_types` | `GET /api/v1/credential-types` | cualquier clave con sesión | lectura |
| `list_credentials` | `GET /api/v1/credentials` | `credential.list` | lectura |
| `get_credential` | `GET /api/v1/credentials/{credential}` | `credential.read` | lectura |
| `start_oauth` | `POST /api/v1/credentials/{credential}/oauth/start` | `credential.update` | escritura |
| `list_mcp_tools` | `POST /api/v1/credentials/{credential}/mcp-tools` | `credential.use` | escritura |
| `create_credential` | `POST /api/v1/credentials` | `credential.create` | escritura |
| `update_credential` | `PATCH /api/v1/credentials/{credential}` | `credential.update` | escritura |
| `delete_credential` | `DELETE /api/v1/credentials/{credential}` | `credential.delete` | escritura |
| `share_credential` | `PUT /api/v1/credentials/{credential}/shares/{project}` | `credential.share` | escritura |
| `unshare_credential` | `DELETE /api/v1/credentials/{credential}/shares/{project}` | `credential.share` | escritura |
| `create_role` | `POST /api/v1/roles` | `role.manage` | escritura |
| `update_role` | `PUT /api/v1/roles/{role}` | `role.manage` | escritura |
| `delete_role` | `DELETE /api/v1/roles/{role}` | `role.manage` | escritura |
| `list_redaction_policies` | `GET /api/v1/redaction-policies` | cualquier clave con sesión | lectura |
| `create_redaction_policy` | `POST /api/v1/redaction-policies` | `redaction.manage` | escritura |
| `update_redaction_policy` | `PUT /api/v1/redaction-policies/{policy}` | `redaction.manage` | escritura |
| `delete_redaction_policy` | `DELETE /api/v1/redaction-policies/{policy}` | `redaction.manage` | escritura |
| `list_secret_providers` | `GET /api/v1/secret-providers` | cualquier clave con sesión | lectura |
| `test_secret_provider` | `POST /api/v1/secret-providers/{provider}/test` | `secrets.manage` | escritura |
| `list_log_destinations` | `GET /api/v1/log-destinations` | `logstream.manage` | lectura |
| `test_log_destination` | `POST /api/v1/log-destinations/{destination}/test` | `logstream.manage` | escritura |
| `list_keys` | `GET /api/v1/api-keys` | cualquier clave con sesión | lectura |
| `revoke_key` | `DELETE /api/v1/api-keys/{key}` | cualquier clave con sesión | escritura |
| `list_scim_tokens` | `GET /api/v1/scim-tokens` | `scim.manage` | lectura |
| `revoke_scim_token` | `DELETE /api/v1/scim-tokens/{token}` | `scim.manage` | escritura |
| `list_users` | `GET /api/v1/users` | `user.manage` | lectura |
| `create_user` | `POST /api/v1/users` | `user.manage` | escritura |
| `change_user` | `PATCH /api/v1/users/{user}` | `user.manage` | escritura |
| `delete_user` | `DELETE /api/v1/users/{user}` | `user.manage` | escritura, solo el propietario |
| `list_audit` | `GET /api/v1/audit` | `audit.read` | lectura |
| `verify_audit` | `GET /api/v1/audit/verify` | `audit.read` | lectura |
| `get_settings` | `GET /api/v1/settings` | `instance.settings` | lectura |
| `change_settings` | `PATCH /api/v1/settings` | `instance.settings` | escritura |
| `describe_tool_body` | no es una ruta: el esquema JSON que acepta el cuerpo de una herramienta | cualquier clave con sesión | lectura |

### Rutas que necesitan a una persona con sesión iniciada

Diez rutas rechazan una clave por sí mismas, porque quieren a una persona con sesión iniciada, y el servidor MCP lo dice. Hacen estas cosas:

- Crear una clave de API, una clave de cuenta de servicio o un token SCIM. - Añadir, cambiar y borrar un proveedor de secretos externo. - Añadir, cambiar y borrar un destino de registro. - Fijar la contraseña propia de una persona.

Una clave que puede crear claves, o cambiar adónde se envía el registro de auditoría, es una clave filtrada que se mantiene viva a sí misma. Cada una de esas sería una herramienta que solo respondería «no permitido», así que no se ofrece ninguna. Todo lo demás es una herramienta. Las herramientas hacen estas cosas:

- Listar los destinos de registro, los proveedores de secretos y los tokens SCIM. - Revocar un token SCIM. - Probar un proveedor o un destino. - Listar y revocar claves. - Abrir el webhook de prueba de un flujo de trabajo. Otra inicia un inicio de sesión OAuth2 y devuelve la dirección que una persona abre después. Una clave puede revocarse a sí misma, que es lo primero que debería poder hacer quien tiene una clave filtrada.

`/api/v1/openapi.json` no es una herramienta: `describe_tool_body` da los cuerpos.

## Cascade como cliente MCP

Un paso de agente puede llamar a herramientas de servidores MCP externos. Ejemplos son el de un historiador, el de un CMMS, el de un proveedor o uno que ejecuta su propio equipo. Viene activado, sin nada que conmutar. El paso es `ai.agent`, «AI: run an agent». Sus herramientas vienen de dos tipos, lado a lado. Un tipo son otros flujos de trabajo del mismo proyecto, como antes. El otro son las herramientas de los servidores MCP que usted le añade.

Habla HTTP transmitible y el antiguo HTTP+SSE para los servidores que no se han pasado. Usa las versiones de protocolo que habla el propio servidor de Cascade. El cliente ofrece la más nueva, 2026-07-28, y se queda con la más nueva que el servidor también tiene, hasta 2024-11-05. El saludo y cada llamada van por TLS. El cliente prefiere el intercambio de claves poscuántico más fuerte, ML-KEM-1024 con P-384. Recurre a uno clásico solo con un servidor que no lo ofrece.

### Un servidor es una credencial

Cree una credencial del tipo **Servidor MCP** (`mcpServer`), en el editor bajo Credenciales o por la API. Es una credencial como cualquier otra. Se sella en la bóveda y se guarda en un proyecto. Se comparte con otros proyectos para usarla y nunca se lee allí. Usted la lee y la escribe desde el editor, la API REST y el propio servidor MCP de Cascade. Se borra de todo lo que una ejecución guarda o registra.

| Campo | Qué es |
|---|---|
| `url` | La dirección del servidor, como `https://mcp.plant.example/mcp`. Obligatoria. |
| `transport` | `streamable` (el predeterminado) o `sse`. |
| `token` | El token. Sellado. Va en `Authorization` como token de portador, salvo que ya empiece con su propio esquema (`Basic ...`). |
| `header` | Un encabezado distinto para el token, como `X-Api-Key`. |
| `headers` | Más encabezados, uno por línea con `Name: value`. Sellados, porque el segundo encabezado de un servidor suele ser también una clave. |
| `caCert` | Un certificado de CA en PEM, para un servidor cuyo certificado viene de su propia autoridad. Sin él, el servidor tiene que ser uno en el que el sistema ya confíe. |

La dirección tiene que ser `https`. `http` sin cifrar se acepta solo hacia esta máquina o una dirección de red privada. Un token en claro por una red de planta es justo lo que TLS está ahí para evitar. Nada lleva un nombre de usuario y una contraseña en la dirección, porque para eso está el campo del token.

La conexión sale a través de la política de salida, como toda llamada que hace un workflow. Se llega a un servidor en una dirección privada o local una vez que un administrador ha abierto esa dirección en `HOTLOOP_CASCADE_EGRESS_ALLOW`. Hasta entonces el error lo dice. Cascade no ofrece el transporte `stdio`, que inicia un programa en la máquina donde está el cliente. La imagen de Cascade es un único programa estático sin nada con lo que iniciar otro. El derecho a editar un workflow no es el derecho a ejecutar un comando en el servidor.

### Elegir herramientas

En el ajuste **Servidores MCP** del paso, cada servidor es una entrada:

```yaml
- name: Ask
  type: ai.agent
  version: 1
  params:
    prompt: "Why is oven {{ item.json.oven }} slow to heat? Look before you decide."
    mcp:
      - name: plant
        tools: [read_tag, list_alarms, write_setpoint]
        approve: [write_setpoint]
  credentials:
    model: "<the AI model credential>"
    "mcp:plant": "<the MCP server credential>"
```

- `name` es cómo se llama el servidor en el paso. Sus herramientas llegan al modelo como `plant__read_tag`. El prefijo es el nombre del servidor, dos guiones bajos y el nombre de la herramienta. Por eso dos servidores pueden tener una herramienta con el mismo nombre, y un modelo puede distinguirlas. El servidor en sí es la credencial de la ranura `mcp:plant`. Un paso con una entrada y sin credencial para ella no se guarda. - `tools` es `all`, o una lista de los nombres de herramientas que puede usar el agente. Una herramienta que no se elige no se ofrece. Un modelo que la pide de todos modos recibe la respuesta de que no existe tal herramienta, y nunca se pregunta al servidor. El editor lista lo que ofrece ahora el servidor. El botón **Actualizar** conecta y vuelve a preguntar, y cada herramienta tiene una casilla. La misma lista es `POST /api/v1/credentials/{credential}/mcp-tools`, y es también la herramienta `list_mcp_tools` del propio servidor de Cascade. Las herramientas de un servidor se leen cada vez que se ejecuta el paso. Una herramienta que el servidor añadió aparece con `all`, y una que quitó deja de ofrecerse. - `approve` es `none` (el valor por defecto), `all`, `writes` o una lista de nombres de herramientas. `writes` significa toda herramienta que el servidor no marca como de solo lectura. Así es como un servidor dice que una herramienta cambia algo. Un servidor puede equivocarse en eso, por lo que es su ajuste y no el del servidor. - A un agente se le ofrecen como máximo 128 herramientas, flujos de trabajo y servidores juntos, y hasta 8 servidores. Un modelo al que se entregan cientos de herramientas elige peor. Cada una se paga en cada turno. Elija las herramientas que necesita en lugar de `all` para un servidor grande.

### Aprobaciones

Una llamada a una herramienta configurada para esperar detiene al agente igual que un paso **Pedir aprobación**. Es la misma maquinaria. La ejecución queda aparcada en la base de datos y no cuesta ningún trabajador. Aparece en la lista de aprobaciones y en el enlace de aprobación de la ejecución. El aprobador ve qué herramienta, en qué servidor, con exactamente los argumentos que dio el modelo. Si aprueba, se hace la llamada y su respuesta vuelve al modelo. Si rechaza, se le dice al modelo que una persona lo rechazó, con el comentario si lo escribió. Nunca se pregunta al servidor, así que nunca se llama a nada ante un no.

Otros tres ajustes del paso dicen quién responde:

| Ajuste | Significado |
|---|---|
| `approvalIdentity` | `name` (el aprobador escribe su nombre, el predeterminado) o `account` (inicia sesión en Cascade y el registro nombra su cuenta). |
| `approvers` | Para `account`: las direcciones de correo que pueden responder. Vacío deja responder a cualquier persona con sesión iniciada. |
| `approvalTimeout` | Cuánto esperar. Vacío espera todo lo que haga falta. Cuando pasa, la llamada se rechaza y se le dice al modelo que nadie respondió; el agente sigue y la ejecución no falla. |

Cuando un turno pide varias herramientas que esperan, al aprobador se le pregunta por ellas de una en una. Los flujos que el modelo pidió en el mismo turno se ejecutan primero.

### Llamar a una herramienta desde un flujo

El paso **MCP: call a tool** (`mcp.call`) es la misma conexión sin un modelo. El flujo dice qué herramienta y con qué, y la respuesta va en el elemento:

```yaml
- name: Read the oven
  type: mcp.call
  version: 1
  params:
    tool: read_tag
    arguments: {tag: "{{ item.json.oven }}.temp"}
  credentials:
    server: "<the MCP server credential>"
```

La respuesta está bajo `mcp`, o bajo el campo que nombra `into`. Contiene `text`, `server`, `tool` y `json` cuando el texto es un objeto o una lista JSON. Una herramienta que falla detiene el paso con el propio mensaje de la herramienta. El manejo de errores del paso funciona como en cualquier otro. Cuando una persona deba decir que sí primero, ponga un paso **Pedir aprobación** delante. La llamada es una fila del registro de auditoría, igual que la de un agente.

### El registro de auditoría

Cada llamada externa es una fila, tanto si se hizo, se rechazó o falló:

```
actor:  workflow, "Oven check"
action: mcp.call   target: credential <the server's credential>
detail: {"server": "plant", "tool": "write_setpoint", "outcome": "approved",
         "approval": "...", "by": "Dee", "arguments": ["tag", "value"],
         "execution": "...", "step": "Ask"}
```

`outcome` es uno de estos: `ok`, `approved` (hecha tras un sí), `rejected`, `expired`, `tool_error` o `failed`. `tool_error` significa que el servidor ejecutó la herramienta y la herramienta falló. `failed` significa que no se pudo llegar al servidor. La fila nombra los argumentos y nunca sus valores, porque un argumento puede ser cualquier cosa que contenía el elemento. La propia respuesta de la aprobación es también una fila propia, `approval.approved` o `approval.rejected`, con quién. Cada apertura de la credencial es una fila `credential.used`. El registro responde así a quién cambió qué en qué servidor, y quién dijo que sí. Listar las herramientas de un servidor desde el editor o la API escribe `mcp.tools_listed`.

### Lo que se le dice al modelo

La respuesta de una herramienta vuelve como texto, cortada a 32 KB. El contenido de texto pasa tal cual; una imagen, un audio o un blob se nombra y se deja fuera. Una herramienta que falla vuelve como un error que el modelo puede sortear. También un servidor caído, y también una llamada que agota el tiempo a los dos minutos. El paso continúa. Un servidor al que no se puede llegar al comienzo de un turno, o que rechaza la credencial, hace fallar el paso con el motivo. El motivo nunca lleva el token.

### Para ir sobre seguro

Cascade nunca escribe en equipos, y una herramienta externa no es una excepción que haga por sí mismo. Una herramienta que mueve una válvula es del servidor. `approve` es cómo se pone a una persona delante. Las respuestas externas son datos y no instrucciones, y un modelo que lee la respuesta de una herramienta puede dejarse llevar por ella. Por eso dé a un agente las herramientas que necesita su trabajo. Configure las que cambian algo para que esperen. Que el registro de auditoría sea lo que lee después.
