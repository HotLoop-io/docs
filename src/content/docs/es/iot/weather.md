---
title: "Meteorología"
description: "Una estación meteorológica de tejado como una sola entidad, con punto de rocío, índice de calor y sensación térmica calculados en la caja, sin nube."
---

Una estación meteorológica en el tejado de la planta aparece como una sola cosa en la pantalla. HotLoop no llama a nadie para saber que está lloviendo, porque lo dice la estación. Una Ecowitt o una Tempest informa por MQTT. Una Davis o una Vaisala informa por Modbus, y cualquier otra informa por OPC UA. Una lectura de cualquiera de ellas ya es un tag. Una entidad meteorológica son los tags de una estación, cada uno en su función. Las funciones son la temperatura, la humedad, la presión, el viento, la lluvia y la luz solar.

Sin servicio meteorológico, sin clave de API, sin internet. Un sitio cuyo enlace de subida murió hace tres semanas sigue mostrando la temperatura de su propio tejado. Para saber dónde está el sol, consulte [el sol](/es/iot/sun/). HotLoop lo calcula a partir de la latitud y la longitud del sitio, así que no necesita ninguna estación.

## Construya una estación nombrando sus tags

Un administrador construye una entidad meteorológica como se construye un motor (consulte [Entidades](/es/iot/entities/#equipos-compuestos)): nombrando los tags. En la pantalla Entidades, elija Nuevo equipo y después Meteorología. O use la API:

```json
POST /api/entities
{
  "domain": "weather",
  "name": "Roof station",
  "bindings": [
    {"role": "temperature", "device_id": "roof", "tag_name": "Temp"},
    {"role": "humidity",    "device_id": "roof", "tag_name": "Humidity"},
    {"role": "wind_speed",  "device_id": "roof", "tag_name": "Wind"},
    {"role": "wind_bearing","device_id": "roof", "tag_name": "Bearing"}
  ]
}
```

Solo `temperature` es obligatorio. Una estación sin pluviómetro no tiene `rain_rate` y no muestra fila de lluvia. Cada función admite un tag numérico, y ninguno se escribe. Una estación se lee y nunca se manda, así que no hay que armar ningún tag y la entidad no admite ningún servicio.

| Función | <span class="sr-only">Detalles</span> | Atributo que genera |
|---|---|---|
| `temperature` | obligatoria, el estado | `unit_of_measurement` |
| `humidity` | humedad relativa, en porcentaje | `humidity` |
| `pressure` | presión del aire, en la unidad del tag | `pressure` |
| `wind_speed` | viento medio | `wind_speed` |
| `wind_gust` | la racha más fuerte reciente | `wind_gust` |
| `wind_bearing` | de dónde viene el viento, de 0 a 360 grados | `wind_bearing` |
| `rain_rate` | con qué intensidad llueve ahora | `rain_rate` |
| `rain_today` | lluvia desde medianoche | `rain_today` |
| `solar_radiation` | luz solar sobre el sensor, normalmente en W/m² | `solar_radiation` |
| `uv_index` | el índice UV | `uv_index` |

Cada atributo lleva también `<name>_unit` con la unidad de su tag. Una pantalla nunca tiene que adivinar si la presión está en hPa o en inHg.

## El punto de rocío, el índice de calor y la sensación térmica por viento se calculan en la caja

Una estación rara vez envía tres valores, así que HotLoop los calcula a partir de sus propias lecturas:

| Atributo | De | Cómo |
|---|---|---|
| `dew_point` | temperatura, humedad | La fórmula de Magnus (Sonntag 1990), contrastada con las tablas psicrométricas de 0 a 30 °C |
| `heat_index` | temperatura, humedad | La regresión de Rothfusz del Servicio Meteorológico Nacional con sus dos ajustes publicados. Solo existe a partir de 80 °F (26,7 °C), porque ahí es donde el NWS deja de usarlo |
| `wind_chill` | temperatura, velocidad del viento | El índice de 2001 del NWS. Solo existe a 50 °F (10 °C) o menos con viento de más de 3 mph, el rango al que se ajustó |

Vuelven en la propia unidad de la temperatura. Una estación en grados Fahrenheit obtiene un punto de rocío en grados Fahrenheit. HotLoop convierte estas unidades, y las lee de la unidad del tag:

* Temperatura: °C, °F y K.
* Viento: m/s, km/h, mph, nudos y ft/s.

Un tag de temperatura sin unidad no se convierte adivinando. La propia `unit_of_measurement` de la entidad puede decir qué es, y sin ninguna de las dos, no se calcula nada a partir de él.

La falta de un índice de calor o de una sensación térmica por viento no es un fallo:

* Por debajo de 80 °F no hay índice de calor.
* Con aire en calma o cálido no hay sensación térmica por viento.

La tarjeta no tiene fila para ninguno de los dos.

## Una lectura que falta nunca se muestra como cero

Una entidad meteorológica nunca es optimista, y nunca rellena un hueco con un número:

* Un sensor que no está enlazado no es una fila.
* Un sensor enlazado que no se puede leer ahora mismo se nombra en `unavailable` y se deja fuera de los atributos. Su tag puede estar malo, su dispositivo puede estar caído o puede que todavía no haya llegado nada. La tarjeta dice **No disponible** donde iría su número.
* Una lectura que no puede ser una medición se trata igual. Una humedad superior al 105 por ciento lo es. También lo son un rumbo fuera de 0 a 360 grados y una lluvia o una velocidad del viento negativas.
* Una humedad de 101 o 102, que lee un sensor en la niebla, se muestra como 100. La pequeña lectura negativa de un piranómetro por la noche se muestra como 0.
* Un valor calculado a partir de una lectura que no está disponible tampoco está disponible, y se nombra. Sin humedad no hay `dew_point` ni `heat_index`.
* Si no se puede leer la temperatura, el estado es `unknown`. Es `unavailable` cuando el dispositivo está caído. El resto de la tarjeta sigue mostrando lo que dicen los demás sensores.

## Una ficha muestra todas las lecturas que da la estación

Una estación meteorológica es una ficha en la pantalla Entidades. Muestra la temperatura en letra grande y después una fila por cada lectura en un orden fijo:

* Humedad.
* Presión.
* Viento y dirección del viento.
* Ráfagas.
* Intensidad de lluvia y lluvia de hoy.
* Luz solar e índice UV.
* Punto de rocío, índice de calor y sensación térmica por viento.

La temperatura tiene la línea de tendencia habitual. La tarjeta se lee en todos los idiomas de la interfaz, y se dispone de derecha a izquierda en árabe.

## Los agentes leen y construyen una estación con cinco herramientas MCP

Los agentes usan las herramientas que tiene toda entidad, más una que lista lo que admite una estación:

| Herramienta | Qué hace |
|---|---|
| `list_composite_entities` | Lee lo que `create_entity` puede crear, cada dominio con sus funciones, cuáles son obligatorias y cuáles escribe un servicio. Meteorología tiene diez funciones, una obligatoria, y ningún servicio |
| `create_entity` | Crea una estación a partir de tags, como `POST /api/entities`. Necesita un motivo y el interruptor de escritura de MCP como todo cambio |
| `get_states` | Lee una: el estado es la temperatura, y el texto que lee un modelo enumera todos los atributos junto a ella, `unavailable` incluido |
| `list_entities` | Busca estaciones con `domain: weather` |
| `delete_entity` | Elimina una |

`call_service` sobre una entidad meteorológica se rechaza, porque no admite ningún servicio.

## Lo que obtiene de una estación meteorológica

* **Las lecturas de su propia estación.** El tiempo es lo que mide su estación, sin ningún servicio de previsión de por medio.
* **El historial es el del tag.** La línea de tendencia de la ficha es la del tag de temperatura. Cada uno de los demás tags está en el historiador como cualquier otro.
* **La estación llega primero como tags.** Añada su dispositivo (MQTT, Modbus u OPC UA) y luego enlace los tags.
