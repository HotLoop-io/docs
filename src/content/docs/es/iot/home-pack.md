---
title: "El paquete Home"
description: "Una llamada crea una pantalla Home y una pantalla por cada habitación a partir de sus entidades y áreas. Ejecútela de nuevo y sus cambios se conservan."
sidebar:
  badge:
    text: Next release
    variant: caution
---

:::caution[Disponible en la próxima versión]
HotLoop core 4.25.7 es la última versión y todavía no incluye lo que describe esta página. Una instalación de 4.25.7 no coincidirá con esta página.
:::

Un hogar empieza con las pantallas ya creadas. Una llamada lee las entidades que tiene y las habitaciones en que están. Crea una pantalla Home y una pantalla por cada habitación.

```
POST /api/home/dashboards?dry_run=true     what it would build, nothing changes
POST /api/home/dashboards                  build it
```

Necesita `dashboards.write`, así que es cosa de un administrador ([La API HTTP](/es/iot/api/)).

## Lo que obtiene

**Home** (`home`) contiene la franja de estado y las alarmas que siguen abiertas. Tiene un botón por cada script cuyo id empieza por `scene_`, hasta doce, por nombre. Las escenas vienen de una importación de Home Assistant ([Importar una copia de Home Assistant](/es/iot/home-assistant-import/)). También vienen de un script al que usted ponga ese nombre. El botón es el del propio script. Pregunta lo que pregunta el script y pasa por la puerta de escritura como cualquier ejecución.

**Una pantalla por habitación** (`home_kitchen`): la habitación es un área del árbol de equipos. Una entidad pertenece al área más cercana a su nivel o por encima. Sus tarjetas:

| Tarjeta | Contiene |
|---|---|
| Luces | luces |
| Interruptores | interruptores, ventiladores, booleanos de entrada, humidificadores |
| Puertas, cerraduras y persianas | cerraduras, persianas, válvulas, puertas de garaje |
| Clima | climatización y calentadores de agua |
| Sensores | sensores binarios y sensores |
| Controles | botones, selectores, números |
| Más | cualquier otra cosa que una pantalla de habitación pueda mostrar |

Una tarjeta contiene doce entidades, y una habitación con más recibe otra tarjeta, "Luces (13 a 24)". Las entidades ocultas, deshabilitadas y huérfanas se dejan fuera. También los scripts, reglas, escenas, actualizaciones y eventos, que no son cosas de una habitación.

**Otros** (`home_other`): entidades sin área. Ponga un dispositivo en una habitación y ejecute el paquete otra vez.

## Cómo ejecutarlo de nuevo

Cada pantalla que crea el paquete tiene una descripción que empieza por "Home pack". Una segunda ejecución las rehace, así que aparece una luz nueva. Conserva los roles, los roles de hogar, los nombres de pantalla y la posición que alguien dio a la pantalla. Una pantalla Glass con el mismo id que alguien creó a mano se deja como está. La respuesta dice `skip` y por qué.

Una habitación sin nada dentro no se elimina. Borre su pantalla en la página de pantallas Glass si quiere quitarla.
