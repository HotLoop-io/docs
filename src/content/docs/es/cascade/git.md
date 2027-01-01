---
title: "Git, entornos e instancias protegidas"
description: "Guarde los workflows de un proyecto en un repositorio Git, llame a una instancia desarrollo o producción y haga que producción cambie solo al hacer pull."
---

:::note[Incluye lo que está por llegar]
Una parte de esta página es más nueva que HotLoop Cascade 1.9.5, así que las [notas de versión](/es/releases/) dicen qué contiene su instalación.
:::

Los workflows de un proyecto pueden vivir en un repositorio Git. Usted construye en una instancia de desarrollo y hace push, y una instancia de producción hace pull de los mismos workflows. Así, cada cambio en lo que se ejecuta en la línea tiene un autor, un mensaje y un commit que puede revisar. Una instancia de producción puede protegerse, y entonces sus workflows no cambian de ninguna otra forma.

## Conectar un proyecto

En la pantalla Projects, abra un proyecto y use su tarjeta **Git**. Pide la dirección del repositorio, la rama, una carpeta del repositorio y un inicio de sesión. Por la API es `PUT /api/v1/projects/{project}/git`, y por MCP `connect_git`.

* La dirección es `https://`, sin inicio de sesión dentro. HTTP funciona para un servidor de su propia red. Las direcciones SSH se rechazan.
* El inicio de sesión es una credencial de tipo **Git repository login**. Contiene un nombre de usuario y un token o contraseña, sellados en la bóveda. Un repositorio que no necesita inicio de sesión no lleva ninguno. La credencial tiene que estar en el proyecto o compartida con él.
* La rama es `main` por defecto, y una rama que aún no existe la crea el primer push. La carpeta es donde van los archivos del proyecto: vacía es la raíz del repositorio.
* Cada llamada pasa por la política de salida. Un servidor Git de su red de planta debe estar permitido por nombre de host o dirección en `HOTLOOP_CASCADE_EGRESS_ALLOW`.

Conectar un proyecto a otro repositorio o carpeta olvida lo que estaba sincronizado con el anterior.

## Qué hay en el repositorio

Un archivo por workflow, en la carpeta: `oven-setpoint--0197b2a4-....yaml`, el nombre del workflow y su id. El archivo es el workflow tal como lo guarda Cascade. El id es lo que lo hace el mismo workflow en cada instancia. Así, un workflow traído a producción conserva su id, y cambiarle el nombre en el editor mueve su archivo. Las credenciales nunca van al repositorio, ni tampoco las variables, las ejecuciones ni quién es miembro del proyecto. Difieren entre entornos, así que un workflow se refiere a una credencial por la ranura que ocupa.

Los casos de evaluación de un workflow (`docs/AI.md`) viajan a su lado como `oven-setpoint--0197b2a4-....eval.jsonl`. Una instancia protegida puede retener un pull hasta que los casos de un workflow modificado cumplan la puerta de evaluación del proyecto.

Un archivo escrito a mano también sirve. Llámelo `anything--<a new uuid>.yaml`, o solo `<uuid>.yaml`, y el siguiente pull lo convierte en un workflow.

## Estado, push y pull

`GET .../git/status` (`git_status`) pone cada workflow junto al repositorio:

| Estado | Significado |
|---|---|
| sincronizado | Igual en ambos lados. |
| solo aquí | Nunca se hizo push. |
| solo en el repositorio | Nunca se hizo pull. |
| cambiado aquí | Cambiado aquí desde la última sincronización; haga push. |
| cambiado en el repositorio | Cambiado allí desde la última sincronización; haga pull. |
| cambiado en ambos lados | Un conflicto. |
| distinto, nunca sincronizado | En ambos lados, distinto, y nunca sincronizado. |
| eliminado en el repositorio, eliminado aquí | Desaparecido en un lado desde la última sincronización. |

**Push** (`POST .../git/push`, `git_push`) escribe cada workflow que aún no está en el repositorio. Los confirma como la persona que hizo el push, con el mensaje que dio, y lo envía. A un workflow eliminado aquí se le quita el archivo. Volver a hacer push sin cambios no crea ningún commit. Un workflow cambiado en el repositorio desde la última sincronización se deja tal cual y se informa. Hacer push borraría ese cambio. Haga pull primero, o push con `force` para que esta instancia gane.

**Pull** (`POST .../git/pull`, `git_pull`) hace que el proyecto coincida con el repositorio. Los archivos nuevos se convierten en workflows, desactivados hasta que alguien los active. Los archivos que cambiaron se convierten en versiones nuevas, en el historial del workflow, con la versión que reemplazaron. No se pierde nada por el camino. Un workflow cambiado aquí y sin push se conserva. Un conflicto se informa y se deja tal cual, salvo que `force` diga que gana el repositorio. Un workflow eliminado en el repositorio se elimina aquí solo cuando se pasa `prune`. Una versión nueva de un workflow activo que no se ejecutaría se rechaza y se informa, no se pone en su lugar.

Cada respuesta lista cada workflow con lo que se hizo con él. La respuesta es created, updated, deleted, pushed, removed, kept, o refused con el motivo.

Hacer push y pull requiere poder editar workflows del proyecto (el pull necesita crearlos, y `prune` eliminarlos). El estado necesita leerlos, y conectar y desconectar necesitan `project.update`. El registro de auditoría anota `git.connected`, `git.pushed`, `git.pulled` y `git.disconnected`.

## Entornos

Una instancia tiene un nombre para lo que es, como `development` o `production`. Una insignia en la parte superior de cada pantalla lo muestra. Se fija en la página Settings, o con `HOTLOOP_CASCADE_ENVIRONMENT` (el valor `environment` del chart). La variable gana y no se puede cambiar desde el editor.

La forma de manejar entornos es un repositorio y una rama por cada ruta de promoción. La instancia de desarrollo hace push a una rama. Su proceso actual revisa y fusiona el cambio en Git, y la instancia de producción hace pull de la rama que sigue. Cada entorno tiene sus propias credenciales, variables y proyectos, porque eso no está en el repositorio.

## Instancias protegidas

Una instancia protegida se niega a que sus workflows se cambien a mano. El editor, la API y MCP se niegan a crear, guardar, restaurar o eliminar un workflow, y el mensaje dice por qué. El editor deja de ofrecer estas acciones. La instancia sigue haciendo pull de Git, porque así cambian sus workflows, y no hace push. Todo lo que difiere entre entornos sigue abierto. Eso incluye credenciales, variables, ejecutar workflows, leer ejecuciones y activar o desactivar un workflow.

Un propietario o administrador lo activa desde la página Settings. O fije `HOTLOOP_CASCADE_PROTECTED=true`, que es el valor `protected` del chart. El valor del despliegue es el propio de la instancia: ningún ajuste, ruta o herramienta puede desactivarlo.
