---
title: "El sol"
description: "Amanecer, atardecer, alba, crepúsculo y posición del sol calculados en la caja con latitud y longitud, sin servicio meteorológico ni internet."
---

Diga a HotLoop dónde está la planta y sabrá dónde está el sol. Calcula en la propia caja la salida y la puesta del sol, el amanecer, el anochecer y el mediodía solar. También calcula la altura del sol y su acimut. Todo sale de una latitud y una longitud. No hay servicio meteorológico, ni clave de API, ni internet. Un sitio cuyo enlace de subida murió hace tres semanas sigue encendiendo las luces del patio al anochecer. Esa es toda la razón por la que esto no es una llamada a la nube de nadie.

## Defina dos variables y aparecen las entidades del sol

Dos variables, en grados decimales, con norte y este positivos:

| Variable | Ejemplo | <span class="sr-only">Detalles</span> |
|---|---|---|
| `HOTLOOP_SITE_LATITUDE` | `41.4993` | norte positivo |
| `HOTLOOP_SITE_LONGITUDE` | `-81.6944` | este positivo, así que todo el continente americano es negativo |

En el chart son `plant.latitude` y `plant.longitude`. Defina las dos o ninguna. Media ubicación, un número fuera del planeta o `41°29'58"N` detienen HotLoop al arrancar, con la variable nombrada. Una salida del sol calculada a partir de un error de escritura se equivoca en horas y en pantalla parece perfectamente razonable. Saque los números de cualquier mapa: clic derecho, copiar las coordenadas.

Si las omite, no hay entidades del sol. Una regla con un disparador del sol no se arma, y el registro del sistema dice qué dos variables definir. La pantalla Ajustes muestra las dos, de solo lectura. Una salida del sol es algo sobre lo que se disparan las reglas, así que se mueve con un despliegue revisado.

## Tres entidades dan a las reglas el estado del sol

| Entidad | Estado | <span class="sr-only">Detalles</span> |
|---|---|---|
| `binary_sensor.sun_up` | `on` desde el amanecer hasta el atardecer | atributos `next_dawn`, `next_sunrise`, `next_noon`, `next_sunset`, `next_dusk`, en la zona horaria del sitio |
| `sensor.sun_elevation` | grados sobre el horizonte, negativo por debajo | grados enteros |
| `sensor.sun_azimuth` | grados en sentido horario desde el norte verdadero, 90 es el este | grados enteros |

Son de la plataforma `sun`, se leen y no admiten servicios. `sun_up` se calcula exactamente. Cambia en el mismo segundo en que se disparan los disparadores de salida y puesta del sol, no a partir de la elevación redondeada.

La elevación y el acimut son grados enteros. El sol se mueve un cuarto de grado por minuto. Una décima de grado supondría un estado nuevo, una fila del registro de actividad y un punto de historial cada 24 segundos. Nadie automatiza con esa precisión. Una regla que quiere «el sol está a más de 10 grados» lo obtiene al grado.

Bajo el sol de medianoche o en la noche polar, la siguiente puesta o salida del sol puede estar a semanas. El atributo dice cuándo. Si no hay ninguna en un año, dice `none within a year` y nunca se omite en silencio.

## Dispare una regla a la puesta del sol, menos media hora

```json
{"type": "sun", "event": "sunset", "offsetSec": -1800}
```

El evento es `dawn`, `sunrise`, `noon`, `sunset` o `dusk`. `offsetSec` lo desplaza, en negativo para antes y como máximo seis horas en cualquier sentido (consulte [Automatizaciones](/es/iot/automations/#disparadores-solares)). `binary_sensor.sun_up` también funciona con un disparador `state` corriente. En una condición, `states['binary_sensor.sun_up'] == 'off'` significa «solo después de que oscurezca».

## Qué significa cada hora del sol

* **Salida y puesta del sol** son cuando el borde superior del sol está en el horizonte. La tolerancia estándar por la curvatura de la luz en el aire pone el centro 0,833 grados por debajo del horizonte. Eso es lo que significa salida del sol en todo almanaque y en todo teléfono.
* **Amanecer y anochecer** son el crepúsculo civil, con el centro 6 grados por debajo. La iluminación exterior se escribe alrededor de esa línea, porque después del anochecer civil hacen falta luces para trabajar fuera.
* **El mediodía solar** es cuando el sol está justo al sur (justo al norte, al sur del ecuador) y más alto. Rara vez son las 12:00 del reloj. En el borde occidental de una zona horaria en verano es bastante después de la una.
* **La elevación** es dónde se ve el sol, corregida por la refracción. El acimut se mide desde el norte verdadero, no el magnético.

Las horas del sol están fijadas para un horizonte a nivel del mar. Una planta en un valle pierde el sol tras la cresta antes de la puesta. HotLoop no conoce la cresta, así que ponga un desfase en el disparador.

## Las matemáticas son las de la NOAA, y coinciden con las tablas publicadas por la NOAA

Las matemáticas son las de la NOAA, de las ecuaciones que hay tras su [calculadora solar](https://gml.noaa.gov/grad/solcalc/) del Global Monitoring Laboratory. Esas ecuaciones son las de *Astronomical Algorithms* de Jean Meeus. HotLoop las porta tal cual, rarezas incluidas. El mediodía solar de la NOAA lee la ecuación del tiempo hacia la medianoche UT en lugar de al mediodía. Eso vale segundos, y se conserva para que HotLoop coincida con la NOAA al segundo.

Los datos de prueba contienen las tablas que la calculadora de la NOAA publicó para 2026 en seis lugares, con cada celda copiada tal como se imprimió. Las tablas cubren la salida del sol, la puesta y el mediodía solar. Los seis lugares son:

* Cleveland y Austin, a ambos lados de un cambio de horario de verano.
* Londres, en el meridiano.
* Sídney, en el hemisferio sur.
* Quito, en el ecuador.
* Utqiagvik, al norte del círculo polar ártico, con dos meses de noche polar y casi tres de sol de medianoche.

La prueba lee las 4380 celdas de salida y puesta del sol. Cada cruce debe caer a menos de dos segundos del minuto que imprimió la NOAA. Cada mediodía de los 2190 debe caer a menos de un segundo, y cerca del 97 por ciento se redondea al mismo minuto. El resto está a un segundo o así de medio minuto. Son dos calculadoras que discrepan en el último dígito, no sobre el sol. Todo día en que la NOAA dice que no hay salida o puesta del sol, HotLoop dice lo mismo.

La NOAA no publica una tabla de crepúsculo, así que el amanecer y el anochecer se ajustan a su definición. En el anochecer de HotLoop, las mismas matemáticas ponen el centro del sol 6 grados por debajo, con un margen de una quincuagésima de grado.

La NOAA dice que su método es bueno hasta aproximadamente un minuto entre los círculos polares. Empeora hacia los polos. El sol roza allí el horizonte, y un error minúsculo en su altura son minutos en el reloj. Utqiagvik pasa el mismo listón que todos los demás. En los polos mismos, el método día a día puede perderse la única salida del sol del año. Si dirige una planta en el Polo Sur, ponga un horario.
