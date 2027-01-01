---
title: "Importare un backup di Home Assistant"
description: "Carica il backup, leggi il piano, conferma. Automazioni, script e scene arrivano come regole e script di HotLoop e ogni dispositivo trova la sua entità."
---

Hai costruito un'intera casa di automazioni, script e scene, e passano senza ricostruzione. Carica il backup che Home Assistant ha fatto, leggi cosa ne farà HotLoop e conferma. Le tue automazioni, script e scene arrivano come regole e script HotLoop. Ogni dispositivo che Home Assistant conosceva viene abbinato all'entità che HotLoop ha già per esso.

L'importazione è la lettura di un file, quindi nulla di ciò che c'è nel backup viene eseguito. HotLoop conserva solo i pochi file di configurazione che gli servono. Salta il database del registratore e i media mentre il file scorre.

## Importa un backup e conferma il piano in cinque passi

1. In Home Assistant, fai un backup (Impostazioni, Sistema, Backup) e scarica il `.tar`. Va bene un backup con password: tieni la password a portata di mano.
2. Niente da fare prima. Il backup dice come Home Assistant raggiungeva i suoi dispositivi, e l'importazione stabilisce le stesse connessioni (vedi "I dispositivi a cui era connesso Home Assistant" più avanti). I dispositivi che entrano tramite un bridge, o che nessun driver di HotLoop parla, sono elencati con il modo per portarli dentro ([Scoperta MQTT](/it/iot/mqtt-discovery/), [Dispositivi Shelly](/it/iot/shelly/), [Telecamere ONVIF](/it/iot/onvif/)).
3. In HotLoop, apri Regole di automazione o Procedure e scegli Importa da Home Assistant. Scegli il `.tar` e inserisci la sua password se ne ha una. Via API è `POST /api/import/home-assistant` con il `.tar` come corpo della richiesta ([L'API HTTP](/it/iot/api/)). Non viene ancora creato nulla: ottieni un piano e un token.
4. Leggi il piano. Ogni regola, script e scena dice che cosa le succederà. Ognuna di quelle che si possono creare ha una casella, spuntata.
5. Togli la spunta a tutto ciò che preferisci lasciare fuori e conferma. Via API è `POST /api/import/home-assistant/{token}`, con `skip` per lo stesso scopo.

Dopo la prima importazione, i dispositivi dietro il broker MQTT si annunciano. Importa lo stesso backup una seconda volta, e ogni regola che li aspettava esce pronta. Puoi importare di nuovo ogni volta che aggiungi un dispositivo. Una seconda importazione sostituisce ciò che ha creato la prima e lascia stare tutto ciò che qualcuno ha scritto a mano.

## Passano anche i dispositivi a cui Home Assistant era collegato

Home Assistant conserva nel backup ogni integrazione che aveva configurato (`.storage/core.config_entries`), con l'indirizzo e il login che usava. Per quelle per cui HotLoop ha un driver, il piano elenca una connessione da creare, e la conferma la crea:

| Integrazione di Home Assistant | In HotLoop |
|---|---|
| MQTT | Il broker, come lo ascolta HotLoop per la scoperta ([Scoperta MQTT](/it/iot/mqtt-discovery/)), con l'id `ha-<host>` (punti come trattini), con le stesse credenziali e lo stesso prefisso di scoperta, TLS quando Home Assistant lo usava, e ogni dispositivo che annuncia viene creato da sé |
| Shelly | Un dispositivo `shelly` allo stesso indirizzo, con la sua password se ne aveva una ([Dispositivi Shelly](/it/iot/shelly/)) |
| ONVIF | Un dispositivo `onvif` allo stesso indirizzo, con il suo nome utente e la sua password ([Telecamere ONVIF](/it/iot/onvif/)) |

Ogni login viene sigillato con la chiave segreta di HotLoop prima di essere memorizzato. Non compare in nessun piano né in nessuna risposta API, e non viene mai scritto in un log. Un HotLoop senza chiave segreta non crea una connessione che porti un login: il piano lo dice, e dice cosa impostare (`HOTLOOP_SECRET_KEY_FILE`). Una connessione che HotLoop ha già, verso lo stesso broker o allo stesso indirizzo, viene lasciata com'è. Le connessioni vengono create per prime, prima delle regole.

I dispositivi dietro un broker sono noti a HotLoop solo dopo che si annunciano. Succede dopo la creazione della connessione, ed è per questo che una seconda importazione rende pronte le regole in attesa. Abbina ogni entità tramite il `unique_id` che Home Assistant le ha dato, che il dispositivo annuncia di nuovo. Uno Shelly o una telecamera diventa un dispositivo, e i suoi tag compaiono alla prima lettura. Una regola che osserva una loro entità viene abbinata all'entità HotLoop con lo stesso id di entità. Il piano elenca ogni entità che non ha abbinato, con cosa fare.

Le integrazioni per cui HotLoop non ha un driver (il protocollo proprio di ESPHome, Hue, Zigbee, Z-Wave e Matter senza bridge) sono elencate come prima, con il modo per portarle dentro.

## Ogni dispositivo viene abbinato prima per il suo unique_id

Il registro di Home Assistant dà un `unique_id` a ogni entità. Un dispositivo che si annuncia al broker di HotLoop ne porta lo stesso. HotLoop abbina prima su quello, poi sullo stesso `entity_id`. Una regola che osservava `light.kitchen` in Home Assistant osserva ciò che HotLoop ora chiama quella luce.

Un'entità senza corrispondenza viene elencata con cosa farne. Puoi:

* Portare il dispositivo dentro via MQTT.
* Aggiungere lo Shelly o la telecamera per indirizzo.
* Per un dispositivo Zigbee, Z-Wave, Matter o Thread, unirlo tramite il suo bridge MQTT. I bridge sono Zigbee2MQTT, Z-Wave JS UI e un bridge Matter.

## Regole, script, scene e aree passano, con i loro trigger e le loro azioni

| Nel backup | In HotLoop |
|---|---|
| `automations.yaml` | Una regola, id `ha_<id>`, con descrizione che inizia con "Imported from Home Assistant" |
| `scripts.yaml` | Uno script con lo stesso id |
| `scenes.yaml` | Uno script, `scene_<name>`, che porta ogni entità a ciò che la scena aveva registrato. Una regola che attiva la scena lo richiama |
| Registro delle aree | Un'area nell'albero delle apparecchiature, e i dispositivi che Home Assistant vi aveva, collocati lì |
| Registri di entità e dispositivi | L'abbinamento, e l'area in cui si espande un'azione "spegni le luci della cucina" |

Trigger che passano:

* Lo stato, con `from`, `to` e `for`.
* Un trigger di stato su un attributo (`attribute`, con `from` e `to`).
* Lo stato numerico, con un solo limite, come superamento.
* L'ora dell'orologio, e il modello orario (ore e minuti).
* Il sole, con uno scostamento.
* Una persona che arriva in una zona o la lascia.
* L'avvio di Home Assistant, un topic MQTT e un webhook.

Le condizioni che passano sono stato, stato numerico, ora del giorno e giorno della settimana, e template. Passano anche gli `and`, `or` e `not` di queste.

Azioni che passano:

* Una chiamata di servizio su entità, o sulle entità di un'area per quel dominio.
* Una chiamata tramite `homeassistant.turn_on`, `turn_off` e `toggle`.
* `script.turn_on`, e la chiamata di uno script per nome.
* `scene.turn_on`.
* Un ritardo.
* Una condizione in mezzo a una sequenza.
* `choose`, e `if`.
* `repeat` con un conteggio.
* `wait_template` con il suo timeout.
* `stop`.

La chiamata richiede un servizio che l'entità HotLoop di quel dominio possiede.

## I nomi e i dati sono quelli di HotLoop, quindi ogni chiamata viene tradotta esattamente

Home Assistant e HotLoop scrivono in modo diverso alcuni servizi e i loro dati. Ogni chiamata viene tradotta prima di essere fatta, esattamente:

* `cover.open_cover` diventa `cover.open`.
* `cover.set_cover_position` diventa `cover.set_position`.
* I servizi delle valvole seguono lo stesso schema.
* La luminosità di una luce in HotLoop va da 0 a 100. Viene da `brightness_pct` così com'è, e da `brightness` (da 0 a 255) scalata e arrotondata.

Un dato per cui il servizio di HotLoop non ha un campo fa rifiutare la regola, perché cambia ciò che fa la luce: per esempio un colore, una temperatura di colore e una transizione. Una scena è l'unico posto in cui viene invece lasciato fuori: la scena imposta comunque la luminosità e l'acceso o spento. Le `notes` del piano dicono quali colori non imposta.

## Le aree finiscono nell'albero dell'impianto

Ogni area del backup diventa un'area nell'albero dell'impianto di HotLoop. I dispositivi che Home Assistant vi aveva vengono collocati lì non appena sono in HotLoop. Il pacchetto casa ([Il pacchetto casa](/it/iot/home-pack/)) costruisce una dashboard per ciascuna. Un'area che HotLoop ha già con quel nome viene unita, non duplicata. Un dispositivo che qualcuno ha già collocato, o che segue un dispositivo che qualcuno ha collocato, resta dov'è. Un'area ancora vuota viene comunque creata, e il piano lo dice. Importa di nuovo quando i dispositivi ci sono.

## I template passano come espressioni

HotLoop calcola una condizione o un valore scritto come un unico `{{ expression }}` quando la regola gira, con il proprio linguaggio di espressioni. L'importatore legge:

* `states('light.kitchen')` e `is_state('light.kitchen', 'on')`, con un elenco di stati.
* `has_value(...)`, `state_attr(...)`, `is_state_attr(...)` e `states.light.kitchen.state`.
* `now()` con `.hour`, `.minute`, `.day`, `.month`, `.year`, `.weekday()` e `.isoweekday()`.
* `trigger.entity_id`, `trigger.to_state.state` e `trigger.from_state.state`.
* `and`, `or`, `not`, i confronti, `in`, `not in`, `is none`, l'aritmetica, `~` e `x if y else z`.
* I filtri `float` (con un valore predefinito), `int`, `round`, `abs`, `lower`, `upper`, `string` e `length`.

Ogni entità in un template viene nominata in chiaro: il piano può così dire in quale entità HotLoop ciascuna è diventata. Un valore in una chiamata di servizio che è un intero template viene calcolato quando il passo gira, per esempio `brightness: "{{ states('sensor.lux') | int }}"`.

## Choose, if e repeat diventano piccoli script

La sequenza di HotLoop scorre dall'alto in basso, quindi un ramo viene costruito con ciò che ha. Le condizioni vengono calcolate una sola volta, al passo, nell'ordine in cui le calcola Home Assistant. Ogni ramo diventa un piccolo script a sé, `<rule>_b1`, `<rule>_b2`. Il passo chiama ciascuno e lo aspetta, dicendo di partire solo al ramo scelto. Un ramo che cambia ciò che legge una condizione successiva non può sceglierne un secondo. Gli script vengono creati con la regola e portano il marcatore dell'importazione: la prossima importazione li sostituisce con tutto il resto.

Un `repeat` con un conteggio viene scritto per quel numero di volte, fino a 20.

## Arrivare in una zona e lasciarla

Arrivare in una zona è lo stato della persona che diventa la zona, e lasciarla è il cambiamento da essa ([Presenza e la Casa](/it/iot/presence/)). La persona di HotLoop è nella zona più piccola che contiene il telefono: una persona che entra in una zona dentro un'altra ha quindi lasciato quella più grande secondo questa lettura, e il piano lo dice. Una zona che HotLoop non ha ancora fa attendere la regola.

## Ciò che non indovina

Una cosa che HotLoop non può dire esattamente fa rifiutare l'intero elemento, e il piano la nomina. Una regola che comanda un'apparecchiatura girerebbe e farebbe la cosa sbagliata se arrivasse con metà dei suoi passi, o con un trigger che scatta su qualcosa di diverso da ciò su cui scattava. È peggio che non arrivare.

Questi sono `unsupported`, con il motivo nel piano:

* Un template che non è una sola espressione.
* Un template che usa una funzione, un filtro o una variabile fuori dall'elenco sopra.
* Una `condition` o uno `stop` (diverso da quello che fa fallire l'esecuzione) dentro un `choose` o un `if`. Home Assistant vi termina l'intera esecuzione, mentre un ramo è uno script che terminerebbe solo sé stesso.
* `repeat` con `while`, `until` o `for_each`.
* `repeat` con un `count` da template, un conteggio fuori da 1-20, o `repeat.index`.
* `choose` o `if` annidati oltre il limite di profondità degli script.
* `parallel` e `wait_for_trigger`.
* Un `wait_template` senza timeout.
* Un trigger su attributo con un tempo di tenuta.
* I trigger di dispositivo, evento, calendario e template.
* Le destinazioni di dispositivo ed etichetta.
* Qualsiasi chiave di un trigger o di una condizione che l'importatore non legge. Una chiave come `weekday` cambia il significato di un trigger.

Altri tre stati:

* **waiting**: si converte, ma nomina un'entità che HotLoop non ha ancora. Aggiungi il dispositivo e importa di nuovo.
* **exists**: HotLoop ha una regola o uno script con quell'id che un'importazione non ha creato. È tuo e resta com'è.
* **ready**: esatta, ogni entità trovata. Confermare la crea.

Una regola arriva armata a meno che Home Assistant l'avesse disattivata. Alcune differenze non fermano l'importazione, e il piano le segnala in `notes`:

* Un trigger di stato senza `attribute` segue lo stato, non gli attributi.
* Un orario gira al minuto.
* Un webhook vive all'indirizzo `/api/webhook/<id>` di HotLoop.

## I backup protetti si aprono con la password che invii

Un backup fatto con una password è cifrato, e HotLoop lo legge con quella password. Legge SecureTar versioni 1, 2 e 3, cioè ogni backup che Home Assistant ha scritto. Invia la password insieme al file: la finestra ha un campo per essa, e via API è l'header `X-Backup-Password`. La password apre il file e non viene conservata da nessuna parte. Una password sbagliata viene rifiutata per nome, prima che venga letto qualsiasi cosa.

## Permessi: l'importazione è di un admin

Creare una regola è `automations.write` e creare uno script è `scripts.write`. L'importazione richiede entrambi, quindi è di un admin. Ogni regola e ogni script passa dagli stessi controlli di quelli che salva una persona. La regola viene prima compilata, e ciò che scrive passa dal gate di scrittura come ogni altra regola.

Il piano viene conservato 30 minuti, per la persona che l'ha caricato, e si usa una sola volta.
