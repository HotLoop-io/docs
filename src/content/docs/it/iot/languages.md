---
title: "Lingue dell'interfaccia web"
description: "L'interfaccia web in inglese e in altre tredici lingue, arabo da destra a sinistra, da scegliere in alto o nella scheda di accesso."
---

Un operatore che legge la schermata nella propria lingua commette meno errori al pannello. L'interfaccia web di HotLoop IoT, Edge e Gateway esiste in inglese e in altre 13 lingue. HotLoop for CODESYS fa girare l'interfaccia di Edge, quindi vale anche per esso. Le lingue sono:

* Spagnolo (es), francese (fr), italiano (it) e tedesco (de).
* Norvegese bokmål (nb), bulgaro (bg), greco (el) e coreano (ko).
* Giapponese (ja), vietnamita (vi), hindi (hi) e cinese semplificato (zh-Hans).
* Arabo (ar), disposto da destra a sinistra.

Sceglietene una nella casella della lingua nella barra in alto, oppure nella scheda di accesso. La scelta viene ricordata in questo browser. Se non scegliete nulla, la pagina usa la prima delle lingue del browser che HotLoop ha, e l'inglese se nessuna corrisponde. Una lingua compare nel selettore solo quando il suo file è completo.

La lingua imposta più delle parole:

* Ogni parola di ogni schermata.
* L'ordine e i segni dei numeri, come la virgola decimale in tedesco, francese e spagnolo.
* Date e orari, su un orologio a 24 ore.
* Le forme del plurale: l'arabo ne ha sei.
* La direzione della pagina.

I nomi di prodotti e protocolli (HotLoop, Modbus, OPC UA, MQTT, Sparkplug, CODESYS, UniFi) restano come scritti. I valori dell'impianto vengono mostrati così come sono: nomi di tag, nomi di dispositivi, messaggi di allarme digitati da qualcuno e testo di errore restituito dal server.

## Ogni schermata è completa in ogni lingua del selettore

* Ogni schermata è disegnata da un messaggio per frase. Una lingua non è mai mezza pagina di parole sue e mezza di inglese. Compare nel selettore solo quando ogni schermata è completa.
* I plurali seguono le regole CLDR di Unicode per ogni lingua. «1 dispositivo», «2 dispositivi» e le sei forme dell'arabo si leggono come un madrelingua si aspetta.
* Numeri e date vengono dalla formattazione propria del browser per la lingua scelta. Un lettore tedesco vede 1.234,5 e un lettore americano vede 1,234.5.
* Cambiare lingua ridisegna ogni schermata in una volta, senza ricaricare, mentre l'inglese si carica con la pagina. Ogni altra lingua viene scaricata solo quando qualcuno la sceglie: uno stabilimento che lavora in una sola lingua non scarica mai le altre dodici.
* Il layout si ribalta da solo per l'arabo. Margini, allineamento e spaziatura si invertono tutti con la lingua.

Un test nel browser della suite completa lo dimostra sulla pagina vera. Apre HotLoop in ogni lingua a una larghezza da desktop e da telefono e percorre ogni schermata. Controlla queste cose:

* La direzione è giusta.
* Nulla scorre lateralmente.
* Nessun messaggio compare come segnaposto.
* I numeri si leggono alla maniera della lingua.
* La scelta sopravvive a un ricaricamento.

## Il testo del server, la documentazione e i valori del chart restano nelle loro parole

* Il testo che invia il server: i messaggi di errore dell'API, i messaggi di notifica e di allarme, e la CLI. L'interfaccia li mostra come arrivano.
* La documentazione, i nomi del server OPC UA, il broker MQTT e i valori del chart Helm.
