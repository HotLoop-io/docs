---
title: "El paquete Home"
description: "Una llamada crea una pantalla Home y una pantalla por cada habitación a partir de sus entidades y áreas. Ejecútela de nuevo y sus cambios se conservan."
---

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

**Home energy** (`home_energy`), cuando el hogar tiene medidores de energía ([Energía](/es/iot/energy/#un-hogar-solar-una-batería-y-cada-dispositivo)). Una tarjeta por cada cosa que tiene el hogar, y ninguna para lo que no tiene:

| Tarjeta | Contiene |
|---|---|
| De la red hoy | lo que usaron y costaron los medidores de red |
| Solar hoy | lo que produjeron los paneles |
| Batería hoy | lo que entró en la batería y lo que salió |
| Gas, agua y calor hoy | los demás medidores, con lo que cuestan |
| Lo que usó hoy cada dispositivo | una línea por cada medidor de dispositivo |

Los sensores de energía que no están en ninguna habitación aparecen en esta pantalla, no en Other.

**Cameras** (`home_cameras`), cuando una cámara está configurada para grabar ([Cámaras ONVIF](/es/iot/onvif/#grabar-en-el-nodo)). Contiene una imagen de cada cámara conectada. La imagen sale de la ruta de instantáneas del propio nodo y se actualiza cada cinco segundos. También contiene una tarjeta Motion y una tarjeta People con el sensor de cada cámara. La pantalla muestra quién se está viendo ahora y una regla puede arrancar con ello. Una cámara que está en una habitación tiene también sus sensores en la pantalla de esa habitación.

**Otros** (`home_other`): entidades sin área. Ponga un dispositivo en una habitación y ejecute el paquete otra vez.

## Escenas

Una escena es cómo se ve el hogar en un momento, guardada para poder restablecerla. Ejemplos: Buenas noches, Película, Ya llegué.

```
POST /api/scenes/capture
{"name":"Good night","entities":["light.hall","light.porch","lock.front","cover.bedroom_blinds"]}
```

Eso crea el script `scene_good_night`, que devuelve cada uno de esos a lo que es ahora. Las luces vuelven encendidas con su brillo, o apagadas. También vuelven los interruptores, los ventiladores a su velocidad y las cerraduras. Las cubiertas y las válvulas vuelven abiertas, cerradas o en una posición ([La API HTTP](/es/iot/api/)). La siguiente ejecución del paquete pone su botón en la pantalla Home. Decir su nombre la ejecuta. Es un script como cualquier otro. Cada escritura que hace pasa por la puerta de escritura como `script:scene_good_night`.

Una escena se guarda entera o no se guarda. Un estado desconocido, una lectura mala, un sensor: la captura se rechaza y dice cuál. Nunca crea una escena que se ejecute con algo omitido. Capturar el mismo nombre otra vez reemplaza la escena con cómo está el hogar ahora. Un script con ese id que alguien escribió a mano nunca se reemplaza.

## Cómo ejecutarlo de nuevo

Cada pantalla que crea el paquete tiene una descripción que empieza por "Home pack". Una segunda ejecución las rehace, así que aparece una luz nueva. Conserva los roles, los roles de hogar, los nombres de pantalla y la posición que alguien dio a la pantalla. Una pantalla Glass con el mismo id que alguien creó a mano se deja como está. La respuesta dice `skip` y por qué.

Una habitación sin nada dentro no se elimina. Borre su pantalla en la página de pantallas Glass si quiere quitarla.
