---
title: "Importare un backup di Home Assistant"
description: "Carica il backup, leggi il piano, conferma. Automazioni, script e scene arrivano come regole e script di HotLoop e ogni dispositivo trova la sua entità."
---

Porta con te la casa che hai costruito. Carica il backup fatto da Home Assistant, leggi che cosa ne farà HotLoop e conferma. Le tue automazioni, i tuoi script e le tue scene arrivano come regole e script di HotLoop. Ogni dispositivo che Home Assistant conosceva viene abbinato all'entità che HotLoop ha già per lui.

È la lettura di un file. Nulla del backup viene eseguito. HotLoop conserva solo i pochi file di configurazione che gli servono. Il database del recorder e i contenuti multimediali del backup vengono saltati mentre il file scorre.

## Come funziona

1. In Home Assistant, crea un backup (Impostazioni, Sistema, Backup) e scarica il `.tar`. Va bene anche un backup con password: tieni la password a portata di mano.
2. Niente da fare prima. Il backup dice come Home Assistant raggiungeva i suoi dispositivi, e l'importazione stabilisce le stesse connessioni (vedi "I dispositivi a cui era connesso Home Assistant" più avanti). I dispositivi che entrano tramite un bridge, o che nessun driver di HotLoop parla, sono elencati con il modo per portarli dentro ([Scoperta MQTT](/it/iot/mqtt-discovery/), [Dispositivi Shelly](/it/iot/shelly/), [Telecamere ONVIF](/it/iot/onvif/)).
3. In HotLoop, apri Automation rules o Procedures e scegli Import from Home Assistant. Seleziona il `.tar` e inserisci la sua password se ne ha una. Tramite l'API è `POST /api/import/home-assistant` con il `.tar` come corpo della richiesta ([L'API HTTP](/it/iot/api/)). Non viene creato nulla. Ottieni un piano e un token.
4. Leggi il piano. Ogni regola, script e scena dice che cosa le succederà. Ognuna di quelle che si possono creare ha una casella, spuntata.
5. Deseleziona ciò che preferisci lasciare fuori e conferma. Tramite l'API è `POST /api/import/home-assistant/{token}`, con `skip` per lo stesso scopo.

Dopo la prima importazione, i dispositivi dietro il broker MQTT si annunciano, quindi importa lo stesso backup una seconda volta: ogni regola che li aspettava risulta pronta. Puoi importare di nuovo ogni volta che aggiungi un dispositivo. Una seconda importazione sostituisce ciò che ha creato la prima e lascia in pace tutto ciò che qualcuno ha scritto a mano.

## I dispositivi a cui era connesso Home Assistant

Home Assistant conserva nel backup ogni integrazione che aveva configurato (`.storage/core.config_entries`), con l'indirizzo e le credenziali che usava. Per quelle per cui HotLoop ha un driver, il piano elenca una connessione da stabilire, e confermando la si crea:

| Integrazione di Home Assistant | In HotLoop |
|---|---|
| MQTT | Il broker, come lo ascolta HotLoop per la scoperta ([Scoperta MQTT](/it/iot/mqtt-discovery/)), con l'id `ha-<host>` (punti come trattini), con le stesse credenziali e lo stesso prefisso di scoperta, TLS quando Home Assistant lo usava, e ogni dispositivo che annuncia viene creato da sé |
| Shelly | Un dispositivo `shelly` allo stesso indirizzo, con la sua password se ne aveva una ([Dispositivi Shelly](/it/iot/shelly/)) |
| ONVIF | Un dispositivo `onvif` allo stesso indirizzo, con il suo nome utente e la sua password ([Telecamere ONVIF](/it/iot/onvif/)) |

Ogni credenziale viene sigillata con la chiave segreta di HotLoop prima di essere memorizzata, non compare in alcun piano né in alcuna risposta dell'API, e non viene mai scritta in un log. Un HotLoop senza chiave segreta non crea una connessione che porta delle credenziali: il piano lo dice e cosa impostare (`HOTLOOP_SECRET_KEY_FILE`). Una connessione che HotLoop ha già, verso lo stesso broker o allo stesso indirizzo, viene lasciata com'è. Le connessioni vengono create per prime, prima delle regole.

HotLoop conosce i dispositivi dietro un broker solo quando si annunciano, il che avviene dopo che la connessione è stata stabilita. Per questo una seconda importazione rende pronte le regole in attesa: abbina ogni entità tramite l'`unique_id` che Home Assistant le aveva dato, che il dispositivo annuncia di nuovo. Uno Shelly o una telecamera diventa un dispositivo e i suoi tag compaiono al primo polling. Una regola che osserva una delle loro entità viene abbinata all'entità HotLoop con lo stesso id entità, e il piano elenca ogni entità che non ha potuto abbinare, con cosa fare.

Le integrazioni per cui HotLoop non ha un driver (il protocollo proprio di ESPHome, Hue, Zigbee, Z-Wave e Matter senza bridge) sono elencate come prima, con il modo per portarle dentro.

## Come viene abbinato un dispositivo

Il registro di Home Assistant dà a ogni entità un `unique_id`. Un dispositivo che si annuncia al broker di HotLoop porta lo stesso. Quindi HotLoop abbina prima su quello e poi sullo stesso `entity_id`. Una regola che controllava `light.kitchen` in Home Assistant controlla come HotLoop chiama ora quella luce.

Un'entità senza corrispondenza viene elencata con ciò che si può fare. Porta il dispositivo via MQTT, oppure aggiungi lo Shelly o la telecamera per indirizzo. Per un dispositivo Zigbee, Z-Wave, Matter o Thread, usa il suo bridge MQTT. Cioè Zigbee2MQTT, Z-Wave JS UI o un bridge Matter.

## Cosa passa

| Nel backup | In HotLoop |
|---|---|
| `automations.yaml` | Una regola, id `ha_<id>`, con descrizione che inizia con "Imported from Home Assistant" |
| `scripts.yaml` | Uno script con lo stesso id |
| `scenes.yaml` | Uno script, `scene_<name>`, che porta ogni entità a ciò che la scena aveva registrato. Una regola che attiva la scena lo richiama |
| Registro delle aree | Un'area nell'albero delle apparecchiature, e i dispositivi che Home Assistant vi aveva, collocati lì |
| Registri di entità e dispositivi | L'abbinamento, e l'area in cui si espande un'azione "spegni le luci della cucina" |

Trigger: stato (con `from`, `to` e `for`), stato numerico (un limite, come attraversamento), ora. Inoltre schema orario (ore e minuti), sole con scostamento, avvio di Home Assistant, topic MQTT e webhook.

Condizioni: stato, stato numerico, ora del giorno e giorno della settimana, template, e `and`, `or` e `not` di queste.

Azioni: una chiamata di servizio su entità, o sulle entità di un'area di quel dominio. Funzionano anche le chiamate `homeassistant.turn_on`, `turn_off` e `toggle`. Anche chiamare uno script per nome funziona. Così anche `script.turn_on` e `scene.turn_on`. Funzionano anche il ritardo e una condizione nel mezzo di una sequenza. La chiamata richiede un servizio che l'entità HotLoop di quel dominio ha.

## I nomi e i dati sono di HotLoop

Home Assistant e HotLoop scrivono alcuni servizi e i loro dati in modo diverso. Ogni chiamata viene tradotta prima di essere fatta, esattamente. `cover.open_cover` è `cover.open`. `cover.set_cover_position` è `cover.set_position`. I servizi delle valvole allo stesso modo. La luminosità di una luce è lo 0-100 di HotLoop. Viene da `brightness_pct` così com'è, e da `brightness` (0-255) scalato e arrotondato. I dati per cui il servizio di HotLoop non ha un campo (un colore, una temperatura colore, una transizione) fanno rifiutare la regola. Cambiano ciò che fa la luce. Una scena è l'unico posto in cui vengono omessi. La scena imposta comunque la luminosità e l'accensione o lo spegnimento. Le `notes` del piano dicono quali colori non imposta.

## Aree

Ogni area del backup diventa un'area nell'albero delle apparecchiature di HotLoop. I dispositivi che Home Assistant vi aveva vengono collocati lì una volta che sono in HotLoop. Il pacchetto casa ([Il pacchetto casa](/it/iot/home-pack/)) costruisce una dashboard per ciascuna. Un'area che HotLoop ha già con quel nome viene unita, non duplicata. Un dispositivo che qualcuno ha già collocato, o che segue uno che qualcuno ha collocato, resta dov'è. Un'area ancora vuota viene comunque creata, e il piano lo dice. Importa di nuovo quando i dispositivi ci sono.

## Template

Una condizione o un valore scritto come un unico `{{ expression }}` viene calcolato quando la regola gira. Usa il linguaggio di espressioni di HotLoop. Ciò che legge l'importatore:

- `states('light.kitchen')` e `is_state('light.kitchen', 'on')`, con un elenco di stati. Anche `has_value(...)`, `state_attr(...)`, `is_state_attr(...)` e `states.light.kitchen.state`
- `now()` con `.hour`, `.minute`, `.day`, `.month`, `.year`, `.weekday()` e `.isoweekday()`
- `trigger.entity_id`, `trigger.to_state.state` e `trigger.from_state.state`
- `and`, `or`, `not`, confronti, `in`, `not in`, `is none`, aritmetica, `~` e `x if y else z`
- i filtri `float` (con un valore predefinito), `int`, `round`, `abs`, `lower`, `upper`, `string` e `length`

Ogni entità in un template è nominata in chiaro. Il piano può dire in quale entità HotLoop si è trasformata ciascuna. Un valore in una chiamata di servizio può essere un intero template (`brightness: "{{ states('sensor.lux') | int }}"`). Viene calcolato quando il passo gira.

## Choose, if e repeat

La sequenza di HotLoop gira dall'alto verso il basso, quindi un ramo viene costruito con ciò che ha. Le condizioni vengono calcolate una volta, al passo, nell'ordine in cui le calcola Home Assistant. Ogni ramo diventa un piccolo script a sé, `<rule>_b1`, `<rule>_b2`. Il passo chiama ciascuno e lo aspetta. Solo il ramo scelto riceve l'ordine di procedere. Un ramo che cambia ciò che legge una condizione successiva non può scegliere un secondo ramo. Gli script vengono creati con la regola e portano il marcatore dell'importazione. L'importazione successiva li sostituisce insieme a tutto il resto.

Un `repeat` con un conteggio viene scritto per quel numero di volte, fino a 20.

## Zone

Arrivare in una zona è lo stato della persona che diventa la zona. Lasciarla è il cambiare da essa ([Presenza e famiglia](/it/iot/presence/)). La persona di HotLoop è nella zona più piccola che contiene il telefono. Una persona che entra in una zona dentro un'altra ha lasciato quella più grande secondo questa lettura. Il piano lo dice. Una zona che HotLoop non ha ancora fa attendere la regola.

## Ciò che non indovina

Una sola cosa che HotLoop non sa esprimere con esattezza fa rifiutare l'intero elemento, e il piano la indica. Una regola che comanda apparecchiature potrebbe arrivare con metà dei suoi passi. Potrebbe arrivare con un trigger che scatta su qualcosa di diverso da ciò per cui scattava. Verrebbe eseguita e farebbe la cosa sbagliata, il che è peggio che non arrivare.

Perciò questi sono `unsupported`, con il motivo nel piano. Un template Jinja che non è una sola espressione non è supportato. `choose` e `if` arrivano come script di supporto del ramo. Un `repeat` con un `count` intero da 1 a 20 viene scritto quel numero di volte. Un `repeat` con `while`, `until` o `for_each` non è supportato. Un conteggio con template, un conteggio fuori da 1 a 20 e `repeat.index` non sono supportati. Un `choose` o un `if` annidati oltre il limite di profondità degli script vengono rifiutati. Una `condition` semplice, o uno `stop` che non fa fallire l'esecuzione, dentro un ramo viene rifiutato. `parallel` e `wait_for_trigger` non sono supportati. Un `wait_template` senza timeout non è supportato. I trigger di attributo sono esclusi, e così quelli di dispositivo, zona, evento, calendario e template. Anche le destinazioni di dispositivo ed etichetta sono escluse. Qualsiasi chiave di un trigger o di una condizione che l'importatore non legge è esclusa. Una chiave come `weekday` cambia il significato di un trigger.

Altri tre stati:

- **waiting**: si converte, ma nomina un'entità che HotLoop non ha ancora. Aggiungi il dispositivo e importa di nuovo.
- **exists**: HotLoop ha una regola o uno script con quell'id che non è stato creato da un'importazione. È tuo e resta com'è.
- **ready**: esatto, tutte le entità trovate. Confermare lo crea.

Una regola arriva armata, a meno che Home Assistant la avesse disattivata. Alcune cose differiscono senza fermare l'importazione, e il piano lo dice in `notes`. Il trigger di stato di HotLoop segue lo stato, non i suoi attributi. Una pianificazione gira al minuto. Un webhook vive su `/api/webhook/<id>` di HotLoop.

## Backup protetti

Un backup fatto con una password è cifrato. HotLoop lo legge con quella password. Legge SecureTar versioni 1, 2 e 3, cioè ogni backup che Home Assistant ha scritto. Invia la password con il file. La finestra di dialogo ha un campo per questo. Tramite l'API è l'intestazione `X-Backup-Password`. La password apre il file e non viene conservata da nessuna parte. Una password sbagliata viene rifiutata per nome, prima che venga letto qualsiasi cosa.

## Permessi

Creare una regola richiede `automations.write` e creare uno script `scripts.write`. L'importazione richiede entrambi, quindi è cosa da amministratore. Ogni regola e script passa dagli stessi controlli di uno salvato da una persona. La regola viene compilata prima. Ciò che scrive passa dal write gate come quello di ogni altra regola.

Il piano viene tenuto per 30 minuti, per la persona che l'ha caricato, e usato una sola volta.
