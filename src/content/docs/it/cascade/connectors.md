---
title: "SDK per connettori"
description: "Descrivi un'API web in un file e ogni chiamata diventa un passo: la specifica pubblicata, gli strumenti per provarla e un indice per condividerla."
---

Un connettore è un file che dice come chiamare un'API web. Dice dove si trova l'API, come accedere, cosa accetta ogni chiamata e cosa risponde. Cascade trasforma ogni operazione in un passo, senza codice da scrivere o eseguire. Il formato è pubblicato (`connector schema` stampa il suo JSON Schema) e versionato. Un connettore scritto da chiunque gira quindi allo stesso modo su qualsiasi Cascade che legga la stessa versione, e il binario contiene gli strumenti per scriverne, provarne, pubblicarne e installarne uno.

Un connettore può fare ciò che fa un passo HTTP: chiamare un'API con un accesso. Ciò che aggiunge è una chiamata con nome, ingressi che sono un modulo nell'editor, un accesso che è un tipo di credenziale a sé e la condivisione come file.

## Dove si trovano

I file dei connettori vengono letti una volta, all'avvio, da `HOTLOOP_CASCADE_CONNECTORS_DIR` (di default la cartella `connectors` dentro la directory dei dati). Un file che non si legge viene saltato con un avviso nel log che dice cosa non va, mentre gli altri si caricano. Riavvia per applicare una modifica. `hotloop-cascade connector list` dice cosa c'è nella cartella. Ogni operazione è un tipo di passo chiamato `<connector>.<operation>`. La credenziale del connettore, se ne ha una, è un tipo di credenziale a sé nella schermata Credentials.

Ogni chiamata passa per la policy di uscita, quindi un'API sulla tua rete di impianto deve essere consentita (`HOTLOOP_CASCADE_EGRESS_ALLOW`). Un connettore può raggiungere solo l'unico indirizzo base che nomina, e un percorso non può uscirne.

## Il file

```yaml
connector: 1                 # the spec version; a build refuses one it doesn't read
name: acme-erp               # lowercase letters, digits, dashes; the steps are acme-erp.<operation>
title: Acme ERP
version: 1.2.0
description: Orders and parts from the Acme ERP.
credential:                  # optional: the login the steps use
  title: Acme ERP login
  fields:
    - {name: baseUrl, title: Base URL, required: true}
    - {name: token, title: API token, secret: true, required: true}
base: credential.baseUrl     # an https:// address, or credential.<field>
auth: {type: bearer, field: token}
headers: {X-Client: cascade} # sent on every call
operations:
  - name: getOrder
    title: Get an order
    method: GET              # GET, POST, PUT, PATCH or DELETE
    path: /orders/{id}
    params:
      - {name: id, title: Order id, in: path, required: true}
      - {name: expand, in: query, kind: boolean}
  - name: listOrders
    title: List orders
    method: GET
    path: /orders
    result: {path: data, each: true}
    paginate: {type: cursor, param: cursor, next: meta.next}
  - name: createOrder
    title: Create an order
    method: POST
    path: /orders
    params:
      - {name: customer, in: body, required: true}
      - {name: quantity, in: body, kind: integer}
      - {name: Idempotency-Key, in: header}
```

**auth** è `none`, `bearer` (`field` contiene il token), `header` (`name` e `field`), `query` (`name` e `field`) o `basic`. Per l'ultimo, `username` e `password` nominano i campi della credenziale. I segreti restano nella credenziale; il file non ne contiene mai uno.

**params** sono gli ingressi di un'operazione e diventano il modulo del passo. `in` dice dove va ciascuno. `path` riempie `{name}` nel percorso, con escape, e deve essere obbligatorio. Gli altri posti sono `query`, `header` e `body`, che è un campo dell'oggetto JSON inviato. `kind` è `string` (il predefinito), `text`, `number`, `integer`, `boolean`, `object`, `list` oppure `options` (con `options: [a, b]`). Un oggetto o una lista va nel corpo. Un valore che non si adatta al suo tipo, o uno obbligatorio vuoto, ferma il passo prima che venga inviato qualsiasi cosa. Come ogni ingresso di un passo, un parametro può essere un'espressione.

**result** dice dove sono gli elementi. Senza `result`, la risposta è l'elemento. Un valore semplice è `{"value": ...}`, il testo è `{"body": ...}` e una risposta vuota è `{"status": 204}`. `path` è un percorso puntato nella risposta. Con `each: true` la lista lì presente diventa un elemento per ogni voce, ed è così che un passo produce molti elementi. Una risposta `null` dove dovrebbe esserci una lista è una lista vuota.

**paginate** scorre una lista per te, per un GET con `result.each`. `type: cursor` invia il cursore nel parametro di query `param` e legge il successivo dalla risposta in `next`. Si ferma quando è vuoto o manca. `type: page` conta a partire da `start` (1) e si ferma su una pagina senza elementi. Entrambi si fermano a `maxPages` (100).

Una chiamata fallita è un passo fallito con ciò che ha detto l'API, classificato come fanno i connettori integrati. La policy di ripetizione del passo ripete un 429 o un 5xx, lascia un 4xx e rispetta un `Retry-After`. L'URL non viene mai messo in un messaggio, perché può contenere una chiave.

## Scriverne uno

```bash
hotloop-cascade connector init acme -o acme.yaml     # a starting point
hotloop-cascade connector validate acme.yaml         # everything wrong with it, in one list
hotloop-cascade connector call acme.yaml getOrder \
    --param id=7 --credential baseUrl=https://erp.plant.lan --credential token=... \
    --allow erp.plant.lan                            # try one operation against the real API
hotloop-cascade connector schema > connector.schema.json   # for your editor
```

`call` esegue l'operazione come farebbe un passo, con lo stesso codice, e stampa una riga JSON per elemento.

## Pubblicare e installare

Un indice è un file statico che chiunque può ospitare accanto ai file dei connettori, senza nulla in esecuzione dietro:

```bash
hotloop-cascade connector index ./published -o ./published/index.yaml
```

`index` legge ogni file di connettore nella cartella, li controlla e li elenca con uno SHA-256 ciascuno. Metti la cartella su qualsiasi server web. Su un host Cascade:

```bash
hotloop-cascade connector install acme --index https://plant.example/connectors/index.yaml
hotloop-cascade connector install acme --index ... --version 1.1.0
```

`install` scarica l'indice, sceglie la versione (la più recente di default) e scarica il file accanto all'indice. Rifiuta il file se il suo hash non è quello dell'indice o se nome e versione non sono quelli richiesti. Poi controlla il file rispetto alla specifica e solo allora lo scrive nella directory dei connettori. Riavvia Cascade per caricarlo. Nomini l'indice una volta, quando esegui `install`, e Cascade non ne scarica mai uno di sua iniziativa.
