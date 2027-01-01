---
title: "File di schermata"
description: "Esportate una schermata Glass in un file e importatela in un'altra installazione, con ogni tag, dispositivo e script elencato e una mappatura dei nomi."
---

Una schermata è del cliente, e viaggia come file. Esporta una schermata Glass da un'installazione e importala in un'altra. Nulla di essa vive nel codice di HotLoop: né il layout, né i nomi dei tag, né il testo. Lo stesso file funziona in HotLoop IoT, Edge e Gateway, perché fanno girare un solo insieme di schermate Glass ([HotLoop Glass](/it/iot/dashboards/)).

Il Relay non ha interfaccia né schermate. Le schermate Glass di Flow fanno parte dei suoi flussi, che hanno il proprio Import ed Export. Per HotLoop for CODESYS le schermate sono quelle dell'Edge.

## Esporta dalla schermata Glass, importa nella barra

Nella schermata Glass, **Esporta** (accanto a Modifica) salva `<id>.hotloop-screen.json`. **Importa**, nella barra accanto a Nuova schermata Glass, legge un file. Ti dice di cosa ha bisogno il file e cosa manca qui. Abbini ogni tag, dispositivo, entità, script o ricetta mancante a uno che esiste. Poi ricontrolla e salva.

Importare richiede `dashboards.write`, quindi è di un admin. Esportare richiede `dashboards.read`, e la schermata Glass deve essere una di quelle che ti vengono offerte.

Via API usa [`GET /api/dashboards/{id}/export`](/it/iot/api/#get-apidashboardsidexport) e [`POST /api/dashboards/import`](/it/iot/api/#post-apidashboardsimport). È ciò che chiama la schermata. Un'importazione non salva mai ciò che la costruzione della stessa schermata Glass rifiuterebbe.

Anche le schermate fornite con HotLoop arrivano come file di schermata: vedi SCREEN-TEMPLATES.md.

## Il file è JSON semplice, fino a 4 MiB, con tutto ciò che serve alla schermata

Il file è JSON UTF-8, fino a 4 MiB.

```json
{
  "format": "hotloop-screen",
  "formatVersion": 1,
  "exported": { "product": "edge", "version": "4.22.1", "at": "2026-11-19T16:00:00Z" },
  "screen": {
    "id": "line-2",
    "name": "Line 2",
    "kind": "cards",
    "roles": ["operator", "admin"],
    "homeFor": ["operator"],
    "screens": ["line-2-panel"],
    "position": 1,
    "cards": [
      { "id": "temp", "type": "gauge", "title": "Zone 1", "w": 3, "h": 3, "config": { "tag": "press-01/Zone1_Temp" } }
    ]
  },
  "requires": {
    "tags": [ { "key": "press-01/Zone1_Temp", "dataType": "float", "unit": "C", "writable": false } ],
    "entities": [], "scripts": [], "recipes": [], "devices": [], "equipment": []
  }
}
```

**`format` e `formatVersion`.** `format` è sempre `hotloop-screen`, e `formatVersion` è un numero intero da 1. Un HotLoop legge la propria versione e le precedenti. Rifiuta una più recente e dice quale versione è il file e quale legge. Un campo aggiunto al file è una nuova versione, perché un lettore rifiuta un campo che non conosce e un campo scartato senza una parola è peggio di un rifiuto. Questa è la versione 1.

**`exported`.** Dice quale prodotto e quale versione hanno scritto il file, e quando. È per la persona che legge il file: nulla ne viene deciso. Sono i tipi di scheda a decidere se un HotLoop può mostrare la schermata, e un tipo di scheda sconosciuto viene rifiutato per nome.

**`screen`.** È la schermata Glass come la tiene l'API delle schermate Glass, senza la contabilità propria dell'installazione: `version`, `updatedBy`, `createdAt` e `updatedAt`. `description` viene omessa quando è vuota.

Le schede sono in ordine di lettura. Ognuna ha la sua dimensione (`w` su 12 colonne, `h` in righe) e il suo `config`, esattamente come [HotLoop Glass](/it/iot/dashboards/#le-schede) descrive ogni tipo.

Il layout è un flusso di schede, mai coordinate in pixel. Una scheda di simboli colloca i suoi simboli al pixel sulla propria pagina, dentro il suo config. Le sue tubazioni stanno nel config accanto. Una tubazione registra cosa collega quale punto di connessione di quale simbolo, in quale mezzo, e il tag con cui scorre. Un percorso non è mai nel file: la pagina lo ricalcola dovunque la schermata si apra, così un P&ID torna disegnato com'è partito.

**Le risorse sono dentro.** La pianta di un piano su una scheda mappa e lo sfondo di una scheda di simboli sono URL di dati PNG in base64, nel `config` della scheda. Un file è l'intera schermata: inviarlo è inviare anche l'immagine. I limiti sono quelli della schermata Glass: 700 KB per immagine e 2 MiB per schermata.

**I collegamenti tra schermate.** Lo `screen` di una scheda `machine` e un link markdown della forma `[text](screen:dryer-5)` nominano un'altra schermata Glass per id. Non sono in `requires`, e un'importazione non li controlla. Le schermate di uno stabilimento si importano in qualsiasi ordine. Dove la schermata manca o non è offerta alla persona, la tessera e il link si leggono come testo semplice. Un file di schermata mantiene gli id come scritti: importa le schermate che una tessera apre con gli stessi id.

**`requires`.** Elenca ciò che la schermata richiede dall'installazione su cui arriva, ricavato dalle schede:

* Ogni tag che la schermata legge. Ognuno viene con il tipo e l'unità che aveva dove è stato esportato. Dice anche se un pulsante o un setpoint vi scrive.
* Gli id di entità, script, ricette, dispositivi e apparecchiature che le schede nominano.

È per le persone e per gli strumenti che vogliono guardare prima di importare. L'importazione lo ricalcola dalle schede e non si fida mai di questo blocco. Dove il tipo di un tag nel file differisce da quello del tag su cui arriva, è un avviso.

**La bacheca a muro non viene esportata.** È l'insieme di indicatori fissati di un'installazione, non un layout. Esportarla dà un `400`, e un file il cui `kind` è `wall` viene rifiutato.

**Assegnazioni.** `roles`, `homeFor`, `screens` e `position` sono nel file, così una schermata torna com'è partita. Sono anche la parte più legata a una singola installazione: il nome di un pannello appartiene a una sola schermata Glass di un'installazione, e un ruolo ha una sola home. Un'importazione le applica. Lo dice (`assignment`) quando questa installazione dà già quel nome di schermata o la home di quel ruolo a un'altra schermata Glass. **Salta le assegnazioni** lascia fuori `screens` e `homeFor` e mantiene `roles`.

## Un'importazione supera cinque controlli prima che venga salvato qualcosa

Nulla viene salvato finché ogni controllo non è superato:

1. **Il file.** È JSON, con il `format` giusto e una versione che questa build legge. Non ha campi che questa build non conosce, e il suo tipo è `cards`.
2. **Le tue modifiche.** Puoi dargli un nuovo id o nome, saltare le assegnazioni e impostare la **mappa**. La mappa ha queste parti:

* `tags` abbina una chiave intera a una chiave intera. La vecchia chiave è il tag come lo nomina il file, o come si legge una volta che il dispositivo si è spostato.
* `devices` abbina id a id. Sposta anche la parte dispositivo di ogni tag che la mappa `tags` non nomina: spostare una schermata da un PLC a un altro è quindi una sola voce.
* `entities`, `scripts`, `recipes` ed `equipment` abbinano gli id uno a uno. Gli id sono numeri che hanno significato solo dove sono stati creati.

La legenda di un trend si sposta con il suo tag. Una voce di mappa che nessuna scheda ha usato è un avviso. Una mappatura che non ha fatto nulla è il modo in cui una schermata finisce per puntare alla vecchia cosa.

3. **Le regole proprie della schermata Glass.** Riguardano l'id, il nome, il config di ogni scheda, le dimensioni e il limite in byte. Vengono controllate nella forma memorizzata.
4. **Tutto ciò che le schede nominano, senza eccezioni.** Ogni tag, entità, script, ricetta, dispositivo e id di apparecchiatura mancante viene elencato, non solo il primo: un solo passaggio dice cosa abbinare. Un pulsante o un setpoint su un tag non scrivibile è `writable`. Un valore di pulsante o un limite di setpoint fuori dall'intervallo del tag è `screen`. Anche un ruolo che non esiste è `screen`.
5. **L'id e le assegnazioni.** Un id già preso è `exists`, a meno che tu abbia chiesto di **sostituirlo**. Sostituire salva sopra quella schermata Glass alla versione che ha adesso: un salvataggio fatto mentre guardavi dà quindi un `409`, non una sovrascrittura.

Una prova a secco fa tutto questo e non salva nulla. L'importazione viene registrata come evento `config` sulla schermata Glass. L'evento dice chi ha importato, da quale prodotto e versione, e quante schede.

## Sposta una schermata da un'installazione a un'altra in quattro passi

1. Esporta sulla prima installazione.
2. Sulla seconda, assicurati che esistano i dispositivi e i tag che la schermata legge. Portano indirizzi che appartengono all'impianto: un file di schermata non li porta quindi.
3. Importa. Se i nomi dei tag differiscono, abbinali nella finestra, oppure abbina il dispositivo se differisce solo quello.
4. La schermata si apre sulla seconda installazione com'era sulla prima.

## Un progetto Perspective arriva come pannelli

Un intero progetto Ignition Perspective arriva come pannelli, molte schermate in una volta. Usa [la sua importazione](/it/iot/perspective-import/) e non un file di schermata. Un pannello si esporta e si importa come file di schermata come ogni altra scheda.

## Una visualizzazione CODESYS arriva allo stesso modo

La stessa importazione legge una visualizzazione CODESYS, l'esportazione nativa dell'IDE, e ne ricava la schermata. Dice cosa ha lasciato fuori: [Importazione schermate CODESYS](/it/iot/codesys-screen-import/).

## La versione 1 lascia fuori dispositivi, tag, bacheca a muro e firme

La versione 1 lascia fuori i dispositivi e i tag che una schermata legge: i loro indirizzi sono dell'impianto e non della schermata. Lascia fuori anche la bacheca a muro, più schermate in un file e una firma sul file. Un file è JSON semplice: leggilo prima di importarne uno che ti è stato inviato.
