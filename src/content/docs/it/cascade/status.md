---
title: "A che punto è Cascade"
description: "Cascade è rilasciato: che cosa contiene e dove si trovano l'immagine e il chart."
---

Cascade 1.9.7 è la versione di oggi, per amd64 e arm64, e 1.9.6, 1.9.5, 1.9.4, 1.9.2, 1.8.2, 1.8.1, 1.8.0, 1.7.3, 1.7.1, 1.6.3, 1.6.2, 1.6.1, 1.6.0, 1.5.1, 1.5.0, 1.4.2, 1.4.1, 1.4.0, 1.3.1, 1.3.0, 1.2.1, 1.2.0, 1.1.1, 1.1.0, 1.0.2, 1.0.1 e 1.0.0 sono le ventisette precedenti. Ecco cosa ha aggiunto ogni passo.

- **1.0.0** è la prima con il lavoro su identità e governance, ogni pezzo provato contro il vero server con cui parla: SAML, LDAP e Active Directory, SCIM, ruoli personalizzati, segreti esterni, streaming dei log, variabili, cartelle, analisi, annotazioni delle esecuzioni, policy di oscuramento e archivi blob S3 e Azure. Ha anche un nuovo editor, quindi ognuno di questi ha una schermata.
- **1.0.1** ti mantiene connesso durante una breve interruzione del database. Cascade dice di riprovare e mantiene la sessione.
- **1.0.2** permette a un workflow di firmare e verificare con una chiave HMAC conservata come credenziale. Permette anche a un modulo pubblico su un altro sito web di chiamare un webhook dal browser.
- **1.1.0** aggiunge il server MCP e le schermate che mancavano all'editor: credenziali, progetti, utenti, registro di audit, impostazioni e il tuo account. L'accesso ora è la pagina dell'editor stesso.
- **1.2.0** dà al server MCP i suoi ultimi quattro strumenti.
- **1.3.0** mette l'editor in inglese e in altre tredici lingue.
- **1.4.0** attende il database all'avvio, conserva le esecuzioni terminate per il tempo che dici e ne ripulisce i file. Può limitare quanto spesso una chiave API effettua chiamate e fa backup e ripristino.
- **1.4.2** dà alla pagina di accesso un aspetto più pulito.
- **1.5.0** permette a un proprietario di eliminare una persona, da Users, dall'API e dal server MCP.
- **1.6.0** aggiunge approvazioni a cui rispondi da un telefono, passi IA con il tuo modello, controllo del codice sorgente Git con istanze protette e connettori che sono file.
- **1.6.2** chiama Credential vault e Safe writes con il loro nome su ogni schermata e in ogni lingua.
- **1.7.1** rende Cascade un client MCP. Un passo agente può chiamare gli strumenti dei server MCP che aggiungi, e un passo chiama un solo strumento.
- **1.8.0** dà all'editor una vera tastiera. Ctrl+K va ovunque, ? elenca ogni tasto nella tua lingua ed Esc chiude ciò che sta sopra. I passi si copiano, incollano, duplicano, annullano, ripetono e spostano dalla tastiera.
- **1.8.1** fa offrire al client MCP ML-KEM-1024 come suo unico scambio post-quantistico.
- **1.9.2** completa l'IA privata. Un agente risponde mentre il modello sta ancora scrivendo e le valutazioni assegnano un punteggio a un workflow prima che una modifica vada in produzione. Cerchi nei tuoi documenti con un filtro dei permessi e mantieni la memoria della conversazione. Un modello di visione accetta immagini e file. Uso e budget del modello, un modello di riserva e una GPU che si avvia e si ferma con il lavoro ci sono tutti. Un accesso durante un'interruzione del database risponde di riprovare tra un momento.
- **1.9.5** fa tenere all'immagine i suoi dati in `/data`, così un volume montato lì funziona e basta. Un'installazione con il database nella vecchia cartella continua a leggerlo.
- **1.9.6** apre Cascade dentro la dashboard EmberNET con l'accesso già effettuato.

Ciascuna delle versioni 1.1.1, 1.2.1, 1.3.1, 1.5.1, 1.6.1, 1.6.3, 1.7.3, 1.8.2, 1.9.4 e 1.9.7 aggiunge l'immagine arm64 alla versione che la precede immediatamente in questo elenco. Nulla migra tra 1.0.0 e 1.5.1. 1.6.0 aggiunge tre tabelle, 1.7.1 nessuna, 1.8.0 non aggiunge tabelle e 1.9.2 ne aggiunge nove.

Ciò che Cascade farà dopo è nella <a href="/it/cascade/roadmap/">roadmap</a>.

Il repository è privato. L'immagine e il chart sono pubblici e si scaricano senza accedere. L'immagine è `ghcr.io/hotloop-io/hotloop-cascade`, con i tag `1.9.7`, `1.8`, `1`, `latest` e `stable`, per amd64 e arm64.
