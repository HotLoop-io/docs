---
title: "Las migraciones solo añaden"
description: "Por qué una migración nunca elimina, renombra ni cambia el tipo de nada, y así una actualización fallida vuelve a la última versión sin perder una fila."
---

:::note[Incluye lo que está por llegar]
Esta página también cubre algunas cosas más nuevas que HotLoop core 4.33.1, la última versión. Puede que partes de ella no estén en lo que usted tiene instalado. Las [notas de versión](/es/releases/) dicen qué se movió.
:::

Una mala actualización debería costarle una reversión y nada más, y así es, porque una migración solo añade. Nunca elimina, renombra ni cambia el tipo de nada. Nunca endurece una columna o una restricción por la que escribe la versión anterior, y nunca borra datos. Esa es toda la regla, y una prueba hace fallar la compilación cuando una migración la rompe.

## Por qué la versión anterior siempre puede funcionar sobre el esquema nuevo

Cada caja sigue `:stable`, y la actualización automática de Podman la mueve. Cuando una versión migra la base de datos y luego falla su comprobación de salud, la actualización se revierte. La versión anterior arranca entonces sobre el esquema que dejó la nueva. Una migración no se puede revertir con la actualización. Así que la versión anterior tiene que funcionar sobre el esquema nuevo. La única forma de prometerlo es un esquema nuevo que contenga todo lo que tenía el viejo, con la misma forma. Acepta las mismas escrituras.

Añada una columna y la versión vieja nunca la mira. Elimine una y la primera consulta de la versión vieja es un error. Eso ocurre en una planta, a las tres de la madrugada, sin nada a lo que volver.

El chart de Helm tiene el mismo problema. `helm rollback` devuelve la imagen vieja pero deja la base de datos donde la movió la nueva.

## Un cambio que parece necesitar eliminar algo se hace añadiendo

Una migración no puede eliminar. Un cambio que parece necesitar eliminar algo añade lo nuevo y deja lo viejo en paz.

- **Renombrar una columna.** Añada la columna nueva con un valor por defecto, y la versión nueva lee la nueva y escribe en ambas. La columna vieja se queda, sin usar, para siempre.
- **Cambiar un tipo.** Igual: una columna nueva del tipo nuevo, la versión nueva escribe en las dos y la columna vieja se queda.
- **Una columna que ahora debe ser NOT NULL.** Impóngalo en la aplicación, porque una restricción que de verdad hace falta va en una tabla nueva.
- **Retirar una tabla.** Deje de usarla y se queda.
- **Limpiar datos antiguos.** Lo hace la aplicación en tiempo de ejecución (la retención ya lo hace), no una migración.

Las columnas muertas cuestan unos pocos bytes. Una migración que no se puede deshacer junto a una versión que sí se puede cuesta una planta.

## La protección: una aplicación rechaza un esquema en el que no se puede confiar

Añadir es seguro para una versión, no para siempre. Una versión solo se ha probado sobre el esquema justo posterior a ella. Por eso la aplicación cuenta cuánto se ha adelantado la base de datos.

`schema_migrations` registra, junto a cada migración, qué versión la aplicó (`app_version`). Al arrancar, antes de tocar nada, la aplicación compara las migraciones de la base de datos con las que lleva integradas:

| La base de datos tiene | Qué ocurre |
|---|---|
| Nada que esta versión no conozca | Arranca |
| Migraciones de una versión más nueva | Arranca, con una advertencia que nombra las dos versiones. Es una actualización revertida. No migra nada, y la versión más nueva encuentra su esquema ya puesto cuando vuelve |
| Migraciones de dos o más versiones más nuevas | Se niega a arrancar, y nombra esta versión, la migración más nueva que conoce, la más nueva de la base de datos y las versiones que las escribieron |

El rechazo dice:

```
refusing to start: this database's schema is more than one release ahead of
HotLoop 4.18.10. 0022_x.sql is the newest migration this release knows, and the
database has 2 it does not (up to 0024_z.sql), written by 4.19.0 and 4.20.0.
Only the release right after this one is known to work on that schema. Start
HotLoop 4.20.0 or newer against this database (an update to :stable gets
there), or restore a backup taken by HotLoop 4.18.10 or earlier
```

En una caja que sigue `:stable`, la siguiente actualización lo arregla. Eso es porque `:stable` pasa a la versión más reciente, que conoce todas las migraciones. La unidad queda en "activating" hasta entonces. La dejamos ahí porque una caja que está caída y dice por qué es mejor que una que está en marcha y se equivoca.

La guarda se ejecuta tanto si el arranque migra como si no (`HOTLOOP_DB_MIGRATE`). También se ejecuta en una restauración, que abre la base de datos del mismo modo. Una base de datos anterior a la guarda no tiene columna `app_version`. No puede contener una migración más nueva que la versión que la lee, así que arranca. La columna se añade en el primer arranque de una versión que tiene la guarda.

## Antes de publicar una versión, la anterior tiene que funcionar sobre la base de datos nueva

Antes de publicar una versión, arrancamos la versión anterior sobre la base de datos que migró la nueva. Tiene que iniciar sesión, leer dispositivos y tags, escribir por la puerta y leer el histórico. Si no puede, la versión no se publica.
