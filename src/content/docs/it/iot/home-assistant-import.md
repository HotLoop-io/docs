---
title: "Importare un backup di Home Assistant"
description: "Carica il backup, leggi il piano, conferma. Automazioni, script e scene arrivano come regole e script di HotLoop e ogni dispositivo trova la sua entità."
sidebar:
  badge:
    text: Next release
    variant: caution
---

:::caution[Nella prossima versione]
HotLoop core 4.25.7 è l'ultima versione e non ha ancora ciò che questa pagina descrive. Un'installazione di 4.25.7 non corrisponderà a questa pagina.
:::

Porta con te la casa che hai costruito. Carica il backup fatto da Home Assistant, leggi che cosa ne farà HotLoop e conferma. Le tue automazioni, i tuoi script e le tue scene arrivano come regole e script di HotLoop. Ogni dispositivo che Home Assistant conosceva viene abbinato all'entità che HotLoop ha già per lui.

È la lettura di un file. Nulla del backup viene eseguito. HotLoop conserva solo i pochi file di configurazione che gli servono. Il database del recorder e i contenuti multimediali del backup vengono saltati mentre il file scorre.

## Come funziona

1. In Home Assistant, crea un backup senza password (Impostazioni, Sistema, Backup) e scarica il `.tar`.
2. Punta prima i tuoi dispositivi su HotLoop, così c'è qualcosa da abbinare. Manda i dispositivi MQTT al broker di HotLoop ([Rilevamento MQTT](/it/iot/mqtt-discovery/)). Aggiungi gli Shelly e le telecamere per indirizzo ([Dispositivi Shelly](/it/iot/shelly/), [Telecamere ONVIF](/it/iot/onvif/)).
3. `POST /api/import/home-assistant` con il `.tar` come corpo della richiesta ([L'API HTTP](/it/iot/api/)). Non viene creato nulla. Ottieni un piano e un token.
4. Leggi il piano. Ogni regola, script e scena dice che cosa le succederà.
5. `POST /api/import/home-assistant/{token}` per crearlo, con `skip` per ciò che preferisci lasciare fuori.

Puoi importare di nuovo ogni volta che aggiungi un dispositivo. Una seconda importazione sostituisce ciò che ha creato la prima e lascia stare tutto ciò che qualcuno ha scritto a mano.

## Come viene abbinato un dispositivo

Il registro di Home Assistant dà a ogni entità un `unique_id`. Un dispositivo che si annuncia al broker di HotLoop porta lo stesso. Quindi HotLoop abbina prima su quello e poi sullo stesso `entity_id`. Una regola che controllava `light.kitchen` in Home Assistant controlla come HotLoop chiama ora quella luce.

Un'entità senza corrispondenza viene elencata con ciò che si può fare. Porta il dispositivo via MQTT, oppure aggiungi lo Shelly o la telecamera per indirizzo. Per un dispositivo Zigbee, Z-Wave, Matter o Thread, usa il suo bridge MQTT. Cioè Zigbee2MQTT, Z-Wave JS UI o un bridge Matter.

## Cosa passa

| Nel backup | In HotLoop |
|---|---|
| `automations.yaml` | Una regola, id `ha_<id>`, con descrizione che inizia con "Imported from Home Assistant" |
| `scripts.yaml` | Uno script con lo stesso id |
| `scenes.yaml` | Uno script, `scene_<name>`, che porta ogni entità a ciò che la scena aveva registrato. Una regola che attiva la scena lo richiama |
| Registri di entità, dispositivi e aree | L'abbinamento, e l'area in cui si espande un'azione "spegni le luci della cucina" |

Trigger: stato (con `from`, `to` e `for`), stato numerico (un limite, come attraversamento), ora. Inoltre schema orario (ore e minuti), sole con scostamento, avvio di Home Assistant, topic MQTT e webhook.

Condizioni: stato, stato numerico, ora del giorno e giorno della settimana, e `and`, `or` e `not` di queste.

Azioni: una chiamata di servizio su entità, o sulle entità di un'area di quel dominio. Funzionano anche le chiamate `homeassistant.turn_on`, `turn_off` e `toggle`. Anche chiamare uno script per nome funziona. Così anche `script.turn_on` e `scene.turn_on`. Funzionano anche il ritardo e una condizione nel mezzo di una sequenza. La chiamata richiede un servizio che l'entità HotLoop di quel dominio ha.

## Ciò che non indovina

Una sola cosa che HotLoop non sa esprimere con esattezza fa rifiutare l'intero elemento, e il piano la indica. Una regola che comanda apparecchiature potrebbe arrivare con metà dei suoi passi. Potrebbe arrivare con un trigger che scatta su qualcosa di diverso da ciò per cui scattava. Verrebbe eseguita e farebbe la cosa sbagliata, il che è peggio che non arrivare.

Perciò questi sono `unsupported`, con il motivo nel piano. I template Jinja ovunque (in una condizione, un valore, un ritardo) non sono supportati. Neppure `choose`, `if`, `repeat`, `parallel`, `wait_template` e `wait_for_trigger`. I trigger di attributo sono esclusi, e così quelli di dispositivo, zona, evento, calendario e template. Anche le destinazioni di dispositivo ed etichetta sono escluse. Qualsiasi chiave di un trigger o di una condizione che l'importatore non legge è esclusa. Una chiave come `weekday` cambia il significato di un trigger.

Altri tre stati:

- **waiting**: si converte, ma nomina un'entità che HotLoop non ha ancora. Aggiungi il dispositivo e importa di nuovo.
- **exists**: HotLoop ha una regola o uno script con quell'id che non è stato creato da un'importazione. È tuo e resta com'è.
- **ready**: esatto, tutte le entità trovate. Confermare lo crea.

Una regola arriva armata, a meno che Home Assistant la avesse disattivata. Alcune cose differiscono senza fermare l'importazione, e il piano lo dice in `notes`. Il trigger di stato di HotLoop segue lo stato, non i suoi attributi. Una pianificazione gira al minuto. Un webhook vive su `/api/webhook/<id>` di HotLoop.

## Backup protetti

Un backup fatto con una password è cifrato. Falla senza password in Home Assistant e importa quello.

## Permessi

Creare una regola richiede `automations.write` e creare uno script `scripts.write`. L'importazione richiede entrambi, quindi è cosa da amministratore. Ogni regola e script passa dagli stessi controlli di uno salvato da una persona. La regola viene compilata prima. Ciò che scrive passa dal write gate come quello di ogni altra regola.

Il piano viene tenuto per 30 minuti, per la persona che l'ha caricato, e usato una sola volta.
