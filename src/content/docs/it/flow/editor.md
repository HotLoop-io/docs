---
title: "L'editor di HotLoop Flow"
description: "L'editor di Flow in chiaro e scuro: la tela, la revisione prima di un rilascio, un messaggio tracciato e l'accesso."
---

Vedi tutta la tua linea su una sola schermata. L'editor segue il tuo sistema, chiaro o scuro, e ogni immagine qui sotto è mostrata in entrambe le versioni, prima la chiara. Ogni immagine viene da `web/shots/screenshots.sh`, che avvia il binario vero e un browser vero. Le immagini vengono rifatte quando l'editor cambia, quindi corrispondono a ciò che esegui. L'impianto sulla tela è una linea di forni con due deploy alle spalle.

## Cablare, eseguire, osservare

![L'editor su una linea di forni: la tela, la cronologia dei rilasci e i pannelli di debug e di esecuzione](/synced/flow/docs/screenshots/editor.png)
![Lo stesso, in scuro](/synced/flow/docs/screenshots/editor-dark.png)

La tela è ciò che sta girando. Il pannello di debug sotto stampa ciò che vedono i tuoi nodi di debug. La tabella Runtime accanto conta ciò che è entrato e uscito da ogni nodo e mostra una barra per il riempimento di ogni coda. Quando una linea si comporta male, lo leggi sullo schermo invece di scavare in un log.

## Rivederlo prima che arrivi alla linea

![Il pannello di revisione con un nodo modificato e una casella di nota, accanto alla tela con quel nodo evidenziato](/synced/flow/docs/screenshots/review.png)
![Lo stesso, in scuro](/synced/flow/docs/screenshots/review-dark.png)

Deploy apre una revisione invece di fare il deploy. Disegna la modifica sulla tela, la scrive a parole e ti chiede una nota. La nota finisce nella cronologia accanto al tuo nome, così chi riceve la chiamata alle 2 di notte può vedere che cosa è cambiato e perché.

## Seguire un messaggio lungo i collegamenti

![Un messaggio tracciato illuminato lungo la tela con il tempo speso da ogni nodo, e il pannello di debug sotto](/synced/flow/docs/screenshots/debug.png)
![Lo stesso, in scuro](/synced/flow/docs/screenshots/debug-dark.png)

Fai clic su Trace su una riga di debug e il percorso fatto da quel messaggio si illumina sulla tela, salto dopo salto. Vedi che cosa ha fatto ogni nodo e quanto ci ha messo. Trasformalo in un test, o riproducilo in una bozza, dallo stesso pannello.

## Accedi una volta, con la scheda o dalla dashboard

![La scheda di accesso](/synced/flow/docs/screenshots/signin.png)
![Lo stesso, in scuro](/synced/flow/docs/screenshots/signin-dark.png)

![L'avviso che un runtime mostra quando la dashboard fa accedere le persone e questa pagina è stata aperta in un altro modo](/synced/flow/docs/screenshots/dashboard-signin.png)
![Lo stesso, in scuro](/synced/flow/docs/screenshots/dashboard-signin-dark.png)

Flow parte bloccato, quindi la prima cosa che vede chiunque è un accesso. Quando la dashboard EmberCORE fa accedere le persone, un runtime aperto in un altro modo rimanda alla dashboard. Non chiede una seconda password.
