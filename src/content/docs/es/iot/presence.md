---
title: "Presencia y el hogar"
description: "Entidades de persona y de zona que siguen a cada teléfono, zonas con radio, roles de hogar y reglas como cuando Kim llega a casa."
---

Dónde están las personas del hogar. Un teléfono dice dónde está su persona, HotLoop calcula a qué zona corresponde, y las entidades `person.<id>` y `zone.<id>` la siguen. Una regla, un panel y el asistente de voz las leen como cualquier otro estado. Pruebe «cuando Kim llega a casa», «¿hay alguien en casa?» y «¿quién está en el colegio?».

## Qué hay

| Entidad | Estado | Atributos |
|---|---|---|
| `person.kim` | la zona en la que está Kim: `home`, el id de otra zona, `not_home`, o `unknown` hasta que su teléfono informa por primera vez | `friendly_name`, `zone_name`, `since`, `last_report`, `gps_accuracy`, `battery`, `source`, `user` |
| `zone.home` | cuántas personas hay en ella | `persons` (sus ids), `radius` |

Ninguna admite servicios. Nadie se mueve por una llamada. El informe del teléfono es lo único que mueve a una persona. **Las coordenadas no son atributos.** Todo rol que lee entidades leería dónde está alguien al metro. Están en `GET /api/presence`. Esa ruta pide `presence.read`. Un adult y un admin lo tienen. Un kid o un guest no.

## Zonas

`home` existe en cuanto el sitio tiene una ubicación. Defínala con `HOTLOOP_SITE_LATITUDE` y `HOTLOOP_SITE_LONGITUDE`. Es un círculo de 100 m en ese punto. Redibújela, y añada el colegio, la oficina y la cabaña, con `PUT /api/presence/zones` ([La API HTTP](/es/iot/api/#presencia)). Una zona es un centro y un radio de 10 m a 100 km. Donde se solapan zonas, una posición está en la más pequeña que la contiene. Así un edificio dentro de un campus es el edificio.

## Qué envía un teléfono

`POST /api/presence/report` con una de estas dos cosas:

- **una posición**: `latitude`, `longitude` y `accuracyM`. HotLoop calcula la zona.
- **una zona**: `zone` es un id de zona o `not_home`. Es para un teléfono cuya propia geovalla ya ha decidido. Lo hace un Atajo de iPhone o una automatización de Android que se ejecuta al llegar y al salir.

y opcionalmente `battery` y `source`. Una medición peor de 200 m podría caer a uno u otro lado del borde de una zona. Se guarda como última medición y no mueve a nadie. Responde `202` con `zoneChanged: false`. Un teléfono informa por la persona a la que está vinculada su cuenta; solo un admin informa por otra.

`since` es cuándo entró la persona en la zona en la que está. Así «en casa desde las 17:40» sobrevive a un teléfono que informa cada pocos minutos.

## Configurar un hogar

`PUT /api/presence/persons` crea a las personas. Cada una puede vincularse a la cuenta de HotLoop con la que inicia sesión. Dos personas no pueden compartir una. El rol de la cuenta decide lo que pueden hacer ([Autenticación y usuarios](/es/iot/authentication/#roles-de-hogar)); el vínculo decide el teléfono que informa por ellas.

## Reglas

Una persona es una entidad, así que todo disparador que lee un estado lee a una persona.

| Cuándo | Disparador |
|---|---|
| Kim llega a casa | estado de `person.kim` a `home` |
| Kim sale | estado de `person.kim` desde `home` |
| no hay nadie en casa | estado de `zone.home` a `0` |
| llega alguien | estado de `zone.home` desde `0` |
| Ben llega al colegio | estado de `person.ben` a `school` |

## Historial

Cada cambio de zona de una persona es un cambio de estado. Está en el libro de registro («persona Kim cambió a home (era not_home)») y en el historiador. El asistente de voz lo lee de vuelta como una cronología hablada. Los informes en sí no se guardan más allá del último.

## Dónde vive

Las personas, las zonas y las últimas posiciones se guardan en los ajustes de la base de datos. Así el Gateway y un proceso de agente a su lado ven el mismo hogar. El Gateway recibe los informes; cada proceso vuelve a leer cada tres segundos.

El uso remoto es solo por la malla de EmberNet. Un teléfono fuera de casa llega a HotLoop con su propia identidad de malla. No hay ningún puerto abierto en la casa.
