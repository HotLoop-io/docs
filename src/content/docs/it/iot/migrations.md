---
title: "Le migrazioni aggiungono soltanto"
description: "Perché una migrazione non elimina, non rinomina e non cambia mai il tipo di nulla, così un aggiornamento fallito torna all'ultima versione senza perdite."
---

:::note[Comprende anche ciò che sta arrivando]
Questa pagina comprende anche alcune novità successive a HotLoop core 4.33.1, l'ultimo rilascio. Alcune parti potrebbero non essere in ciò che hai installato. Le [note di rilascio](/it/releases/) dicono cosa è cambiato.
:::

Un aggiornamento sbagliato deve costarti un rollback e nient'altro, ed è così, perché una migrazione aggiunge. Non elimina, non rinomina e non cambia il tipo di nulla. Non restringe mai una colonna o un vincolo attraverso cui scrive il rilascio precedente, e non cancella mai dati. È l'intera regola, e un test fa fallire la build quando una migrazione la viola.

## Perché il rilascio precedente può sempre girare sul nuovo schema

Ogni box segue `:stable` e l'aggiornamento automatico di Podman lo sposta. Quando un rilascio migra il database e poi fallisce il controllo di stato, l'aggiornamento viene annullato, e il rilascio precedente riparte sullo schema che il nuovo ha lasciato. Una migrazione non può essere annullata con l'aggiornamento: il rilascio precedente deve quindi funzionare sul nuovo schema. L'unico modo di promettere questo è un nuovo schema che contenga tutto ciò che conteneva il vecchio, nella stessa forma, e che accetti le stesse scritture.

Aggiungi una colonna e il vecchio rilascio non la guarda mai. Eliminane una e la prima query del vecchio rilascio è un errore. Succede in uno stabilimento, alle tre di notte, senza nulla a cui tornare.

Il chart Helm ha lo stesso problema: `helm rollback` rimette la vecchia immagine ma lascia il database dove l'ha portato la nuova.

## Un cambiamento che sembra richiedere un'eliminazione si fa aggiungendo

Una migrazione non può eliminare. Un cambiamento che sembra richiedere un'eliminazione aggiunge la cosa nuova e lascia stare la vecchia.

- **Rinominare una colonna.** Aggiungi la nuova colonna con un valore predefinito: il nuovo rilascio legge la nuova e scrive entrambe. La vecchia colonna resta, inutilizzata, per sempre.
- **Cambiare un tipo.** Lo stesso: una nuova colonna del nuovo tipo, la nuova versione scrive in entrambe, la vecchia colonna resta.
- **Una colonna che ora deve essere NOT NULL.** Imponilo nell'applicazione, perché un vincolo davvero necessario va su una tabella nuova.
- **Ritirare una tabella.** Smetti di usarla, e resta.
- **Pulire i vecchi dati.** Lo fa l'applicazione a runtime (la conservazione lo fa già), non una migrazione.

Le colonne morte costano qualche byte. Una migrazione che non si può annullare accanto a un rilascio che si può annullare costa uno stabilimento.

## La protezione: un'applicazione rifiuta uno schema di cui non ci si può fidare

Aggiungere è sicuro per un rilascio, non per sempre: un rilascio è stato provato solo sullo schema che segue subito. L'applicazione conta quindi di quanto il database è avanti.

`schema_migrations` registra, accanto a ogni migrazione, quale rilascio l'ha applicata (`app_version`). All'avvio, prima di toccare qualsiasi cosa, l'applicazione confronta le migrazioni nel database con quelle che contiene:

| Il database contiene | Cosa succede |
|---|---|
| Niente che questa versione non conosca | Parte |
| Migrazioni di una versione più recente | Parte, con un avviso che nomina entrambe le versioni. È un aggiornamento annullato. Non migra nulla, e la versione più recente trova il proprio schema già a posto quando torna |
| Migrazioni di due o più versioni più recenti | Si rifiuta di partire, nominando questa versione, la migrazione più recente che conosce, la più recente nel database e le versioni che le hanno scritte |

Il rifiuto si legge così:

```
refusing to start: this database's schema is more than one release ahead of
HotLoop 4.18.10. 0022_x.sql is the newest migration this release knows, and the
database has 2 it does not (up to 0024_z.sql), written by 4.19.0 and 4.20.0.
Only the release right after this one is known to work on that schema. Start
HotLoop 4.20.0 or newer against this database (an update to :stable gets
there), or restore a backup taken by HotLoop 4.18.10 or earlier
```

Su un box che segue `:stable` il prossimo aggiornamento lo risolve, perché `:stable` passa al rilascio più recente, che conosce ogni migrazione. L'unità resta «activating» fino ad allora. Ce la lasciamo, perché un box fermo che dice perché vale più di un box in funzione che sbaglia.

La guardia gira che l'avvio migri o no (`HOTLOOP_DB_MIGRATE`). Gira anche su un ripristino, che apre il database allo stesso modo. Un database precedente alla guardia non ha la colonna `app_version`: non può contenere una migrazione più recente del rilascio che lo legge, quindi parte. La colonna viene aggiunta al primo avvio di un rilascio che ha la guardia.

## Prima che un rilascio esca, il precedente deve girare sul nuovo database

Prima che un rilascio esca, avviamo il rilascio precedente sul database che il nuovo ha migrato. Deve accedere, leggere dispositivi e tag, scrivere attraverso il gate e leggere lo storico. Se non ci riesce, il rilascio non esce.
