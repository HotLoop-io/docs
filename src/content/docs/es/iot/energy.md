---
title: "Energía"
description: "Medidores en tramos de 15 minutos, una tarifa que pone precio a cada tramo al crearse, un cargo por demanda, turnos y el coste de cada unidad fabricada."
---

Una factura de energía que llega con un mes de retraso no le dice nada sobre el turno que la causó. HotLoop cuenta kilovatios hora, gas, agua y aire comprimido a medida que se usan, les pone precio y lo divide por lo que fabricó la línea, de modo que ve el coste de una unidad en una sola pantalla. No necesita hardware nuevo ni protocolo nuevo. Un medidor es un tag que HotLoop ya lee, y esto es la contabilidad encima: lo que contó el tag, guardado en la base de datos y con precio.

## Un medidor convierte un tag en una cantidad usada

Un medidor lee un tag como una cantidad usada, en uno de dos modos.

| Modo | El tag es | Lo consumido es |
|---|---|---|
| `counter` | una cuenta acumulada: un registro de kWh, un totalizador de gas, los pulsos de un contador de agua | cuánto avanzó, multiplicado por el `factor` del medidor |
| `power` | un caudal de energía: los kW que se consumen ahora, en `W`, `kW` o `MW` | la media de dos lecturas durante el tiempo que hay entre ellas |

`factor` es lo que vale un paso de un contador en la unidad del medidor. `0.001` convierte un registro en Wh en kWh, y `0.01` significa que un pulso es una centésima de metro cúbico. Si se omite, es 1. Un medidor de potencia no admite factor, porque su `power_unit` y su `unit` (`Wh`, `kWh` o `MWh`) dicen cómo convertir.

| Tipo | Para | Unidad habitual |
|---|---|---|
| `electricity` | kWh | kWh |
| `gas` | gas | m³ |
| `water` | agua | m³ |
| `air` | aire comprimido | m³ |
| `heat` | vapor, agua caliente, calor | kWh |
| `production` | unidades fabricadas | unidades |

Un medidor `production` cuenta lo que fabricó la línea. No tiene tarifa, y el coste de una unidad se divide por él.

Cree uno en la pantalla Energía (Nuevo medidor) o con `POST /api/energy/meters` (consulte [la API HTTP](/es/iot/api/#energía)). Solo un administrador crea, cambia o elimina un medidor (`energy.write`), y todos leen (`energy.read`). El tag debe existir y ser un número. Si el tag se borra más tarde, el medidor dice que está esperando, y recupera el tag cuando se vuelve a crear.

## Un hogar: solar, una batería y cada dispositivo

Un medidor de electricidad tiene un `role`. Si se omite, es la red: lo que el hogar consume y paga, con una tarifa. Los otros cuatro leen junto a él y cuentan igual, sin tarifa, así que nada se cuenta dos veces.

| `role` | El medidor lee | Texto en Home |
|---|---|---|
| `grid` (el valor por defecto) | lo que la casa toma de la red | De la red |
| `solar` | lo que produjeron los paneles | Producción solar |
| `battery_charge` | lo que entró en la batería | A la batería |
| `battery_discharge` | lo que salió de la batería | De la batería |
| `device` | lo que consumió un electrodoméstico (ponga al medidor su nombre) | Lo que usó cada dispositivo |

Un rol distinto de `grid` es solo para `electricity` y no lleva tarifa. Así que la factura, el coste por unidad producida y el cargo por demanda siguen siendo los de la red. Los sensores de los medidores llevan el icono del rol. `sensor.<meter>_today` es lo que muestran las pantallas de Home.

`GET /api/energy/home/{period}` (o `?period=`, o `?from=&to=`) responde con las palabras de un hogar. Todo va en kilovatios hora sea cual sea la unidad que guarde cada medidor, con `grid_kwh` y `grid_costs`, y `solar_kwh` y `battery` solo cuando el hogar tiene un medidor para ellos. La batería tiene `charged_kwh`, `discharged_kwh` y `net_kwh`. También tiene `devices`, con el que más consumió primero. La herramienta MCP es `get_home_energy`. La pantalla Energía muestra las mismas fichas. La tarjeta de un medidor solar, de batería o de dispositivo dice qué es. El [paquete del hogar](/es/iot/home-pack/) construye una pantalla Energía del hogar a partir de los medidores.

## Cómo cuenta, para que un reinicio no pierda nada y nada se cuente dos veces

Cada diez segundos el motor lee el tag de cada medidor desde la misma caché que leen todas las pantallas, y calcula qué añade cada lectura nueva. Lo que añade va a cubos de 15 minutos en la base de datos, en la misma transacción que la última lectura del medidor. Así un reinicio no pierde nada y no cuenta nada dos veces.

* **Un contador** suma lo que avanzó desde la última lectura. El avance se reparte en el tiempo entre las dos lecturas, en proporción al tiempo de cada cubo.
* **Un contador que retrocede** se reinició o se sustituyó. Nada dice cuánto se usó, así que no se suma nada. El valor nuevo es el nuevo punto de partida, y el medidor cuenta el reinicio (`status.resets`).
* **Un contador que siguió contando mientras HotLoop estaba apagado.** El avance es real, así que se conserva entero y se reparte por igual en el hueco. Cada cubo que tocó se marca como **estimado**. Un hueco es más de diez minutos entre dos lecturas.
* **Una potencia** es la media de dos lecturas durante el tiempo entre ellas. Para un hueco de más de diez minutos no hay nada, porque el medidor no inventa una potencia para un tiempo que nadie leyó. El hueco se cuenta (`status.gap_seconds`). Cada cubo dice cuántos de sus 900 segundos se leyeron (`covered_seconds`), y la pantalla dice «Leído durante el 63 % del periodo» cuando un medidor de potencia no se leyó durante parte de él. Una lectura de potencia que no usó nada sigue cubriendo su tiempo.
* **Una lectura mala** (la calidad del tag no es buena) no suma nada, y el medidor lo dice en su tarjeta con el motivo. Un contador que no se leyó y vuelve cuenta lo que avanzó entretanto, como un hueco.
* **Una lectura que no se pudo guardar** se vuelve a calcular en el siguiente ciclo desde el mismo punto de partida.

## Lo que cuesta: una tarifa pone precio a cada cubo según se crea

Una tarifa pone precio a cada cubo según se crea. Tiene un `price` fijo por unidad y, opcionalmente, `bands` para una tarifa por franjas horarias. Una franja es un `from` y un `to` en un cuarto de hora del reloj propio del sitio, donde un `to` anterior al `from` pasa de medianoche. También tiene los `days` en que rige (`mon` a `sun`, todos los días si se omite) y un `price`. Gana la primera franja que rige en ese momento, y fuera de todas las franjas rige el precio fijo. Un cubo se valora en el medio del tiempo que cubre cada lectura.

Como el coste se guarda con el tramo, **un precio cambiado después no cambia lo que costó el mes pasado.** Cambiar la tarifa de un medidor cambia lo que cuenta a partir de entonces.

`currency` es un código o un símbolo. Los costes en dos divisas nunca se suman, así que el resumen tiene un coste para cada una.

### Un cargo por demanda para el cuarto de hora punta

Un medidor de electricidad en `Wh`, `kWh` o `MWh` puede tener un `demand_price` en su tarifa: lo que cuesta un kilovatio del cuarto de hora más alto de la planta. En una ventana, la demanda de un cubo son los kilovatios que promedió, así que un cuarto de hora que usó 25 kWh promedió 100 kW. Su cargo es eso por el precio de demanda que tenía el medidor cuando se creó el cubo. El cargo de la ventana es el más alto de ellos, que para un solo precio es el pico por el precio. El resumen da a cada uno de esos medidores una `demand` con el pico en kW, cuándo empezó y el cargo. Pone el cargo en el coste de la ventana y en el coste de una unidad fabricada, y el `cost` propio del medidor sigue siendo lo que costó la energía.

Igual que el precio de la energía, el precio de la demanda se guarda con cada cubo cuando se crea (migración 0030). Así que **cambiar un precio de demanda cambia lo que se cuenta desde entonces y nunca el mes ya terminado.** Los cubos creados antes de que el medidor tuviera precio de demanda no llevan ninguno, y muestran un pico y ningún cargo.

Una compañía eléctrica factura la demanda por su mes de facturación, así que pida `this_month` o `last_month` para ver la línea de la factura. Una ventana más corta da el cargo del cuarto de hora más alto dentro de ella. Si el cuarto de hora punta no se leyó entero (`peak_covered_seconds` por debajo de 900), el pico está subestimado, y la pantalla lo dice. Los sensores `Today` de abajo cuentan solo energía, porque un cargo por demanda es una línea de la factura del mes y no se devenga durante todo el día.

## El coste de una unidad fabricada

El coste de una unidad es el coste, en una ventana, de los medidores con precio que usted elige, dividido por lo que contó un medidor de producción en la misma ventana. El resumen da uno por cada medidor de producción y divisa. Cuando no se fabricó nada, el coste por unidad es `null` con el `reason` `nothing_made`, y la pantalla dice «No se fabricó nada». Eso no es una respuesta, y no es cero ni una división por cero. Lo mismo vale cuando se fabricó y ningún medidor con precio ha contado aún ningún uso (`nothing_counted`, «Aún no se ha contado energía»). Los medidores se leen uno tras otro, así que un registro que todavía no se ha movido no es un producto gratis. Un medidor que contó algo a un precio de cero sigue contando, y da un coste de cero.

`GET /api/energy/summary?period=today&meters=line2-electricity,line2-air&per=line2-parts` lo calcula para una línea. `meters` nombra los medidores cuyo coste entra, y `per` nombra el medidor de producción. Sin ellos, el resumen cubre cada medidor con precio sobre cada medidor de producción.

## Ventanas: el día, la semana, el mes y el turno propios de la planta

`period` es `today`, `yesterday`, `this_week` (las semanas empiezan en lunes), `last_week`, `this_month`, `last_month`, `last_7_days` o `last_30_days`, un turno, o `from` y `to` como RFC 3339 (como máximo 400 días). Los días, las semanas y los meses son los **del sitio**, en su propia zona horaria (`HOTLOOP_TIMEZONE`). La medianoche es la de la planta, y el día de 23 o 25 horas es el día real. Un turno se escribe `shift:06:00-14:00`, con desde y hasta en un cuarto de hora del reloj del sitio, y un `to` que no es posterior al `from` pasa de medianoche (`shift:22:00-06:00`). `shift:` es el último que ha empezado, que es el que está en marcha ahora si lo hay. `last_shift:` es el anterior. Un turno se construye a partir del día del calendario, así que la noche del cambio de hora dura lo que duró realmente. La pantalla tiene un cuadro Turno junto a los periodos, y los mismos nombres van en el periodo de las herramientas MCP. Las series se cortan en pasos de `quarter` (como máximo 8 días), `hour`, `day` o `month`.

## La pantalla Energía muestra cada medidor y el coste del periodo

La pantalla Energía (grupo Planta) tiene un selector de periodo, el coste del periodo, el coste por unidad fabricada de cada medidor de producción y una tarjeta por cada medidor. Una tarjeta muestra lo que usó, lo que costó y una barra por cada hora (o día). Cuando corresponde, la tarjeta muestra también si se está leyendo el medidor, si parte está estimada y durante cuánto del periodo se leyó un medidor de potencia. Una barra con contorno discontinuo es estimada, y un medidor que no se puede leer dice por qué. Cada palabra está en los 14 idiomas.

## Entidades que pueden usar todas las pantallas y reglas

Cada medidor da sensores que puede usar cualquier pantalla y regla:

| Entidad | Estado |
|---|---|
| `sensor.<meter>_today` | lo que consumió el medidor desde la medianoche del sitio, en su unidad |
| `sensor.<meter>_cost_today` | lo que costó (un medidor con precio) |
| `sensor.<production meter>_cost_per_unit_today` | el coste de hoy entre las unidades fabricadas hoy. `unknown` hasta que se fabrica algo, y cuando los medidores tienen precio en dos monedas |

Son de la plataforma `energy`, leen, y no admiten ningún servicio. Un medidor que dejó de responder sigue siendo lo que consumió hasta entonces, con calidad `uncertain` y `meter_status` diciendo por qué.

## Herramientas MCP para agentes

Los agentes leen y gestionan medidores por las mismas rutas:

| Herramienta | Hace |
|---|---|
| `list_energy_meters`, `get_energy_meter` | los medidores, cómo se lee cada uno, y el consumo y el coste de hoy |
| `get_energy_summary` | lo que consumió y costó cada medidor en un periodo con nombre, el coste en cada moneda y el coste de una unidad fabricada |
| `get_energy_series` | el consumo de un medidor en un periodo con nombre, por pasos |
| `create_energy_meter`, `update_energy_meter`, `delete_energy_meter` | crear, cambiar y quitar un medidor. Cada uno necesita un motivo y se audita |

Los filtros `meters` y `per` del coste por unidad son parámetros de consulta REST.

## La copia de seguridad y las actualizaciones conservan cada cubo

Lo guardan tres tablas (migración 0029): `energy_meters`, `energy_meter_state` y `energy_buckets`, todas en la copia de seguridad. La migración 0030 añade el precio de demanda a los medidores y a cada tramo. Las migraciones solo añaden. Un tramo ocupa unos 100 bytes, así que un medidor son unos 3,5 MB al año.

## Lo que usted configura

* **Nombre un turno en la petición.** Un turno se nombra como `shift:06:00-14:00`, en un cuarto de hora, porque los intervalos son cuartos de hora.
* **La demanda es el cuarto de hora más alto.** El cargo es el cuarto de hora más alto de la ventana multiplicado por el precio. Los ratchets, las demandas mínimas y los cargos por factor de potencia de la compañía eléctrica son de ella para aplicarlos a esas cifras.
* **Primero llega el tag.** Añada el dispositivo (Modbus, MQTT, OPC UA, o Emberburn para uno simulado) y luego cree el contador.
