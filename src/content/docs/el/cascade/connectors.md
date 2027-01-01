---
title: "Connector SDK"
description: "Περιγράψτε ένα web API σε ένα αρχείο και κάθε κλήση γίνεται βήμα: η δημοσιευμένη προδιαγραφή, τα εργαλεία για δοκιμή και ένα ευρετήριο για κοινή χρήση."
---

Ένας σύνδεσμος (connector) είναι ένα αρχείο που λέει πώς καλείται ένα web API. Λέει πού βρίσκεται το API, πώς γίνεται η σύνδεση, τι δέχεται κάθε κλήση και τι απαντά. Το Cascade μετατρέπει κάθε λειτουργία σε βήμα, χωρίς κώδικα να γράψετε ή να τρέξετε. Η μορφή είναι δημοσιευμένη (το `connector schema` τυπώνει το JSON Schema της) και έχει εκδόσεις. Ένας σύνδεσμος γραμμένος από οποιονδήποτε τρέχει επομένως το ίδιο σε κάθε Cascade που διαβάζει την ίδια έκδοση, και το εκτελέσιμο περιέχει τα εργαλεία για να γράψετε, δοκιμάσετε, δημοσιεύσετε και εγκαταστήσετε έναν.

Ένας σύνδεσμος μπορεί να κάνει ό,τι κάνει ένα βήμα HTTP: να καλεί ένα API με μία σύνδεση. Αυτό που προσθέτει είναι μια κλήση με όνομα, εισόδους που είναι φόρμα στον επεξεργαστή, μια σύνδεση που είναι δικός της τύπος διαπιστευτηρίου, και κοινή χρήση ως αρχείο.

## Πού βρίσκονται

Τα αρχεία συνδέσμων διαβάζονται μία φορά, στην εκκίνηση, από το `HOTLOOP_CASCADE_CONNECTORS_DIR` (από προεπιλογή ο φάκελος `connectors` μέσα στον κατάλογο δεδομένων). Ένα αρχείο που δεν διαβάζεται παραλείπεται με προειδοποίηση στο αρχείο καταγραφής που λέει τι φταίει, ενώ τα υπόλοιπα φορτώνονται. Επανεκκινήστε για να ισχύσει μια αλλαγή. Το `hotloop-cascade connector list` λέει τι υπάρχει στον φάκελο. Κάθε λειτουργία είναι ένας τύπος βήματος με όνομα `<connector>.<operation>`. Το διαπιστευτήριο του συνδέσμου, αν έχει, είναι δικός του τύπος διαπιστευτηρίου στην οθόνη Credentials.

Κάθε κλήση περνά από την πολιτική εξόδου, οπότε ένα API στο δίκτυο του εργοστασίου σας πρέπει να επιτρέπεται (`HOTLOOP_CASCADE_EGRESS_ALLOW`). Ένας σύνδεσμος μπορεί να φτάσει μόνο τη μία βασική διεύθυνση που ονομάζει, και μια διαδρομή δεν μπορεί να την εγκαταλείψει.

## Το αρχείο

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

**auth** είναι `none`, `bearer` (το `field` κρατά το διακριτικό), `header` (`name` και `field`), `query` (`name` και `field`) ή `basic`. Για το τελευταίο, τα `username` και `password` ονομάζουν τα πεδία του διαπιστευτηρίου. Τα μυστικά μένουν στο διαπιστευτήριο· το αρχείο δεν περιέχει ποτέ κανένα.

**params** είναι οι είσοδοι μιας λειτουργίας και γίνονται η φόρμα του βήματος. Το `in` λέει πού πηγαίνει κάθε μία. Το `path` συμπληρώνει το `{name}` στη διαδρομή, με διαφυγή, και πρέπει να είναι υποχρεωτικό. Οι άλλες θέσεις είναι `query`, `header` και `body`, που είναι ένα πεδίο του αντικειμένου JSON που στέλνεται. Το `kind` είναι `string` (η προεπιλογή), `text`, `number`, `integer`, `boolean`, `object`, `list` ή `options` (με `options: [a, b]`). Ένα αντικείμενο ή μια λίστα πηγαίνει στο σώμα. Μια τιμή που δεν ταιριάζει στον τύπο της, ή μια υποχρεωτική που είναι κενή, σταματά το βήμα πριν σταλεί οτιδήποτε. Όπως κάθε είσοδος βήματος, μια παράμετρος μπορεί να είναι έκφραση.

Το **result** λέει πού είναι τα στοιχεία. Χωρίς `result` η απάντηση είναι το στοιχείο. Μια γυμνή τιμή είναι `{"value": ...}`, το κείμενο είναι `{"body": ...}` και μια κενή απάντηση είναι `{"status": 204}`. Το `path` είναι διαδρομή με τελείες μέσα στην απάντηση. Με `each: true` η λίστα εκεί γίνεται ένα στοιχείο ανά καταχώριση, έτσι ένα βήμα βγάζει πολλά στοιχεία. Μια απάντηση που είναι `null` εκεί που θα έπρεπε να είναι λίστα είναι κενή λίστα.

Το **paginate** διατρέχει μια λίστα για εσάς, για ένα GET με `result.each`. Το `type: cursor` στέλνει τον δρομέα στην παράμετρο ερωτήματος `param` και διαβάζει τον επόμενο από την απάντηση στο `next`. Σταματά όταν είναι κενός ή λείπει. Το `type: page` μετρά προς τα πάνω από το `start` (1) και σταματά σε σελίδα χωρίς στοιχεία. Και τα δύο σταματούν στο `maxPages` (100).

Μια αποτυχημένη κλήση είναι ένα αποτυχημένο βήμα με ό,τι είπε το API, ταξινομημένο όπως το ταξινομούν οι ενσωματωμένοι σύνδεσμοι. Η πολιτική επανάληψης του βήματος επαναλαμβάνει ένα 429 ή 5xx, αφήνει ένα 4xx και τηρεί ένα `Retry-After`. Το URL δεν μπαίνει ποτέ σε μήνυμα, επειδή μπορεί να φέρει κλειδί.

## Πώς γράφεται ένας

```bash
hotloop-cascade connector init acme -o acme.yaml     # a starting point
hotloop-cascade connector validate acme.yaml         # everything wrong with it, in one list
hotloop-cascade connector call acme.yaml getOrder \
    --param id=7 --credential baseUrl=https://erp.plant.lan --credential token=... \
    --allow erp.plant.lan                            # try one operation against the real API
hotloop-cascade connector schema > connector.schema.json   # for your editor
```

Το `call` εκτελεί τη λειτουργία όπως θα την εκτελούσε ένα βήμα, με τον ίδιο κώδικα, και τυπώνει μία γραμμή JSON ανά στοιχείο.

## Δημοσίευση και εγκατάσταση

Ένα ευρετήριο είναι ένα στατικό αρχείο που μπορεί να φιλοξενήσει οποιοσδήποτε δίπλα στα αρχεία συνδέσμων, χωρίς τίποτα να τρέχει πίσω του:

```bash
hotloop-cascade connector index ./published -o ./published/index.yaml
```

Το `index` διαβάζει κάθε αρχείο συνδέσμου στον φάκελο, ελέγχει το καθένα και τα απαριθμεί με ένα SHA-256 το καθένα. Βάλτε τον φάκελο σε οποιονδήποτε διακομιστή ιστού. Σε έναν host Cascade:

```bash
hotloop-cascade connector install acme --index https://plant.example/connectors/index.yaml
hotloop-cascade connector install acme --index ... --version 1.1.0
```

Το `install` φέρνει το ευρετήριο, επιλέγει την έκδοση (τη νεότερη από προεπιλογή) και φέρνει το αρχείο από δίπλα στο ευρετήριο. Απορρίπτει το αρχείο αν το hash του δεν είναι του ευρετηρίου ή αν το όνομα και η έκδοσή του δεν είναι αυτά που ζητήθηκαν. Έπειτα ελέγχει το αρχείο απέναντι στην προδιαγραφή και μόνο τότε το γράφει στον κατάλογο συνδέσμων. Επανεκκινήστε το Cascade για να το φορτώσετε. Ονομάζετε το ευρετήριο μία φορά, όταν τρέχετε το `install`, και το Cascade δεν φέρνει ποτέ κανένα από μόνο του.
