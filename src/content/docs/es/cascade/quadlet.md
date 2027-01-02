---
title: "Cascade en Podman Quadlet"
description: "Ejecute Cascade como servicios systemd con Podman Quadlet, sobre SQLite o con Postgres y un worker aparte, con ventana de actualización a su elección."
---

Hay dos formas de ejecutarlo. Las dos piden Podman 5.0 o superior y una instalación como root, para que arranquen con el equipo sin que nadie haya iniciado sesión. Las dos siguen `ghcr.io/hotloop-io/hotloop-cascade:stable`, lo ejecutan en modo de solo lectura, sin privilegios de root y con todas las capacidades retiradas, y dejan que systemd lo reinicie. Las actualizaciones y cómo se revierten están al final.

## Un equipo, SQLite

`hotloop-cascade.container` y `hotloop-cascade-data.volume`. La base de datos es un archivo en el volumen, junto a la clave que cifra las credenciales guardadas.

```sh
sudo cp hotloop-cascade.container hotloop-cascade-data.volume /etc/containers/systemd/
sudo install -D -m 600 /dev/null /etc/hotloop-cascade/cascade.env
sudo systemctl daemon-reload
sudo systemctl start hotloop-cascade
```

Abra `http://this-box:8080`. La primera persona que lo abre crea la primera cuenta, así que hágalo antes de compartir la dirección.

## PostgreSQL, un servidor y workers

`postgres/`. La base de datos, el servidor y, si quiere, más workers. Postgres es la cola, así que los workers toman el trabajo del mismo sitio. La base de datos está en una red propia y no publica ningún puerto.

Primero tres secretos, que se crean una sola vez. Los comandos están al principio de `postgres/hotloop-cascade.container`. La clave es la que más importa, porque perderla deja ilegibles todas las credenciales almacenadas. Guarde una copia en un lugar que no sea este equipo.

```sh
cd postgres
sudo cp hotloop-cascade.network hotloop-cascade-db.container hotloop-cascade-db.volume \
  hotloop-cascade-data.volume hotloop-cascade.container /etc/containers/systemd/
sudo install -D -m 600 /dev/null /etc/hotloop-cascade/cascade.env
sudo systemctl daemon-reload
sudo systemctl start hotloop-cascade
```

Más workers: `hotloop-cascade-worker.container`. Los workers comparten el volumen de datos, así que tienen que estar en el mismo equipo. Para pasar de un equipo, use el chart de Helm.

## Ajustes

`/etc/hotloop-cascade/cascade.env`, un `NAME=value` por línea. Tiene que existir aunque esté vacío, y la línea `install` lo crea. Las que querrá usar:

| Ajuste | Qué hace |
|---|---|
| `HOTLOOP_CASCADE_PUBLIC_URL` | La dirección con la que la gente llega a Cascade. Con ella se construyen los enlaces de los webhooks y de las devoluciones de llamada de OAuth. Hasta que la defina vale `http://localhost:8080`, que solo funciona desde el propio equipo. |
| `HOTLOOP_CASCADE_METRICS_TOKEN` | Exige `Authorization: Bearer` en `/metrics`. |
| `HOTLOOP_CASCADE_FILES_DIR` | Activa los pasos de archivos, en este directorio. Móntelo también en el contenedor. |

Las unidades solo fijan el directorio de datos, los puertos y la clave. Un valor fijado en una unidad prevalece sobre uno del archivo env, así que no los toque. Tras un cambio: `sudo systemctl restart hotloop-cascade`.

## Comprobarlo

```sh
sudo podman healthcheck run hotloop-cascade
curl -s http://127.0.0.1:8081/readyz
sudo podman exec hotloop-cascade /usr/local/bin/hotloop-cascade workflows import - < workflow.yaml
```

La salud y las métricas están en el puerto 8081, publicado solo en el loopback. Si otra cosa ya usa el 8080 o el 8081, cambie la parte izquierda de las líneas `PublishPort=`.

## Actualizar

Las unidades de la aplicación siguen `:stable` y llevan `AutoUpdate=registry`. Active el temporizador de Podman una vez por equipo:

```sh
sudo systemctl enable --now podman-auto-update.timer
```

Cuando se dispara, Podman descarga `:stable` y, si el digest cambió, reinicia la unidad con la imagen nueva. La unidad no se da por iniciada hasta que el contenedor supera su comprobación de salud (`Notify=healthy`). La comprobación es el propio binario preguntando a su `/readyz`, como una matriz JSON porque la imagen no tiene shell. Si la imagen nueva nunca llega a ese punto, Podman vuelve a poner la anterior bajo `:stable` y la inicia. La espera es de hasta 15 minutos, porque una imagen nueva migra la base de datos mientras arranca.

Para retener las actualizaciones hasta que usted diga, deje el temporizador apagado y ejecute `sudo podman auto-update` cuando esté listo. Para que ocurran solo dentro de una ventana, instale `update-window.conf` (su cabecera explica cómo).

Dos cosas que una reversión no puede deshacer. Las migraciones solo avanzan, así que haga una copia de seguridad antes de activar las actualizaciones. Una versión que cambia una tabla de un modo que la anterior no puede leer lo dice en sus notas de versión. Y la base de datos: su imagen está fijada a una etiqueta exacta y no lleva etiqueta de actualización, de modo que actualizar la base de datos es siempre un paso que da usted. Una imagen de servidor nueva que no puede arrancar se deshace volviendo a poner la imagen anterior. Una imagen nueva de la base de datos puede arrancar, modificar el directorio de datos y solo entonces resultar un error. Dentro de PostgreSQL 18 eso es una edición de la etiqueta, después de leer las notas de versión y hacer una copia de seguridad.

En la variante PostgreSQL, el servidor y cada worker son unidades separadas. Una actualización que no puede arrancar revierte esa unidad y no la de al lado.

## Qué se probó

Las unidades se ejecutaron de verdad en Podman 6.1.3, sin root bajo systemd. Un registro local hizo las veces de ghcr.io, y las unidades incluidas no se editaron salvo los puertos del host. Standalone y PostgreSQL hicieron las tres comprobaciones. Un primer arranque esperó a un contenedor sano. Una actualización a un digest nuevo volvió sana con los datos intactos y, en la variante PostgreSQL, el contenedor de la base de datos sin tocar. Una actualización a una imagen que sale al arrancar fue comunicada por `podman auto-update` como `rolled back`, con el digest anterior de nuevo en marcha y sano y el flujo de trabajo anterior todavía ejecutándose. Como instalación root en Podman 4.9.3, la versión anterior de las unidades arrancó y se reinició bajo systemd. La ruta de actualización no se ejecutó allí, y `Notify=healthy` no lo respeta el Quadlet de la 4.9, por lo que las unidades llevan también `--sdnotify=healthy`.

Después se ejecutaron otra vez ambas variantes como instalación de root, que es como las unidades dicen que se ejecuten, en Podman 5.8.7 bajo systemd dentro de un contenedor privilegiado desechable. El mismo registro local hizo de espejo de ghcr.io, y las unidades no se editaron. Independiente: el arranque esperó a un contenedor sano, y un contenedor terminado a la fuerza volvió sano. Una actualización a una imagen buena subió sana con el digest nuevo, y una actualización a una imagen que sale al arrancar se informó como `rolled back` con la buena en marcha de nuevo. Después de cada una se ejecutó un workflow. PostgreSQL, con el servidor y un worker extra: `systemctl start` sobre el servidor esperó a la base de datos y luego a que el servidor estuviera sano, y un servidor terminado a la fuerza volvió. Una actualización a una imagen buena movió el servidor y el worker y dejó en paz el contenedor de la base de datos. Una actualización a una imagen que sale al arrancar volvió como `rolled back` con ambos de nuevo en la imagen buena y la base de datos todavía intacta. Se ejecutó un workflow antes, entre medias y después. Una cosa que conviene saber al leer esa salida es que el servidor y el worker comparten una imagen. Cuando el primero revirtió, el otro mostró `true` en su lugar, con un reinicio, y acabó igualmente en la imagen buena. Cuál revierte primero cambió de una ejecución a otra.

Ejecutado en hardware real (2026-11-17), en una placa ARM económica de verdad y con una actualización automática de Quadlet contra el propio ghcr.io.
