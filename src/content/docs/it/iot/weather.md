---
title: "Meteo"
description: "Una stazione meteo sul tetto come un'unica entità, con punto di rugiada, indice di calore e temperatura percepita calcolati in locale, senza cloud."
---

Una stazione meteo sul tetto dello stabilimento compare come un'unica cosa sullo schermo. HotLoop non telefona a nessuno per sapere che piove: lo dice la stazione. Una Ecowitt o una Tempest riporta via MQTT, una Davis o una Vaisala via Modbus, e qualsiasi altra via OPC UA. Una lettura da una qualsiasi di queste è già un tag. Un'entità meteo sono i tag di una stazione, ciascuno nel suo ruolo: temperatura, umidità, pressione, vento, pioggia e luce solare.

Nessun servizio meteo, nessuna chiave API, nessun internet. Un sito il cui collegamento è caduto tre settimane fa mostra comunque la temperatura del proprio tetto. Per sapere dov'è il sole, vedi [il sole](/it/iot/sun/): HotLoop lo calcola dalla latitudine e dalla longitudine del sito, senza bisogno di alcuna stazione.

## Costruisci una stazione nominando i suoi tag

Un admin costruisce un'entità meteo come si costruisce un motore (vedi [Entità](/it/iot/entities/#apparecchiature-composite)): nominando i tag. Nella schermata Entità scegli Nuova apparecchiatura, poi Meteo. Oppure usa l'API:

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

Solo `temperature` è obbligatorio. Una stazione senza pluviometro non ha `rain_rate` e non mostra alcuna riga di pioggia. Ogni ruolo accetta un tag numerico, e nessuno viene scritto. Una stazione viene letta e mai comandata: nessun tag deve quindi essere armato e l'entità non accetta servizi.

| Ruolo | <span class="sr-only">Dettagli</span> | Attributo che genera |
|---|---|---|
| `temperature` | obbligatorio, lo stato | `unit_of_measurement` |
| `humidity` | umidità relativa, in percentuale | `humidity` |
| `pressure` | pressione dell'aria, nell'unità del tag | `pressure` |
| `wind_speed` | vento medio | `wind_speed` |
| `wind_gust` | la raffica recente più forte | `wind_gust` |
| `wind_bearing` | da dove viene il vento, da 0 a 360 gradi | `wind_bearing` |
| `rain_rate` | quanto piove adesso | `rain_rate` |
| `rain_today` | pioggia da mezzanotte | `rain_today` |
| `solar_radiation` | luce solare sul sensore, di solito in W/m² | `solar_radiation` |
| `uv_index` | l'indice UV | `uv_index` |

Ogni attributo porta anche `<name>_unit` con l'unità del suo tag. Una schermata non deve mai indovinare se la pressione è in hPa o in inHg.

## Punto di rugiada, indice di calore e raffreddamento da vento sono calcolati sul box

Una stazione raramente invia questi tre valori: HotLoop li calcola quindi dalle proprie letture:

| Attributo | Da | Come |
|---|---|---|
| `dew_point` | temperatura, umidità | La formula di Magnus (Sonntag 1990), verificata sulle tabelle psicrometriche da 0 a 30 °C |
| `heat_index` | temperatura, umidità | La regressione di Rothfusz del National Weather Service con i suoi due aggiustamenti pubblicati. Esiste solo da 80 °F (26,7 °C) in su, perché è lì che l'NWS smette di usarlo |
| `wind_chill` | temperatura, velocità del vento | L'indice NWS del 2001. Esiste solo a 50 °F (10 °C) o meno con vento oltre 3 mph, l'intervallo su cui è stato tarato |

Tornano nell'unità propria della temperatura: una stazione in gradi Fahrenheit ottiene un punto di rugiada in gradi Fahrenheit. HotLoop converte queste unità e le legge dall'unità del tag:

* Temperatura: °C, °F e K.
* Vento: m/s, km/h, mph, nodi e ft/s.

Un tag di temperatura senza unità non viene convertito a intuito. Il `unit_of_measurement` proprio dell'entità può dire cos'è, e senza nessuno dei due, nulla viene calcolato da esso.

Un indice di calore o un raffreddamento da vento mancante non è un guasto:

* Sotto 80 °F non c'è indice di calore.
* In aria calma o calda non c'è raffreddamento da vento.

La scheda non ha alcuna riga per l'uno né per l'altro.

## Una lettura mancante non viene mai mostrata come zero

Un'entità meteo non è mai ottimista, e non riempie mai un vuoto con un numero:

* Un sensore non associato non è una riga.
* Un sensore collegato che non si può leggere adesso viene nominato in `unavailable` e lasciato fuori dagli attributi. Il suo tag può essere non valido, il suo dispositivo giù, o non è ancora arrivato nulla. La scheda dice **Non disponibile** dove ci sarebbe il suo numero.
* Una lettura che non può essere una misura viene trattata allo stesso modo: un'umidità sopra il 105 per cento, una direzione fuori da 0-360 gradi, una pioggia o una velocità del vento negative.
* Un'umidità di 101 o 102, che un sensore nella nebbia legge, viene mostrata come 100. La piccola lettura negativa di un piranometro di notte viene mostrata come 0.
* Un valore calcolato da una lettura non disponibile è anch'esso non disponibile, e viene nominato: senza umidità non ci sono né `dew_point` né `heat_index`.
* Se la temperatura non si può leggere, lo stato è `unknown`. È `unavailable` quando il dispositivo è giù. Il resto della scheda mostra comunque ciò che dicono gli altri sensori.

## Una sola tessera mostra ogni lettura che dà la stazione

Una stazione meteo è una tessera nella schermata Entità. Mostra la temperatura a caratteri grandi, poi una riga per ogni lettura in un ordine fisso:

* Umidità.
* Pressione.
* Vento e direzione del vento.
* Raffiche.
* Intensità della pioggia e pioggia di oggi.
* Luce solare e indice UV.
* Punto di rugiada, indice di calore e raffreddamento da vento.

La temperatura ha la consueta linea di trend. La scheda si legge in ogni lingua dell'interfaccia e si dispone da destra a sinistra in arabo.

## Gli agenti leggono e costruiscono una stazione con cinque strumenti MCP

Gli agenti usano gli strumenti che ha ogni entità, più uno che elenca ciò che accetta una stazione:

| Strumento | Cosa fa |
|---|---|
| `list_composite_entities` | Legge ciò che `create_entity` può creare, ogni dominio con i suoi ruoli, quali sono obbligatori e quali scrive un servizio. Meteo ha dieci ruoli, uno obbligatorio, e nessun servizio |
| `create_entity` | Crea una stazione dai tag, come `POST /api/entities`. Servono un motivo e l'interruttore di scrittura MCP come per ogni modifica |
| `get_states` | Ne legge una: lo stato è la temperatura, e il testo che legge un modello elenca accanto tutti gli attributi, `unavailable` compreso |
| `list_entities` | Trova le stazioni con `domain: weather` |
| `delete_entity` | Ne rimuove una |

`call_service` su un'entità meteo viene rifiutato, perché non accetta alcun servizio.

## Cosa ti dà una stazione meteo

* **Le letture della vostra stazione.** Il meteo è ciò che misura la vostra stazione, senza un servizio di previsioni di mezzo.
* **Lo storico è quello del tag.** La linea di trend sulla tessera è quella del tag di temperatura. Ogni altro tag è nello storico come qualsiasi altro.
* **La stazione arriva prima come tag.** Aggiungete il suo dispositivo (MQTT, Modbus o OPC UA), poi collegate i tag.
