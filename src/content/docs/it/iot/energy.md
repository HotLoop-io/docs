---
title: "Energia"
description: "Contatori a intervalli di 15 minuti, una tariffa che prezza ogni intervallo alla creazione, una quota di potenza, i turni e il costo di un'unità prodotta."
---

Una bolletta energetica che arriva con un mese di ritardo non ti dice nulla sul turno che l'ha causata. HotLoop conta i chilowattora, il gas, l'acqua e l'aria compressa mentre vengono usati, li prezza, e divide per ciò che la linea ha prodotto: vedi il costo di un'unità su una sola schermata. Non servono né nuovo hardware né un nuovo protocollo. Un contatore è un tag che HotLoop già legge, e questa è la contabilità sopra di esso: ciò che il tag ha contato, conservato nel database e prezzato.

## Un contatore trasforma un tag in una quantità usata

Un contatore legge un tag come quantità usata, in una di due modalità.

| Modalità | Il tag è | Ciò che è stato consumato è |
|---|---|---|
| `counter` | un conteggio cumulativo: un registro di kWh, un totalizzatore di gas, gli impulsi di un contatore d'acqua | di quanto si è mosso, moltiplicato per il `factor` del contatore |
| `power` | una portata: i kW assorbiti adesso, in `W`, `kW` o `MW` | la media di due letture sul tempo che le separa |

`factor` è quanto vale un passo di un contatore nell'unità del contatore. `0.001` trasforma un registro in Wh in kWh, e `0.01` significa che un impulso vale un centesimo di metro cubo. Se omesso, vale 1. Un contatore di potenza non accetta un fattore, perché il suo `power_unit` e il suo `unit` (`Wh`, `kWh` o `MWh`) dicono come convertire.

| Tipo | Per | Unità abituale |
|---|---|---|
| `electricity` | kWh | kWh |
| `gas` | gas | m³ |
| `water` | acqua | m³ |
| `air` | aria compressa | m³ |
| `heat` | vapore, acqua calda, calore | kWh |
| `production` | unità prodotte | unità |

Un contatore `production` conta ciò che la linea ha prodotto. Non ha tariffa, e il costo di un'unità viene diviso per esso.

Creane uno nella schermata Energia (Nuovo contatore) o con `POST /api/energy/meters` (vedi [L'API HTTP](/it/iot/api/#energia)). Solo un admin crea, modifica o rimuove un contatore (`energy.write`), e tutti leggono (`energy.read`). Il tag deve esistere ed essere un numero. Se il tag viene cancellato dopo, il contatore dice che è in attesa, e riprende il tag quando viene ricreato.

## Una casa: fotovoltaico, una batteria e ogni dispositivo

Un contatore di elettricità ha un `role`. Se omesso, è la rete: ciò che la casa assorbe e paga, con una tariffa. Gli altri quattro si leggono accanto e contano allo stesso modo, senza tariffa, così nulla viene contato due volte.

| `role` | Il contatore legge | Dicitura in Home |
|---|---|---|
| `grid` (il predefinito) | ciò che la casa preleva dalla rete | Dalla rete |
| `solar` | ciò che hanno prodotto i pannelli | Prodotto dal solare |
| `battery_charge` | ciò che è entrato nella batteria | Nella batteria |
| `battery_discharge` | ciò che è uscito dalla batteria | Dalla batteria |
| `device` | ciò che ha usato un elettrodomestico (dai al contatore il suo nome) | Quanto ha usato ogni dispositivo |

Un ruolo diverso da `grid` è solo per `electricity` e non ha tariffa. Quindi la bolletta, il costo per unità prodotta e la tariffa di potenza restano quelli della rete. I sensori dei contatori portano l'icona del ruolo. `sensor.<meter>_today` è ciò che mostrano le schermate Home.

`GET /api/energy/home/{period}` (oppure `?period=`, o `?from=&to=`) risponde con le parole di una casa. È tutto in chilowattora qualunque sia l'unità che ogni contatore tiene, con `grid_kwh` e `grid_costs`, e `solar_kwh` e `battery` solo quando la casa ha un contatore per essi. La batteria ha `charged_kwh`, `discharged_kwh` e `net_kwh`. Ha anche `devices`, con quello che ha usato di più per primo. Lo strumento MCP è `get_home_energy`. La schermata Energia mostra le stesse tessere. La scheda di un contatore solare, di batteria o di dispositivo dice cos'è. Il [pacchetto casa](/it/iot/home-pack/) costruisce una schermata Energia della casa dai contatori.

## Come conta: un riavvio non perde nulla e nulla viene contato due volte

Ogni dieci secondi il motore legge il tag di ogni contatore dalla stessa cache che legge ogni schermata, e calcola ciò che ogni nuova lettura aggiunge. Ciò che aggiunge va in intervalli da 15 minuti nel database, nella stessa transazione dell'ultima lettura del contatore: un riavvio non perde quindi nulla e non conta nulla due volte.

* **Un contatore** aggiunge di quanto si è mosso dall'ultima lettura. Il movimento viene distribuito sul tempo tra le due letture, in proporzione al tempo in ciascun intervallo. * **Un contatore che va all'indietro** è stato azzerato o sostituito. Nulla dice quanto sia stato usato: nulla viene quindi aggiunto. Il nuovo valore è il nuovo punto di partenza, e il contatore conta l'azzeramento (`status.resets`). * **Un contatore che ha continuato a contare mentre HotLoop era spento.** Il movimento è reale: tutto viene quindi conservato e distribuito uniformemente sull'intervallo. Ogni intervallo toccato viene marcato **stimato**. Un intervallo è più di dieci minuti tra due letture. * **Una potenza** è la media di due letture sul tempo tra di esse. Per un intervallo di più di dieci minuti non c'è nulla, perché il contatore non inventa una potenza per un tempo che nessuno ha letto. L'intervallo viene contato (`status.gap_seconds`). Ogni intervallo dice quanti dei suoi 900 secondi sono stati riletti (`covered_seconds`), e la schermata dice «Letto per il 63% del periodo» quando un contatore di potenza non è stato letto per una parte di esso. Una lettura di potenza che non ha usato nulla copre comunque il suo tempo. * **Una lettura non valida** (la qualità del tag non è buona) non aggiunge nulla, e il contatore lo dice sulla sua scheda con il motivo. Un contatore che non è stato letto e torna conta ciò che si è mosso nel frattempo, come un intervallo. * **Una lettura che non è riuscita a essere memorizzata** viene ricalcolata al tick successivo dallo stesso punto di partenza.

## Quanto costa: una tariffa prezza ogni intervallo quando viene creato

Una tariffa prezza ogni intervallo quando viene creato. Ha un `price` fisso per unità e, facoltativamente, `bands` per una tariffa a fasce orarie. Una fascia è un `from` e un `to` su un quarto d'ora nell'orologio proprio del sito, dove un `to` precedente al `from` passa la mezzanotte. Ha anche i `days` in cui vale (da `mon` a `sun`, ogni giorno se omesso) e un `price`. Vince la prima fascia che vale in quel momento, e fuori da ogni fascia vale il prezzo fisso. Un intervallo è prezzato a metà del tempo che ogni lettura copre.

Poiché il costo è memorizzato con l'intervallo, **un prezzo cambiato dopo non cambia quanto è costato il mese scorso.** Cambiare la tariffa di un contatore cambia ciò che conta da quel momento in poi.

`currency` è un codice o un simbolo. I costi in due valute non vengono mai sommati: il riepilogo ha quindi un costo per ciascuna.

### Una quota di potenza per il quarto d'ora di picco

Un contatore di elettricità in `Wh`, `kWh` o `MWh` può avere un `demand_price` nella sua tariffa: quanto costa un chilowatt del quarto d'ora più carico dell'impianto. Su una finestra, la potenza impegnata di un intervallo è i chilowatt che ha avuto in media: un quarto d'ora che ha usato 25 kWh ha avuto in media 100 kW. La sua quota è questo per il prezzo di potenza che il contatore aveva quando l'intervallo è stato creato. La quota della finestra è la più alta di esse, che per un solo prezzo è il picco per il prezzo. Il riepilogo dà a ognuno di questi contatori una `demand` con il picco in kW, quando è iniziato e la quota. Mette la quota nel costo della finestra e nel costo di un'unità prodotta, e il `cost` proprio del contatore resta ciò che l'energia è costata.

Come il prezzo dell'energia, il prezzo di potenza viene conservato con ogni intervallo quando viene creato (migrazione 0030). **Cambiare un prezzo di potenza cambia quindi ciò che viene contato da quel momento e mai il mese trascorso.** Gli intervalli creati prima che il contatore avesse un prezzo di potenza non ne portano alcuno: mostrano un picco e nessuna quota.

Un fornitore fattura la potenza sul suo mese di fatturazione: chiedi quindi `this_month` o `last_month` per vedere la riga della bolletta. Una finestra più breve dà la quota del quarto d'ora più alto al suo interno. Se il quarto d'ora di picco non è stato letto per tutto il tempo (`peak_covered_seconds` sotto 900), il picco è sottostimato, e la schermata lo dice. I sensori `Today` qui sotto contano solo l'energia, perché una quota di potenza è una riga della bolletta del mese e non matura per tutto il giorno.

## Il costo di un'unità prodotta

Il costo di un'unità è il costo, su una finestra, dei contatori prezzati che scegli, diviso per ciò che un contatore di produzione ha contato nella stessa finestra. Il riepilogo ne dà uno per ogni contatore di produzione e valuta. Quando non è stato prodotto nulla, il costo per unità è `null` con la `reason` `nothing_made`, e la schermata dice «Nulla prodotto». Non è una risposta: non è zero e non è una divisione per zero. Lo stesso vale quando è stato prodotto qualcosa e nessun contatore prezzato ha ancora contato alcun consumo (`nothing_counted`, «Nessuna energia ancora contata»). I contatori vengono letti uno dopo l'altro: un registro che non si è ancora mosso non è quindi un prodotto gratuito. Un contatore che ha contato qualcosa a prezzo zero conta comunque, e dà un costo zero.

`GET /api/energy/summary?period=today&meters=line2-electricity,line2-air&per=line2-parts` lo calcola per una linea. `meters` nomina i contatori il cui costo entra, e `per` nomina il contatore di produzione. Senza di essi, il riepilogo copre ogni contatore prezzato su ogni contatore di produzione.

## Finestre: il giorno, la settimana, il mese e il turno propri dell'impianto

`period` è `today`, `yesterday`, `this_week` (le settimane iniziano il lunedì), `last_week`, `this_month`, `last_month`, `last_7_days` o `last_30_days`, un turno, oppure `from` e `to` in RFC 3339 (al massimo 400 giorni). Giorni, settimane e mesi sono quelli del **sito**, nel suo fuso orario (`HOTLOOP_TIMEZONE`). La mezzanotte è la mezzanotte dell'impianto, e il giorno di 23 o 25 ore è il giorno reale. Un turno si scrive `shift:06:00-14:00`, con inizio e fine su un quarto d'ora nell'orologio del sito, e un `to` che non è dopo il `from` passa la mezzanotte (`shift:22:00-06:00`). `shift:` è l'ultimo a essere iniziato, che è quello in corso quando ce n'è uno. `last_shift:` è quello prima. Un turno è costruito dal giorno di calendario: la notte del cambio d'ora è lunga quanto è stata davvero. La schermata ha una casella Turno accanto ai periodi, e gli stessi nomi vanno nel periodo degli strumenti MCP. Le serie si tagliano a passi di `quarter` (al massimo 8 giorni), `hour`, `day` o `month`.

## La schermata Energia mostra ogni contatore e il costo del periodo

La schermata Energia (gruppo Impianto) ha un selettore di periodo, il costo del periodo, il costo per unità prodotta per ogni contatore di produzione, e una scheda per ogni contatore. Una scheda mostra cosa ha usato, quanto è costato e una barra per ogni ora (o giorno). Quando si applica, la scheda mostra anche se il contatore viene letto, se una parte è stimata e per quanta parte del periodo un contatore di potenza è stato letto. Una barra con contorno tratteggiato è stimata, e un contatore che non si può leggere dice perché. Ogni parola è in tutte le 14 lingue.

## Entità che ogni schermata e ogni regola possono usare

Ogni contatore fornisce sensori che ogni schermata e ogni regola possono usare:

| Entità | Stato |
|---|---|
| `sensor.<meter>_today` | ciò che il contatore ha consumato dalla mezzanotte del sito, nella sua unità |
| `sensor.<meter>_cost_today` | ciò che è costato (un contatore prezzato) |
| `sensor.<production meter>_cost_per_unit_today` | il costo di oggi diviso per le unità prodotte oggi. `unknown` finché non viene prodotto qualcosa, e quando i contatori sono prezzati in due valute |

Sono della piattaforma `energy`, leggono e non accettano alcun servizio. Un contatore che ha smesso di rispondere resta ciò che ha consumato finora, con qualità `uncertain` e `meter_status` che dice perché.

## Strumenti MCP per gli agenti

Gli agenti leggono e gestiscono i contatori tramite le stesse rotte:

| Strumento | Fa |
|---|---|
| `list_energy_meters`, `get_energy_meter` | i contatori, come viene letto ciascuno, e il consumo e il costo di oggi |
| `get_energy_summary` | ciò che ogni contatore ha consumato e costato in un periodo con nome, il costo in ogni valuta e il costo di un'unità prodotta |
| `get_energy_series` | il consumo di un contatore in un periodo con nome, a passi |
| `create_energy_meter`, `update_energy_meter`, `delete_energy_meter` | creare, modificare e rimuovere un contatore. Ognuno richiede un motivo ed è sottoposto ad audit |

I filtri `meters` e `per` del costo per unità sono parametri di query REST.

## I backup e gli aggiornamenti conservano ogni intervallo

Lo conservano tre tabelle (migrazione 0029): `energy_meters`, `energy_meter_state` e `energy_buckets`, tutte nel backup. La migrazione 0030 aggiunge il prezzo di potenza ai contatori e a ogni intervallo. Le migrazioni si limitano ad aggiungere. Un intervallo pesa circa 100 byte, quindi un contatore pesa circa 3,5 MB all'anno.

## Che cosa configurate

* **Indicate un turno nella richiesta.** Un turno si indica come `shift:06:00-14:00`, su un quarto d'ora, perché gli intervalli sono quarti d'ora.
* **La potenza impegnata è il quarto d'ora più alto.** L'addebito è il quarto d'ora più alto della finestra moltiplicato per il prezzo. Ratchet, potenze minime e addebiti del fattore di potenza dell'azienda elettrica spettano a lei da applicare a quelle cifre.
* **Prima arriva il tag.** Aggiungete il dispositivo (Modbus, MQTT, OPC UA, o Emberburn per uno simulato), poi create il contatore.
