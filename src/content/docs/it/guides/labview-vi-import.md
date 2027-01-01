---
title: "Alternative a LabVIEW: importa i tuoi VI"
description: "Alternative a LabVIEW che leggono i tuoi VI: importa il VI, esegui il banco sul diagramma e apri il pannello su un telefono. HotLoop FlowLab è gratuito."
sidebar:
  label: "Importazione VI LabVIEW"
---

Hai programmi LabVIEW, e FlowLab esegue lo stesso tipo di banco di prova. Importa un VI e FlowLab lo apre ed elenca cosa contiene e cosa richiede ancora il tuo intervento. Parti dal cablaggio del VI stesso, mai da una pagina bianca.

## Fai il lavoro di LabVIEW su uno stabilimento che è tuo

Vuoi il lavoro di LabVIEW sul reparto. HotLoop è compatibile con LabVIEW e fa lo stesso lavoro. Collega la macchina, conserva lo storico e mette una schermata nel browser. [Configura una demo gratuita](https://hotloop.io/free-demo/).

## Alternative a LabVIEW che ragionano in flusso di dati

In un diagramma FlowLab ogni nodo gira una volta, quando ogni ingresso cablato ha un valore. Due nodi senza un filo tra loro girano nello stesso momento. È così che ragiona un banco: leggere un dispositivo, analizzarlo, verificare che sia stabile, mostrarlo, registrarlo.

I cicli while e for portano un valore da un passaggio al successivo. Un errore viaggia su un filo a parte. Una barra di esecuzione ti dà highlight execution, sonde, breakpoint e passo singolo. FlowLab ha 37 tipi di nodo propri.

[Apri FlowLab nella documentazione.](/it/flow/flowlab/)

## Porta i tuoi VI LabVIEW e mantieni il loro cablaggio

Importa un .vi e FlowLab lo apre come scheda di diagramma con i fili del VI stesso. Ottieni le costanti con i loro valori e ogni terminale del pannello frontale come controllo o indicatore. Le chiamate ad altri VI arrivano per nome, e i cicli e le strutture case arrivano con i loro corpi.

Tutti i 425 VI dell'editor di icone di NI, con licenza MIT, sono passati dal lettore. Il numero di fili coincideva con quello del lettore di riferimento indipendente su ciascuno. Una primitiva arriva come nodo con nome, cablato dov'era. Sostituiscila con il nodo FlowLab che fa lo stesso lavoro e il diagramma gira. La finestra di importazione elenca ciò che è arrivato prima che venga aggiunto qualcosa.

[Importa un VI LabVIEW, passo dopo passo.](/it/guides/labview-vi-import/)

## Importa un VI dall'editor Flow o dall'API di amministrazione

Nell'editor Flow, scegli **Importa** e seleziona il file `.vi`. La finestra elenca ogni lacuna, e non viene aggiunto nulla finché non premi **Importa**. Leggere un VI non salva e non distribuisce nulla.

Tramite l'API di amministrazione, chiama `POST /flows/import-vi` con il nome del file e il VI in base64. Un agente chiama lo strumento `import_vi`.

## Vedi esattamente cosa arriva

- La descrizione del VI e la versione di LabVIEW che lo ha salvato.
- I nomi sul pannello frontale, nell'ordine in cui il file li contiene.
- Il diagramma a blocchi, come scheda di diagramma FlowLab con i fili del VI stesso.
- Le costanti con i valori letti per tipo, e ogni terminale del pannello frontale come controllo o indicatore.
- Le chiamate ad altri VI per nome, i cicli e le strutture case, e il diagramma di ogni struttura come scheda a sé.
- Le etichette libere e i commenti sul diagramma.

Il risultato arriva come flussi. Un commento sul primo dice tutto questo, così un VI importato non passa mai per un diagramma che hai disegnato tu.

## Cosa completi a mano

LabVIEW numera le sue primitive, e la tabella di ciò che fa ogni numero resta dentro LabVIEW. Una primitiva arriva come nodo LabVIEW con nome, cablato dov'era. Sostituiscila con il nodo FlowLab che fa lo stesso lavoro e il diagramma gira. L'elenco degli errori nomina ciascuna.

FlowLab non tira mai a indovinare al suo posto. Un'ipotesi dà numeri che sembrano giusti e non lo sono, la risposta peggiore su un banco di prova.

Ogni volta, la finestra elenca ciò che il lettore lascia intatto:

- le impostazioni all'interno dei nodi,
- i valori predefiniti, gli intervalli e i formati dei controlli del pannello frontale,
- il layout del pannello frontale,
- il contenuto dei VI che chiama.

Ogni VI chiamato è un file a sé, quindi importa anche quello.

## Prova: il lettore ha elaborato oltre 425 VI reali

Il lettore ha elaborato tutti i 425 VI dell'editor di icone di NI con licenza MIT, salvati da LabVIEW. Su ciascuno, il suo numero di fili è pari al numero di segnali che il lettore indipendente pylabview trova nello stesso file. Nessun filo è privo di sorgente o di proprietario, e nessun VI viene rifiutato. [FlowLab](/it/flow/flowlab/) ha il resto del modello di diagramma. La [guida rapida di Flow](/it/flow/quick-start/) ti dà un runtime in cui importare.

## Le risposte alle domande che i tecnici di collaudo pongono per prime

### Quali sono le migliori alternative a LabVIEW per un banco di prova?

HotLoop FlowLab mantiene i tuoi VI e disegna il flusso di dati in un browser. Importa un .vi, gira su Linux e scrive un log TDMS che apri con gli strumenti di NI stessa.

### FlowLab può aprire un VI LabVIEW?

Sì. Scegli il .vi nella finestra Importa dell'editor Flow. FlowLab legge i nomi del pannello frontale e il diagramma a blocchi. Questo comprende costanti, terminali, chiamate ad altri VI, cicli, strutture case e i fili tra di loro. Elenca ciò che è arrivato prima che venga aggiunto qualcosa.

### Esiste un'alternativa gratuita a LabVIEW per Linux?

Sì. FlowLab gira su Linux e si apre in un browser. L'uso domestico di HotLoop è gratuito, così come quello di scuole, organizzazioni non profit ed enti pubblici. L'uso aziendale passa da EmberNET, dove è gratuito anch'esso.
