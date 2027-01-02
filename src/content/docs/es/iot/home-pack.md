---
title: "El paquete Home"
description: "Una llamada crea una pantalla Home y una pantalla por cada habitación a partir de sus entidades y áreas. Ejecútela de nuevo y sus cambios se conservan."
---

Un hogar empieza con las pantallas ya creadas. Una llamada lee las entidades que tiene y las habitaciones en que están. Crea una pantalla Home y una pantalla por cada habitación.

```
POST /api/home/dashboards?dry_run=true     what it would build, nothing changes
POST /api/home/dashboards                  build it
```

Necesita `dashboards.write`, así que lo ejecuta un administrador ([La API HTTP](/es/iot/api/)).

## El paquete crea una pantalla Inicio, una pantalla por cada habitación y más

**Inicio** (`home`) contiene la banda de estado y las alarmas todavía abiertas. También tiene botones de escena:

* Un botón, por nombre, por cada script cuyo id empieza por `scene_`. Se muestran hasta doce.
* Las escenas vienen de una importación de Home Assistant ([Importar una copia de Home Assistant](/es/iot/home-assistant-import/)) o de un script al que usted pone ese nombre.
* El botón es el del propio script. Pide lo que pide el script y pasa por la puerta de escritura como cualquier ejecución.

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

**Energía del hogar** (`home_energy`) aparece cuando el hogar tiene medidores de energía ([Energía](/es/iot/energy/#un-hogar-solar-una-batería-y-cada-dispositivo)). Tiene una tarjeta por cada cosa que tiene el hogar, y ninguna por lo que no tiene:

| Tarjeta | Contiene |
|---|---|
| De la red hoy | lo que usaron y costaron los medidores de red |
| Solar hoy | lo que produjeron los paneles |
| Batería hoy | lo que entró en la batería y lo que salió |
| Gas, agua y calor hoy | los demás medidores, con lo que cuestan |
| Lo que usó hoy cada dispositivo | una línea por cada medidor de dispositivo |

Los sensores de energía que no están en ninguna habitación aparecen en esta pantalla, no en Other.

**Cámaras** (`home_cameras`) aparece cuando una cámara está configurada para grabar ([Cámaras ONVIF](/es/iot/onvif/#grabar-en-el-nodo)). Contiene una imagen de cada cámara conectada. La imagen viene de la ruta de instantáneas propia de este nodo y se actualiza cada cinco segundos. También contiene una tarjeta Movimiento y una tarjeta Personas con el sensor de cada cámara. La pantalla muestra a quién se ve ahora, y una regla puede empezar con eso. Una cámara que está en una habitación tiene también sus sensores en la pantalla de esa habitación.

**Otros** (`home_other`) contiene las entidades que no están en ningún área. Ponga un dispositivo en una habitación y ejecute de nuevo el paquete.

## Capture una escena y deje el hogar como estaba

Una escena es cómo se ve el hogar en un momento, guardada para poder restablecerla. Ejemplos: Buenas noches, Película, Ya llegué.

```
POST /api/scenes/capture
{"name":"Good night","entities":["light.hall","light.porch","lock.front","cover.bedroom_blinds"]}
```

Eso crea el script `scene_good_night`, que deja cada uno de ellos de nuevo como está ahora:

* Las luces vuelven encendidas con su brillo, o apagadas.
* Los interruptores, los ventiladores a su velocidad y las cerraduras también vuelven.
* Las persianas y las válvulas vuelven abiertas, cerradas o en una posición ([La API HTTP](/es/iot/api/)).

La siguiente ejecución del paquete pone su botón en la pantalla Inicio, y decir su nombre la ejecuta. Es un script como cualquier otro. Cada escritura que hace pasa por la puerta de escritura como `script:scene_good_night`.

Una escena se guarda entera o no se guarda. Un estado desconocido, una mala lectura, un sensor: la captura se rechaza y dice cuál. Nunca crea una escena que se ejecute con algo omitido. Capturar el mismo nombre otra vez sustituye la escena por cómo está ahora el hogar. Un script con ese id que alguien escribió a mano nunca se sustituye.

## Vuelva a ejecutar el paquete cada vez que aparezca una luz nueva

Cada pantalla que crea el paquete tiene una descripción que empieza por "Home pack". Una segunda ejecución las rehace, así que aparece una luz nueva. Conserva los roles, los roles de hogar, los nombres de pantalla y la posición que alguien dio a la pantalla. Una pantalla Glass con el mismo id que alguien creó a mano se deja como está. La respuesta dice `skip` y por qué.

Una habitación sin nada dentro no se elimina. Borre su pantalla en la página de pantallas Glass si quiere que desaparezca.
