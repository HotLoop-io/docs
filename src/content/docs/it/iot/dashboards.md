---
title: "HMI ad alte prestazioni e HMI web"
description: "Software HMI ad alte prestazioni e HMI web nel browser. HotLoop Glass funziona su un pannello, una parete e un telefono. Gratis, senza chiavi di licenza."
sidebar:
  label: "Glass"
---

Uno stabilimento con una schermata per postazione finisce con quaranta schermate che nessuno può cambiare senza un ingegnere. HotLoop Glass le sostituisce con pagine di schede che qualcuno del reparto costruisce una volta: indicatori, trend, elenchi di entità, un pulsante che avvia la pompa, una pianta con le temperature messe dove sono le zone. Costruiscine quante ne servono all'impianto. Dai ciascuna ai ruoli che ne hanno bisogno, o all'unica schermata su cui vive. La vecchia Bacheca è solo una di esse.

Glass è in HotLoop IoT, Edge e Gateway, e il Relay non ha interfaccia né schermate Glass. La modalità pannello Glass è costruita da questa pagina e da nient'altro: il resto della pagina si legge quindi com'è.

## HMI ad alte prestazioni, costruito per ISA-101

Le schermate affollate rallentano gli operatori. HotLoop Glass offre schermate operatore ad alte prestazioni e conformi a ISA-101 che restano calme quando la linea è piena di lavoro. [Parli con un ingegnere](https://hotloop.io/talk-to-an-engineer/).

## HMI ISA-101 che gli operatori leggono a colpo d'occhio

L'HMI ISA-101 è il modo per tenere pulita l'immagine. HotLoop Glass segue questa pratica, così il suo team vede lo stato della linea e non un muro di colori. [Provi HotLoop gratis](/it/iot/install/).

## HMI web e software HMI basato sul web nel browser

Smetta di costruire un client diverso per ogni postazione. HotLoop Glass è HMI web e software HMI basato sul web che si apre in un browser. [Provi HotLoop gratis](/it/iot/install/).

## HMI mobile e HMI nel browser sul dispositivo che ha già

L'HMI mobile e l'HMI nel browser sono la stessa schermata su un telefono, un tablet o un pannello. HotLoop Glass è quella schermata, ed è software HMI adattivo: un solo layout che si adatta da un PC a pannello a un telefono. [Scarichi HotLoop](/it/iot/install/) e apra Glass sul suo telefono.

## Perché una schermata Glass non comanda mai l'impianto e non ha mai bisogno di un layout per telefono

**Una scheda non comanda nulla.** La prima domanda di progetto per qualsiasi pagina di pulsanti è se la pagina sia un secondo modo di condurre l'impianto. Non lo è. Una scheda nomina un tag, un'entità, uno script o una ricetta, e il browser ne fa ciò che ne fa ogni altra schermata. Un pulsante di scrittura invia `POST /api/write`. I controlli di un'entità chiamano `POST /api/services`. Un pulsante di script apre la richiesta di esecuzione della schermata Script, e una scheda di ricetta apre il cassetto di applicazione della schermata Ricette. Ognuno ha la propria autorizzazione e incontra Safe writes: una schermata Glass non può quindi nemmeno essere un aggiramento. `dashboards.write` custodisce chi decide cosa sono i pulsanti. È una scelta da ingegnere, riservata all'admin per lo stesso motivo per cui scrivere uno script lo è.

Una schermata Glass salvata da un admin non fa quindi nulla finché un operatore non preme qualcosa. Ciò che fa la pressione è esattamente ciò che fa premere su qualsiasi altra schermata, fino alla riga di audit.

**Un layout è un flusso, non coordinate.** Le schede vanno in ordine di lettura. Ognuna dice quanto è larga su dodici colonne e quanto alta in righe, e non sa nulla di dove finisce. Hai dodici colonne su un PC da pannello, sei su un portatile con un'altra finestra accanto, due su un tablet e una su un telefono. Un layout di posizioni in pixel è giusto su una sola schermata. La modalità pannello Glass deve essere giusta su qualunque schermo abbia la macchina.

Nessuno costruisce quindi mai la versione per telefono, perché non ce n'è una.

**I salvataggi nominano la versione.** Due persone che modificano la stessa schermata Glass capita al cambio turno. Un salvataggio porta la `version` a cui è stato aperto. Uno vecchio viene rifiutato con un `409` che dice chi è arrivato prima. Senza questo, la seconda persona che preme Salva cancella il pomeriggio della prima, e nessuna delle due lo vede.

## Il modello dietro ogni schermata Glass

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

- **`id`** è composto da lettere minuscole, cifre, trattini e trattini bassi, e inizia con una lettera. È nell'indirizzo e non cambia mai, e `wall` è quello della bacheca a muro.
- **`kind`** è `cards`, oppure `wall` per la bacheca a muro.
- **`roles`** sono i ruoli a cui la schermata Glass viene offerta. Vuoto significa ogni ruolo. Chi possiede `dashboards.write` vede ogni schermata Glass qualunque cosa dica, perché deve poter riparare quella che nessun altro riesce ad aprire. Un ruolo a cui una schermata non viene offerta riceve un `404` per essa, per nome: un viewer non può scoprire cosa esiste chiedendo.
- **`homeFor`** sono i ruoli per cui si apre quando arrivano senza un indirizzo che chieda qualcosa. Un ruolo ne ha al massimo una, e la schermata Glass deve essere offerta ai ruoli di cui è la home.
- **`screens`** sono gli schermi fisici per cui è fatta. Un nome di schermo appartiene a una sola schermata Glass.
- **`position`** ordina il selettore, e le nuove schermate vanno per ultime.
- **`cards`** sono in ordine di lettura, fino a 60 per schermata Glass e 2 MB per tutte.
- **`version`** sale di uno a ogni salvataggio.

Una scheda ha un `id`, unico nella sua schermata Glass e creato dalla pagina. Ha un `type`, un `title` facoltativo, `w` (da 1 a 12) e `h` (da 1 a 8). Il suo `config` dipende dal tipo. Ometti `w` e `h` e viene usato il valore predefinito del tipo. Un config viene controllato rigorosamente: una chiave che il tipo non ha è un errore, e ciò che viene memorizzato ha tutti i valori predefiniti compilati. Una scheda che nomina un tag, un'entità, uno script o una ricetta che non esiste viene rifiutata al salvataggio della schermata Glass. Lo stesso vale per un pulsante su un tag non scrivibile, o il cui numero è fuori dall'intervallo del tag: il gate rifiuterebbe ogni pressione, e deve sentirlo chi costruisce, non chi preme.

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
| `machine` | Una macchina in un riquadro: il suo stato, la fase, il tempo di ciclo, da due a quattro letture e una piccola tendenza, e un tocco che apre la sua schermata | `running`, `fault`, `online`, `stage`, `clock`, `readings`, `trend`, `screen` | 3 x 3 |
| `bits` | Bit di allarme o di stato come una griglia compatta di celle con nome | `bits`, `tone` | 4 x 2 |
| `symbols` | Un'immagine di una macchina o di un processo: simboli collocati al pixel su uno sfondo, uniti da tubazioni, disegnati a partire dai loro tag | `image`, `width`, `height`, `symbols`, `pipes`, `view` | 8 x 5 |

Ecco cosa vale la pena sapere sulle schede non ovvie:

- **`button`** invia `value` del tipo con cui è stato salvato. Un numero è un numero, `true` è un booleano e una stringa è testo. `1` e `1.0` sono scritture diverse su un PLC e il gate decide dal tipo JSON: la scheda non trasforma quindi mai l'uno nell'altro. `confirm` è attivo salvo che venga disattivato, e la scheda chiede allora «questo comanda un'apparecchiatura reale» con il valore attuale e un motivo che va nella traccia di audit (`Glass screen <id> / <card>` se lasciato vuoto). Disattivarlo è una decisione da ingegnere per un pannello in cui tenere premuto il pulsante è il punto. Il «Conferma prima di scrivere» della schermata Impostazioni lo riattiva.
- **`alarms`** elenca gli allarmi dell'intero impianto salvo che tu lo punti altrove. `devices` è un elenco di id di dispositivi. `equipment` è un elenco di id di nodi di apparecchiatura da `GET /api/equipment`. Un nodo può stare a qualsiasi livello: un sito, un'area, una linea o una cella. Un nodo rappresenta ogni dispositivo collocato a quel nodo o sotto di esso: la pagina di un'area mostra quindi gli allarmi dell'area e di nessun altro. Con entrambi, un allarme viene elencato quando è su uno dei due. Omettili, o lasciali vuoti, e la scheda è l'intero impianto, che è ciò che faceva ogni scheda salvata prima di questi campi. Il limite conta ciò che resta dopo il filtro, e `outstanding` scarta comunque ciò che è tornato alla normalità ed è stato riconosciuto. Una scheda limitata a un posto senza allarmi dice «qui», così nessuno la legge come un impianto tranquillo. Una scheda la cui apparecchiatura è stata nel frattempo cancellata lo dice invece di mostrare un elenco vuoto. L'apparecchiatura viene memorizzata come id del nodo: rinominare o spostare un nodo non rompe quindi mai la scheda. HotLoop rifiuta la schermata Glass al salvataggio quando un dispositivo o un nodo non c'è. Nel costruttore digiti il percorso (`Plant 2 / Scrubbers / Kettle 3`) e lui tiene l'id. Questa scheda legge l'albero, quindi un ruolo ha bisogno di `equipment.read`, che operator e viewer hanno.

```json
{
  "id": "kettle-alarms", "type": "alarms", "title": "Scrubber alarms", "w": 6, "h": 3,
  "config": { "outstanding": true, "limit": 10, "equipment": [14], "devices": ["oven-1"] }
}
```

- **`trend`** disegna la finestra che hai chiesto, che termina adesso, e non solo l'arco che le letture hanno coperto. `minutes: 480` è un asse delle ultime otto ore, con un segno a ogni ora piena nel fuso orario di chi guarda. Un tag che non si è mosso è una linea piatta alla sua ultima lettura valida. È l'aspetto di un mulino fermo o di una valvola chiusa. Lo storico conserva una lettura solo quando un valore supera la sua banda morta, quindi una finestra può contenere una lettura, o nessuna. Nulla sulla linea è inventato. Ciò che il tag aveva all'inizio della finestra è la sua ultima lettura valida prima di essa (`GET /api/history` lo dice con `carry=true`). La linea è quel valore dall'inizio della finestra alla prima lettura al suo interno. Dopo l'ultima lettura, è mantenuta fino all'ultima volta in cui si è avuta notizia del tag, e mai oltre adesso. Non c'è alcuna linea prima della prima lettura che qualcuno abbia. Un tag la cui ultima lettura prima della finestra era errata non ha alcun riporto, perché ciò che aveva non è noto. Una serie di letture errate è un buco, come sempre. Una lettura sola è una linea fino ad adesso, o un punto se non c'è dove tracciarla.

La legenda nomina ogni linea con il nome proprio del tag, lo stesso nome che mostra la scheda numerica, senza il dispositivo davanti. Due linee con lo stesso nome da dispositivi diversi mantengono gli id completi, così puoi distinguerle. `labels` è un oggetto facoltativo da un tag di `tags` al testo che vuoi al suo posto, da 1 a 80 caratteri. HotLoop rifiuta un'etichetta per un tag che non è tracciato. Il tooltip al passaggio mostra sempre l'id completo accanto all'etichetta.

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

- **`camera`** carica l'indirizzo nel browser e non sul server. Ogni ruolo che apre la schermata Glass può leggere il config di una scheda. HotLoop rifiuta quindi un indirizzo con un login o un token al salvataggio della schermata Glass. Usa un indirizzo sulla rete dello stabilimento che non ne richieda, o un proxy che aggiunga il login. Un fotogramma fisso viene richiesto di nuovo ogni `refreshSec` secondi con un parametro di query `_hl`, così il browser non mostra per sempre il primo.
- **`map`** è un'immagine con dei marcatori. L'immagine è un indirizzo http(s), o una caricata nella scheda (png, jpeg, webp o gif, fino a 500 KB, memorizzata nella scheda). I marcatori sono tag, collocati in percentuale della larghezza e dell'altezza dell'immagine: restano dove sono stati messi a qualsiasi dimensione. È una pianta e non una mappa stradale. Una mappa a tessere richiede un server di tessere su internet, e il PC da pannello di uno stabilimento di solito non ne raggiunge nessuno.
- **`setpoint`** serve per un numero che qualcuno digita, come una temperatura, una velocità o un livello. Il campo conosce l'unità del tag (o il `unit` della scheda) e i suoi limiti. I limiti sono `min` e `max` insieme, oppure l'intervallo proprio del tag quando la scheda non ne dà. Una scheda può solo restringere l'intervallo del tag e mai allargarlo. Safe writes rifiuta un valore fuori dall'intervallo del tag qualunque cosa dica una scheda. HotLoop rifiuta una scheda che ne offre di più al salvataggio della schermata Glass. Rifiuta anche una scheda su un tag che contiene testo o un interruttore, e un `button` copre quelli. Fuori dai limiti, fuori dallo `step` o non un numero, l'inserimento lo dice sotto il campo e **Set** resta disattivato. ****Set** chiede prima, con il valore attuale e un motivo per la traccia di audit. Salta la domanda solo quando la scheda è stata costruita con `confirm` disattivato e le Impostazioni non lo riattivano. Poi passa da `POST /api/write`, con lo stesso interruttore generale di scrittura, lo stesso flag scrivibile, lo stesso permesso di ruolo e la stessa riga di audit di ogni altra scrittura. La scheda aspetta poi che la lettura del dispositivo mostri il valore. Osserva per altri due secondi e dice cosa tiene il dispositivo:
- «Riletti 70 C dal dispositivo: è il valore inviato».
- «Il dispositivo ha preso 70 C e poi li ha cambiati in 60 C», quando il PLC ha preso la scrittura e l'ha ritirata al suo limite.
- «Il dispositivo riporta 60 C, non 70 C», quando la lettura non l'ha mai mostrato.

La riga «nel dispositivo adesso» è sempre la lettura dal vivo. Mostra anche un programma PLC che riscrive il valore più tardi. Finché il dispositivo non ha una lettura valida, perché un PLC è spento o irraggiungibile, il campo e Set sono disattivati. La scheda dice che il dispositivo non risponde: una scrittura verrebbe solo rifiutata.

- **`symbols`** è un'immagine di una macchina. `width` e `height` sono la dimensione propria della pagina in pixel (800 per 450 se omessi). `image` è uno sfondo facoltativo, un indirizzo http(s) o un'immagine caricata nella scheda, come per `map`. `symbols` è un elenco di cose collocate al pixel dall'angolo in alto a sinistra: `{"id": "p1", "type": "pump", "x": 120, "y": 300, "tag": "plc/bPumpRun"}`. La pagina è disegnata come un'unica immagine scalata: ogni simbolo mantiene quindi il suo posto a qualsiasi dimensione della scheda e su un telefono. I tipi sono:
- `pump`, `motor` e `fan`, che girano finché il tag è attivo.
- `valve`, aperta o chiusa.
- `tank`, riempito tra `min` e `max`, o l'intervallo del tag, o da 0 a 100.
- `heater` e `lamp`, accesi finché attivi.
- `pipe`, dove ciò che c'è dentro si muove finché il suo tag facoltativo è attivo.
- `readout`, il numero, con `unit` e `decimals`.
- `label`, testo fisso.

`invert` legge un tag al contrario. Il `tone` di una lampada (`ok`, `warn`, `bad` o `info`) è il colore in cui si accende. Una lampada di marcia è verde e una lampada di guasto è rossa, e il tag dice solo quando è accesa.

Qualsiasi simbolo può portare due regole che leggono un tag. `show` lo fa comparire solo finché la regola vale (`"show": {"tag": "plc/bDoorOpen", "op": "off"}`). Finché non vale, il simbolo non viene disegnato. Il costruttore lo mostra attenuato così si può ancora scegliere. `colors` ha fino a quattro regole, ognuna con un `tone` (`ok`, `warn`, `bad` o `info`). La prima che vale dipinge il simbolo in quel tono, qualunque cosa dica il suo tag. Quando nessuna vale, viene disegnato com'era. Una regola è `tag`, un `op` e, per i confronti che ne hanno bisogno, un `value`. Gli op sono `on` (il tag non è 0, il predefinito), `off`, `eq`, `ne`, `gt`, `ge`, `lt` e `le`. Una regola il cui tag non ha una lettura valida non vale e non nasconde nulla: una connessione persa non fa quindi mai sparire un simbolo. Una regola può anche combinare regole. `{"all": [...]}` vale finché valgono tutte, e `{"any": [...]}` vale finché ne vale una, come l'AND e l'OR di un PLC. Si annidano fino a tre livelli e otto parti, e non hanno un tag proprio. Un tag perso fa sì che un `all` non valga, e un `any` vale grazie alle altre. Una lampada può portare una regola `lit` al posto del suo tag. Usala per una lampada accesa da un confronto o da una combinazione (`"lit": {"tag": "plc/Mode", "op": "eq", "value": 3}`), e non ha allora bisogno di alcun tag. I tag delle regole sono tag che la schermata nomina: un file di schermata li elenca quindi e li sposta con il resto.

Un simbolo dice il suo stato a parole oltre che a colori, con una didascalia e un titolo. Viene disegnato in rosso o caldo quando il suo tag è in allarme o ne è tornato. È attenuato con «nessuna lettura» quando il tag non ha una lettura valida. Il movimento si ferma quando la persona ha chiesto al proprio sistema di averne meno. HotLoop disegna i simboli per HotLoop, e nessuno è preso in prestito. Un simbolo con un tag apre quel tag quando viene cliccato, come una puntina su una pianta. Non comanda nulla: metti quindi accanto una scheda `setpoint` o `button` per quello. Nel costruttore sposti un simbolo con il puntatore o con i tasti freccia (Maiusc sposta di dieci pixel), oppure dai i suoi pixel con un numero.

**Simboli di processo e tubazioni.** Una scheda di simboli è anche un P&ID. Oltre ai tipi sopra, colloca `controlvalve`, `checkvalve`, `compressor`, `heatexchanger`, `filter`, `vessel`, `flowmeter`, `instrument`, `junction`, `source` e `sink`. Un `instrument` è un fumetto ISA: il suo `label` sono le lettere, e mostra il numero del suo tag. Un simbolo ha `rot` (`90`, `180` o `270`) per ruotarlo di un quarto alla volta attorno al suo centro. Il testo non ruota. La maggior parte dei simboli ha punti di connessione. Una pompa ha `in` e `out`. Un serbatoio ha `top`, `bottom`, da `left-1` a `left-3` e da `right-1` a `right-3`. Una valvola ha `w` ed `e`. Una tubazione ne unisce due:

  ```json
  "pipes": [
    { "id": "tank-out", "from": { "symbol": "tank-1", "port": "bottom" },
      "to": { "symbol": "p1", "port": "in" }, "medium": "water", "tag": "plc/Flow" }
  ]
  ```

  Viene memorizzato solo ciò che è unito. La pagina calcola il percorso ovunque disegni la tubazione: usa angoli retti, lascia spazio attorno a ogni simbolo e fa meno curve che può. Una tubazione esce da un simbolo nella direzione in cui guarda il suo punto di connessione. Sposta un simbolo e le sue tubazioni si ritracciano mentre si muove, nel costruttore e in un file salvato. Un T è un simbolo `junction` con tre tubazioni (i suoi punti `n`, `e`, `s` e `w` sono tutti al suo centro). Nel costruttore, rilasciare una tubazione su un'altra la divide con una giunzione per te.

`medium` è uno tra `process` (il predefinito), `water`, `wastewater`, `fuel`, `oil`, `air`, `steam`, `gas`, `chemical`, `coolant`, `hydraulic`, `vacuum`, `nitrogen`, `power` o `signal`. Ognuno ha il suo colore. Signal e power hanno anche un proprio motivo di linea: il colore non distingue quindi mai da solo due tubazioni. `tag` (con `invert`) dice quando il mezzo si muove nella tubazione, da `from` a `to`. `flow` lo dice con una regola, le stesse regole usate da `show` e `colors` di un simbolo. Una tubazione con nessuno dei due viene disegnata piena e ferma. `label` è fino a 24 caratteri lungo la tubazione. Una tubazione tiene un tag o una regola, non entrambi, e una pagina ha fino a 120 simboli e 240 tubazioni.

**La barra degli strumenti.** Ogni scheda di simboli ha una barra degli strumenti in alto a destra, quando è visualizzata e quando è costruita. Ha zoom avanti, zoom indietro, adatta la pagina, la mini-mappa e la vista ad alte prestazioni. Lo zoom si fa anche con Ctrl e la rotella, o con `+`, `-` e `0` sulla pagina. Una rotella semplice continua a scorrere la schermata Glass. Trascina la pagina per spostarla. Una volta ingrandita, la mini-mappa mostra l'intera pagina con una cornice dove ti trovi. Premi o trascina su di essa per andarci.

La vista ad alte prestazioni è la pagina grigia ISA-101. Disegna apparecchiature grigie e tubazioni grigie. In marcia o aperto ottiene un riempimento più scuro invece del verde. Il mezzo della tubazione compare come un codice breve accanto (W per acqua, S per vapore, SIG per segnale). Il colore compare solo su ciò che è in allarme o dipinto da una regola. `view` impostato su `hp` fa aprire la pagina in essa. La barra degli strumenti cambia in entrambi i sensi per chi guarda, e nulla viene memorizzato per questo. Il flusso è animato solo quando la persona non ha chiesto al proprio sistema meno movimento.

- **`machine`** è una macchina su una scheda, così quaranta macchine sono quaranta tessere e non quattrocento schede. Il titolo della scheda è il nome della macchina. Il suo stato è il primo che si adatta, in quest'ordine. È in **guasto** quando la regola `fault` vale, e **offline** quando una regola `online` data non vale. È **in marcia** quando la regola `running` vale oppure, senza regola `running`, quando la fase è sopra zero. Altrimenti è **inattiva**. Una macchina di cui nessuno ha ancora sentito nulla è inattiva, il che si disegna con calma e non come un errore. Un tag senza lettura valida non mette mai una macchina in guasto né offline. Le regole sono le regole dei simboli: `tag`, `op`, `value`, e `all` o `any` di esse. La stessa regola che accende una spia dice quindi che una macchina è in marcia.

`stage` è un tag, e `names` abbina il numero della fase, come testo, al suo nome. Un esempio è `{"tag": "dryer-5/stage", "names": {"1": "Freeze"}}`. Un numero senza nome si legge «Fase 3» nella lingua della persona, e zero si legge come nessuna fase. `clock` è il tempo nel ciclo, da un tag `hours`, `minutes` e `seconds` (uno qualsiasi), e compare come `3:25` mentre un ciclo è in corso. I registri di una macchina inattiva tengono il suo ultimo ciclo, quindi non ne mostra alcuno.

`readings` sono fino a sei numeri. Ognuno ha un `tag`, un `label` (mai il nome grezzo del tag) e una `unit` e dei `decimals` facoltativi. Altrimenti si applica l'unità propria del tag. `invalid` elenca i valori che un dispositivo invia per «nessun sensore», come il 2519 che invia una termocoppia che legge aperta su alcuni PLC. `min` e `max` danno l'intervallo credibile: una lettura fuori dall'uno o dall'altro compare come un trattino. Vale lo stesso per una lettura senza lettura valida, e un valore sentinella non viene mai letto come una temperatura.

`trend` è una piccola linea di un tag sotto le letture. Accetta `tag` e `minutes` (da 5 a 10080, 60 se omesso). `screen` è l'id della schermata Glass che un tocco apre. HotLoop non lo cerca al salvataggio della schermata, perché le schermate si salvano in qualsiasi ordine. Una schermata mancante, o non offerta a questa persona, lascia la tessera senza il collegamento. Su un display a muro (sotto) una tessera non è un collegamento.

Una tessera non comanda nulla: non nomina quindi alcun tag di scrittura. La sua tipografia è dimensionata dalla larghezza propria della tessera e, su un display a muro, anche dalla sua altezza: una tessera si legge così allo stesso modo su un telefono e su un televisore. Ecco una scheda macchina intera:

```json
{
  "id": "d5", "type": "machine", "title": "Dryer 5", "w": 3, "h": 3,
  "config": {
    "running": { "tag": "dryer-5/cycle_running" },
    "fault": { "tag": "dryer-5/fault" },
    "stage": { "tag": "dryer-5/stage", "names": { "1": "Freeze", "2": "Dry" } },
    "clock": { "hours": "dryer-5/cycle_02", "minutes": "dryer-5/cycle_01" },
    "readings": [
      { "tag": "dryer-5/ice_bank_01", "label": "Ice bank 1", "unit": "°F", "decimals": 0, "invalid": [2519] },
      { "tag": "dryer-5/chamber_vac", "label": "Vacuum", "decimals": 2 }
    ],
    "screen": "dryer-5"
  }
}
```

- **`bits`** è una parola di allarme o di stato come bit con nome, fino a 64. Ogni voce ha un `tag` e un `label`. L'etichetta è il suo nome completo, che è il tooltip della cella e ciò che dice un lettore di schermo. Un `short` facoltativo di al massimo sei caratteri è ciò che mostra la cella, o il suo numero se omesso. Una cella è accesa finché il suo tag è attivo, nel `tone` della scheda: `bad` (il predefinito), `warn`, `ok` o `info`. La cella dice «acceso» o «spento» a parole oltre che a colori. `invert` legge un bit al contrario. Un bit senza lettura valida è spento con un bordo tratteggiato, e non è né acceso né un errore. Sotto la griglia, la scheda dice quanti sono attivi e nomina i primi tre.
- **Un numero non viene mai tagliato.** La scheda `value` dimensiona il suo numero alla larghezza della scheda: `-1234.56` e `12345` si leggono quindi interi in una scheda stretta, e l'unità conta nella larghezza.
- **`markdown`** è costruito in nodi DOM e mai in HTML: nulla di ciò che vi si digita può diventare markup o script. Un link è `[text](https://...)` oppure `[text](screen:dryer-5)`. Il secondo apre un'altra schermata Glass dentro HotLoop, e l'id dopo `screen:` è un id di schermata. È un link solo dove quella schermata viene offerta a quella persona, e non su un display a muro. Altrove si legge come le sue parole.
- **`gauge`, `value`, `map`, `setpoint`** mostrano «non più su questo gateway» se il loro tag viene cancellato dopo il salvataggio della schermata Glass. Non vedi mai un quadrante che non si muove mai.

## La scheda pannello

Una scheda `panel` è un'intera schermata operatore disegnata come l'ha disposta un ingegnere. Gli elementi sono collocati in un riquadro (testo, pulsanti, interruttori, campi, barre, immagini, altri riquadri), ciascuno con i colori, il testo e la visibilità che seguono l'impianto. Pressioni, rilasci e inserimenti fanno cose. È ciò che diventa un progetto Perspective quando arriva ([Importazione Perspective](/it/iot/perspective-import/)), ed è comunque una scheda. Un file di schermata la porta, i ruoli che possono aprire la schermata Glass la vedono, e una scheda non comanda nulla da sé. Ogni scrittura che un pulsante fa è un `POST /api/write` a nome di chi ha premuto, e incontra lo stesso gate.

La configurazione conserva il testo che le persone hanno scritto, così un file schermata si legge come la schermata da cui viene:

* `width`, `height`: il riquadro in cui sono collocati gli elementi, scalato allo schermo.
* `root`: un riquadro. Un riquadro colloca i suoi figli per frazione (`mode` percent, `pos` x, y, w, h da 0 a 1) o al pixel (`fixed`). I tipi di elemento sono `box`, `text`, `button`, `toggle`, `input`, `number`, `image`, `bar`, `alarms`, `alarmlog`, `view`, `spark`, `flow` e `alarmbanner`.
* `props`: ciò che l'elemento mostra (`text`, `enabled` e `style`, tra gli altri). Uno stile è una lista consentita di proprietà CSS senza indirizzi dentro.
* `bind`: una proprietà e l'espressione che la guida, per esempio `"style.backgroundColor": "if(tag(\"[edge]M1/Sts_Run\"), \"#D7E5DC\", \"#E1E5E7\")"`. Il linguaggio di espressioni ha `tag`, `if`, `isGood`, `getBit`, `numberFormat`, `toStr`, `replace`, `now`, `dateExtract`, `dateFormat`, `upper`, `isAuthorized` e qualche altro. Ha gli operatori `+ - * / % = != < <= > >= && || !`. Legge `{view.params.x}`, `{view.custom.x}`, `{page.props.path}` e `{session.props.auth.user.userName}`. Un tag senza lettura valida è un valore non valido, e `isGood` lo distingue.
* `on`: un evento (`action`, `press`, `release`, `cancel`, `leave`, `startup`, `shutdown`) e il gestore. Il gestore è un piccolo Python con assegnazione, `if`, `for`, `def`, chiamate, liste, dizionari, slice, e gli operatori aritmetici e sui bit. Legge e scrive tag, apre e chiude popup, naviga, controlla i livelli di sicurezza della persona e interroga gli allarmi. Un gestore che chiama qualsiasi altra cosa non può essere salvato.
* `params`, `custom`: i parametri del pannello e i suoi valori propri, ciascuno con un'espressione che lo tiene aggiornato. Un frontale prende i suoi parametri da ciò che lo ha aperto.
* `path`, `route`, `hidden`, `popup`, `docks`: l'indirizzo di cui il pannello è una pagina, se il selettore lo elenca, come si apre un popup, come lo aprono gli altri e i pannelli disegnati lungo il suo alto e il suo basso.
* `spark`: un piccolo trend di un tag dallo storico, che termina alla lettura che la pagina tiene adesso. Accetta `props.tag` o un binding su `tag`, più `minutes`, `step`, `min`, `max`, `threshold`, `color`, `unit` e `format`.
* `flow`: una pista che si muove finché il suo binding `active` è vero (`direction` 1 o -1, `thickness`, `color`). È ferma quando il binding è falso, e ferma per una persona che chiede al proprio dispositivo meno movimento.
* `alarmbanner`: il peggiore allarme in corso, con la sua priorità per numero e forma oltre che per colore, il conteggio a ogni priorità, e Riconosci per chi possiede `alarms.ack`. `readOnly: true` toglie il pulsante, per una bacheca a muro.
* `themes`: le proprietà personalizzate CSS che gli stili di un pannello leggono come `var(--name)`, un insieme per `light` e uno per `dark`, applicati quando la persona cambia tema. Un pannello con un solo insieme lo disegna in entrambi.
* `phone`: il `path` del pannello che uno schermo largo meno di 700 pixel disegna al suo posto, disposto per un telefono alla sua dimensione naturale.
* `tags`: quale dispositivo è ogni provider di tag. `[edge]A/B` è il tag `A/B` sul dispositivo che `tags.edge` nomina: spostare un pannello su un altro PLC è quindi una sola voce (`remap.devices`).

Il salvataggio analizza tutto e nomina ogni problema per elemento. Una schermata pannello può arrivare a 4 MiB con le sue immagini dentro.

## La bacheca a muro mantiene ogni indicatore che hai già fissato

La bacheca a muro è la schermata Glass `wall`, di tipo `wall`. C'è sempre e non si può cancellare, e non ha schede. I suoi indicatori sono i tag fissati sulla schermata Bacheca, conservati nell'impostazione propria della bacheca dove sono sempre stati. `GET` e `PUT /api/board`, l'indirizzo `#board`, il selettore dei fissaggi e il trascinamento per disporre sono intatti.

Essere una schermata Glass le dà il selettore e le assegnazioni. È la prima pillola di ogni schermata Glass, e anche la Bacheca ha la barra. Può essere offerta ad alcuni ruoli, essere la home di un ruolo ed essere quella di uno schermo fisico. Un televisore a parete apre `/?screen=wall-tv` e ottiene la Bacheca senza intestazione né schede.

## Ruoli e schermi

**Per ruolo.** `roles` decide a chi viene offerta una schermata Glass, e `homeFor` decide dove atterra un ruolo. Un operatore la cui home è `line-2` apre HotLoop sulla Linea 2. Con un frammento di URL nell'indirizzo (`#alarms`), la pagina si apre dove dice l'indirizzo.

**Per schermo.** Uno schermo è un display fisico. Apri HotLoop su `/?screen=<name>` e mostra la schermata Glass il cui `screens` ha quel nome. Non ha intestazione né schede, e ha bersagli tattili più grandi. Nessuno che passa davanti a un PC da pannello ha bisogno di una via d'uscita dalla pagina. Un nome che nessuna schermata Glass ha lo dice e non mostra mai qualcos'altro.

**Un display a parete si adatta al suo schermo.** Su una schermata aperta in questo modo le schede condividono tutta l'altezza del display, quindi una dashboard costruita per una TV 1920 x 1080 è la stessa dashboard su una 3840 x 2160, senza scorrimento: le righe sono fette uguali dello schermo, la `h` di una scheda dice quante fette occupa, e il testo di un riquadro macchina, di una griglia di bit e di una scheda numero è dimensionato in base alla scheda, così una scheda si legge altrettanto bene in fondo alla stanza quanto quella accanto. Metti per prima la scheda degli allarmi e sta in alto. Aggiungi `&theme=dark` all'indirizzo (`/?screen=wall-tv&theme=dark`) per un display scuro ad alto contrasto; il display lo ricorda, quindi l'indirizzo lo richiede una volta, e `&theme=light` lo ripristina. Nulla su un display a parete è un link o un pulsante, quindi un riquadro lì non apre un'altra schermata.

**Un pannello fa accedere le persone, non sé stesso.** Senza nessuno connesso mostra un solo campo «PIN o badge». Un operatore digita il suo PIN o scansiona il suo badge, e il pannello apre la schermata Glass. Un lettore a emulazione di tastiera digita il badge nel campo. Il suo nome e un pulsante **Esci** stanno nell'angolo, dato che l'intestazione che li mostrerebbe non c'è più. Ogni scrittura che un pulsante di quella schermata Glass fa passa da Safe writes a nome di quella persona. La traccia di audit e il Registro la nominano: «olga ha scritto 250 in line-02/Speed», non «panel-3». Dopo quindici minuti in cui nessuno tocca lo schermo (un'impostazione), il pannello la disconnette e torna al campo. Una scrittura inviata dopo viene rifiutata. Un admin dà a ogni persona un codice in **Impostazioni, Utenti**. Cos'è un badge, come viene memorizzato il codice e cosa non fa sono in [Autenticazione e utenti](/it/iot/authentication/#pannelli-kiosk-pin-o-badge-e-disconnessione-per-inattività).

Sul tuo computer nulla di questo si applica. Accedi con la tua password, la scrittura di un pulsante passa direttamente dal gate e registra te, e non c'è disconnessione per inattività. Un pannello connesso con un account operatore permanente, come si doveva far girare un pannello prima dei PIN, funziona ancora e scrive ancora come quell'account. Non dare a un pannello condiviso un login del genere.

Questa è la modalità pannello Glass: una schermata Glass con `screens` impostato, su una macchina che apre quell'indirizzo, con le persone che vi accedono con PIN o badge.

**Un pannello digita senza tastiera.** Il browser di un PC da pannello è Firefox in modalità kiosk su Linux, e non disegna alcuna tastiera. Un touch screen senza nulla collegato non può accettare un PIN o un setpoint. Quando tocchi un campo, HotLoop disegna quindi una tastiera lungo il fondo dello schermo:

- un **tastierino PIN** all'accesso, presente non appena il pannello chiede un PIN (un codice sbagliato lo riporta). Il PIN compare come puntini, e ogni cifra, zero iniziale compreso, viene conservata come digitata - un **tastierino numerico** per un setpoint, una casella numerica e qualsiasi campo che accetti un numero, con un tasto del segno dove è permesso un numero negativo e una virgola decimale dove lo è una frazione. Tiene il numero entro il min e il max del campo. Una cifra che lo porterebbe oltre il massimo viene rifiutata e il tastierino dice qual è il limite. Invio su un numero fuori intervallo resta aperto e lo dice. Il primo tasto dopo l'apertura del tastierino su un numero sostituisce quel numero, così un setpoint è tocca, digita, Invio - una **tastiera** per il testo, con le lettere della lingua della pagina. Tedesco, francese, spagnolo, italiano, norvegese, vietnamita, bulgaro e greco hanno la propria. Aggiunge una pagina di numeri e simboli per nomi e indirizzi di tag, Maiusc e un Backspace tenuto premuto

Il tastierino non copre mai il campo in cui si digita. Una finestra di dialogo o l'accesso si restringe nello spazio sopra di esso. Una pagina fa scorrere il campo fuori dal tastierino. Un pannello, che non scorre, viene sollevato quanto basta. Invio fa ciò che fa Invio su una tastiera (una finestra preme il suo pulsante principale, un modulo invia), poi chiude il tastierino. Lo fanno anche Esc, il tasto di chiusura e un tocco fuori, e un tocco sul campo lo riporta. Una tastiera fisica funziona come sempre con il tastierino aperto, e il tastierino segue ciò che digita.

Il tastierino compare su ogni pannello e su qualsiasi touch screen senza mouse. Su un telefono o un tablet serve per numeri e PIN, perché la tastiera propria del telefono è migliore per il testo. Su un computer con un mouse resta lontano. È attivo salvo che lo disattivi, **per schermo**. **Impostazioni, Tastiera su schermo** sceglie Automatica, Sempre (anche un mouse lo fa comparire) o Disattivata per lo schermo che hai davanti. L'indirizzo di un pannello può dirlo apertamente, ed è così che ogni pannello si distingue dal successivo: `/?screen=press&keys=off`, o `keys=always`. L'indirizzo vince sulla scelta memorizzata. Un campo che non deve mai avere il tastierino porta `data-osk="off"`, e `data-osk="pin"` o `data-osk="number"` sceglie il tastierino per un campo che la pagina disegna.

La tastiera ha lettere per gli alfabeti latino, cirillico e greco. Su un pannello in arabo, hindi, giapponese, coreano o cinese i tasti sono comunque quelli latini. Una persona che scrive in quella scrittura usa una tastiera fisica. Numeri e PIN sono gli stessi in ogni lingua.

## Costruisci una schermata Glass nel browser, senza file da modificare

Chi possiede `dashboards.write` (gli amministratori) vede **Modifica** su una schermata Glass e **Nuova schermata Glass** nella barra. Durante la modifica:

- le schede sono inerti, quindi afferrare un pulsante per spostarlo non può premerlo - trascina una scheda su un'altra per metterla lì, oppure usa le frecce della sua barra degli strumenti, di cui un telefono ha bisogno perché un touch screen non avvia un trascinamento - trascina l'angolo per ridimensionare, e la larghezza si aggancia a una colonna su dodici e l'altezza a una riga - l'ingranaggio modifica la scheda, il pulsante copia la duplica e la croce la cancella - **Impostazioni** è il nome, a chi viene offerta, per chi si apre per prima, i suoi schermi fisici e il suo posto nel selettore

Nulla viene salvato finché non premi **Salva**, e **Scarta** butta via le modifiche. Un `409` al salvataggio significa che qualcuno ha salvato prima, e la pagina offre di caricare la sua.

**Esporta** (accanto a Modifica) salva come file la schermata Glass sullo schermo. **Importa** (nella barra accanto a Nuova schermata Glass, per chi possiede `dashboards.write`) ne carica una in questa installazione. Una schermata è un dato del cliente, quindi si sposta tra le installazioni senza che nessuno la ricostruisca. Vedi [File di schermata](/it/iot/screen-file/).

## Layout: dodici colonne che si ripiegano fino a una

| Larghezza | Colonne | Una scheda di `w` occupa |
|---|---|---|
| Oltre 1100 px | 12 | `w` |
| Da 700 a 1100 px | 6 | metà di `w`, arrotondata per eccesso |
| Da 480 a 700 px | 2 | una, o entrambe quando `w` supera 4 |
| Sotto 480 px | 1 | tutto |

Le righe sono di 76 px con uno spazio di 16 px sui layout larghi. Su un telefono una scheda è alta quanto il suo contenuto, con un minimo dato dalle sue righe: nulla viene quindi tagliato. Il selettore scorre lateralmente dentro di sé, e la pagina mai.

## Su un telefono

L'interfaccia web si installa su un telefono e si apre senza connessione. È la stessa pagina con un manifest, icone e un service worker, servita da HotLoop stesso. Non c'è nulla da costruire e nulla da installare sul server.

**Installarla.** Su Android, il menu di Chrome ha **Installa app**. Su un iPhone, il foglio di condivisione di Safari ha **Aggiungi alla schermata Home**. Si apre a schermo intero con il nome dell'impianto, e su Android una pressione lunga sulla sua icona offre Allarmi e Glass. Un browser installa una pagina ed esegue un service worker solo su **https**, o su `localhost`. Sull'indirizzo `http://` semplice di un impianto, HotLoop si apre in una scheda esattamente come sempre. Non può essere installato lì, e non funziona offline. Metti davanti un certificato per i telefoni, nell'ingress o nel reverse proxy che hai già. Quando un browser non vuole installarla, il browser ti dice perché negli strumenti per sviluppatori di Chrome, sotto Application, Manifest.

**Cosa conserva.** La pagina stessa, e l'ultima risposta alle letture che una persona guarda: l'elenco allarmi, le schermate Glass, le letture e gli stati delle entità, i dispositivi e i tag, lo stato, l'albero dell'impianto e la bacheca. Finché la pagina è aperta e connessa, li chiede una volta al minuto così c'è qualcosa da aprire. Si ferma mentre il telefono è in tasca. Aprila senza connessione e la pagina si carica. L'elenco allarmi e le schermate Glass mostrano ciò che il telefono ha visto per ultimo. Una barra in fondo lo dice, con l'ora:

```
Offline. This is what this phone last saw as of 10/22/2026, 05:42:23. Nothing you
do here is sent until the connection is back.
```

Quando la connessione torna, entro pochi secondi, la barra sparisce, la schermata si aggiorna con risposte in tempo reale e il flusso in tempo reale si riconnette.

**Offline e mai connesso.** Un telefono che ha l'app ma non è connesso non ha nulla da mostrare senza connessione. Non è mai stato connesso, o si è disconnesso, il che svuota ciò che conservava. Mostra quindi la schermata di accesso e dice perché: HotLoop non risponde da qui, e continua a provare. Nel momento in cui HotLoop risponde, la pagina si ricarica da sola sul vero accesso. Non mostra mai un'app vuota.

**Cosa non fa mai.** Una pagina offline non invia nulla che cambi qualcosa. HotLoop rifiuta una scrittura prima che lasci la pagina, che sia un valore a un tag, uno script, una ricetta o un riconoscimento. Dice perché:

```
You are offline, so nothing was sent. Everything here is as of 10/22/2026, 05:42:23.
Try again when the connection is back.
```

Il service worker non risponde a una scrittura, non la conserva e non la mette in coda, e non ha sincronizzazione in background. Solo una persona che guarda una risposta dal vivo invia mai un comando a un'apparecchiatura. Un pulsante premuto senza connessione non aspetta da qualche parte di partire più tardi. Riconoscere da una notifica è un'altra cosa e richiede la rete allo stesso modo, perché l'app ntfy preme il proprio pulsante.

**Cosa non conserva.** Il flusso dal vivo, i trend e lo storico, il registro, le impostazioni, gli utenti, la politica di escalation e tutto ciò che riguarda le notifiche. Alcuni sono troppo grandi e diversi ogni volta per valere la pena di conservarli. Altri contengono cose, come i topic e gli account ntfy delle persone, che non appartengono alla cache di un telefono. Quelle schermate hanno bisogno che HotLoop risponda.

**Sul telefono.** Ciò che conserva vive nella cache storage del browser di quel telefono, al massimo 200 risposte, con le più vecchie scartate per prime. **Disconnettersi lo svuota**, e così anche una sessione scaduta o revocata (il primo `401` lo svuota). Viene conservata solo una sessione connessa: un telefono offline non si apre quindi mai sui dati di qualcun altro. Una nuova versione di HotLoop riceve una cache di pagina propria, e la vecchia viene cancellata. La pagina viene recuperata dal vivo ogni volta che c'è connessione: una nuova versione o un impianto rinominato compare quindi alla prossima apertura.

**Dove viene testato.** Si chiede a Chrome stesso se il manifest si analizza e la pagina è installabile. I controlli sono nessun errore di manifest, nessun errore di installabilità, e icone che sono veri PNG della dimensione che il manifest dice. Lo stesso test poi toglie il server, per la pagina e per il worker, e ricarica. La pagina si apre, e l'elenco allarmi e una schermata Glass mostrano ciò che è stato conservato. Una scrittura su un tag e un Riconosci sono entrambi rifiutati. Una volta tornata la connessione, l'allarme è ancora non riconosciuto e l'audit delle scritture è vuoto. Disconnettersi svuota ciò che era conservato. Un secondo test tiene il sorgente del worker alla regola sopra. Eseguito su bare metal (2026-11-17), compresa l'installazione su un vero telefono, Safari su un iPhone, e il Wi-Fi di un vero impianto che cade.

## Permessi: tutti leggono, gli admin costruiscono, i diritti di chi preme decidono una scrittura

| Permesso | Visualizzatore | Operatore | Amministratore |
|---|---|---|---|
| `dashboards.read` | sì | sì | sì |
| `dashboards.write` | no | no | sì |

La lettura è di ogni ruolo, filtrata da `roles`, e la scrittura è dell'admin. Ciò che una scheda può fare quando viene premuta dipende dai permessi propri di chi preme. Un viewer vede un pulsante di scrittura disattivato, e il server lo rifiuterebbe se lo aggirasse.

## L'API per leggere, salvare e cancellare le schermate Glass

| Metodo | Route | Permesso |
|---|---|---|
| `GET` | `/api/dashboards` | `dashboards.read` |
| `POST` | `/api/dashboards` | `dashboards.write` |
| `GET` | `/api/dashboards/{id}` | `dashboards.read` |
| `PUT` | `/api/dashboards/{id}` | `dashboards.write` |
| `DELETE` | `/api/dashboards/{id}` | `dashboards.write` |
| `GET` | `/api/dashboards/{id}/export` | `dashboards.read` |
| `POST` | `/api/dashboards/import` | `dashboards.write` |

Il riferimento con corpi ed errori è in [L'API HTTP](/it/iot/api/#glass). Ogni creazione, salvataggio e cancellazione è registrata come evento `config` sul soggetto `dashboard:<id>`. Il Registro dice chi ha cambiato ciò che un pannello mostra.

La tabella è `dashboards`, aggiunta nella migrazione 0023 per PostgreSQL, TimescaleDB e SQLite. Fa solo aggiunte ([Le migrazioni aggiungono soltanto](/it/iot/migrations/)). L'applicazione crea la riga della bacheca a muro la prima volta che gli viene chiesta, e la migrazione no: un database ripristinato da un backup precedente alle schermate Glass la riottiene quindi.

## Ciò che Glass lascia ad altri strumenti

- **Layout al pixel esatto.** Di proposito, come sopra. Se l'HMI di una macchina richiede un controllo in un punto fisso, è una schermata costruita per quella macchina.
- **Visibilità per scheda.** Una schermata Glass viene offerta ai ruoli, e una scheda no. Due pubblici con schede diverse sono due schermate Glass.
- **Una mappa a tessere.** Vedi la scheda `map`.
- **Schermate Glass nel Relay.** Non ha interfaccia.
