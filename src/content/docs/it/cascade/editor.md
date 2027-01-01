---
title: "L'editor di Cascade"
description: "L'editor è nel binario di Cascade: cartelle, canvas con esecuzione fin qui, esecuzioni passo passo, credenziali, progetti, utenti, audit e impostazioni."
---

L'editor è integrato nel binario, quindi non c'è altro da avviare e non scarica nulla da nessuna parte. Apri l'indirizzo su cui ascolta il server e accedi. È un'app Astro con isole Svelte, compilata in file statici al momento della costruzione dell'immagine. Usa gli stessi colori e gli stessi caratteri di ogni altra schermata HotLoop e segue il tuo sistema, chiaro o scuro, finché non scegli.

![Flussi di lavoro, in cartelle](/synced/cascade/docs/screenshots/workflows.png)

I workflow vivono nei progetti. I workflow di un progetto vivono in cartelle che si annidano in profondità quanto il tuo impianto, dall'area alla linea alla cella. Un workflow si sposta tra le cartelle dalla sua riga.

![Il canvas, con un passaggio selezionato e le sue impostazioni accanto](/synced/cascade/docs/screenshots/editor.png)
![Lo stesso, in scuro](/synced/cascade/docs/screenshots/editor-dark.png)

La tela è dove è sempre stata. Trascina da un'uscita a un ingresso, sposta un passo, premi `Ctrl+S` per salvare e premi `Delete` per togliere un passo. Run to here esegue ciò che è sullo schermo, non salvato, fino al passo scelto. Mostra ciò che il passo ha prodotto come tabella, campi o JSON. Puoi fissare quell'uscita così il passo smette di girare mentre costruisci i successivi. Ogni campo accetta un'espressione e mostra a cosa equivale con l'ultima esecuzione di prova. Un salvataggio sopra quello di un altro viene segnalato, non obbedito.

![Un'esecuzione non riuscita, disegnata com'è andata](/synced/cascade/docs/screenshots/run.png)

Un'esecuzione è disegnata con l'esito di ogni passo. Riprovala dal passo fallito o da uno qualsiasi, oppure fanne il debug nell'editor rispetto alle modifiche. I passi prima di quello che riesegui conservano ciò che hanno fatto, quindi una scrittura già avvenuta non avviene due volte. Una persona può lasciare a posteriori su un'esecuzione un pollice su o giù, una nota e dei tag. L'elenco delle esecuzioni le trova tramite questi.

![Esecuzioni, con ciò che le persone ne hanno detto](/synced/cascade/docs/screenshots/executions.png)
![Analisi degli ultimi sette giorni](/synced/cascade/docs/screenshots/insights.png)
![Ruoli](/synced/cascade/docs/screenshots/roles.png)
![Criteri di oscuramento](/synced/cascade/docs/screenshots/redaction.png)

Il resto del lavoro di governance è sotto Settings. Comprende i ruoli e chi li ha, le policy di oscuramento (un workflow ne sceglie una nelle sue impostazioni, dall'editor), i provider di segreti esterni, lo streaming dei log, l'accesso e SCIM. Li modifica un proprietario o un amministratore. Tutti gli altri leggono ciò che è loro consentito e non vedono mai un pulsante che il server rifiuterebbe, e il server lo rifiuterebbe comunque.

Quattro schermate affiancano i workflow. Le credenziali si creano, aprono, modificano, condividono con altri progetti ed eliminano nel loro progetto. Un campo segreto si inserisce una volta e la schermata dice soltanto che è impostato. Projects tiene chi c'è in ciascuno e con quale ruolo, e le chiavi dell'account di servizio con cui accede un'integrazione stabile. Il tuo account (l'indirizzo nella barra in alto) crea e revoca le tue chiavi API, con cui accedono l'API REST e il server MCP. Cambia anche la tua password. Per proprietari e amministratori, Settings ha le impostazioni generali (secondo fattore, il workflow di errore). Users crea persone, le disattiva e permette a un proprietario di eliminarne una, di cui accessi e chiavi spariscono mentre i workflow restano. Il registro di audit si legge, si filtra e si verifica contro le manomissioni lì. L'accesso è lo stesso editor, su `/login`, e mantiene l'accesso unico, l'accesso da directory, le passkey e i codici di recupero.

![Credenziali, con il segreto mai mostrato](/synced/cascade/docs/screenshots/credentials.png)
![Progetti, e chi ne fa parte](/synced/cascade/docs/screenshots/projects.png)
![Il registro di controllo, e la verifica che sia integro](/synced/cascade/docs/screenshots/audit.png)
![Il proprio account e le sue chiavi API](/synced/cascade/docs/screenshots/account.png)

Per te questo significa che tutto ciò che Cascade sa fare lo puoi fare da questa schermata, su un computer di impianto senza internet, senza una riga di curl.

L'editor parla la lingua di chi lo ha davanti. Il selettore nella barra in alto (e nella pagina di accesso) elenca ogni lingua con il suo nome. Ricorda la scelta in quel browser e la prima volta parte nella lingua del tuo browser. I titoli dei passi e il loro aiuto, i tipi di credenziale, i pulsanti, i rifiuti inviati dal server, le date, i numeri e le durate arrivano nella lingua scelta. L'arabo si scrive da destra a sinistra, mentre la tela dei workflow resta disegnata da sinistra a destra come per tutti. Una lingua viene offerta solo quando ci sono tutte le sue parole. `web/src/i18n/check.mjs` fa fallire la build quando manca una riga, un segnaposto o una forma plurale, e `web/scripts/i18n-scan.mjs` la fa fallire per il testo scritto direttamente in una schermata. Le parole vivono in `web/src/i18n/locales/<language>/`. Un test Go verifica contro di esse ogni tipo di passo o rifiuto che il server acquisisce. L'output di un'esecuzione, e ciò che ha detto un programma chiamato da un passo, viene mostrato come è stato registrato.

Per te questo significa che i tuoi operatori leggono la schermata nella propria lingua, e che una nuova schermata non può uscire con una riga di inglese che nessuno ha tradotto.
