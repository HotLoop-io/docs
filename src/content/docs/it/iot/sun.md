---
title: "Il sole"
description: "Alba, tramonto, crepuscolo e posizione del sole calcolati sulla scatola da latitudine e longitudine, senza servizio meteo e senza internet."
---

Di' a HotLoop dov'è lo stabilimento e sa dov'è il sole. Calcola sul box alba, tramonto, aurora, crepuscolo e mezzogiorno solare, oltre all'altezza e all'azimut del sole. Tutto viene da una latitudine e una longitudine: non c'è un servizio meteo, né una chiave API, né internet. Un sito il cui collegamento è caduto tre settimane fa accende comunque le luci del piazzale al crepuscolo. È l'intero motivo per cui non è una chiamata al cloud di qualcuno.

## Imposta due variabili e compaiono le entità sole

Due variabili, in gradi decimali, con nord ed est positivi:

| Variabile | Esempio | <span class="sr-only">Dettagli</span> |
|---|---|---|
| `HOTLOOP_SITE_LATITUDE` | `41.4993` | nord positivo |
| `HOTLOOP_SITE_LONGITUDE` | `-81.6944` | est positivo, quindi tutte le Americhe sono negative |

Nel chart sono `plant.latitude` e `plant.longitude`. Imposta entrambe o nessuna. Mezza posizione, un numero fuori dal pianeta o `41°29'58"N` ferma HotLoop all'avvio con la variabile nominata. Un'alba calcolata da un errore di battitura è sbagliata di ore e su uno schermo sembra perfettamente ragionevole. Prendi i numeri da una qualsiasi mappa: clic destro, copia le coordinate.

Se le ometti non ci sono entità sole. Una regola con un trigger solare non è armata, e il registro di sistema dice quali due variabili impostare. La schermata Impostazioni mostra entrambe, in sola lettura. Un'alba è ciò su cui le regole scattano, quindi si muove con un deploy rivisto.

## Tre entità danno alle regole lo stato del sole

| Entità | Stato | <span class="sr-only">Dettagli</span> |
|---|---|---|
| `binary_sensor.sun_up` | `on` dall'alba al tramonto | attributi `next_dawn`, `next_sunrise`, `next_noon`, `next_sunset`, `next_dusk`, nel fuso orario del sito |
| `sensor.sun_elevation` | gradi sopra l'orizzonte, negativo sotto | gradi interi |
| `sensor.sun_azimuth` | gradi in senso orario dal nord vero, 90 è l'est | gradi interi |

Sono di piattaforma `sun`, leggono e non accettano servizi. `sun_up` è calcolato esattamente: commuta nello stesso secondo in cui scattano i trigger di alba e tramonto, non dall'altezza arrotondata.

Altezza e azimut sono in gradi interi. Il sole si muove di circa un quarto di grado al minuto: un decimo di grado significherebbe un nuovo stato, una riga di registro e un punto di storico ogni 24 secondi. Nessuno automatizza su quella precisione. Una regola che vuole «il sole è a più di 10 gradi» la ottiene al grado.

Sotto il sole di mezzanotte o nella notte polare, il prossimo tramonto o alba può essere a settimane di distanza. L'attributo dice quando. Se non ce n'è nessuno entro un anno, dice `none within a year` e non viene mai omesso in silenzio.

## Fai scattare una regola al tramonto, meno mezz'ora

```json
{"type": "sun", "event": "sunset", "offsetSec": -1800}
```

L'evento è `dawn`, `sunrise`, `noon`, `sunset` o `dusk`. `offsetSec` lo sposta, negativo per prima e al massimo sei ore in entrambe le direzioni (vedi [Automazioni](/it/iot/automations/#trigger-solari)). `binary_sensor.sun_up` funziona anche con un normale trigger `state`. In una condizione, `states['binary_sensor.sun_up'] == 'off'` significa «solo dopo il buio».

## Cosa significa ogni ora solare

* **Alba e tramonto** sono quando il bordo superiore del sole è sull'orizzonte. La tolleranza standard per la luce piegata dall'aria pone il centro 0,833 gradi sotto l'orizzonte. È ciò che intende ogni almanacco e ogni telefono per alba.
* **Aurora e crepuscolo** sono il crepuscolo civile, con il centro 6 gradi sotto. L'illuminazione esterna si scrive attorno a quella linea, perché dopo il crepuscolo civile servono luci per lavorare all'aperto.
* **Il mezzogiorno solare** è quando il sole è esattamente a sud (a nord a sud dell'equatore) ed è più alto. Raramente è le 12:00 sull'orologio. Al margine occidentale di un fuso orario, d'estate, è ben oltre le tredici.
* **L'altezza** è dove il sole appare, corretta per la rifrazione. L'azimut si misura dal nord vero, non magnetico.

Le ore solari sono calcolate per un orizzonte a livello del mare. Uno stabilimento in una valle perde il sole dietro il crinale prima del tramonto. HotLoop non conosce il crinale, quindi metti uno scostamento sul trigger.

## I calcoli sono della NOAA, e corrispondono alle tabelle pubblicate dalla NOAA

I calcoli sono della NOAA, dalle equazioni dietro il suo [calcolatore solare](https://gml.noaa.gov/grad/solcalc/) del Global Monitoring Laboratory. Quelle equazioni sono gli *Astronomical Algorithms* di Jean Meeus. HotLoop le porta così come sono, stranezza compresa: il mezzogiorno solare della NOAA legge l'equazione del tempo intorno a mezzanotte UT e non a mezzogiorno. Vale qualche secondo, ed è mantenuto perché HotLoop coincida con la NOAA al secondo.

I dati di test contengono le tabelle che il calcolatore della NOAA ha pubblicato per il 2026 in sei luoghi, con ogni cella copiata come stampata. Le tabelle coprono alba, tramonto e mezzogiorno solare. I sei luoghi sono:

* Cleveland e Austin, su entrambi i lati di un cambio d'ora legale.
* Londra, sul meridiano.
* Sydney, nell'emisfero sud.
* Quito, sull'equatore.
* Utqiagvik, a nord del Circolo Polare Artico, con due mesi di notte polare e quasi tre di sole di mezzanotte.

Il test legge tutte le 4.380 celle di alba e tramonto. Ogni passaggio deve cadere entro due secondi dal minuto stampato dalla NOAA. Ognuno dei 2.190 mezzogiorni deve cadere entro un secondo, e circa il 97 per cento arrotonda allo stesso minuto. Gli altri sono a circa un secondo da mezzo minuto: sono due calcolatori in disaccordo sull'ultima cifra, non sul sole. Ogni giorno in cui la NOAA dice che non c'è alba o tramonto, HotLoop dice lo stesso.

La NOAA non pubblica alcuna tabella del crepuscolo, quindi aurora e crepuscolo sono tenuti alla loro definizione. Al crepuscolo di HotLoop, gli stessi calcoli pongono il centro del sole 6 gradi sotto, entro un cinquantesimo di grado.

La NOAA dice che il suo metodo è buono a circa un minuto tra i circoli polari. Peggiora verso i poli: il sole lì sfiora l'orizzonte, e un minuscolo errore sulla sua altezza vale minuti sull'orologio. Utqiagvik supera la stessa soglia di ogni altro luogo. Ai poli stessi, il metodo giorno per giorno può perdere l'unica alba dell'anno. Se gestisci uno stabilimento al Polo Sud, metti un orario.
