---
title: "Importazione schermate CODESYS"
description: "Esportate una visualizzazione CODESYS dall'IDE e importatela come schermata HotLoop sulle variabili del PLC, con gli elementi non collocati in testa."
---

:::note[Comprende anche ciò che sta arrivando]
Questa pagina comprende anche alcune novità successive a HotLoop core 4.33.1, l'ultimo rilascio. Alcune parti potrebbero non essere in ciò che hai installato. Le [note di rilascio](/it/releases/) dicono cosa è cambiato.
:::

I tuoi operatori conoscono già la loro schermata CODESYS, quindi viene con te. Esportala dall'IDE e importala in HotLoop. Si apre come una schermata HotLoop sulle variabili dello stesso PLC. È la via per uscire da WebVisu. Il PLC continua a eseguire il suo programma mentre HotLoop lo legge tramite il connettore OPC UA, e la schermata è di HotLoop. HotLoop for CODESYS fa girare l'Edge, quindi questa è anche la sua importazione.

## Esporta la schermata, importa il file e leggi cosa ha trovato prima che venga salvato qualcosa

Nell'IDE CODESYS, seleziona la visualizzazione nell'albero del progetto e usa **Progetto, Esporta**. È l'esportazione nativa di CODESYS, un file `.export`. Lascia stare **Esporta PLCopenXML**, perché quel file non contiene alcuna visualizzazione. HotLoop lo dice se lo scegli.

Nella schermata Glass, scegli **Importa**, seleziona il file `.export` e scegli **Leggi il file**. Ti dice:

* la visualizzazione trovata (un file con più visualizzazioni vi chiede quale),
* ogni tag che la schermata legge e che questa installazione non ha. Le variabili arrivano come `plc/<GVL>.<variable>`: associa quindi il dispositivo `plc` al suo dispositivo HotLoop e ogni tag segue in una volta. In alternativa puoi associare i tag uno per uno,
* **da controllare**: ogni elemento che non ha messo sulla schermata, con il motivo, prima che venga salvato qualcosa.

Nulla viene salvato finché qualcosa è di mezzo. L'importazione richiede `dashboards.write`. Un pulsante o un setpoint su un tag non scrivibile viene rifiutato, come in una costruzione: la schermata non ha quindi mai un controllo che il gate rifiuterebbe.

Via API è `POST /api/dashboards/import`. Invia `codesys` (il testo del file) al posto di `file`, e `visualization` per nominarne una tra diverse:

```json
{"codesys": "<ExportFile>...", "visualization": "Overview", "dryRun": true,
 "remap": {"devices": {"plc": "line-3"}}}
```

Il rapporto ha i consueti `problems`, `warnings` e `remapped`. Aggiunge una `conversion` con `mapped` (ogni elemento e ciò che è diventato) e `unmapped` (ogni elemento e perché no).

## Ogni elemento mantiene il suo posto, e gran parte della cassetta degli attrezzi passa

| Elemento CODESYS | In HotLoop |
|---|---|
| Rettangolo, rettangolo arrotondato, ellisse con testo e una variabile (`Temperature: %2.1f C`) | una lettura: il tag della variabile, il testo prima come didascalia, il testo dopo come unità, i decimali dal formato |
| Lo stesso con testo e senza variabile | un'etichetta |
| Lampada | una lampada, accesa dalla variabile e colorata dal colore proprio della lampada (rosso è un guasto, giallo un avviso, blu un'informazione, qualsiasi altro una lampada di marcia). `NOT x` legge il tag al contrario |
| Indicatore, potenziometro | una lettura della variabile. Una manopola che impostava un valore ottiene anche una scheda setpoint con la scala del quadrante come limiti |
| Interruttore a bilanciere, interruttore a levetta, pulsante | una lampada che mostra lo stato e una scheda pulsante: acceso e spento per un interruttore, il valore unico per un tocco |
| Poligono, polilinea e forme senza testo e senza variabile (le tubazioni, il serbatoio, le cornici) | l'immagine dietro i simboli, disegnata dai loro punti e colori |
| Gruppo | i suoi membri, posizionati a partire dall'angolo del gruppo |
| La variabile **Invisible** di un elemento (`bInvisible`), o quella del suo gruppo | una regola `show` sul simbolo: viene disegnato solo finché la variabile dice che l'elemento sarebbe visibile (`NOT x` lo capovolge) |
| La variabile **Toggle color** di un elemento | una regola `colors` sul simbolo: finché la variabile è attiva viene dipinto con il tono più vicino al colore di allarme dell'elemento (il rosso è `bad`, il giallo e l'arancione `warn`, il blu `info`, il verde `ok`; un elemento senza un proprio colore di allarme è `bad`, come la cornice di allarme predefinita di CODESYS è rossa) |

Ogni elemento mantiene il suo posto al pixel. La pagina è la scheda dei simboli, disegnata come un'unica immagine scalata: la schermata mantiene quindi la sua forma a qualsiasi dimensione e su un telefono.

## Tutto ciò che non passa è elencato nell'importazione, una riga ciascuno

Nulla viene scartato in silenzio. L'importazione elenca ciascuno di questi casi con il suo motivo, così sai esattamente cosa collocare a mano:

* **Gli elementi senza simbolo HotLoop** sono elencati con il loro motivo, così collochi una scheda HotLoop per ciascuno. Comprende una traccia, una tabella, un cursore, un elemento immagine e il resto della cassetta degli attrezzi.
* **Una variabile che è un'espressione** (`Temp * 2`, `a AND b`, un elemento di array). HotLoop mostra un tag: aggiungi quindi un tag per l'espressione e punta un indicatore su di esso.
* **Una variabile di invisibilità o di colore a commutazione su una forma disegnata nell'immagine di sfondo** (un tubo, un serbatoio, una cornice). L'immagine è una sola: la forma resta disegnata e mantiene il suo colore. L'importazione lo dice con la variabile.
* **Qualsiasi altra impostazione guidata da un valore del PLC** è elencata. Comprende una variabile di colore di riempimento, cornice o testo, un movimento, un lampeggio e un elenco di testi. Il simbolo è disegnato com'era, e la regola viene segnalata quando la sua variabile è semplice.
* **Una curva di Bézier** viene disegnata come segmenti retti tra i suoi punti. Un elemento ruotato mantiene il suo posto e viene disegnato senza rotazione.
* **La dimensione della pagina**, che l'esportazione non contiene. La pagina è grande quanto l'elemento più esterno, più un margine.
* **Il testo più lungo di 40 caratteri** viene tagliato, e i quadranti arrivano come numeri.

Gli stili di testo, i font e i colori dello stile CODESYS sono quelli di HotLoop: la schermata segue il tema di HotLoop.

## Come legge il file, così nessuna schermata si importa come completa quando non lo è

CODESYS documenta che l'esportazione nativa esiste ed è XML. Non documenta cosa c'è nel file. Il lettore qui segue ciò che scrive l'IDE stesso (CODESYS 3.5 SP22, Visualization 4.10). Ogni elemento memorizza le sue impostazioni come un elenco di membri numerati. Il numero è il CRC-32 del percorso del membro nella descrizione dell'elemento, come `m_StaticPosition.iX`.

Gli alberi degli elementi dell'IDE elencano ogni percorso con il suo id (`ITypeNode.CompletePath` e `CRCIdNumber`). Gli id di due variabili vengono da lì: 2880254039 per la variabile di invisibilità (`m_pStateVariables..State.bInvisible`) e 1999528970 per la variabile di colore a commutazione (`m_pColorVariables..ToggleColor`). Il primo è l'id in cui l'esempio Refrigerator di CODESYS memorizza il `NOT Glob_Var.DoorOpen` del suo gruppo.

Il lettore è controllato contro valori letti dall'esportazione propria dell'IDE. L'esempio Refrigerator di CODESYS, il suo Live_Visu, si importa con 23 elementi su 27 collocati. I 4 che segnala sono poligoni che la variabile della porta nasconde tramite il loro gruppo: restano nell'immagine di sfondo, ciascuno detto nell'importazione con il suo motivo. Un'impostazione che porta una variabile e non viene letta viene segnalata come sopra, così una schermata non si importa mai come completa quando non lo è.

## Controlla gli indicatori rispetto all'impianto e metti i controlli dove gli operatori se li aspettano

Apri la schermata e controlla gli indicatori rispetto all'impianto. Metti le schede di setpoint e di pulsante dove i tuoi operatori se le aspettano. Una schermata costruita a mano e una importata sono da qui la stessa cosa: si esporta come [file di schermata](/it/iot/screen-file/) e si versiona a ogni salvataggio. Passa a un'altra installazione allo stesso modo.

## Porta allo stesso modo una schermata TwinCAT .TcVIS

Un file TwinCAT `.TcVIS` è la stessa visualizzazione nell'XML di archivio oggetti dell'IDE. Ha gli stessi tipi di elemento e gli stessi id di membro, quindi passa dallo stesso convertitore. È controllato contro il vero esempio TwinCAT PackML (Beckhoff-USA-Community/PackML_PLC_Example, MIT), con le sue tre schermate.

- Pulsanti: ogni assegnazione semplice nell'azione di ingresso di un pulsante diventa una scheda pulsante che scrive quel valore in X, per esempio `X := 5`, `X := TRUE` e `X := E_PMLCommand.ePMLCommand_Start`. La didascalia arriva come etichetta. Un ingresso Toggle configurato diventa la coppia di pulsanti, acceso e spento. Codice che è più di un'assegnazione (una condizione, una chiamata, aritmetica) viene segnalato con il suo testo.
- Enumerazioni: i membri OMAC PackML (`E_PMLCommand`, `E_PMLUnitMode`) sono noti. I loro numeri vengono dalla configurazione PackML_HMI_Example di Beckhoff e dalla dichiarazione `E_PMLUnitMode` delle SPT-Libraries. Qualsiasi altra enumerazione va negli `enums` dell'importazione (`{"E_Own.eOwn_Go": 7}`). Un membro senza numero noto viene scritto con il suo nome, e il rapporto lo dice.
- Espressioni: la variabile di una spia e una variabile di invisibilità possono confrontare un tag con un numero, TRUE, FALSE o un membro di enumerazione. Gli operatori sono `=`, `<>`, `<`, `<=`, `>` e `>=`. Possono anche usare NOT, AND e OR, con le parentesi. Diventano una regola di simbolo. Vedi DASHBOARDS.md per la regola `lit` di una spia e le regole `show` e `colors` di un simbolo, che possono combinare regole con `all` e `any`. Il confronto di due tag, l'aritmetica e le chiamate vengono segnalati con la parte che la regola non può dire.
- Frame: un frame mostra un'altra visualizzazione, quindi invia gli altri file del progetto insieme al primo. Nell'API è `codesysRelated`, e nella finestra scegli più file e il primo è la schermata. La visualizzazione del frame viene collocata nel frame, e ogni ingresso che accetta è legato alla variabile che il frame ha ricevuto. L'`HMI` di V_Module diventa così `MAIN.VFFSDemo.Sealer.PackMLBaseModule_HMI`. Un frame la cui visualizzazione non è tra i file viene segnalato con il suo nome.

L'insieme PackML (V_Main con V_Module e V_MachineModule) colloca 60 elementi, e nessuno resta senza corrispondenza.
