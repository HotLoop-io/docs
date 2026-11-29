---
title: "Ανάπτυξη του Flow"
description: "Flow σε Kubernetes με Helm, σε μηχάνημα με Podman και Quadlet, ή με απλό podman run, μαζί με αντίγραφα ασφαλείας και το μυστικό που δεν πρέπει να χάσετε."
---

Τρεις τρόποι να μπείτε, όλοι από την ίδια εικόνα, `ghcr.io/hotloop-io/hotloop-flow`, φτιαγμένη για amd64 και arm64:

| Έχετε | Χρησιμοποιήστε |
|---|---|
| Ένα cluster Kubernetes, k3s σε Pi περιλαμβάνεται | [Helm](#kubernetes) |
| Ένα μηχάνημα Linux με systemd | [Podman με Quadlet](#podman-με-quadlet) |
| Δέκα λεπτά και περιέργεια | [`podman run`](#podman-run) |

Κανένα αρχείο Docker Compose, και δεν θα υπάρξει. Το Quadlet παραδίδει το container στο systemd, που ήδη ξέρει να επανεκκινεί πράγματα, να τα τακτοποιεί μετά το δίκτυο και να κρατά τα αρχεία καταγραφής τους. Ένας δεύτερος επόπτης από πάνω είναι απλώς ένα ακόμη πράγμα που μπορεί να είναι εκτός λειτουργίας όταν το χρειάζεστε.

## Τι χρειάζεται κάθε εγκατάσταση

Όποιον δρόμο κι αν διαλέξετε, το Flow δεν ξεκινά χωρίς τρία πράγματα:

- **Έναν λογαριασμό διαχειριστή.** Ένα όνομα χρήστη και ένα **hash bcrypt** του κωδικού του, ποτέ ο ίδιος ο κωδικός. Το `hotloop-flow hash-password -password '...'` φτιάχνει ένα, και η εικόνα μπορεί να το τρέξει για εσάς. Οτιδήποτε δεν είναι hash bcrypt είναι σφάλμα εκκίνησης, ώστε ένας κωδικός σε απλό κείμενο να μην καταλήξει σε αρχείο διαμόρφωσης κατά λάθος.
- **Ένα μυστικό διαπιστευτηρίων.** Κρυπτογραφεί κάθε κωδικό broker και κάθε σύνδεση βάσης δεδομένων που κρατούν οι ροές σας. **Αν το χάσετε, αυτά τα διαπιστευτήρια χάνονται**, και μοιάζει με μια απόλυτα καθαρή εκκίνηση μέχρι το MQTT να σταματήσει να πιστοποιείται. Δημιουργήστε το μία φορά, αποθηκεύστε το κάπου που επιζεί του μηχανήματος και μην αφήσετε ποτέ τίποτα να το δημιουργήσει ξανά.
- **Ένα μέρος για να ζει το `/data`.** Εκεί πηγαίνουν οι ροές, τα διαπιστευτήρια και τρεις γενιές αντιγράφων ασφαλείας. Ένα container χωρίς τόμο δουλεύει μέχρι να επανεκκινηθεί.

Το πλαίσιο (ροής, καθολικό και κόμβου) κρατιέται σε ένα αρχείο SQLite, `state.db`, στον ίδιο τόμο, και επιζεί μιας επανεκκίνησης όπως κι αν αναπτύξετε. Το ίδιο και οι ουρές πίσω από τα ανθεκτικά καλώδια. Ένα container χωρίς τόμο χάνει το αρχείο μαζί με όλα τα άλλα, άρα κρατά το πλαίσιο μόνο μέχρι να αντικατασταθεί το container. Τι γράφεται, πόσο συχνά και τι κοστίζει σε μια κάρτα flash βρίσκεται στο [Ανθεκτική κατάσταση, μετρημένη](/el/flow/durable-state/).

---

## Kubernetes

```bash
helm repo add hotloop-flow https://hotloop.io/hotloop-flow/
helm install line3-flows hotloop-flow/hotloop-flow
```

Αυτή είναι ολόκληρη η εγκατάσταση, σε οποιοδήποτε cluster. Το chart δημιουργεί τον κωδικό διαχειριστή και το μυστικό διαπιστευτηρίων στην πρώτη εγκατάσταση και αποθηκεύει και τα δύο σε ένα Secret με το όνομα της έκδοσης. Διαβάστε τον κωδικό πίσω με:

```bash
kubectl get secret line3-flows-auth -o jsonpath='{.data.admin-password}' | base64 -d
```

**Στην αναβάθμιση διαβάζει και τα δύο πίσω από αυτό το Secret αντί να φτιάξει καινούρια.** Αυτή είναι η γραμμή ανάμεσα σε μια αναβάθμιση και στην απώλεια όλων των διαπιστευτηρίων στο PVC. (Ο παραγόμενος κωδικός δεν δούλευε καθόλου πριν από το 2.0.2: το hash που έλεγχε η εφαρμογή ήταν φτιαγμένο από διαφορετικό τυχαίο κωδικό από αυτόν που αποθήκευσε το chart. Διορθώθηκε, και μια έκδοση που εγκαταστάθηκε με το σφάλμα επισκευάζεται επί τόπου με αναβάθμιση, χωρίς να αλλάξει ο κωδικός ή το μυστικό διαπιστευτηρίων.)

Για να διαλέξετε τα δικά σας:

```bash
helm install line3-flows hotloop-flow/hotloop-flow \
  --set auth.passwordHash="$(podman run --rm ghcr.io/hotloop-io/hotloop-flow:{{flow}} hash-password -password 'something-long')" \
  --set hotloopFlow.credentialSecret="$(openssl rand -hex 32)"
```

Το `auth.password` δέχεται έναν κωδικό σε απλό κείμενο και τον κάνει hash κατά την εγκατάσταση, αν το προτιμάτε. Το `auth.passwordHash` υπερισχύει όταν ορίζονται και τα δύο.

### Μία εγκατάσταση, ένα pod

Πολλαπλές εγκαταστάσεις σημαίνει πολλαπλές **εκδόσεις**, όχι πολλαπλά replicas, και το chart καρφώνει `replicaCount: 1`, κάτι που κρατά μία και μόνη πηγή αλήθειας για την εγκατάσταση. Το Flow κρατά την κατάσταση των ροών και ανοιχτές συνδέσεις με brokers και PLC, οπότε δύο pods πίσω από ένα Service θα εγγράφονταν και τα δύο και θα έγραφαν και τα δύο, και ο historian σας θα έπαιρνε σιωπηλά τα πάντα δύο φορές. Χρειάζεστε περισσότερα; Εγκαταστήστε μια δεύτερη έκδοση με δικές της ροές.

### Πόροι

Προρυθμίσεις, όχι ωμοί αριθμοί. Το `resources.preset` είναι `small` (η προεπιλογή), `medium`, `large` ή `custom`:

| Προρύθμιση | Αιτήματα | Όρια |
|---|---|---|
| `small` | 10m CPU, 64Mi | 500m CPU, 256Mi |
| `medium` | 50m CPU, 128Mi | 1 CPU, 512Mi |
| `large` | 200m CPU, 512Mi | 2 CPU, 2Gi |

Σε αδράνεια, η διεργασία κρατά περίπου 16,6 MiB resident (μέθοδος και εντολή στο [docs/bench/](/el/flow/benchmarks/#μνήμη)), οπότε το `small` χρονοπρογραμματίζεται σε έναν κόμβο άκρου με 64Mi για εφεδρεία.

Το Flow διαβάζει το όριο μνήμης του container κατά την εκκίνηση και ζητά από το runtime του Go να κρατά τη heap κάτω από το 85% του, ώστε ο συλλέκτης να δουλεύει σκληρότερα όσο η heap πλησιάζει το όριο αντί να την αφήνει να διπλασιαστεί και να σκοτωθεί. Το αρχείο καταγραφής το λέει στην εκκίνηση (`memory limit for the collector`). Ορίστε εσείς το `GOMEMLIMIT` και αυτό υπερισχύει. Το όριο πρέπει να αφήνει χώρο για ό,τι είναι ζωντανό: ένα αρχείο ροών περίπου 13.000 κόμβων κρατά περίπου 800 MiB, οπότε διαστασιολογήστε ένα εργοστάσιο τέτοιου μεγέθους σε 3Gi ή περισσότερο με `custom`.

### Λειτουργίες δικτύου

Γι' αυτό το Flow κερδίζει καν μια θέση σε ένα εργοστάσιο. Μια μηχανή ροών που βλέπει μόνο ό,τι της δρομολογεί το cluster δεν μπορεί να απογράψει ένα τμήμα OT.

| `network.mode` | Τι παίρνει | Εγκαταστάσεις ανά κόμβο |
|---|---|---|
| `cluster` | ClusterIP. Ό,τι δρομολογεί το cluster. Η προεπιλογή, και η σωστή απάντηση εκτός αν χρειάζεστε L2. | απεριόριστες |
| `host` | Οι διεπαφές, ο πίνακας ARP και το πεδίο εκπομπής του κόμβου. | μία, η θύρα είναι του κόμβου |
| `macvlan` | Τη **δική του MAC και IP** στο VLAN-στόχο, ακριβώς πάνω στο τμήμα με τα PLC. Χρειάζεται Multus. | απεριόριστες |

Το `macvlan` είναι το ενδιαφέρον: ασφαλές να τρέχουν πολλά σε έναν κόμβο **και** στο τμήμα OT, χωρίς συγκρούσεις θυρών επειδή κάθε εγκατάσταση έχει τη δική της διεύθυνση. Ορίστε το `network.macvlan.master` στη διεπαφή του κόμβου σε αυτό το VLAN και συμπληρώστε το `network.macvlan.ipam`.

### Τι επιτρέπεται να κάνει το pod

Distroless nonroot ως uid 65532, σύστημα αρχείων root μόνο για ανάγνωση, καμία κλιμάκωση προνομίων, seccomp `RuntimeDefault`, κάθε capability αφαιρεμένη. Η ανακάλυψη περιλαμβάνεται: το `scan` κάνει μόνο συνδέσεις TCP, που δεν χρειάζονται καμία capability, και ολοκληρώνει το handshake αντί να αφήνει μισάνοιχτες συνδέσεις σε ένα PLC.

Μία τιμή προσθέτει μια capability, και μόνο όταν την ορίσετε: `bindToInterface.netRaw`. Ένας κόμβος μπορεί να δεσμεύσει τις συνδέσεις του σε μία διεπαφή δικτύου (`SO_BINDTODEVICE`), για ένα κουτί του οποίου η θύρα μεταφέρει ένα VLAN για κάθε μηχάνημα με το ίδιο υποδίκτυο σε όλα. Σε Linux 5.7 και νεότερο αυτό δεν χρειάζεται καμία capability και η τιμή μένει `false`. Σε παλαιότερο kernel χρειάζεται `CAP_NET_RAW`: ορίστε την σε `true` και το pod προσθέτει εκείνη τη μία capability, με όλες τις άλλες να παραμένουν αφαιρεμένες. Το pod πρέπει επίσης να βλέπει τις διεπαφές του host, που είναι το `network.mode: host`. Πώς μια καρτέλα διαλέγει τη διεπαφή της βρίσκεται στο node-red-types.md.

### Εργοστάσια με ένα VLAN για κάθε μηχάνημα

Ένα κουτί, μία θύρα, ένα VLAN για κάθε στεγνωτήριο, κάθε VLAN με το ίδιο `192.168.1.0/24` και τις ίδιες διευθύνσεις συσκευών. Τρέξτε ένα Flow με `network.mode: host`, δώστε στην καρτέλα κάθε στεγνωτηρίου τη μεταβλητή περιβάλλοντος `FLOW_NETWORK_INTERFACE` (`enp2s0.14`, `enp2s0.15` και ούτω καθεξής), και κάθε πελάτης σε εκείνη την καρτέλα φτάνει μόνο στο δικό του VLAN. Με Podman και Quadlet, `Network=host`, και `AddCapability=NET_RAW` μόνο σε kernel παλαιότερο του 5.7. Οι λεπτομέρειες, η σειρά με την οποία ένας κόμβος διαλέγει τη διεπαφή του και τι αποδείχθηκε βρίσκονται στο node-red-types.md.

### Σύνδεση από τον πίνακα ελέγχου EmberCORE

Όταν ο πίνακας ελέγχου αναπτύσσει το Flow από το App Store, δίνει στο chart το δημόσιο κλειδί του (`embernetSignin.publicKey`), και από τότε ο πίνακας ελέγχου είναι ο τρόπος εισόδου. Βάζει ένα token που υπέγραψε στο `X-Embernet-Assertion` σε κάθε αίτημα που προωθεί, συμπεριλαμβανομένου του websocket του επεξεργαστή, και το Flow το ελέγχει με αυτό το κλειδί: την υπογραφή (ES256), τον εκδότη (`embernet-dashboard`), ότι δημιουργήθηκε για αυτή την εφαρμογή σε αυτό το tenant (το audience είναι `<tenant>/<release>`, άρα ένα token για άλλη εφαρμογή δεν ανοίγει τίποτα εδώ) και τη λήξη του (περίπου ένα λεπτό, οπότε δεν υπάρχει τίποτα να ανακληθεί και ένας ρόλος που άλλαξε στον πίνακα ελέγχου ισχύει στο επόμενο αίτημα).

Η άδεια προέρχεται από τον χάρτη ρόλων του tenant στον πίνακα ελέγχου: το `*` είναι πλήρης πρόσβαση, το `read` είναι μόνο ανάγνωση (οι ροές, η παλέτα, οι ρυθμίσεις και η κατάσταση, και τίποτα που τα αλλάζει, ούτε αρχείο ανάπτυξης ούτε inject). Ένας ρόλος που δεν είναι κανένας από τους δύο, ή κανένας, δεν παίρνει πρόσβαση. Όποιος συνδέεται έτσι φαίνεται στο αρχείο ανάπτυξης και στο ίχνος ελέγχου ως `dashboard:<email>`.

Απενεργοποιημένο εκτός αν οριστεί το κλειδί. Χωρίς κλειδί το Flow αγνοεί την κεφαλίδα και συμπεριφέρεται όπως πάντα. Με κλειδί, ένα κακό token απορρίπτεται ευθέως και τίποτα άλλο στο αίτημα δεν το σώζει. Η σύνδεση διαχειριστή και τα bearer token συνεχίζουν να λειτουργούν δίπλα, που είναι η πρόσβαση έκτακτης ανάγκης για το προσωπικό και την αυτοματοποίηση, και ο επεξεργαστής δείχνει «Open this from the EmberCORE dashboard» αντί για τη δική του φόρμα σύνδεσης (`embernetSignin.hideLoginForm`).

Σε ένα pod που τρέχετε μόνοι σας, προσαρτήστε το PEM και ορίστε `HOTLOOP_FLOW_ASSERTION_PUBLIC_KEY_FILE` και `HOTLOOP_FLOW_ASSERTION_AUDIENCE`· το Flow αρνείται να ξεκινήσει με κλειδί που δεν μπορεί να διαβάσει ή χωρίς audience.

### Οι τιμές που θα αγγίξετε πραγματικά

| Τιμή | Προεπιλογή | Σε τι χρησιμεύει |
|---|---|---|
| `image.tag` | η έκδοση εφαρμογής του chart | Καρφώστε την. Η ρητή ετικέτα είναι ο μηχανισμός ενημέρωσης. |
| `persistence.size`, `persistence.storageClass` | `2Gi`, προεπιλογή του cluster | Πού ζει το `/data`. |
| `store.context.persist`, `store.context.flushInterval` | ενεργό, `30s` | Το πλαίσιο μεταξύ επανεκκινήσεων, και πόσο περιμένει μια αλλαγμένη τιμή πριν γραφτεί. Ένα kill -9 χάνει τόσο. |
| `store.durable.maxBytes`, `store.durable.ackFlush` | 256 MiB, `100ms` | Η ποσόστωση δίσκου για τα ανθεκτικά καλώδια, και πόσο περιμένει ένα παραδομένο μήνυμα για να σημανθεί ως ολοκληρωμένο. |
| `store.synchronous` | `normal` | Το `full` κάνει fsync σε κάθε commit. Ισχυρότερο απέναντι σε διακοπή ρεύματος, βαρύτερο για την κάρτα. |
| `trace.enabled`, `trace.perSecond` | ενεργό, `1000` | Ίχνη μηνυμάτων, αυτό που βρίσκεται πίσω από το κλικ σε ένα μήνυμα αποσφαλμάτωσης για να δείτε πού πήγε. Το `perSecond` περιορίζει τα νέα ίχνη ανά δευτερόλεπτο ώστε μια γρήγορη γραμμή να μην το πληρώνει· το `0` καταγράφει κάθε μήνυμα. |
| `trace.traces`, `trace.maxHops`, `trace.maxMessageBytes`, `trace.maxBytes` | `256`, `512`, `16384`, `16777216` | Πόσα ίχνη κρατούνται, στη μνήμη, και ποτέ περισσότερα. Μια επανεκκίνηση ξεκινά ξανά τη λίστα. |
| `trace.otlp.endpoint` | κενό | Η διεύθυνση OTLP/HTTP ενός συλλέκτη OpenTelemetry, όπως `http://collector:4318`. Κενό σημαίνει καμία εξαγωγή. Τα `trace.otlp.serviceName` και `trace.otlp.interval` πάνε μαζί. |
| `trace.otlp.headersSecret.name`, `.key` | κενό, `headers` | Ένα Secret με τις κεφαλίδες του συλλέκτη ως ζεύγη `Name=value` χωρισμένα με κόμματα, για το κλειδί API ενός φιλοξενούμενου συλλέκτη. Φτάνει στο pod ως μεταβλητή περιβάλλοντος και δεν αγγίζει ποτέ το ConfigMap. |
| `history.retain` | `100` | Πόσες εγγραφές ανάπτυξης κρατούνται στο `/data/deployments`. Το `0` κρατά όλες, που είναι απόφαση για τον δίσκο, αφού κάθε εγγραφή είναι αντίγραφο του αρχείου ροών. |
| `history.git.url` | κενό | Καθρεφτίζει κάθε ανάπτυξη σε ένα αποθετήριο git ως commit από όποιον ανέπτυξε. Κενό σημαίνει απενεργοποιημένο. Τα `history.git.branch`, `.path`, `.emailDomain` και `.username` πάνε μαζί, και αν μείνουν κενά παίρνουν τις προεπιλογές του ίδιου του binary. |
| `history.git.passwordSecret.name`, `.key` | κενό, `password` | Ένα Secret με το token πρόσβασης για εκείνο το αποθετήριο. Φτάνει στο pod ως `HOTLOOP_FLOW_GIT_PASSWORD` και δεν αγγίζει ποτέ το ConfigMap. |
| `stations.dashboardUrl`, `stations.tenant`, `stations.dashboardTokenSecret.name`, `.key`, `stations.deployTokenSecret.name`, `.key` | κενό, κενό, κενό, `token`, κενό, `token` | Στέλνει ένα αρχείο ροών σε κάθε εγκατάσταση Flow που τρέχει το tenant στο EmberNet, με έλεγχο μετά από κάθε μία ([Αποστολή στους σταθμούς ενός tenant](/el/flow/stations/)). Και οι τέσσερις τιμές, ο πίνακας ελέγχου, το tenant και τα δύο ονόματα Secret, ορίζονται ή καμία· μια απόδοση με κάποιες από αυτές απορρίπτεται. Κάθε Secret περιέχει ένα token και προσαρτάται ως αρχείο, ποτέ μέσα στο ConfigMap. Το token ανάπτυξης είναι αυτό που δέχονται οι σταθμοί και χρειάζεται `flows.read`, `flows.write` και `status.read`. |
| `failover.urlSecret.name`, `.key`, `failover.name`, `failover.ttl`, `failover.renewEvery`, `failover.writeMargin` | κενό, `url`, `flow`, `15s`, το ένα τρίτο του ttl, `5s` | Ένα ζεύγος failover: δύο εγκαταστάσεις μοιράζονται ένα lease σε ένα PostgreSQL, η μία γράφει σε εξοπλισμό και η άλλη κρατά πίσω τις εγγραφές της μέχρι να αναλάβει ([Θερμή εφεδρεία με lease](/el/flow/failover/)). Απενεργοποιημένο μέχρι να κατονομαστεί το Secret. Το κλειδί του Secret περιέχει το URL PostgreSQL και προσαρτάται ως αρχείο, ποτέ μέσα στο ConfigMap. |
| `audit.maxBytes`, `audit.keep` | 16 MiB, `4` | Πότε περιστρέφεται το `/data/audit.log`, και πόσα περιστραμμένα αρχεία μένουν δίπλα του. |
| `tests.gate`, `tests.timeout` | απενεργοποιημένο, `2m` | Το `true` απορρίπτει μια ανάπτυξη της οποίας οι ροές αποτυγχάνουν στο `/data/flows.test.yaml`. Απενεργοποιημένο από προεπιλογή, επειδή μια πύλη που κανείς δεν ζήτησε αποτυγχάνει μια ανάπτυξη στις 3 τα ξημερώματα για λόγο που κανείς στη βάρδια δεν έχει ακούσει. |
| `discovery.enabled`, `discovery.allowedCIDRs` | απενεργοποιημένο, κενό | Οι κόμβοι scan. Ενεργοποιημένοι με κενή λίστα, αρνείται να ξεκινήσει. |
| `exec.enabled`, `exec.allowedCommands` | απενεργοποιημένο, κενό | Ο κόμβος exec. Ίδιος κανόνας. |
| `files.allowedPaths` | κενό | Πρόσθετα δέντρα που μπορούν να φτάσουν οι κόμβοι αρχείων πέρα από το `/data`. |
| `secrets.mounts` | κενό | Secrets που προσαρτώνται μόνο για ανάγνωση, καθένα `{secretName, mountPath}`, για τα αρχεία ενός tls-config και τα `ew_credentialFiles`. Κάθε διαδρομή μπαίνει στο πεδίο των μυστικών και ποτέ σε αυτό των κόμβων αρχείων. |
| `plugins.enabled` | απενεργοποιημένο | [Plugins](/el/flow/plugins/). Απενεργοποιημένο δεν αποδίδει τίποτα. Ενεργοποιημένο, με κενό `plugins.trustedKeys`, κάθε plugin απορρίπτεται. |
| `plugins.trustedKeys`, `plugins.grants` | κενό | Τα κλειδιά εκδοτών που εμπιστεύεστε, και τι μπορεί να χρησιμοποιεί κάθε plugin με το όνομά του (`clock`, `random`, `context.flow`, `context.global`). Μια ροή που χρησιμοποιεί plugin που ζητά περισσότερα αποτυγχάνει στην ανάπτυξη. |
| `plugins.maxMemoryMiB`, `plugins.maxTimeout` | `64`, `5s` | Η περισσότερη μνήμη και ο μακρύτερος χρόνος που μπορεί να δοθεί σε έναν κόμβο plugin. |
| `plugins.volume`, `plugins.mountPath`, `plugins.dir` | κενό, `/etc/hotloop-flow/plugins`, κενό | Πώς φτάνουν τα αρχεία των plugins. Χωρίς τόμο: αντιγράψτε τα στο `plugins/` στον τόμο δεδομένων. Ένας τόμος είναι οποιαδήποτε πηγή τόμου Kubernetes (ένα υπάρχον claim, ένα ConfigMap, ένα Secret), προσαρτημένη μόνο για ανάγνωση στο `mountPath`, και το `dir` την ακολουθεί. |
| `metrics.serviceMonitor.enabled` | απενεργοποιημένο | Συλλογή από το Prometheus Operator. |
| `ingress.enabled` | απενεργοποιημένο | Αν το θέλετε προσβάσιμο από έξω από το cluster. |

Μια προεπιλεγμένη απόδοση πρέπει επίσης να ισούται με τις προεπιλογές του ίδιου του binary, ώστε μια ρύθμιση στο `values.yaml` να κάνει πάντα στη διεργασία ό,τι λέει.

Το Service ακούει στο 8080 και προωθεί στο 1880 του binary. Όλα τα άλλα τεκμηριώνονται δίπλα στην τιμή στο `charts/hotloop-flow/values.yaml`.

---

## Podman με Quadlet

Για ένα μεμονωμένο μηχάνημα που δεν τρέχει Kubernetes: ένας βιομηχανικός υπολογιστής, μια πύλη, ένα VM δίπλα στον historian. Το Quadlet μετατρέπει ένα σύντομο αρχείο unit σε υπηρεσία systemd που τρέχει το container, ώστε το Flow να ξεκινά στην εκκίνηση, να επανεκκινείται όταν πεθαίνει και να γράφει στο journal όπως όλα τα άλλα στο μηχάνημα.

Χρειάζεστε ένα Podman που περιλαμβάνει Quadlet (υπάρχει το `/usr/libexec/podman/quadlet`). Τα παρακάτω βήματα εκτελέστηκαν ακριβώς όπως γράφονται, ως root, σε Podman 4.9.3 με την εικόνα 2.0.5: ξεκίνησε, δέχτηκε σύνδεση, δέχτηκε ανάπτυξη και γύρισε μετά από `systemctl restart` με τις ροές και τα κρυπτογραφημένα διαπιστευτήρια άθικτα.

**1. Κρατήστε τα δύο μυστικά έξω από το αρχείο unit.** Τα μυστικά του Podman ζουν έξω από αυτό, ώστε το unit να αντιγράφεται, να γίνεται commit και να ελέγχεται χωρίς να μεταφέρει τίποτα σημαντικό.

```bash
printf '%s' "$(podman run --rm ghcr.io/hotloop-io/hotloop-flow:{{flow}} \
  hash-password -password 'something-long')" | podman secret create hotloop-flow-admin-hash -
printf '%s' "$(openssl rand -hex 32)" | podman secret create hotloop-flow-credential-secret -
```

Το `printf '%s' "$(...)"` αφαιρεί την τελική αλλαγή γραμμής. Χωρίς αυτό η αλλαγή γραμμής γίνεται μέρος του μυστικού, και ένα hash με αλλαγή γραμμής στο τέλος δεν ταιριάζει με τίποτα.

**2. Το unit.** `/etc/containers/systemd/hotloop-flow.container`:

```ini
[Unit]
Description=HotLoop Flow
Wants=network-online.target
After=network-online.target

[Container]
ContainerName=hotloop-flow
Image=ghcr.io/hotloop-io/hotloop-flow:{{flow}}
PublishPort=1880:1880
Volume=hotloop-flow-data:/data
Environment=HOTLOOP_FLOW_ADMIN_USER=admin
Environment=HOTLOOP_FLOW_LOG_FORMAT=json
Secret=hotloop-flow-admin-hash,type=env,target=HOTLOOP_FLOW_ADMIN_PASSWORD_HASH
Secret=hotloop-flow-credential-secret,type=env,target=HOTLOOP_FLOW_CREDENTIAL_SECRET
ReadOnly=true
NoNewPrivileges=true
DropCapability=ALL

[Service]
Restart=always
TimeoutStopSec=30

[Install]
WantedBy=multi-user.target
```

**3. Ξεκινήστε το.**

```bash
systemctl daemon-reload
systemctl start hotloop-flow.service
journalctl -u hotloop-flow -f
```

Το Quadlet δημιουργεί την υπηρεσία στο `daemon-reload`, και η ενότητα `[Install]` είναι αυτό που την ξεκινά στην εκκίνηση. Δεν υπάρχει βήμα `systemctl enable`: η τεκμηρίωση του ίδιου του Podman λέει ότι ένα παραγόμενο unit δεν μπορεί να ενεργοποιηθεί, και ο generator εφαρμόζει το `[Install]` μόνος του.

Το rootless λειτουργεί με τον ίδιο τρόπο με το αρχείο στο `~/.config/containers/systemd/`, `systemctl --user` αντί για `systemctl` και `WantedBy=default.target`. Τρέξτε και το `loginctl enable-linger <user>`, αλλιώς το systemd σταματά τις υπηρεσίες αυτού του χρήστη όταν αποσυνδεθεί, και το Flow μαζί τους. Αυτή είναι η τεκμηριωμένη συμπεριφορά του [Podman](https://docs.podman.io/en/latest/markdown/podman-systemd.unit.5.html) και του systemd. Το rootful unit παραπάνω είναι αυτό που τρέξαμε.

**Η αποστολή στους άλλους σταθμούς του tenant** από αυτό το unit είναι τέσσερις ρυθμίσεις και δύο μυστικά Podman προσαρτημένα ως αρχεία (δείτε [Αποστολή στους σταθμούς ενός tenant](/el/flow/stations/)). Δημιουργήστε τα μυστικά με `podman secret create`, και μετά προσθέστε στο `[Container]`:

```ini
Environment=HOTLOOP_FLOW_STATIONS_DASHBOARD_URL=https://dashboard.example
Environment=HOTLOOP_FLOW_STATIONS_TENANT=acme
Environment=HOTLOOP_FLOW_STATIONS_DASHBOARD_TOKEN_FILE=/run/secrets/stations-dashboard-token
Environment=HOTLOOP_FLOW_STATIONS_DEPLOY_TOKEN_FILE=/run/secrets/stations-deploy-token
Secret=hotloop-flow-dashboard-token,type=mount,target=stations-dashboard-token
Secret=hotloop-flow-station-token,type=mount,target=stations-deploy-token
```

Και οι τέσσερις ρυθμίσεις ή καμία: το Flow αρνείται να ξεκινήσει με κάποιες από αυτές. Το token ανάπτυξης φτιάχνεται με `hotloop-flow token` και δίνεται σε κάθε σταθμό ως token API με `flows.read`, `flows.write` και `status.read`.

**Ένα ζεύγος failover** είναι δύο units σαν αυτό, το καθένα με δικό του τόμο, και οι ίδιες τρεις γραμμές σε κάθε ενότητα `[Container]` (δείτε [Θερμή εφεδρεία με lease](/el/flow/failover/)). το όνομα host του δεύτερου unit είναι δικό του, ώστε τα δύο να μη μοιράζονται ποτέ όνομα κατόχου:

```ini
Environment=HOTLOOP_FLOW_FAILOVER_URL_FILE=/run/secrets/flow-lease-url
Environment=HOTLOOP_FLOW_FAILOVER_NAME=line3
Secret=hotloop-flow-lease-url,type=mount,target=flow-lease-url
```

Η **αναβάθμιση** είναι η αλλαγή της ετικέτας στο `Image=`, μετά `daemon-reload` και `restart`. Οι ροές, τα διαπιστευτήρια και το μυστικό μένουν εκεί που ήταν. Καρφώστε την ετικέτα. Το `:latest` σε ένα εργοστάσιο σημαίνει ότι μαθαίνετε τι άλλαξε όταν χαλάσει.

**Η ενεργοποίηση πραγμάτων** είναι περισσότερες γραμμές `Environment=`: `HOTLOOP_FLOW_EXEC_ENABLED` και `HOTLOOP_FLOW_EXEC_ALLOWED_COMMANDS`, `HOTLOOP_FLOW_DISCOVERY_ENABLED` και `HOTLOOP_FLOW_DISCOVERY_CIDRS`, και τα υπόλοιπα του πίνακα στο [README](/el/flow/configuration/#αντικαταστάσεις-από-μεταβλητές-περιβάλλοντος). Για τις ρυθμίσεις μόνο αρχείου (TTL συνεδρίας, γενιές αντιγράφων ασφαλείας, χρονικά όρια), προσαρτήστε ένα αρχείο YAML και δείξτε το `HOTLOOP_FLOW_CONFIG` σε αυτό.

Για ανακάλυψη σε τμήμα OT, το `Network=host` δίνει στο container τις δικές του διεπαφές του μηχανήματος. Ίδιος συμβιβασμός με τη λειτουργία `host` στο Kubernetes: μία εγκατάσταση ανά θύρα.

---

## `podman run`

Για να το δοκιμάσετε, όχι για να τρέξετε μια γραμμή πάνω του:

```bash
podman run --rm -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(podman run --rm ghcr.io/hotloop-io/hotloop-flow:{{flow}} hash-password -password 'something-long')" \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET="$(openssl rand -hex 32)" \
  ghcr.io/hotloop-io/hotloop-flow:{{flow}}
```

Μετά ανοίξτε το <http://localhost:1880>. Αυτό το μυστικό διαπιστευτηρίων είναι καινούριο κάθε φορά που τρέχετε την εντολή, οπότε ένα διαπιστευτήριο που αποθηκεύτηκε σε μια εκτέλεση δεν μπορεί να διαβαστεί στην επόμενη. Εντάξει για μια ματιά. Γι' αυτό ακριβώς η εγκατάσταση Quadlet το κρατά σε μυστικό Podman.

Η εικόνα είναι distroless nonroot χωρίς shell, οπότε δεν υπάρχει τίποτα για `exec` και τίποτα για να χρησιμοποιήσει όποιος αποκτήσει εκτέλεση κώδικα ώστε να προχωρήσει παραπέρα.

---

## Αντίγραφα ασφαλείας

Ό,τι αξίζει να κρατηθεί βρίσκεται στο `/data`: `flows.json`, `credentials.json`, `flows.json.bak.1` έως `.bak.3`, το αρχείο ανάπτυξης στο `deployments/` (ένα αρχείο ανά ανάπτυξη), το ίχνος ελέγχου στο `audit.log`, οι εγγραφές δύο παραγόντων στο `mfa.json` και οι συνεδρίες σύνδεσης στο `sessions.json`. Οι εγγραφές του αρχείου και οι εγγραφές δύο παραγόντων είναι κρυπτογραφημένες με το ίδιο μυστικό με τα διαπιστευτήρια, και οι συνεδρίες είναι hash. Το `git-mirror/` είναι μόνο ένας κλώνος, που ξαναχτίζεται από το αποθετήριο αν χαθεί. Κρατήστε αντίγραφο του καταλόγου και του μυστικού διαπιστευτηρίων, **ξεχωριστά**. Το αρχείο διαπιστευτηρίων είναι άχρηστο χωρίς το μυστικό, που είναι το νόημα, και ένα αντίγραφο που κρατά και τα δύο σε ένα μέρος είναι ένα αντίγραφο που τα παραδίδει και τα δύο σε όποιον το κλέψει.
