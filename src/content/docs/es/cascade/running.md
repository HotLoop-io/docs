---
title: "Ejecute Cascade en Podman o k3s"
description: "Ejecute Cascade con Podman Quadlet o con Helm en k3s, sobre SQLite o Postgres, con la comprobación de estado que usan las unidades y las sondas del chart."
---

Elija la instalación que encaja con su planta: Podman Quadlet en un solo equipo, o el chart de Helm en k3s. En un host con Podman, `deploy/quadlet` trae unidades de systemd. Un archivo y un volumen son Cascade sobre SQLite. `deploy/quadlet/postgres` reúne el servidor, un worker y PostgreSQL en una red propia. Ambos arrancan con el sistema, se reinician si fallan y corren en solo lectura, sin root y sin ninguna capability. Su README lo explica paso a paso.

Para descargar una versión a mano:

```sh
podman pull ghcr.io/hotloop-io/hotloop-cascade:1.9.7
```

Las unidades siguen `:stable` y el temporizador de actualización automática de Podman las mueve.

En k3s, `charts/hotloop-cascade` es el chart de Helm:

```sh
helm install cascade oci://ghcr.io/hotloop-io/charts/hotloop-cascade --version 1.9.7
```

El chart pone en el Service y en los pods del editor las etiquetas que lee el panel de EmberNET. Por eso un Cascade instalado desde la tienda aparece en Running Apps con un botón LAUNCH. Defina `gui.appName`, `gui.port` y `gui.displayName` para cambiar lo que muestra.

Eso es un pod sobre SQLite con un volumen. Añada `--set split=true` con PostgreSQL para dividirlo en pods de API, webhook y worker que usted escala por separado. Use `--set postgresql.enabled=true` para una base de datos que ejecuta el chart, o `externalDatabase.existingSecret` para la suya. La clave que cifra las credenciales guardadas se crea en la primera instalación. La clave sobrevive a la versión, porque una clave que se fuera dejaría sin salida a todas las credenciales de una base de datos conservada. Haga una copia de seguridad.

`hotloop-cascade healthcheck` consulta el endpoint de estado del propio servidor en ejecución y termina con 0 o 1. Tanto las unidades de Quadlet como las sondas del chart usan los endpoints que hay detrás.
