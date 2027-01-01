---
title: "Cada despliegue deja un registro"
description: "Quién, cuándo, por qué y los bytes exactos de cada despliegue, comparados nodo a nodo en la API, la CLI y git, con reversión que conserva las credenciales."
---

«Qué cambió, quién lo cambió, devuélvalo como estaba» es lo primero que pregunta cualquiera cuando una línea se detiene. Tres archivos `.bak` no responden nada de eso. No saben quién, se renuevan tras tres guardados, y el que necesita siempre es el cuarto.

Por eso cada despliegue escribe un registro inmutable en `data/deployments/`. El registro guarda quién lo desplegó, desde dónde, cuándo, la nota que dejó y la revisión a la que sustituyó. El quién sale de su token, nunca de lo que afirme el cliente. También guarda el archivo de flujos byte a byte y las credenciales tal como quedaron tras el despliegue, cifradas exactamente igual que el archivo de credenciales. Los registros solo se añaden. El registro conserva los últimos 100 por defecto (`history.retain`, y 0 los conserva todos). Nunca poda el más reciente, porque es el que está en marcha.

```bash
curl -s -H "Authorization: Bearer $TOKEN" http://localhost:1880/deployments
curl -s -H "Authorization: Bearer $TOKEN" http://localhost:1880/deployments/42/flows > flows-42.json
```

Una nota entra con el despliegue, como `"note"` en el documento envuelto (`{"rev": ..., "flows": [...], "note": "..."}`). También puede entrar como cabecera `HotLoop-Flow-Deployment-Note`. La forma en documento existe porque un navegador no pone nada fuera de Latin-1 en una cabecera. La gente escribe las notas en su propio idioma.

Hace dos cosas que solo echaría de menos cuando le hicieran falta:

- **Se detecta una edición a mano.** Alguien puede editar el archivo de flujos mientras el proceso está parado. Si el archivo en disco no es lo último que anotó el registro, el arranque registra una entrada `baseline` que lo dice. Lo mismo en el primer arranque con un archivo de flujos ya presente. Si no, una edición a mano se convierte en silencio en un pasado que nadie anotó.
- **Un registro que no se puede escribir no detiene la línea.** El archivo de flujos ya está guardado para entonces. Rechazar el despliegue dejaría el disco y los flujos en marcha en desacuerdo hasta el siguiente reinicio. El despliegue sigue adelante, y la respuesta y el registro dicen, con palabras, que este no tiene registro.

La API nunca entrega las credenciales de un registro, cifradas o no. Se guardan para un solo trabajo, devolverlas a su sitio, y un endpoint de historial no es una forma de llevárselas.

## La comparación se lee como una revisión

Una comparación línea a línea de un archivo de flujo es honesta e inútil. Si arrastra un nodo veinte píxeles, es un cambio. Si cambia un umbral, es un cambio. El revisor no puede saber cuál de los dos está a punto de parar una prensa. Por eso Flow compara nodo a nodo:

```
1 changed, 2 moved

Tab "Line 3" (t1)
  ~ switch "Pressure check" (sw1)
      rules[1].v: "7.5" -> "8.0"
      wire added: port 1 -> change "set alarm" (alarm1)

Moved on the canvas only
  mqtt in "press 01" (in1)
  debug "ok" (ok1)
```

El diff enumera lo añadido, lo quitado y lo cambiado, propiedad por propiedad con el valor antiguo y el nuevo. También dice qué cables se movieron, por puerto de salida. Mantiene la **disposición separada de la lógica**. Mover, redimensionar u ocultar una etiqueta es «movido en el lienzo», nunca un cambio, así que ordenar se lee como ordenar. Una credencial aparece como «definida» o «cambiada», nunca con su valor. Las ediciones dentro de un subflujo aparecen en el subflujo, y arrastrar uno de sus puertos también es disposición.

La misma respuesta en todas partes, desde un solo paquete del motor:

- `GET /deployments/{from}/diff/{to}` compara dos despliegues.
- `POST /flows/diff` compara lo que está en marcha con un documento que nadie ha desplegado aún, para que pueda mirar antes de pulsar desplegar.
- `hotloop-flow diff old.json new.json` se ejecuta en la línea de comandos, con `-json` para un programa, y sale con 1 cuando algo difiere, como `diff`.
- **Dentro de git.** Conviértalo en el controlador de diff de git para los archivos de flujos. Entonces `git diff`, `git log -p` y `git show` imprimen el diff semántico en lugar de un bloque de JSON:

  ```bash
  git config diff.hotloop-flow.command 'hotloop-flow diff'
  echo 'flows.json diff=hotloop-flow' >> .gitattributes
  ```

  O como difftool: `git config difftool.hotloop-flow.cmd 'hotloop-flow diff "$LOCAL" "$REMOTE"'`, y después `git difftool -t hotloop-flow`.

Un flujo comparado consigo mismo no es ningún cambio, para cualquier documento que el analizador acepte.

## Devolverlo a como estaba

```bash
curl -s -X POST -H "Authorization: Bearer $TOKEN" \
  -H "HotLoop-Flow-Deployment-Rev: $CURRENT_REV" \
  -d '{"note":"42 broke the label printer"}' \
  http://localhost:1880/deployments/41/rollback
```

Una reversión despliega de nuevo un registro antiguo **como un registro nuevo**. El historial solo se añade, así que el despliegue 41 no se toca. La reversión es su propia entrada, que dice «reversión al despliegue 41», quién la hizo y por qué. El archivo de flujos vuelve byte a byte, así que es la misma revisión que entonces.

**Las credenciales también vuelven.** Cada registro las lleva tal como estaban, así que un nodo que borró regresa con la contraseña de su broker y se conecta. Está probado contra un Mosquitto real que rechaza a los clientes anónimos. Borre el suscriptor, despliegue, revierta, y vuelve a conectarse y los mensajes fluyen.

Se niega de tres maneras, antes de escribir nada. Un `HotLoop-Flow-Deployment-Rev` obsoleto recibe el mismo 409 que recibiría un despliegue, porque una reversión que compite con el despliegue de otra persona sigue siendo una carrera. Un despliegue que la retención ya eliminó es un 404. Un registro cuyas credenciales no se pueden descifrar con el secreto de credenciales actual es un 422. Unos flujos que no pueden conectarse a nada serían una reversión que solo lo parece.

## En el editor

**Desplegar abre una revisión en lugar de desplegar.** La revisión muestra el diff del motor frente a lo que está en marcha, dibujado en el lienzo y enumerado con palabras, con un cuadro para la nota. El verde es añadido, el ámbar es cambiado y el azul solo movido. Fantasmas rojos ocupan el sitio donde estaban los nodos y cables eliminados. Una pestaña con algo cambiado lleva un punto. El segundo botón Desplegar es el que despliega, y la nota va al registro. Si edita algo con la revisión abierta, se cierra. Una revisión de algo que ya cambió describe mal lo que está a punto de enviar.

**El panel de historial** enumera cada despliegue con quién, cuándo y la nota. *Cambios* abre ese despliegue en un lienzo de solo lectura con lo que cambió dibujado encima. Su copia de trabajo queda debajo, exactamente como la dejó. *Revertir* pregunta por qué, le avisa si va a perder ediciones sin guardar y lo despliega.

**Un conflicto de despliegue muestra lo que hizo la otra persona.** Antes era un `confirm()` del navegador que le pedía sobrescribir lo de la otra persona o perder lo suyo sin decir qué era lo de ella. Ahora dice quién desplegó, cuándo, su nota y su cambio nodo por nodo. Luego le deja cargar lo de ella, sobrescribir con lo suyo o seguir editando.

**Copiar, cortar y pegar funcionan como espera, y hablan el idioma del archivo de flujos.** Seleccione nodos y pulse Ctrl+C para poner en el portapapeles el mismo JSON que lee cualquier otra herramienta de flujos. Péguelo en un chat, un ticket u otra caja. Pegar lo coloca donde está el puntero, con ids nuevos cada vez, así que pegar dos veces nunca colisiona. Un cable hacia algo que no copió se corta en lugar de quedar apuntando a la nada. Un nodo de configuración que usan los nodos viaja con ellos. Si ese nodo de configuración ya está en el flujo donde pega, la copia lo comparte. Así se evita una segunda conexión a algo que las cuenta. Las credenciales nunca van al portapapeles. Una contraseña en un búfer de pegado es como acaba en un informe de error.

**Importar y Exportar** hacen lo mismo con una selección, un flujo o todo, con un cuadro para copiar, un botón Descargar y un selector de archivos para la entrada. La basura recibe un motivo («el id a aparece dos veces», «la entrada 1 no tiene id») y el diálogo sigue abierto. Un tipo de nodo que este entorno no tiene entra en gris y con trazo discontinuo, y la importación le dice cuáles. Un informe claro vale más que un nodo descartado en silencio.

Una pantalla forma parte de ese archivo. Las pantallas de HotLoop Glass que dibuja un flujo (`ui_tab`, `ui_group` y los widgets) son nodos del flujo. Las pantallas de un cliente viajan por tanto con sus flujos mediante Exportar e Importar. Ninguna vive en el propio HotLoop Flow.

**Los subflujos se editan en su propio lienzo.** Pulse *+ subflujo* y se abre con sus puertos de entrada y salida. Conéctelos a los nodos de dentro como a cualquier otro. *Propiedades del subflujo* fija el nombre, el color, cuántas salidas tiene y las propiedades que puede definir una instancia. Las instancias en los flujos siguen los cambios de forma, y la paleta enumera cada subflujo para que pueda soltar uno. Haga doble clic en una instancia para darle su propio nombre y su propio valor para cada propiedad. Un subflujo no se puede colocar dentro de sí mismo ni dentro de uno que lo contiene. Uno que sigue en uso no se puede borrar. El editor se lo dice en lugar de dejar que lo descubra el siguiente despliegue.

**De selección a subflujo.** Seleccione nodos y pulse *Selección a subflujo*. Pasan a un subflujo propio y una instancia ocupa su lugar. Cada cable que cruzaba el borde de la selección se convierte en un puerto, así que el flujo hace lo que hacía. La única entrada es la entrada única del subflujo, y cada salida que iba a otra parte es una salida del subflujo. Si la selección está conectada a dos nodos distintos, Flow lo dice y no cambia nada, porque alimentar ambos desde ambos sería otro flujo. Seleccione un grupo y se lleva todo lo que contiene. Un nodo de configuración que pertenece al flujo y que solo usa la selección va al subflujo con ella. Aquello a lo que apunte también va. Uno que también usa algo que quedó atrás pasa a ser global. Los dos extremos siguen compartiendo la misma conexión, así que la caja nunca ve una segunda conexión con el broker. Las variables de entorno que leen los nodos movidos (escritas como env, como `${NAME}` o `$(NAME)` en una cadena, o `env.get`) y que el flujo declara pasan a ser propiedades del subflujo. Se reenvían al flujo, así que el valor sigue viniendo de donde venía, y la instancia puede sustituirlo. Ctrl+Z lo deshace todo.

**Flujos.** Haga doble clic en una pestaña, o pulse *Propiedades del flujo*, para renombrarlo o borrarlo. Borrar pregunta primero y luego se lleva todos los nodos del flujo. También corta los cables y enlaces que otros flujos tenían hacia él, para que el archivo no quede apuntando a la nada. Además retira los nodos borrados de cualquier ámbito de Catch, Status o Complete que los nombrara. Un Catch o Status cuya lista entera se borró conserva su último id, porque una lista vacía significa todo el flujo. Un nodo nunca pasa de vigilar una cosa a vigilarlo todo a sus espaldas. Ctrl+Z lo recupera hasta que despliegue. El último flujo no se puede borrar, porque un entorno sin flujos no tiene dónde poner un nodo.

**Los nodos de configuración** están en la paleta bajo *configuration*. No están en ningún lienzo, así que haga doble clic en el tipo, rellene el diálogo, y se añade a la lista bajo *configuration in use*, donde un doble clic lo edita y la cruz lo elimina. Uno que aún usa un nodo no se elimina, y dice cuántos lo usan. Ahí es adonde le lleva «Add one from the palette first» en el diálogo de un nodo.

**Eliminar un cable.** Alt y clic. Un clic normal no hace nada, así que rozar un cable al seleccionar no puede romper un flujo. Ctrl+Z lo devuelve.

**Cables duraderos.** Haga doble clic en un cable. Marque *Durable* y se dibuja más grueso y azul, y el nodo del que sale recibe `ew_durable` en el archivo. La marca está en el par de nodos, así que vale para todos los cables entre ellos. Es cableado hacia el runtime, así que marcar uno nunca reinicia el nodo.

**Grupos.** Ctrl+G envuelve la selección y Ctrl+Shift+G la deshace, mientras que un doble clic en la barra de título la nombra y la colorea. Arrastre un grupo y todo lo que hay en él va con él. Arrastre un nodo dentro de uno y se une, arrástrelo fuera y se va, y los grupos se anidan. Borrar un grupo borra lo que contiene, y Ctrl+Z lo devuelve todo.

**Buscar** (Ctrl+F, o el botón) busca en todos los flujos y subflujos a la vez. Abarca nombres, tipos, ids y cada ajuste, incluida una línea en medio del cuerpo de una función. Un resultado le lleva a la pestaña correcta con el nodo seleccionado y en el centro de la vista. Los nodos de configuración también aparecen, y su resultado abre su diálogo, ya que no tienen sitio en un lienzo.

**Filtrado de debug.** Reduzca la barra lateral a un flujo, a los nodos seleccionados, a una palabra o solo a los errores. Se aplica a lo que ya está en el registro y a lo que llegue después, así que al reducir se conserva la línea que estaba mirando.

Cada pull request recorre todo esto con clics en un navegador real, contra el binario real con el editor incrustado. Eso incluye cada diálogo de nodo que ofrece el entorno. La lista sale de `GET /nodes`, así que un nodo añadido el mes que viene entra en la prueba el mes que viene sin que nadie se acuerde de añadirlo. Escribir esas pruebas descubrió dos cosas que nunca habían funcionado en Chromium. Eran hacer doble clic en un nodo para abrir su diálogo y arrastrar un cable sobre un nodo. El lienzo retiene el puntero durante todo el arrastre. El destino del evento era por tanto siempre el lienzo, y un cable soltado sobre un nodo nunca encontraba el nodo. Los dos, de los errores más vergonzosos que puede haber en un editor visual. Los dos corregidos.

## Flujos como código

El repositorio es donde se revisan los flujos, así que el repositorio debería poder desplegarlos. Guarde el archivo de flujos en git y configure el controlador de diff de arriba para que la pull request se lea como una revisión. Luego deje que la fusión lo despliegue:

```bash
hotloop-flow export -o flows.json          # the live file, byte for byte, to commit
hotloop-flow deploy -file flows.json -note "PR #12: line 3 pressure check"
```

`deploy` imprime el diff frente a lo que está en marcha, el mismo texto que en todas partes. Después despliega contra la revisión a partir de la cual se hizo ese diff. Si alguien despliega entre medias, es un 409 y una pipeline en rojo, no una sobrescritura silenciosa. `-expect-rev` lo fija a la revisión contra la que se hizo un plan revisado. `-dry-run` imprime el diff y no despliega nada. Un archivo sin nada que cambiar no despliega nada y no añade nada al historial. Una fusión que no tocó los flujos deja el registro limpio. Un nodo que no arranca se despliega y aun así hace fallar el trabajo, porque el resto del flujo está en marcha y alguien necesita mirarlo. `export -deployment 41` saca del historial cualquier despliegue.

**Un pipeline nunca guarda una contraseña de administrador.** Recibe un token de API:

```bash
hotloop-flow token -name ci
```

imprime un token, una sola vez, para el almacén de secretos de su pipeline CI/CD, y el hash que se entrega al entorno: `HOTLOOP_FLOW_DEPLOY_TOKEN_HASH` para un token de despliegue, o `auth.tokens` en el archivo de configuración para cualquier otro. El entorno solo guarda el hash, igual que una contraseña. Un token de despliegue puede leer los flujos y desplegar, lo que incluye revertir. No tiene ajustes, ni inject, ni editor. Ambos comandos leen el token de `HOTLOOP_FLOW_TOKEN` (o `-token-file`) y la instancia de `HOTLOOP_FLOW_URL` (o `-url`). Un token en la línea de comandos acabaría en la lista de procesos y en todo registro de pipeline CI/CD que repita el comando. Nunca va ahí. El historial muestra el token como quien despliega, `token:ci`, con la nota que pasó la pipeline.

Las credenciales nunca viajan así. No están en el archivo de flujo, así que un despliegue desde git deja cada contraseña de broker exactamente donde estaba.

## Un espejo en git, si lo quiere

El registro de despliegues vive en la caja. Un repositorio es donde ya mira todo el mundo. Tiene vista web, blame, copias de seguridad y gente que sabe leerlo. Apunte Flow a uno y cada despliegue se convierte en un commit del archivo de flujos. El commit llega a una rama en la que solo escribe Flow. Lo **firma quien lo desplegó**, en el momento en que lo desplegó, con su nota como mensaje:

```yaml
history:
  git:
    url: https://git.plant.example/line3/flows.git
    branch: main              # one nobody else pushes to
    path: flows.json
    emailDomain: plant.example  # service deploys, the commit is from service@plant.example
```

La contraseña es un token de acceso del servidor git. Va en `HOTLOOP_FLOW_GIT_PASSWORD` desde un Secret y nunca en el archivo (`HOTLOOP_FLOW_GIT_URL` y `HOTLOOP_FLOW_GIT_USERNAME` también sirven). Una URL con contraseña se rechaza en el arranque, así que la URL siempre se puede registrar. Flow acepta solo `http://` y `https://`. La imagen no tiene binario de git para `file://` ni claves para `ssh://`, y negarse a arrancar es mejor que un espejo que falla en cada push. Las reversiones y las líneas base de arranque dicen lo que son en el commit. Cada commit lleva un trailer `Flow-Deployment: N`, y así es como un proceso reiniciado, o uno cuyo clon se borró, retoma exactamente donde dice el repositorio que llegó, sin duplicados.

**Nunca retiene un despliegue.** El push ocurre en su propia goroutine. Un servidor git caído, lento o que rechaza el push no le cuesta nada a un despliegue. Los commits esperan en un clon local en `data/git-mirror`. Salen en el siguiente push que funcione, reintentado cada minuto. `GET /deployments` dice hasta dónde llegó el espejo y el último error, y `hotloop_flow_git_mirror_behind_deployments` es el número sobre el que alertar. Probado contra el propio servidor smart-HTTP de git tras autenticación básica. Tres despliegues hacen tres commits de tres autores. Un push que el servidor rechaza espera y se pone al día cuando deja de rechazarlo. Un despliegue con un servidor git que tarda diez segundos en decir que no vuelve en milisegundos.

Es Go puro (go-git), así que el binario sigue siendo estático. Cuesta unos 3.8 MB de binario, por lo que se mide y no se da por supuesto. El binario pesaba 48,083,106 bytes antes de los catálogos.
