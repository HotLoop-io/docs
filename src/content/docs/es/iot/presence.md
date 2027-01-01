---
title: "Presencia y el hogar"
description: "Entidades de persona y de zona que siguen a cada teléfono, zonas con radio, roles de hogar y reglas como cuando Kim llega a casa."
---

Lo que una regla quiere saber es dónde están las personas del hogar. Un teléfono dice dónde está su persona, y HotLoop calcula en qué zona está. Después siguen las entidades `person.<id>` y `zone.<id>`, y una regla, un panel y el asistente de voz las leen como cualquier otro estado. Pruebe «cuando Kim llegue a casa», «¿hay alguien?» y «¿quién está en el colegio?».

## Una entidad persona y una entidad zona dicen quién está dónde

| Entidad | Estado | Atributos |
|---|---|---|
| `person.kim` | la zona en la que está Kim: `home`, el id de otra zona, `not_home`, o `unknown` hasta que su teléfono informa por primera vez | `friendly_name`, `zone_name`, `since`, `last_report`, `gps_accuracy`, `battery`, `source`, `user` |
| `zone.home` | cuántas personas hay en ella | `persons` (sus ids), `radius` |

Ninguna admite un servicio. Nadie se mueve con una llamada, y el informe del teléfono es lo único que mueve a una persona.

**Las coordenadas no son atributos.** Todo rol que lee entidades leería dónde está alguien al metro. `GET /api/presence` las devuelve y necesita `presence.read`, que tienen un adulto y un administrador. Un niño o un invitado no.

## Las zonas son círculos, y gana el círculo más pequeño

`home` existe en cuanto el sitio tiene una ubicación. Defínala con `HOTLOOP_SITE_LATITUDE` y `HOTLOOP_SITE_LONGITUDE`. Es un círculo de 100 m en ese punto. Vuelva a dibujarla, y añada el colegio, la oficina y la cabaña, con `PUT /api/presence/zones` ([La API HTTP](/es/iot/api/#presencia)). Una zona es un centro y un radio de 10 m a 100 km. Donde se solapan zonas, una posición está en la más pequeña que la contiene. Así que un edificio dentro de un campus es el edificio.

## Un teléfono informa de una posición o de una zona

`POST /api/presence/report` admite cualquiera de estos:

* **Una posición**: `latitude`, `longitude` y `accuracyM`. HotLoop calcula la zona.
* **Una zona**: `zone` es un id de zona o `not_home`. Es para un teléfono cuya propia geovalla ya decidió. Lo hace un atajo de iPhone o una automatización de Android que se ejecuta al llegar y al salir.

También admite `battery` y `source`, ambos opcionales. Una posición peor que 200 m no puede decir de qué lado del borde de una zona está la persona. Se conserva como última posición y no mueve a nadie. Responde `202` con `zoneChanged: false`. Un teléfono informa de la persona con la que está vinculada su cuenta, y solo un administrador informa de otra persona.

`since` es cuándo entró la persona en la zona en la que está. Así «en casa desde las 17:40» sobrevive a un teléfono que informa cada pocos minutos.

## Configure un hogar con una llamada

`PUT /api/presence/persons` crea las personas, y cada una puede vincularse a la cuenta de HotLoop con la que inicia sesión. Dos personas no pueden compartir una cuenta. El rol de la cuenta decide lo que pueden hacer ([Autenticación y usuarios](/es/iot/authentication/#roles-de-hogar)), y el vínculo decide de quién informa el teléfono.

## Una persona es una entidad, así que todo disparador de estado lee a una persona

| Cuándo | Disparador |
|---|---|
| Kim llega a casa | estado de `person.kim` a `home` |
| Kim sale | estado de `person.kim` desde `home` |
| no hay nadie en casa | estado de `zone.home` a `0` |
| llega alguien | estado de `zone.home` desde `0` |
| Ben llega al colegio | estado de `person.ben` a `school` |

## Cada cambio de zona queda en el registro de actividad y en el historiador

Cada cambio de zona de una persona es un cambio de estado. Queda en el registro de actividad («person Kim changed to home (was not_home)») y en el historiador. El asistente de voz lo lee de vuelta como una cronología hablada. Los informes en sí no se guardan más allá del último.

## Dónde guarda HotLoop los datos de presencia, y cómo llega un teléfono a ellos

Las personas, las zonas y las últimas posiciones se guardan en los ajustes de la base de datos. El Gateway y un proceso de agente a su lado ven el mismo hogar. El Gateway recibe los informes, y todos los procesos los releen cada tres segundos.

El uso remoto es solo por la malla de EmberNET. Un teléfono lejos de casa llega a HotLoop con su propia identidad de la malla, y no hay ningún puerto abierto en el hogar.
