---
title: "HMI ad alte prestazioni e HMI web"
description: "Software HMI ad alte prestazioni e HMI web nel browser. HotLoop Glass funziona su un pannello, una parete e un telefono. Gratis, senza chiavi di licenza."
sidebar:
  label: "Glass"
---

HotLoop Glass è dove vivono le schermate dell'impianto, e una schermata Glass è una pagina di schede che qualcuno ha costruito. Indicatori, andamenti, elenchi di entità, un pulsante che avvia la pompa, una planimetria con le temperature messe dove sono le zone. Costruiscine quante ne servono allo stabilimento, assegna ciascuna ai ruoli che ne hanno bisogno o all'unico schermo su cui vive, e la vecchia Board è solo una di esse.

It is in HotLoop IoT, Edge and Gateway. The Edge Relay has no UI and no Glass screens. Glass panel mode is built out of this page and nothing else, which is the reason the rest of it is the way it is.

## HMI ad alte prestazioni, costruito per ISA-101

Le schermate affollate rallentano gli operatori. HotLoop Glass offre schermate operatore ad alte prestazioni e conformi a ISA-101 che restano calme quando la linea è piena di lavoro. [Parli con un ingegnere](https://hotloop.io/talk-to-an-engineer/).

## HMI ISA-101 che gli operatori leggono a colpo d'occhio

L'HMI ISA-101 è il modo per tenere pulita l'immagine. HotLoop Glass segue questa pratica, così il suo team vede lo stato della linea e non un muro di colori. [Provi HotLoop gratis](/it/iot/install/).

## HMI web e software HMI basato sul web nel browser

Smetta di costruire un client diverso per ogni postazione. HotLoop Glass è HMI web e software HMI basato sul web che si apre in un browser. [Provi HotLoop gratis](/it/iot/install/).

## HMI mobile e HMI nel browser sul dispositivo che ha già

L'HMI mobile e l'HMI nel browser sono la stessa schermata su un telefono, un tablet o un pannello. HotLoop Glass è quella schermata, ed è software HMI adattivo: un solo layout che si adatta da un PC a pannello a un telefono. [Scarichi HotLoop](/it/iot/install/) e apra Glass sul suo telefono.

## Perché è costruita così

**A card commands nothing.** The first design question for any page of buttons is whether the page is a second way to run the plant. It isn't. A card names a tag, an entity, a script or a recipe, and the browser does what every other screen does with them. A write button posts to `POST /api/write`. An entity's controls call `POST /api/services`. A script button opens the Scripts screen's run prompt and a recipe card opens the Recipes screen's apply drawer. Every one of those has its own permission and meets Safe writes, so a Glass screen can't be a way round either. What `dashboards.write` guards is who decides what the buttons are, which is an engineer's call and is admin-only for the same reason writing a script is.

La conseguenza: una schermata Glass salvata da un amministratore non fa nulla finché un operatore non preme qualcosa, e ciò che fa la pressione è esattamente ciò che fa premerlo su qualsiasi altra schermata, fino alla riga di audit.

**A layout is a flow, not coordinates.** Cards go in reading order. Each says how wide it is out of twelve columns and how tall in rows, and knows nothing about where it lands. Twelve columns on a panel PC, six on a laptop with another window beside it, two on a tablet, one on a phone. A layout of pixel positions is right on exactly the screen it was drawn on, and Glass panel mode has to be right on whichever screen the machine has.

La conseguenza: nessuno costruisce mai la versione per telefono. Non esiste.

**I salvataggi nominano la versione.** Due persone che modificano la stessa schermata Glass è una cosa che succede al cambio turno. Un salvataggio porta la `version` a cui è stato aperto, e uno obsoleto viene rifiutato con un `409` che dice chi è arrivato prima. Senza questo, la seconda persona che preme Salva cancella il pomeriggio della prima senza che nessuna delle due lo veda.

## Il modello

```json
{
  "id": "line-2",
  "name": "Line 2",
  "description": "The extruder, for the floor.",
  "kind": "cards",
  "roles": ["operator", "admin"],
  "homeFor": ["operator"],
  "screens": ["line-2-panel"],
  "position": 1,
  "version": 3,
  "cards": [
    {"id": "temp", "type": "gauge", "title": "Zone 1", "w": 3, "h": 3,
     "config": {"tag": "press-01/Zone1_Temp"}},
    {"id": "go", "type": "button", "w": 3, "h": 1,
     "config": {"tag": "line-02/Speed", "value": 250, "label": "Run at 250", "confirm": true}}
  ]
}
```

- **`id`** è composto da lettere minuscole, cifre, trattini e trattini bassi, e inizia con una lettera. Sta nell'indirizzo e non cambia mai. `wall` è quello della bacheca a muro.
- **`kind`** è `cards`, oppure `wall` per la bacheca a muro.
- **`roles`** sono i ruoli a cui viene offerta la schermata Glass. Vuoto significa tutti i ruoli. Chi possiede `dashboards.write` vede ogni schermata Glass qualunque cosa dica, perché deve poter sistemare quella che nessun altro riesce ad aprire. Un ruolo a cui non ne viene offerta una riceve un `404` per quel nome, così l'elenco di ciò che esiste non è qualcosa che un visualizzatore possa scoprire chiedendo.
- **`homeFor`** sono i ruoli per cui si apre quando entrano senza un indirizzo che chieda qualcosa. Un ruolo ne ha al massimo una; la schermata Glass deve essere offerta ai ruoli di cui è la pagina iniziale.
- **`screens`** sono gli schermi fisici a cui è destinata. Un nome di schermo appartiene a una sola schermata Glass.
- **`position`** ordina il selettore. Le nuove vanno per ultime.
- **`cards`** sono in ordine di lettura, fino a 60 per schermata Glass, 2 MB in tutto.
- **`version`** aumenta di uno a ogni salvataggio.

Una scheda è `id` (unico nella sua schermata Glass, generato dalla pagina), `type`, un `title` facoltativo, `w` (da 1 a 12) e `h` (da 1 a 8), e un `config` che dipende dal tipo. Ometti `w` e `h` e viene usato il valore predefinito del tipo. Un config viene controllato rigorosamente: una chiave che il tipo non ha è un errore, e ciò che viene memorizzato ha tutti i valori predefiniti compilati. Una scheda che nomina un tag, un'entità, uno script o una ricetta che non esiste viene rifiutata al salvataggio della schermata Glass. Anche un pulsante su un tag non marcato come scrivibile, o un pulsante il cui numero è fuori dall'intervallo del tag, viene rifiutato: il cancello rifiuterebbe ogni pressione, e a sentirlo deve essere chi lo costruisce, non chi preme.

## Le schede

| Tipo | Che cos'è | Config | Dimensione predefinita |
|---|---|---|---|
| `status` | Dispositivi attivi, tag che riportano, allarmi, historian, tempo di attività: la striscia della Board | nessuna | 12 x 1 |
| `gauge` | Un tag come il quadrante della Board, con il suo intervallo e i limiti di allarme segnati | `tag` | 3 x 3 |
| `value` | Un tag come un numero grande, colorato in base al suo stato di allarme | `tag`, `decimals` | 3 x 2 |
| `trend` | Fino a sei tag da 15 minuti a una settimana | `tags`, `minutes`, `labels` | 6 x 3 |
| `entities` | Le entità che scegli, come riquadri propri con controlli propri | `entities` (fino a 30) | 6 x 3 |
| `alarms` | L'elenco degli allarmi, con Riconosci per chi può | `outstanding`, `limit`, `devices`, `equipment` | 6 x 3 |
| `button` | Scrive un valore in un tag, dopo aver chiesto | `tag`, `value`, `label`, `confirm` | 3 x 1 |
| `script` | Esegue uno script tramite la richiesta della schermata Script | `script`, `label` | 3 x 1 |
| `recipe` | Sceglie una tra al massimo otto ricette e apre il suo pannello di applicazione | `recipes` | 4 x 2 |
| `markdown` | Testo: titoli, elenchi, grassetto, corsivo, codice, link http(s) | `text` | 4 x 2 |
| `camera` | Un'istantanea che si aggiorna, o un flusso JPEG di movimento | `url`, `stream`, `refreshSec` | 6 x 4 |
| `map` | Una planimetria con tag in tempo reale posizionati sopra | `image`, `markers` | 6 x 5 |
| `setpoint` | Un numero inserito per un tag, con limiti, un'unità e una conferma, e ciò che il dispositivo riporta | `tag`, `label`, `min`, `max`, `step`, `unit`, `decimals`, `confirm` | 3 x 3 |
| `symbols` | Un'immagine di una macchina o di un processo: simboli collocati al pixel su uno sfondo, uniti da tubazioni, disegnati a partire dai loro tag | `image`, `width`, `height`, `symbols`, `pipes`, `view` | 8 x 5 |

Cose da sapere su quelle meno ovvie:

- **`button`** invia `value` con il tipo con cui è stato salvato. Un numero è un numero, `true` è un booleano, una stringa è testo. `1` e `1.0` sono scritture diverse su un PLC e il cancello decide in base al tipo JSON, quindi la scheda non trasforma l'uno nell'altro. `confirm` è attivo a meno che sia disattivato, e allora chiede «questo comanda apparecchiature reali» con il valore attuale e un motivo che va nella traccia di audit (`Glass screen <id> / <card>` se lasciato vuoto). Disattivarlo è per un pannello in cui tenere premuto il pulsante è il punto; è una scelta da ingegnere e «Conferma prima di scrivere» della schermata Impostazioni lo riattiva.
- **`alarms`** elenca gli allarmi dell'intero stabilimento a meno che tu la indirizzi altrove. `devices` è un elenco di id di dispositivo. `equipment` è un elenco di id di nodi apparecchiatura da `GET /api/equipment`, a qualunque livello (una sede, un'area, una linea, una cella), e un nodo rappresenta ogni dispositivo posto in esso o sotto di esso, così la pagina di un'area può mostrare gli allarmi dell'area e di nessun altro. Con entrambi, un allarme viene elencato quando è su uno dei due. Ometti entrambi, o lasciali vuoti, e la scheda copre l'intero stabilimento, che è ciò che faceva ogni scheda salvata prima di questi campi. Il limite conta ciò che resta dopo il filtro, e `outstanding` continua a scartare ciò che è tornato alla normalità e riconosciuto. Una scheda limitata a un posto senza allarmi dice «qui» perché nessuno la legga come uno stabilimento tranquillo, e una scheda la cui apparecchiatura è stata nel frattempo eliminata lo dice invece di mostrare un elenco vuoto. L'apparecchiatura è memorizzata come id del nodo, quindi rinominare o spostare un nodo non rompe la scheda. La schermata Glass viene rifiutata al salvataggio se un dispositivo o un nodo non esiste. Nel costruttore digiti il percorso (`Plant 2 / Scrubbers / Kettle 3`) e lui conserva l'id. Questa scheda legge l'albero, quindi un ruolo ha bisogno di `equipment.read` (ce l'hanno operatori e visualizzatori).

  ```json
  {
    "id": "kettle-alarms", "type": "alarms", "title": "Scrubber alarms", "w": 6, "h": 3,
    "config": { "outstanding": true, "limit": 10, "equipment": [14], "devices": ["oven-1"] }
  }
  ```
- **`trend`** disegna la finestra che hai chiesto, che termina adesso, e non solo l'intervallo che le letture hanno coperto: `minutes: 480` è un asse delle ultime otto ore con un segno a ogni ora piena, nel fuso orario di chi guarda. Un tag che non si è mosso è una linea piatta alla sua ultima lettura buona, perché è così che appare un mulino fermo o una valvola chiusa, e l'historian conserva una lettura solo quando un valore supera la sua banda morta, quindi può esserci una lettura nella finestra, o nessuna. Nulla sulla linea è inventato. Ciò che il tag teneva quando la finestra è iniziata è la sua ultima lettura buona precedente (`GET /api/history` lo dice con `carry=true`), e la linea è quel valore dall'inizio della finestra alla prima lettura al suo interno. Dopo l'ultima lettura viene mantenuta fino all'ultima volta in cui si è sentito il tag, mai oltre adesso. Non c'è linea prima della prima lettura che qualcuno abbia, e un tag la cui ultima lettura prima della finestra era cattiva non ha alcun riporto, perché ciò che teneva non è noto. Un tratto di letture cattive è un buco, come è sempre stato. Una lettura sola è una linea fino a ora, o un punto se non c'è dove tracciarla.

  La legenda nomina ogni linea con il nome proprio del tag, lo stesso nome che mostra la scheda numerica, senza il dispositivo davanti. Due linee con lo stesso nome da dispositivi diversi conservano i loro id completi così puoi distinguerle. `labels` è un oggetto facoltativo da un tag in `tags` al testo che vuoi al suo posto, da 1 a 80 caratteri, e un'etichetta per un tag che non viene tracciato viene rifiutata. Il suggerimento al passaggio del mouse porta sempre l'id completo accanto all'etichetta.

  ```json
  {
    "id": "mills", "type": "trend", "title": "Mill temperatures", "w": 6, "h": 3,
    "config": {
      "tags": ["plant-5-temperatures/Large Sand Mill Temperature", "plant-5-temperatures/Small Sand Mill Temperature"],
      "minutes": 480,
      "labels": { "plant-5-temperatures/Large Sand Mill Temperature": "Large mill" }
    }
  }
  ```
- **`camera`** carica l'indirizzo nel browser, non sul server. Il config di una scheda è leggibile da ogni ruolo che apre la schermata Glass, quindi un indirizzo con un login o un token dentro viene rifiutato al salvataggio della schermata Glass. Usa un indirizzo della rete dello stabilimento che non ne richieda, oppure un proxy che aggiunga il login. Un'immagine fissa viene richiesta di nuovo ogni `refreshSec` secondi con un parametro di query `_hl` perché il browser non mostri la prima per sempre.
- **`map`** è un'immagine e dei marcatori. L'immagine è un indirizzo http(s) o una caricata nella scheda (png, jpeg, webp o gif, fino a 500 KB, memorizzata nella scheda). I marcatori sono tag, posizionati in percentuale della larghezza e dell'altezza dell'immagine così restano dove sono stati messi a qualunque dimensione. Questa è una planimetria, non una mappa stradale: una mappa a tessere richiede un server di tessere su internet, e il PC da pannello di uno stabilimento di solito non può raggiungerne uno.
- **`setpoint`** is for a number somebody types: a temperature, a speed, a   level. The field knows the tag's unit (or the card's `unit`) and its limits:   `min` and `max` together, or the tag's own range when the card gives none. A   card can only narrow the tag's range, never widen it, because Safe writes   refuses a value outside the tag's range whatever a card says; a card that   offers more is refused when the Glass screen is saved, and so is a card on a tag   that holds text or a switch (use a `button` for those). Outside the limits, off   the `step`, or not a number, the entry says so under the field and **Set** stays   off. **Set** asks first, with the current value and a reason for the audit   trail, unless the card was built with `confirm` off and Settings does not   override it, then it goes through `POST /api/write`: the master write switch,   the tag's writable flag, the role's permission and the audit row are the same as   for every other write. The card then waits for the device's reading to show the   value and watches it for two seconds more, and says what the device holds:   "Read back 70 C from the device: it is the value sent"; or, if the PLC took the   write and brought it back to its own limit, "The device took 70 C and then   changed it to 60 C"; or, if the reading never showed it, "The device reports   60 C, not 70 C". The "in the device now" line is the live reading all the time,   so it also shows a PLC program overwriting the value later. While the device has no good reading (a PLC that is   off or unreachable) the field and Set are off and the card says the device is not   answering, because a write could only be refused.
- **`symbols`** è un'immagine di una macchina. `width` e `height` sono la dimensione propria della pagina in pixel (800 per 450 se omessi), `image` è uno sfondo facoltativo (un indirizzo http(s), o un'immagine caricata nella scheda, come per `map`), e `symbols` è un elenco di elementi collocati al pixel dall'angolo in alto a sinistra: `{"id": "p1", "type": "pump", "x": 120, "y": 300, "tag": "plc/bPumpRun"}`. La pagina è disegnata come una sola immagine in scala, così ogni simbolo mantiene il suo posto a qualsiasi dimensione della scheda e su un telefono. I tipi sono `pump`, `motor` e `fan` (girano mentre il tag è attivo), `valve` (aperta o chiusa), `tank` (riempito tra `min` e `max`, o l'intervallo del tag, o da 0 a 100), `heater` e `lamp` (accesi mentre è attivo), `pipe` (ciò che contiene si muove mentre il suo tag facoltativo è attivo), `readout` (il numero, con `unit` e `decimals`) e `label` (testo fisso). `invert` legge un tag al contrario, e il `tone` di una lampada (`ok`, `warn`, `bad` o `info`) è il colore in cui si accende: una lampada di marcia è verde e una di guasto è rossa, e il tag dice solo quando è accesa. Qualsiasi simbolo può portare due regole che leggono un tag. `show` lo fa comparire solo finché la regola è vera (`"show": {"tag": "plc/bDoorOpen", "op": "off"}`): finché non è vera il simbolo non viene disegnato, e il costruttore lo mostra attenuato così si può ancora selezionare. `colors` è fino a quattro regole, ciascuna con un `tone` (`ok`, `warn`, `bad` o `info`): la prima che è vera dipinge il simbolo con quel tono, qualunque cosa dica il suo tag, e quando nessuna è vera viene disegnato com'era. Una regola è `tag`, un `op` e, per i confronti che ne hanno bisogno, un `value`: `on` (il tag non è 0, il valore predefinito), `off`, `eq`, `ne`, `gt`, `ge`, `lt` e `le`. Una regola il cui tag non ha una buona lettura non è vera e non nasconde nulla, così una connessione persa non fa mai sparire un simbolo. Una regola può invece combinare regole: `{"all": [...]}` è vera finché lo sono tutte e `{"any": [...]}` finché lo è una (l'AND e l'OR di un PLC), fino a tre livelli e otto parti, e non ha un tag proprio. Un tag perso rende falso un `all`, e un `any` resta vero grazie alle altre. Una lampada può anche portare una regola `lit` al posto del suo tag, per una lampada accesa da un confronto o da una combinazione (`"lit": {"tag": "plc/Mode", "op": "eq", "value": 3}`); allora non ha bisogno di un tag. I tag delle regole sono tag che la schermata nomina, così un file di schermata li elenca e li sposta con il resto. Un simbolo dice il suo stato a parole oltre che con il colore (una didascalia e un titolo), è disegnato rosso o caldo quando il suo tag è in allarme o ne è tornato, ed è attenuato con "no reading" quando il tag non ha una buona lettura. Il movimento si ferma quando la persona ha chiesto al proprio sistema meno movimento. I simboli sono disegnati da HotLoop per HotLoop; nessuno è preso in prestito. Un simbolo con un tag apre quel tag quando viene cliccato, come una puntina su una planimetria. Non comanda nulla: per quello affianca una scheda `setpoint` o `button`. Nel costruttore un simbolo si afferra e si sposta con il puntatore, o con i tasti freccia (Maiusc sposta di dieci pixel), oppure si danno i suoi pixel con un numero.

  **Simboli di processo e tubazioni.** Una scheda symbols è anche un P&ID. Oltre ai tipi qui sopra colloca `controlvalve`, `checkvalve`, `compressor`, `heatexchanger`, `filter`, `vessel`, `flowmeter`, `instrument` (una bolla ISA: il suo `label` sono le lettere, e mostra il numero del suo tag), `junction`, `source` e `sink`. Un simbolo ha `rot` (`90`, `180` o `270`) per ruotarlo di un quarto alla volta attorno al suo centro; il testo non ruota. La maggior parte dei simboli ha punti di connessione: `in` e `out` per una pompa, `top`, `bottom`, da `left-1` a `left-3` e da `right-1` a `right-3` per un serbatoio, `w` ed `e` per una valvola, e così via. Una tubazione ne unisce due:

  ```json
  "pipes": [
    { "id": "tank-out", "from": { "symbol": "tank-1", "port": "bottom" },
      "to": { "symbol": "p1", "port": "in" }, "medium": "water", "tag": "plc/Flow" }
  ]
  ```

  Viene memorizzato solo ciò che è unito. La pagina calcola il percorso ovunque disegni la tubazione: angoli retti, aggirando ogni simbolo della pagina con margine, con meno angoli possibile, e una tubazione che esce da un simbolo esce dal lato verso cui guarda il suo punto di connessione. Sposta un simbolo e le sue tubazioni si ritracciano mentre si muove, nel costruttore e in un file salvato. Una T è un simbolo `junction` con tre tubazioni (i suoi punti `n`, `e`, `s` e `w` sono tutti al suo centro), e nel costruttore trascinare una tubazione su un'altra divide quella tubazione con una giunzione al posto tuo. `medium` è uno tra `process` (il valore predefinito), `water`, `wastewater`, `fuel`, `oil`, `air`, `steam`, `gas`, `chemical`, `coolant`, `hydraulic`, `vacuum`, `nitrogen`, `power` o `signal`. Ognuno ha il suo colore, e signal e power hanno anche il proprio motivo di linea, così una tubazione non si distingue mai solo dal colore. `tag` (con `invert`) dice quando il fluido si muove nella tubazione, da `from` a `to`, e `flow` lo dice con una regola, le stesse regole che usano `show` e `colors` di un simbolo. Una tubazione con nessuno dei due è disegnata piena e ferma. `label` è lungo fino a 24 caratteri lungo la tubazione. Una tubazione porta un tag o una regola, non entrambi. Una pagina contiene fino a 120 simboli e 240 tubazioni.

  **La barra degli strumenti.** Ogni scheda symbols, quando viene vista e quando viene costruita, ha una barra degli strumenti in alto a destra: ingrandisci, riduci, adatta la pagina, la mini-mappa e la vista ad alte prestazioni. Lo zoom è anche Ctrl e la rotellina (la rotellina da sola continua a scorrere la schermata Glass), `+`, `-` e `0` sulla pagina; trascina la pagina per spostarla. Una volta ingrandita, la mini-mappa mostra l'intera pagina con una cornice dove ti trovi, e premere o trascinare su di essa ti porta lì. La vista ad alte prestazioni è la pagina grigia ISA-101: apparecchiature grigie e tubazioni grigie, un riempimento più scuro per in marcia o aperto invece del verde, il fluido della tubazione come un codice breve accanto (W per l'acqua, S per il vapore, SIG per il segnale), e un colore solo su ciò che è in allarme o dipinto da una regola. `view` impostato su `hp` fa aprire una pagina in essa; la barra degli strumenti passa dall'una all'altra per chi guarda, e con ciò non viene memorizzato nulla. Il flusso è animato solo quando la persona non ha chiesto al proprio sistema meno movimento.
- **`markdown`** viene costruito in nodi DOM e mai in HTML, così nulla di ciò che vi si digita può diventare markup o uno script.
- **`gauge`, `value`, `map`, `setpoint`** mostrano «non più su questo gateway» se il loro tag viene eliminato dopo il salvataggio della schermata Glass, invece di un quadrante che non si muove mai.

## The panel card

A `panel` card is a whole operator screen drawn the way an engineer laid it out: elements placed in a box (text, buttons, toggles, entries, bars, pictures, other boxes), each with the colors, text and visibility that follow the plant, and presses, releases and entries that do things. It is what a Perspective project comes across as ([Perspective import](/it/iot/perspective-import/)), and it is still a card: a screen file carries it, the roles that may open the Glass screen see it, and a card commands nothing of its own. Every write a button makes is a `POST /api/write` as the person who pressed it, and meets the same gate.

The config keeps the text people wrote, so a screen file reads like the screen it came from:

* `width`, `height`: the box the elements are placed in, scaled to the screen.
* `root`: a box. A box places its children by fraction (`mode` percent, `pos` x, y,   w, h from 0 to 1) or by pixel (`fixed`). Element types: `box`, `text`, `button`,   `toggle`, `input`, `number`, `image`, `bar`, `alarms`, `alarmlog`, `view`, `spark`,   `flow`, `alarmbanner`.
* `props`: what the element shows (`text`, `enabled`, `style`, and so on). A style is   an allowlist of CSS properties with no address in it.
* `bind`: a property and the expression that drives it, for example   `"style.backgroundColor": "if(tag(\"[edge]M1/Sts_Run\"), \"#D7E5DC\", \"#E1E5E7\")"`.   The language has `tag`, `if`, `isGood`, `getBit`, `numberFormat`, `toStr`,   `replace`, `now`, `dateExtract`, `dateFormat`, `upper`, `isAuthorized` and a few   more, the operators `+ - * / % = != < <= > >= && || !`, and `{view.params.x}`,   `{view.custom.x}`, `{page.props.path}` and `{session.props.auth.user.userName}`   references. A tag with no good reading is a bad value, and `isGood` tells it apart.
* `on`: an event (`action`, `press`, `release`, `cancel`, `leave`, `startup`,   `shutdown`) and the handler, a small Python: assignment, `if`, `for`, `def`,   calls, lists, dicts, slices, the arithmetic and bit operators. It reads and writes   tags, opens and closes popups, navigates, checks the person's security levels and   queries alarms. A handler that calls anything else cannot be saved.
* `params`, `custom`: the panel's parameters and its own values, each with an   expression that keeps it current. A faceplate takes its parameters from whatever   opened it.
* `path`, `route`, `hidden`, `popup`, `docks`: how the others open it, the address it   is a page at, whether the switcher lists it, how a popup opens, and the panels   drawn along its top and bottom.
* `spark`: a small trend of one tag from the history (`props.tag` or a binding on   `tag`, `minutes`, `step`, `min`, `max`, `threshold`, `color`, `unit`, `format`), ending   at the reading the page holds now. `flow`: a track that moves while its `active`   binding is true (`direction` 1 or -1, `thickness`, `color`), still when it is not,   and still for a person who asks their device for less motion. `alarmbanner`: the   worst alarm standing, its priority by number and shape as well as color, the count   at each priority, and Acknowledge for whoever holds `alarms.ack` (`readOnly: true`   leaves the button off, for a wall board).
* `themes`: the CSS custom properties a panel's styles read as `var(--name)`, one set   for `light` and one for `dark`, applied as the person switches theme. A panel with   one set draws it in both. `phone`: the `path` of the panel a screen under 700   pixels wide draws in its place, laid out for a phone at its natural size.
* `tags`: which device each tag provider is. `[edge]A/B` is the tag `A/B` on the   device `tags.edge` names, so moving a panel to another PLC is one entry   (`remap.devices`).

Saving parses everything and names every problem by element. A panel screen can be 4 MiB with its pictures inside.

## La bacheca a muro

La bacheca a muro è la schermata Glass `wall`, di tipo `wall`. C'è sempre, non può essere eliminata e non ha schede: i suoi indicatori sono i tag fissati nella schermata Board, conservati nell'impostazione propria della bacheca dove sono sempre stati. `GET` e `PUT /api/board`, l'indirizzo `#board`, il selettore dei fissati e il trascinamento per disporre sono intatti.

Ciò che ottiene dall'essere una schermata Glass è il selettore (è la prima pillola in ogni schermata Glass e anche la Board ha la barra) e le assegnazioni: può essere offerta ad alcuni ruoli, essere la pagina iniziale di un ruolo ed essere quella di uno schermo fisico. Un televisore a parete apre `/?screen=wall-tv` e ottiene la Board senza intestazione né schede.

## Ruoli e schermi

**Per ruolo.** `roles` decide a chi viene offerta una schermata Glass. `homeFor` decide dove atterra un ruolo. Un operatore la cui pagina iniziale è `line-2` apre HotLoop sulla Linea 2. Con un frammento di URL nell'indirizzo (`#alarms`) la pagina si apre dove dice l'indirizzo.

**Per schermo.** Uno schermo è un display fisico. Apri HotLoop su `/?screen=<name>` e mostra la schermata Glass il cui `screens` ha quel nome, senza intestazione, senza schede e con bersagli touch più grandi, perché chi passa davanti a un PC da pannello non ha bisogno di una via d'uscita dalla pagina. Un nome che nessuna schermata Glass ha lo dice invece di mostrare qualcos'altro.

**A panel signs people in, not itself.** With nobody signed in it shows a single "PIN or badge" field. An operator types their PIN, or scans their badge (a keyboard-wedge reader types it into the field), and the panel opens the Glass screen. Their name and a **Sign out** button sit in the corner, since the header that would show them is gone. Every write a button on that Glass screen makes goes through Safe writes as that person, and the audit trail and the Logbook name them: "olga wrote 250 to line-02/Speed", not "panel-3". After fifteen minutes of nobody touching the screen (a setting) the panel signs them out and goes back to the field, and a write sent after that is refused. An admin gives each person a code under **Settings, Users**. The whole of it, what a badge is, how the code is stored and what it does not do, is in [Authentication and users](/it/iot/authentication/#pannelli-kiosk-pin-o-badge-e-disconnessione-per-inattività).

Sul tuo computer nulla di questo si applica: sei connesso con la tua password, la scrittura di un pulsante passa direttamente dal cancello e registra te, e non c'è uscita per inattività. Un pannello che era connesso con un account operatore permanente, come un pannello doveva essere gestito prima dei PIN, funziona ancora e scrive ancora come quell'account. Non dare a un pannello condiviso un accesso del genere.

This is what Glass panel mode is: a Glass screen with `screens` set, on a machine that opens that address, with the people at it signing in by PIN or badge.

## Costruire

Chi possiede `dashboards.write` (gli amministratori) vede **Modifica** su una schermata Glass e **Nuova schermata Glass** nella barra. Durante la modifica:

- le schede sono inerti, quindi afferrare un pulsante per spostarlo non può premerlo;
- trascina una scheda su un'altra per metterla lì, oppure usa le frecce nella sua barra degli strumenti, che sono ciò che ha un telefono, perché un touchscreen non avvia un trascinamento;
- trascina l'angolo per ridimensionare: la larghezza si aggancia a una colonna su dodici, l'altezza a una riga;
- l'ingranaggio modifica la scheda, il pulsante copia la duplica, la croce la elimina;
- **Impostazioni** sono il nome, a chi viene offerta, per chi si apre per prima, i suoi schermi fisici e il suo posto nel selettore.

Nulla viene salvato finché non premi **Salva**. **Annulla** butta via le modifiche. Un `409` al salvataggio significa che qualcuno ha salvato prima: la pagina offre di caricare la sua.

**Esporta** (accanto a Modifica) salva la schermata Glass sullo schermo come file, e **Importa** (nella barra accanto a Nuova schermata Glass, per chi possiede `dashboards.write`) ne carica una in questa installazione, così uno schermo è un dato del cliente e si sposta tra installazioni senza che nessuno lo ricostruisca. Vedi [File di schermo](/it/iot/screen-file/).

## Layout

| Larghezza | Colonne | Una scheda di `w` occupa |
|---|---|---|
| Oltre 1100 px | 12 | `w` |
| Da 700 a 1100 px | 6 | metà di `w`, arrotondata per eccesso |
| Da 480 a 700 px | 2 | una, o entrambe quando `w` supera 4 |
| Sotto 480 px | 1 | tutto |

Le righe sono alte 76 px con uno spazio di 16 px nei layout larghi. Su un telefono una scheda è alta quanto il suo contenuto con un minimo dato dalle sue righe, così nulla viene tagliato. Il selettore scorre lateralmente al proprio interno e la pagina non lo fa mai.

## Su un telefono

L'interfaccia web si installa su un telefono e si apre senza connessione. È la stessa pagina con un manifest, icone e un service worker, servita da HotLoop stesso, quindi non c'è nulla da costruire e nulla da installare sul server.

**Installarla.** Su Android, il menu di Chrome ha **Installa app**. Su un iPhone, il foglio Condividi di Safari ha **Aggiungi alla schermata Home**. Si apre a schermo intero, con il nome dello stabilimento, e su Android una pressione prolungata sulla sua icona offre Allarmi e Glass. Un browser installa una pagina ed esegue un service worker solo su **https**, o su `localhost`. Su un semplice indirizzo `http://` di uno stabilimento HotLoop si apre ancora in una scheda esattamente come sempre, ma non può essere installato e non funzionerà offline. Metti un certificato davanti per i telefoni (l'ingress o il reverse proxy che hai già). Il browser ti dice perché non installa: strumenti per sviluppatori di Chrome, Application, Manifest.

**Che cosa conserva.** La pagina stessa, e l'ultima risposta alle letture che una persona guarda: l'elenco degli allarmi, le schermate Glass, le letture e gli stati delle entità, i dispositivi e i tag, lo stato, l'albero delle apparecchiature e la board. Finché la pagina è aperta e connessa le richiede una volta al minuto così c'è qualcosa a cui aprirsi, e non mentre il telefono è in tasca. Aprila senza connessione e la pagina si carica, l'elenco degli allarmi e le schermate Glass mostrano ciò che il telefono ha visto l'ultima volta, e una barra in fondo lo dice, con l'ora:

```
Offline. This is what this phone last saw as of 10/22/2026, 05:42:23. Nothing you
do here is sent until the connection is back.
```

Quando la connessione torna, entro pochi secondi, la barra sparisce, la schermata si aggiorna con risposte in tempo reale e il flusso in tempo reale si riconnette.

**Offline e mai connesso.** Un telefono che ha l'app ma non è connesso (non lo è mai stato, o è uscito, il che svuota ciò che aveva conservato) non ha nulla da mostrare senza connessione, quindi mostra la schermata di accesso e dice perché: HotLoop non risponde da qui, e continua a provare. Nel momento in cui HotLoop risponde, la pagina si ricarica da sola nell'accesso vero. Non mostra mai un'app senza nulla dentro.

**Che cosa non fa mai.** Nulla che cambi qualcosa viene inviato da una pagina offline. Una scrittura, che sia un valore a un tag, uno script, una ricetta o un riconoscimento, viene rifiutata prima di lasciare la pagina, con il motivo:

```
You are offline, so nothing was sent. Everything here is as of 10/22/2026, 05:42:23.
Try again when the connection is back.
```

Il service worker non risponde a una scrittura, non la conserva e non la mette in coda, e non ha sincronizzazione in background. Un comando a un'apparecchiatura viene inviato solo da una persona che guarda una risposta in tempo reale, e un pulsante premuto senza connessione non resta in attesa da qualche parte per partire più tardi. Riconoscere da una notifica è una cosa separata e richiede la rete allo stesso modo: l'app ntfy preme il proprio pulsante.

**Che cosa non conserva.** Il flusso in tempo reale, gli andamenti e la cronologia, il registro di bordo, le impostazioni, gli utenti, la politica di escalation e qualsiasi cosa riguardi le notifiche. Alcuni sono troppo grandi e diversi ogni volta per valere la pena di essere conservati, e altri contengono cose (gli argomenti ntfy delle persone, gli account) che non appartengono alla cache di un telefono, quindi quelle schermate richiedono che HotLoop risponda.

**Sul telefono.** Ciò che viene conservato vive nell'archiviazione cache del browser di quel telefono, al massimo 200 risposte, scartando prima le più vecchie. **Uscire lo svuota**, e lo fa anche una sessione scaduta o revocata (il primo `401` lo svuota). Viene conservata solo una sessione connessa, quindi un telefono offline non si apre mai sui dati di qualcun altro. Una nuova versione di HotLoop ottiene una cache di pagine propria e quella vecchia viene eliminata; la pagina viene richiesta in tempo reale ogni volta che c'è connessione, quindi una nuova versione o uno stabilimento rinominato compare alla successiva apertura.

Lo stesso test toglie il server, per la pagina e il worker allo stesso modo, e ricarica: la pagina si apre, l'elenco degli allarmi e una schermata Glass mostrano ciò che è stato conservato, una scrittura a un tag e un Riconosci sono entrambi rifiutati, l'allarme è ancora non riconosciuto e l'audit delle scritture vuoto quando la connessione torna, e uscire svuota ciò che era stato conservato. Eseguito su hardware reale (2026-11-17), compresa l'installazione su un telefono vero, Safari su un iPhone, e il Wi-Fi di uno stabilimento vero che cade.

## Permessi

| Permesso | Visualizzatore | Operatore | Amministratore |
|---|---|---|---|
| `dashboards.read` | sì | sì | sì |
| `dashboards.write` | no | no | sì |

Leggere è di ogni ruolo, filtrato da `roles`. Scrivere è dell'amministratore. Ciò che una scheda può fare quando viene premuta sono i permessi della persona che preme: un visualizzatore vede un pulsante di scrittura disattivato, e il server lo rifiuterebbe se passasse oltre.

## L'API

| Metodo | Route | Permesso |
|---|---|---|
| `GET` | `/api/dashboards` | `dashboards.read` |
| `POST` | `/api/dashboards` | `dashboards.write` |
| `GET` | `/api/dashboards/{id}` | `dashboards.read` |
| `PUT` | `/api/dashboards/{id}` | `dashboards.write` |
| `DELETE` | `/api/dashboards/{id}` | `dashboards.write` |
| `GET` | `/api/dashboards/{id}/export` | `dashboards.read` |
| `POST` | `/api/dashboards/import` | `dashboards.write` |

Il riferimento con corpi ed errori è in [l'API HTTP](/it/iot/api/#glass). Ogni creazione, salvataggio ed eliminazione è a registro come evento `config` sul soggetto `dashboard:<id>`, così il registro di bordo dice chi ha cambiato ciò che mostra un pannello.

La tabella è `dashboards`, aggiunta nella migrazione 0023 per PostgreSQL, TimescaleDB e SQLite. Aggiunge soltanto ([Le migrazioni aggiungono soltanto](/it/iot/migrations/)). La riga della bacheca a muro viene creata dall'applicazione la prima volta che viene richiesta, non dalla migrazione, così un database ripristinato da un backup precedente alle schermate Glass la ritrova.

## Che cosa non c'è

- **Layout esatti al pixel.** Di proposito, vedi sopra. Se l'HMI di una macchina ha davvero bisogno di un controllo in un punto fisso, quella è una schermata costruita per quella macchina, e non è ciò che è questa.
- **Visibilità per scheda.** Una schermata Glass viene offerta ai ruoli; una scheda no. Due pubblici con schede diverse sono due schermate Glass.
- **Una mappa a tessere.** Vedi la scheda `map`.
- **Schermate Glass nell'Edge Relay.** Non ha interfaccia.
