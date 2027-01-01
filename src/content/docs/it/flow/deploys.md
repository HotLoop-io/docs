---
title: "Ogni distribuzione lascia un registro"
description: "Chi, quando, perché e i byte esatti di ogni distribuzione, confrontati nodo per nodo in API, CLI e git, con un ripristino che conserva le credenziali."
---

«Che cosa è cambiato, chi l'ha cambiato, rimettetelo a posto» è la prima cosa che chiede chiunque dopo che una linea si è fermata. Tre file `.bak` non rispondono a nulla di tutto ciò. Non sanno chi, si ricicliano dopo tre salvataggi, e quello che serve è sempre il quarto.

Per questo ogni deploy scrive un record immutabile in `data/deployments/`. Il record contiene chi ha fatto il deploy, da dove, quando, la nota lasciata e la revisione che ha sostituito. Il chi viene dal suo token, mai da ciò che dichiara il client. Contiene anche il file dei flussi byte per byte e le credenziali così com'erano dopo il deploy, cifrate esattamente come il file delle credenziali. I record sono solo in aggiunta. Il log conserva gli ultimi 100 per impostazione predefinita (`history.retain`, e 0 li conserva tutti). Non elimina mai il più recente, perché è quello in esecuzione.

```bash
curl -s -H "Authorization: Bearer $TOKEN" http://localhost:1880/deployments
curl -s -H "Authorization: Bearer $TOKEN" http://localhost:1880/deployments/42/flows > flows-42.json
```

Una nota entra con il deploy, come `"note"` nel documento avvolto (`{"rev": ..., "flows": [...], "note": "..."}`). Può entrare anche come header `HotLoop-Flow-Deployment-Note`. La forma nel documento esiste perché un browser non mette nulla al di fuori di Latin-1 in un header. Le persone scrivono le note nella loro lingua.

Fa due cose che si noterebbero solo quando ci si scotta:

- **Una modifica a mano viene scoperta.** Qualcuno può modificare il file dei flussi mentre il processo è fermo. Se il file su disco non è l'ultima cosa registrata dal log, l'avvio registra una voce `baseline` che lo dice. Lo stesso al primo avvio con un file dei flussi già presente. Altrimenti una modifica a mano diventa in silenzio un passato che nessuno ha annotato.
- **Un log che non si può scrivere non ferma la linea.** A quel punto il file dei flussi è già salvato. Rifiutare il deploy lascerebbe disco e flussi in esecuzione in disaccordo fino al riavvio successivo. Il deploy procede, e la risposta e il log dicono entrambi, a parole, che questo non ha record.

L'API non consegna mai le credenziali di un record, cifrate o no. Sono tenute per un solo scopo, rimetterle a posto, e un endpoint della cronologia non è un modo per portarle via.

## Il diff si legge come una revisione

Un diff riga per riga di un file di flusso è onesto e inutile. Trascinate un nodo di venti pixel ed è una modifica. Cambiate una soglia ed è una modifica. Chi rivede non può dire quale delle due sta per fermare una pressa. Per questo Flow confronta nodo per nodo:

```
1 changed, 2 moved

Tab "Line 3" (t1)
  ~ switch "Pressure check" (sw1)
      rules[1].v: "7.5" -> "8.0"
      wire added: port 1 -> change "set alarm" (alarm1)

Moved on the canvas only
  mqtt in "press 01" (in1)
  debug "ok" (ok1)
```

Il diff elenca ciò che è stato aggiunto, rimosso e modificato, proprietà per proprietà con il valore vecchio e nuovo. Dice anche quali fili si sono spostati, per porta di uscita. Tiene la **disposizione separata dalla logica**. Spostare, ridimensionare o nascondere un'etichetta è «spostato sulla tela», mai una modifica, quindi un riordino si legge come un riordino. Una credenziale compare come «impostata» o «modificata», mai con il suo valore. Le modifiche dentro un sottoflusso compaiono sul sottoflusso, e trascinare una sua porta è anch'essa disposizione.

La stessa risposta ovunque, da un solo pacchetto del motore:

- `GET /deployments/{from}/diff/{to}` confronta due distribuzioni.
- `POST /flows/diff` confronta ciò che è attivo con un documento che nessuno ha ancora distribuito, così puoi guardare prima di premere deploy.
- `hotloop-flow diff old.json new.json` gira da riga di comando, con `-json` per un programma, ed esce con 1 quando qualcosa differisce, come `diff`.
- **Dentro git.** Impostalo come driver di diff di git per i file dei flussi. Allora `git diff`, `git log -p` e `git show` stampano il diff semantico invece di un blocco JSON:

  ```bash
  git config diff.hotloop-flow.command 'hotloop-flow diff'
  echo 'flows.json diff=hotloop-flow' >> .gitattributes
  ```

  Oppure come difftool: `git config difftool.hotloop-flow.cmd 'hotloop-flow diff "$LOCAL" "$REMOTE"'`, poi `git difftool -t hotloop-flow`.

Un flusso confrontato con se stesso non è alcuna modifica, per qualsiasi documento che il parser accetti.

## Rimetterlo a posto

```bash
curl -s -X POST -H "Authorization: Bearer $TOKEN" \
  -H "HotLoop-Flow-Deployment-Rev: $CURRENT_REV" \
  -d '{"note":"42 broke the label printer"}' \
  http://localhost:1880/deployments/41/rollback
```

Un rollback distribuisce di nuovo un vecchio record **come un nuovo record**. La cronologia resta solo in aggiunta, quindi il deploy 41 non viene toccato. Il rollback è una voce a sé che dice «rollback al deploy 41», chi l'ha fatto e perché. Il file dei flussi torna byte per byte, quindi è la stessa revisione di allora.

**Tornano anche le credenziali.** Ogni record le porta così com'erano, quindi un nodo che hai eliminato torna con la password del suo broker e si collega. È provato contro un vero Mosquitto che rifiuta i client anonimi. Elimina il sottoscrittore, fai il deploy, fai il rollback, e si collega di nuovo e i messaggi scorrono.

Rifiuta in tre modi, prima di scrivere qualsiasi cosa. Un `HotLoop-Flow-Deployment-Rev` obsoleto riceve lo stesso 409 di un deploy, perché un rollback in corsa con il deploy di qualcun altro resta una corsa. Un deploy che la retention ha già rimosso è un 404. Un record le cui credenziali non si possono decifrare con il segreto delle credenziali attuale è un 422. Flussi che non riescono a collegarsi a nulla sarebbero un rollback che sembra riuscito soltanto.

## Nell'editor

**Deploy apre una revisione invece di distribuire.** La revisione mostra il diff del motore rispetto a ciò che è in esecuzione, disegnato sulla tela ed elencato a parole, con una casella per la nota. Il verde è aggiunto, l'ambra è modificato e il blu è solo spostato. Fantasmi rossi occupano il posto dei nodi e dei fili rimossi. Una scheda con qualcosa di cambiato riceve un punto. Il secondo pulsante Deploy è quello che distribuisce, e la nota va nel log. Modifica qualunque cosa mentre la revisione è aperta e si chiude. Una revisione di qualcosa che hai poi cambiato descrive male ciò che stai per inviare.

**Il pannello della cronologia** elenca ogni deploy con chi, quando e la nota. *Modifiche* apre quel deploy su una tela in sola lettura con ciò che ha cambiato disegnato sopra. La tua copia di lavoro resta sotto, esattamente come l'avevi lasciata. *Rollback* chiede perché, ti avvisa se stai per perdere modifiche non salvate, e lo distribuisce.

**Un conflitto di deploy mostra cosa ha fatto l'altra persona.** Prima era un `confirm()` del browser che ti chiedeva di sovrascrivere il lavoro dell'altro o perdere il tuo senza dire cosa fosse il suo. Ora dice chi ha fatto il deploy, quando, la sua nota e la sua modifica nodo per nodo. Poi ti lascia caricare il suo, sovrascrivere con il tuo o continuare a modificare.

**Copia, taglia e incolla funzionano come ti aspetti, e parlano il file dei flussi.** Seleziona dei nodi e premi Ctrl+C per mettere negli appunti lo stesso JSON che legge ogni altro strumento di flussi. Incollalo in una chat, in un ticket o su un altro dispositivo. Incolla lo mette dove si trova il puntatore, con nuovi id ogni volta, quindi incollare due volte non collide mai. Un filo verso qualcosa che non hai copiato viene tagliato invece di restare puntato sul nulla. Un nodo di configurazione usato dai nodi viene con loro. Se quel nodo di configurazione è già nel flusso in cui incolli, la copia lo condivide. Così si evita una seconda connessione a qualcosa che le conta. Le credenziali non finiscono mai negli appunti. Una password in un buffer di incolla è il modo in cui finisce in un rapporto sui bug.

**Importa ed Esporta** fanno lo stesso per una selezione, un flusso o tutto, con una casella da cui copiare, un pulsante Scarica e un selettore di file in ingresso. Il contenuto non valido riceve un motivo («l'id a compare due volte», «la voce 1 non ha id») e la finestra resta aperta. Un tipo di nodo che questo runtime non ha arriva in grigio e tratteggiato, e l'importazione ti dice quali. Un rapporto chiaro vale più di un nodo scartato in silenzio.

Una schermata fa parte di quel file. Le schermate HotLoop Glass che un flusso disegna (`ui_tab`, `ui_group` e i widget) sono nodi del flusso. Le schermate di un cliente viaggiano quindi con i suoi flussi tramite Esporta e Importa. Nessuna vive in HotLoop Flow stesso.

**I sottoflussi si modificano su una tela propria.** Premi *+ sottoflusso* e si apre con le sue porte di ingresso e di uscita. Collegale ai nodi al suo interno come qualsiasi altra cosa. *Proprietà del sottoflusso* imposta il nome, il colore, quante uscite ha e le proprietà che un'istanza può impostare. Le istanze nei flussi seguono quando la forma cambia, e la palette elenca ogni sottoflusso così puoi trascinarne uno. Fai doppio clic su un'istanza per darle un nome proprio e un valore proprio per ogni proprietà. Un sottoflusso non può essere inserito in sé stesso né in uno che lo contiene. Uno ancora in uso non può essere eliminato. L'editor te lo dice invece di lasciarlo scoprire al deploy successivo.

**Da selezione a sottoflusso.** Seleziona dei nodi e premi *Selezione in sottoflusso*. Passano in un sottoflusso a sé e un'istanza prende il loro posto. Ogni filo che attraversava il bordo della selezione diventa una porta, quindi il flusso fa ciò che faceva. L'unico ingresso è l'ingresso singolo del sottoflusso, e ogni uscita che andava altrove è un'uscita del sottoflusso. Se la selezione è collegata a due nodi diversi, Flow lo dice e non cambia nulla, perché alimentare entrambi da entrambi sarebbe un altro flusso. Seleziona un gruppo e arriva con tutto ciò che contiene. Un nodo di configurazione che appartiene al flusso e che usa solo la selezione va nel sottoflusso con essa. Lo stesso vale per ciò a cui punta. Uno che usa anche qualcosa rimasto indietro diventa globale. Le due estremità continuano a condividere l'unica connessione, quindi il dispositivo non vede mai una seconda connessione al broker. Le variabili d'ambiente che i nodi spostati leggono (tipizzate come env, come `${NAME}` o `$(NAME)` in una stringa, o `env.get`) e che il flusso dichiara diventano proprietà del sottoflusso. Vengono inoltrate al flusso, quindi il valore arriva sempre da dove arrivava, e l'istanza può sovrascriverlo. Ctrl+Z annulla tutto.

**Flussi.** Fai doppio clic su una scheda, o premi *Proprietà del flusso*, per rinominarlo o eliminarlo. L'eliminazione chiede prima, poi porta via ogni nodo del flusso. Taglia anche i fili e i collegamenti che altri flussi avevano verso di esso, così il file non resta puntato sul nulla. Toglie inoltre i nodi eliminati da qualsiasi ambito Catch, Status o Complete che li nominava. Un Catch o uno Status la cui intera lista è stata eliminata conserva il suo ultimo id, perché una lista vuota significa l'intero flusso. Un nodo non passa mai dal guardare una cosa al guardare tutto alle tue spalle. Ctrl+Z lo ripristina finché non fai il deploy. L'ultimo flusso non può essere eliminato, perché un runtime senza flussi non ha dove mettere un nodo.

**I nodi di configurazione** sono nella palette sotto *configuration*. Non stanno su nessuna tela, quindi si fa doppio clic sul tipo, si compila la finestra e viene aggiunto all'elenco sotto *configuration in use*, dove un doppio clic lo modifica e la croce lo elimina. Uno che un nodo usa ancora non si elimina, e dice quanti lo usano. È lì che vi manda «Add one from the palette first» nella finestra di un nodo.

**Eliminare un collegamento.** Alt-clic. Un clic semplice non fa nulla, quindi sfiorare un collegamento durante la selezione non può rompere un flusso. Ctrl+Z lo rimette.

**Collegamenti durevoli.** Doppio clic su un collegamento. Spuntate *Durable* e viene disegnato più spesso e blu, e il nodo da cui parte riceve `ew_durable` nel file. Il segno è sulla coppia di nodi, quindi vale per ogni collegamento tra di loro. È cablaggio verso il runtime, quindi marcarne uno non riavvia mai il nodo.

**Gruppi.** Ctrl+G avvolge la selezione e Ctrl+Shift+G la scioglie, mentre un doppio clic sulla barra del titolo le dà nome e colore. Trascina un gruppo e tutto ciò che contiene va con lui. Trascina un nodo in uno e si unisce, trascinalo fuori e se ne va, e i gruppi si annidano. Eliminare un gruppo elimina ciò che contiene, e Ctrl+Z rimette tutto a posto.

**La ricerca** (Ctrl+F, o il pulsante) cerca in tutti i flussi e sottoflussi insieme. Copre nomi, tipi, id e ogni impostazione, compresa una riga nel mezzo del corpo di una funzione. Un risultato ti porta alla scheda giusta con il nodo selezionato e al centro della vista. Compaiono anche i nodi di configurazione, e il loro risultato apre la loro finestra, visto che non hanno posto su una tela.

**Filtro del debug.** Restringi la barra laterale a un flusso, ai nodi selezionati, a una parola o ai soli errori. Si applica a ciò che è già nel log e a ciò che arriva dopo, quindi restringere conserva la riga che stavi guardando.

Ogni pull request percorre tutto questo con clic in un vero browser, contro il vero binario con l'editor incorporato. Ciò include ogni finestra di nodo che il runtime offre. L'elenco viene da `GET /nodes`, quindi un nodo aggiunto il mese prossimo entra nel test il mese prossimo senza che nessuno debba ricordarsi di aggiungerlo. Scrivere quei test ha rivelato due cose che in Chromium non avevano mai funzionato: il doppio clic su un nodo per aprire la sua finestra e il trascinamento di un filo su un nodo. La tela trattiene il puntatore per tutto il trascinamento. Il bersaglio dell'evento era quindi sempre la tela, e un filo rilasciato su un nodo non trovava mai il nodo. Due dei bug più imbarazzanti che un editor visuale possa avere. Entrambi corretti.

## I flussi come codice

Il repository è dove si rivedono i flussi, quindi il repository dovrebbe poterli distribuire. Tieni il file dei flussi in git e imposta il driver di diff qui sopra perché la pull request si legga come una revisione. Poi lascia che sia il merge a distribuirlo:

```bash
hotloop-flow export -o flows.json          # the live file, byte for byte, to commit
hotloop-flow deploy -file flows.json -note "PR #12: line 3 pressure check"
```

`deploy` stampa il diff rispetto a ciò che è in esecuzione, lo stesso testo di ovunque. Poi distribuisce rispetto alla revisione da cui quel diff è stato fatto. Se qualcuno fa un deploy nel frattempo, è un 409 e una pipeline rossa, non una sovrascrittura silenziosa. `-expect-rev` lo fissa alla revisione rispetto a cui è stato fatto un piano rivisto. `-dry-run` stampa il diff e non distribuisce nulla. Un file senza nulla da cambiare non distribuisce nulla e non aggiunge nulla alla cronologia. Un merge che non ha toccato i flussi lascia il log pulito. Un nodo che non riesce ad avviarsi viene distribuito e fa comunque fallire il job, perché il resto del flusso è in esecuzione e qualcuno deve dare un'occhiata. `export -deployment 41` ricava dalla cronologia qualsiasi deploy.

**Una pipeline non tiene mai una password di amministratore.** Riceve un token API:

```bash
hotloop-flow token -name ci
```

stampa un token, una sola volta, per l'archivio dei segreti della tua pipeline CI/CD, e l'hash da dare al runtime: `HOTLOOP_FLOW_DEPLOY_TOKEN_HASH` per un token di deploy, o `auth.tokens` nel file di configurazione per qualsiasi altro. Il runtime tiene solo l'hash, come una password. Un token di deploy può leggere i flussi e distribuire, il che include il rollback. Non ha impostazioni, né inject, né editor. Entrambi i comandi leggono il token da `HOTLOOP_FLOW_TOKEN` (o `-token-file`) e l'istanza da `HOTLOOP_FLOW_URL` (o `-url`). Un token sulla riga di comando finirebbe nell'elenco dei processi e in ogni log della pipeline CI/CD che ripete il comando. Lì non va mai. La cronologia mostra il token come autore del deploy, `token:ci`, con la nota passata dalla pipeline.

Le credenziali non viaggiano mai così. Non sono nel file del flusso, quindi una distribuzione da git lascia ogni password del broker esattamente dov'era.

## Uno specchio git, se lo volete

Il log dei deploy vive sul dispositivo. Un repository è dove tutti gli altri guardano già. Ha una vista web, il blame, i backup e persone che sanno leggerlo. Punta Flow a uno e ogni deploy diventa un commit del file dei flussi. Il commit arriva su un ramo in cui scrive solo Flow. È **firmato da chi ha fatto il deploy**, all'ora in cui l'ha fatto, con la sua nota come messaggio:

```yaml
history:
  git:
    url: https://git.plant.example/line3/flows.git
    branch: main              # one nobody else pushes to
    path: flows.json
    emailDomain: plant.example  # service deploys, the commit is from service@plant.example
```

La password è un token di accesso del server git. Va in `HOTLOOP_FLOW_GIT_PASSWORD` da un Secret e mai nel file (funzionano anche `HOTLOOP_FLOW_GIT_URL` e `HOTLOOP_FLOW_GIT_USERNAME`). Un URL con una password dentro viene rifiutato all'avvio, così l'URL può sempre essere registrato nel log. Flow accetta solo `http://` e `https://`. L'immagine non ha il binario git per `file://` né chiavi per `ssh://`, e rifiutarsi di partire è meglio di un mirror che fallisce a ogni push. I rollback e le baseline all'avvio dicono cosa sono nel commit. Ogni commit porta un trailer `Flow-Deployment: N`, ed è così che un processo riavviato, o uno il cui clone è stato cancellato, riprende esattamente da dove il repository dice che era arrivato, senza duplicati.

**Non trattiene mai un deploy.** Il push avviene nella sua goroutine. Un server git fermo, lento o che rifiuta il push non costa nulla a un deploy. I commit attendono in un clone locale sotto `data/git-mirror`. Partono al push successivo che funziona, ritentato ogni minuto. `GET /deployments` dice fin dove è arrivato il mirror e l'ultimo errore, e `hotloop_flow_git_mirror_behind_deployments` è il numero su cui impostare l'allarme. Provato contro il server smart-HTTP di git dietro autenticazione basic. Tre deploy fanno tre commit di tre autori. Un push che il server rifiuta aspetta e recupera quando smette di rifiutare. Un deploy con un server git che impiega dieci secondi a dire no ritorna in millisecondi.

È Go puro (go-git), quindi il binario resta statico. Costa circa 3.8 MB di binario, ed è per questo che è misurato e non presunto. Il binario era di 48,083,106 byte prima dei cataloghi.
