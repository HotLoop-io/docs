---
title: "Ανάπτυξη του Flow"
description: "Flow σε Kubernetes με Helm, σε μηχάνημα με Podman και Quadlet, ή με απλό podman run, μαζί με αντίγραφα ασφαλείας και το μυστικό που δεν πρέπει να χάσετε."
---

Τρεις τρόποι να μπείτε, όλοι από την ίδια εικόνα, `ghcr.io/hotloop-io/hotloop-flow`, φτιαγμένη για amd64 και arm64:

| Έχετε | Χρησιμοποιήστε |
|---|---|
| Ένα cluster Kubernetes, συμπεριλαμβανομένου του k3s σε πλακέτα ARM | [Helm](#kubernetes) |
| Ένα μηχάνημα Linux με systemd | [Podman με Quadlet](#podman-με-quadlet) |
| Δέκα λεπτά και περιέργεια | [`podman run`](#podman-run) |

Δεν υπάρχει αρχείο Docker Compose και δεν θα υπάρξει. Το Quadlet παραδίδει το container στο systemd. Το systemd ξέρει ήδη να επανεκκινεί πράγματα, να τα βάζει σε σειρά μετά το δίκτυο και να κρατά τα logs τους. Ένας δεύτερος επόπτης από πάνω είναι απλώς ένα ακόμη πράγμα που μπορεί να είναι εκτός λειτουργίας όταν το χρειάζεστε.

## Τι χρειάζεται κάθε εγκατάσταση

Όποιον δρόμο κι αν διαλέξετε, το Flow δεν ξεκινά χωρίς τρία πράγματα:

- **Ένας λογαριασμός διαχειριστή.** Ένα όνομα χρήστη και ένα **bcrypt hash** του κωδικού του, ποτέ ο ίδιος ο κωδικός, και το `hotloop-flow hash-password -password '...'` φτιάχνει ένα. Η εικόνα μπορεί να το εκτελέσει για εσάς. Οτιδήποτε δεν είναι bcrypt hash είναι σφάλμα εκκίνησης, οπότε ένας κωδικός σε απλό κείμενο δεν καταλήγει ποτέ κατά λάθος σε αρχείο ρυθμίσεων.
- **Ένα μυστικό διαπιστευτηρίων.** Κρυπτογραφεί κάθε κωδικό broker και κάθε σύνδεση βάσης δεδομένων που κρατούν οι ροές σας. **Αν το χάσετε, αυτά τα διαπιστευτήρια χάνονται**, και μοιάζει με μια απόλυτα καθαρή εκκίνηση μέχρι το MQTT να σταματήσει να πιστοποιείται. Δημιουργήστε το μία φορά, αποθηκεύστε το κάπου που επιζεί του μηχανήματος και μην αφήσετε ποτέ τίποτα να το δημιουργήσει ξανά.
- **Ένα μέρος για να ζει το `/data`.** Εκεί πηγαίνουν οι ροές, τα διαπιστευτήρια και τρεις γενιές αντιγράφων ασφαλείας. Ένα container χωρίς τόμο δουλεύει μέχρι να επανεκκινηθεί.

Το πλαίσιο (ροής, καθολικό και κόμβου) φυλάσσεται σε ένα αρχείο SQLite, το `state.db`, στον ίδιο τόμο. Επιβιώνει από επανεκκίνηση όπως κι αν αναπτύσσετε. Το ίδιο και οι ουρές πίσω από τα διαρκή καλώδια. Ένα container χωρίς τόμο κρατά το πλαίσιο μόνο μέχρι να αντικατασταθεί. Τι γράφεται, πόσο συχνά και τι κοστίζει σε μια κάρτα flash βρίσκεται στο [Διαρκής κατάσταση, μετρημένη](/el/flow/durable-state/).

---

## Kubernetes

```bash
helm repo add hotloop-flow https://hotloop.io/hotloop-flow/
helm install line3-flows hotloop-flow/hotloop-flow
```

Αυτή είναι ολόκληρη η εγκατάσταση, σε οποιοδήποτε cluster. Το chart δημιουργεί τον κωδικό διαχειριστή και το μυστικό διαπιστευτηρίων στην πρώτη εγκατάσταση. Αποθηκεύει και τα δύο σε ένα Secret με το όνομα της έκδοσης. Διαβάστε τον κωδικό με:

```bash
kubectl get secret line3-flows-auth -o jsonpath='{.data.admin-password}' | base64 -d
```

**Στην αναβάθμιση τα διαβάζει και τα δύο από εκείνο το Secret αντί να φτιάξει καινούργια.** Έτσι κάθε διαπιστευτήριο στο PVC παραμένει αναγνώσιμο μετά από αναβάθμιση.

Για να διαλέξετε τα δικά σας:

```bash
helm install line3-flows hotloop-flow/hotloop-flow \
  --set auth.passwordHash="$(podman run --rm ghcr.io/hotloop-io/hotloop-flow:2.23.2 hash-password -password 'something-long')" \
  --set hotloopFlow.credentialSecret="$(openssl rand -hex 32)"
```

Το `auth.password` δέχεται έναν κωδικό σε απλό κείμενο και τον κάνει hash κατά την εγκατάσταση, αν το προτιμάτε. Το `auth.passwordHash` υπερισχύει όταν ορίζονται και τα δύο.

### Μία εγκατάσταση, ένα pod

Πολλαπλές εγκαταστάσεις σημαίνει πολλαπλές **εκδόσεις**, όχι πολλαπλά replicas, και το chart καθηλώνει `replicaCount: 1`, που κρατά μία μοναδική πηγή αλήθειας για την εγκατάσταση. Το Flow κρατά την κατάσταση των ροών και ανοιχτές συνδέσεις με brokers και PLC. Δύο pods πίσω από ένα Service θα εγγράφονταν και θα έγραφαν και τα δύο, και ο historian σας θα έπαιρνε τα πάντα δύο φορές. Χρειάζεστε περισσότερες; Εγκαταστήστε δεύτερη έκδοση με δικές της ροές.

### Πόροι

Προρυθμίσεις, όχι ωμοί αριθμοί. Το `resources.preset` είναι `small` (η προεπιλογή), `medium`, `large` ή `custom`:

| Προρύθμιση | Αιτήματα | Όρια |
|---|---|---|
| `small` | 10m CPU, 64Mi | 500m CPU, 256Mi |
| `medium` | 50m CPU, 128Mi | 1 CPU, 512Mi |
| `large` | 200m CPU, 512Mi | 2 CPU, 2Gi |

Σε αδράνεια, η διεργασία κρατά περίπου 16.6 MiB resident (μέθοδος και εντολή στο [docs/bench/](/el/flow/benchmarks/#μνήμη)). Το `small` προγραμματίζεται επομένως σε edge κόμβο με 64Mi περιθώριο.

Το Flow διαβάζει το όριο μνήμης του container κατά την εκκίνηση και ζητά από το runtime της Go να κρατά το heap κάτω από το 85% του. Ο συλλέκτης δουλεύει πιο εντατικά όσο το heap πλησιάζει το όριο, αντί να αφήσει το heap να διπλασιαστεί και να τερματιστεί. Το log το αναφέρει στην εκκίνηση (`memory limit for the collector`). Αν ορίσετε εσείς το `GOMEMLIMIT`, αυτό υπερισχύει. Το όριο πρέπει να αφήνει χώρο για ό,τι είναι ζωντανό. Ένα αρχείο ροών με περίπου 13,000 κόμβους καταλαμβάνει γύρω στα 800 MiB, οπότε διαστασιολογήστε μια τέτοια μονάδα στα 3Gi ή περισσότερο με `custom`.

### Λειτουργίες δικτύου

Γι' αυτό το Flow κερδίζει καν μια θέση σε ένα εργοστάσιο. Μια μηχανή ροών που βλέπει μόνο ό,τι της δρομολογεί το cluster δεν μπορεί να απογράψει ένα τμήμα OT.

| `network.mode` | Τι παίρνει | Εγκαταστάσεις ανά κόμβο |
|---|---|---|
| `cluster` | ClusterIP. Ό,τι δρομολογεί το cluster. Η προεπιλογή, και η σωστή απάντηση εκτός αν χρειάζεστε L2. | απεριόριστες |
| `host` | Οι διεπαφές, ο πίνακας ARP και το πεδίο εκπομπής του κόμβου. | μία, η θύρα είναι του κόμβου |
| `macvlan` | Τη **δική του MAC και IP** στο VLAN-στόχο, ακριβώς πάνω στο τμήμα με τα PLC. Χρειάζεται Multus. | απεριόριστες |

Το `macvlan` είναι η επιλογή για πολλές εγκαταστάσεις σε έναν κόμβο **και** στο τμήμα OT. Δεν υπάρχουν συγκρούσεις θυρών, γιατί κάθε εγκατάσταση έχει δική της διεύθυνση. Ορίστε το `network.macvlan.master` στη διεπαφή του κόμβου σε εκείνο το VLAN και συμπληρώστε το `network.macvlan.ipam`.

### Τι επιτρέπεται να κάνει το pod

Distroless χωρίς root ως uid 65532, root filesystem μόνο για ανάγνωση, χωρίς κλιμάκωση δικαιωμάτων, seccomp `RuntimeDefault`, κάθε capability αφαιρεμένη. Το discovery περιλαμβάνεται. Το `scan` κάνει μόνο συνδέσεις TCP, που δεν χρειάζονται capability, και ολοκληρώνει τη χειραψία αντί να αφήνει μισάνοιχτες συνδέσεις σε PLC.

Μία τιμή προσθέτει capability, και μόνο όταν την ορίσετε: `bindToInterface.netRaw`. Ένας κόμβος μπορεί να δεσμεύσει τις συνδέσεις του σε μία διεπαφή δικτύου (`SO_BINDTODEVICE`), για ένα κουτί του οποίου η θύρα μεταφέρει ένα VLAN για κάθε μηχανή, με το ίδιο υποδίκτυο σε όλα. Σε Linux 5.7 και νεότερο δεν χρειάζεται capability και η τιμή μένει `false`. Σε παλαιότερο kernel χρειάζεται `CAP_NET_RAW`. Ορίστε την `true` και το pod προσθέτει μόνο αυτή τη capability, με όλες τις άλλες αφαιρεμένες. Το pod πρέπει επίσης να βλέπει τις διεπαφές του host, που είναι το `network.mode: host`. Πώς επιλέγει μια καρτέλα τη διεπαφή της βρίσκεται στο node-red-types.md.

### Εργοστάσια με ένα VLAN για κάθε μηχάνημα

Ένα κουτί, μία θύρα, ένα VLAN για κάθε στεγνωτήριο, κάθε VLAN με το ίδιο `192.168.1.0/24` και τις ίδιες διευθύνσεις συσκευών. Τρέξτε ένα Flow με `network.mode: host` και δώστε στην καρτέλα κάθε στεγνωτηρίου τη μεταβλητή περιβάλλοντος `FLOW_NETWORK_INTERFACE` (`enp2s0.14`, `enp2s0.15` και τα υπόλοιπα). Κάθε πελάτης σε αυτή την καρτέλα φτάνει τότε μόνο το δικό του VLAN. Με Podman και Quadlet, `Network=host`, και `AddCapability=NET_RAW` μόνο σε kernel παλαιότερο από το 5.7. Οι λεπτομέρειες, η σειρά με την οποία ένας κόμβος επιλέγει διεπαφή και τι αποδείχθηκε βρίσκονται στο node-red-types.md.

### Σύνδεση από τον πίνακα ελέγχου EmberCORE

Όταν ο πίνακας ελέγχου αναπτύσσει το Flow από το App Store, δίνει στο chart το δημόσιο κλειδί του (`embernetSignin.publicKey`). Από εκεί και πέρα ο πίνακας ελέγχου είναι η είσοδος. Βάζει ένα token που υπέγραψε στο `X-Embernet-Assertion` σε κάθε αίτημα που προωθεί, μαζί με το websocket του επεξεργαστή. Το Flow ελέγχει τέσσερα πράγματα με αυτό το κλειδί: την υπογραφή (ES256), τον εκδότη (`embernet-dashboard`), ότι εκδόθηκε για αυτή την εφαρμογή σε αυτό το tenant, και τη λήξη. Το audience είναι `<tenant>/<release>`, οπότε ένα token για άλλη εφαρμογή δεν ανοίγει τίποτα εδώ. Η λήξη είναι περίπου ένα λεπτό, άρα δεν υπάρχει τίποτα να ανακληθεί και ένας ρόλος που άλλαξε στον πίνακα ισχύει από το επόμενο αίτημα.

Το δικαίωμα προέρχεται από τον χάρτη ρόλων του tenant στον πίνακα ελέγχου. Το `*` είναι πλήρης πρόσβαση. Το `read` είναι μόνο για ανάγνωση: καλύπτει τις ροές, την παλέτα, τις ρυθμίσεις και την κατάσταση, χωρίς δυνατότητα αλλαγής, χωρίς log ανάπτυξης και χωρίς inject. Ένας ρόλος που δεν είναι κανένα από τα δύο, ή καθόλου ρόλος, δεν έχει πρόσβαση. Όποιος συνδέεται έτσι εμφανίζεται στο log ανάπτυξης και στο ίχνος ελέγχου ως `dashboard:<email>`.

Ανενεργό εκτός αν οριστεί το κλειδί. Χωρίς κλειδί, το Flow αγνοεί την κεφαλίδα και συμπεριφέρεται όπως πάντα. Με κλειδί, ένα κακό token απορρίπτεται ευθέως και τίποτα άλλο στο αίτημα δεν το σώζει. Η σύνδεση διαχειριστή και τα bearer tokens εξακολουθούν να λειτουργούν δίπλα, ως έξοδος κινδύνου για το προσωπικό και την αυτοματοποίηση. Ο επεξεργαστής εμφανίζει «Ανοίξτε το από τον πίνακα ελέγχου του EmberCORE» αντί για τη δική του φόρμα σύνδεσης (`embernetSignin.hideLoginForm`).

Σε ένα pod που τρέχετε μόνοι σας, προσαρτήστε το PEM και ορίστε `HOTLOOP_FLOW_ASSERTION_PUBLIC_KEY_FILE` και `HOTLOOP_FLOW_ASSERTION_AUDIENCE`. Το Flow αρνείται να ξεκινήσει με κλειδί που δεν μπορεί να διαβάσει ή χωρίς audience.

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
| `stations.dashboardUrl`, `stations.tenant`, `stations.dashboardTokenSecret.name`, `.key`, `stations.deployTokenSecret.name`, `.key` | κενό, κενό, κενό, `token`, κενό, `token` | Στέλνει ένα αρχείο ροών σε κάθε εγκατάσταση Flow που τρέχει το tenant στο EmberNET, με έλεγχο μετά από κάθε μία ([Αποστολή στους σταθμούς ενός tenant](/el/flow/stations/)). Και οι τέσσερις τιμές, ο πίνακας ελέγχου, το tenant και τα δύο ονόματα Secret, ορίζονται ή καμία· μια απόδοση με κάποιες από αυτές απορρίπτεται. Κάθε Secret περιέχει ένα token και προσαρτάται ως αρχείο, ποτέ μέσα στο ConfigMap. Το token ανάπτυξης είναι αυτό που δέχονται οι σταθμοί και χρειάζεται `flows.read`, `flows.write` και `status.read`. |
| `failover.urlSecret.name`, `.key`, `failover.name`, `failover.ttl`, `failover.renewEvery`, `failover.writeMargin` | κενό, `url`, `flow`, `15s`, το ένα τρίτο του ttl, `5s` | Ένα ζεύγος failover: δύο εγκαταστάσεις μοιράζονται ένα lease σε ένα PostgreSQL, η μία γράφει σε εξοπλισμό και η άλλη κρατά πίσω τις εγγραφές της μέχρι να αναλάβει ([Θερμή εφεδρεία με lease](/el/flow/failover/)). Απενεργοποιημένο μέχρι να κατονομαστεί το Secret. Το κλειδί του Secret περιέχει το URL PostgreSQL και προσαρτάται ως αρχείο, ποτέ μέσα στο ConfigMap. |
| `audit.maxBytes`, `audit.keep` | 16 MiB, `4` | Πότε περιστρέφεται το `/data/audit.log`, και πόσα περιστραμμένα αρχεία μένουν δίπλα του. |
| `tests.gate`, `tests.timeout` | ενεργό, `2m` | `true` απορρίπτει μια ανάπτυξη της οποίας οι ροές αποτυγχάνουν στο `/data/flows.test.yaml`. Χωρίς σουίτα δεν υπάρχει τίποτα που να αποτύχει και η ανάπτυξη προχωρά. `false` αναπτύσσει χωρίς έλεγχο. |
| `discovery.enabled`, `discovery.allowedCIDRs` | ενεργό, τα ιδιωτικά εύρη | Οι κόμβοι σάρωσης, οριοθετημένοι από τη λίστα. Ορίστε τα δικά σας δίκτυα για να την αντικαταστήσετε. Ενεργό με κενή λίστα αρνείται να ξεκινήσει. |
| `exec.enabled`, `exec.allowedCommands` | ανενεργό, μια σύντομη λίστα εργαλείων πεδίου στο chart | Ο κόμβος exec παραδίδεται απενεργοποιημένος. Ενεργοποιήστε τον και ορίστε τις εντολές που μπορεί να εκτελεί μια ροή. Ενεργός με κενή λίστα, αρνείται να ξεκινήσει. |
| `files.allowedPaths` | κενό | Πρόσθετα δέντρα που μπορούν να φτάσουν οι κόμβοι αρχείων πέρα από το `/data`. |
| `secrets.mounts` | κενό | Secrets που προσαρτώνται μόνο για ανάγνωση, καθένα `{secretName, mountPath}`, για τα αρχεία ενός tls-config και τα `ew_credentialFiles`. Κάθε διαδρομή μπαίνει στο πεδίο των μυστικών και ποτέ σε αυτό των κόμβων αρχείων. |
| `plugins.enabled` | ενεργό | [Πρόσθετα](/el/flow/plugins/). Ενεργό, με κενό `plugins.trustedKeys`, κάθε πρόσθετο απορρίπτεται. |
| `plugins.trustedKeys`, `plugins.grants` | κενό | Τα κλειδιά εκδοτών που εμπιστεύεστε, και τι μπορεί να χρησιμοποιεί κάθε plugin με το όνομά του (`clock`, `random`, `context.flow`, `context.global`). Μια ροή που χρησιμοποιεί plugin που ζητά περισσότερα αποτυγχάνει στην ανάπτυξη. |
| `plugins.maxMemoryMiB`, `plugins.maxTimeout` | `64`, `5s` | Η περισσότερη μνήμη και ο μακρύτερος χρόνος που μπορεί να δοθεί σε έναν κόμβο plugin. |
| `plugins.volume`, `plugins.mountPath`, `plugins.dir` | κενό, `/etc/hotloop-flow/plugins`, κενό | Πώς φτάνουν τα αρχεία των plugins. Χωρίς τόμο: αντιγράψτε τα στο `plugins/` στον τόμο δεδομένων. Ένας τόμος είναι οποιαδήποτε πηγή τόμου Kubernetes (ένα υπάρχον claim, ένα ConfigMap, ένα Secret), προσαρτημένη μόνο για ανάγνωση στο `mountPath`, και το `dir` την ακολουθεί. |
| `metrics.serviceMonitor.enabled` | απενεργοποιημένο | Συλλογή από το Prometheus Operator. |
| `ingress.enabled` | απενεργοποιημένο | Αν το θέλετε προσβάσιμο από έξω από το cluster. |

Κάθε τιμή `trace.*`, `store.*`, `history.*`, `audit.*` και `tests.*` πρέπει να καταλήγει στο πεδίο με το ίδιο όνομα στο `config.yaml`. Μια προεπιλεγμένη απόδοση πρέπει επίσης να ισούται με τις προεπιλογές του ίδιου του εκτελέσιμου, οπότε μια ρύθμιση στο `values.yaml` κάνει πάντα στη διεργασία ό,τι λέει.

Το Service ακούει στο 8080 και προωθεί στο 1880 του binary. Όλα τα άλλα τεκμηριώνονται δίπλα στην τιμή στο `charts/hotloop-flow/values.yaml`.

---

## Podman με Quadlet

Για ένα μεμονωμένο κουτί που δεν τρέχει Kubernetes: ένας βιομηχανικός υπολογιστής, μια πύλη, μια VM δίπλα στον historian. Το Quadlet μετατρέπει ένα σύντομο αρχείο μονάδας σε υπηρεσία systemd που τρέχει το container. Το Flow τότε ξεκινά με την εκκίνηση, επανεκκινεί όταν πεθάνει και καταγράφει στο journal όπως ό,τι άλλο στο κουτί.

Χρειάζεστε ένα Podman που περιλαμβάνει Quadlet (υπάρχει το `/usr/libexec/podman/quadlet`). Τα βήματα παρακάτω εκτελέστηκαν ακριβώς όπως είναι γραμμένα, ως root, σε Podman 4.9.3 με την εικόνα 2.0.5. Το Flow ξεκίνησε, δέχτηκε σύνδεση, δέχτηκε ανάπτυξη και επανήλθε μετά από `systemctl restart` με ανέπαφες τις ροές και τα κρυπτογραφημένα διαπιστευτήρια.

**1. Κρατήστε τα δύο μυστικά έξω από το αρχείο unit.** Τα μυστικά του Podman ζουν έξω από αυτό, ώστε το unit να αντιγράφεται, να γίνεται commit και να ελέγχεται χωρίς να μεταφέρει τίποτα σημαντικό.

```bash
printf '%s' "$(podman run --rm ghcr.io/hotloop-io/hotloop-flow:2.23.2 \
  hash-password -password 'something-long')" | podman secret create hotloop-flow-admin-hash -
printf '%s' "$(openssl rand -hex 32)" | podman secret create hotloop-flow-credential-secret -
```

Το `printf '%s' "$(...)"` αφαιρεί τον τελικό χαρακτήρα νέας γραμμής. Χωρίς αυτό, η νέα γραμμή γίνεται μέρος του μυστικού, και ένα hash με νέα γραμμή στο τέλος δεν ταιριάζει με τίποτα.

**2. Το unit.** `/etc/containers/systemd/hotloop-flow.container`:

```ini
[Unit]
Description=HotLoop Flow
Wants=network-online.target
After=network-online.target

[Container]
ContainerName=hotloop-flow
Image=ghcr.io/hotloop-io/hotloop-flow:2.23.2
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

Το Quadlet δημιουργεί την υπηρεσία στο `daemon-reload`, και η ενότητα `[Install]` είναι αυτή που την ξεκινά με την εκκίνηση. Δεν χρειάζεται βήμα `systemctl enable`. Η τεκμηρίωση του Podman λέει ότι μια παραγόμενη μονάδα δεν μπορεί να ενεργοποιηθεί, και ο generator εφαρμόζει μόνος του το `[Install]`.

Το rootless λειτουργεί με τον ίδιο τρόπο με το αρχείο στο `~/.config/containers/systemd/`, `systemctl --user` αντί για `systemctl` και `WantedBy=default.target`. Τρέξτε και το `loginctl enable-linger <user>`, αλλιώς το systemd σταματά τις υπηρεσίες αυτού του χρήστη όταν αποσυνδεθεί, και το Flow μαζί τους. Αυτή είναι η τεκμηριωμένη συμπεριφορά του [Podman](https://docs.podman.io/en/latest/markdown/podman-systemd.unit.5.html) και του systemd. Το rootful unit παραπάνω είναι αυτό που τρέξαμε.

**Η αποστολή στους άλλους σταθμούς του tenant** από αυτή τη μονάδα χρειάζεται τέσσερις ρυθμίσεις και δύο μυστικά του Podman προσαρτημένα ως αρχεία (δείτε [Αποστολή στους σταθμούς ενός tenant](/el/flow/stations/)). Δημιουργήστε τα μυστικά με `podman secret create` και προσθέστε στο `[Container]`:

```ini
Environment=HOTLOOP_FLOW_STATIONS_DASHBOARD_URL=https://dashboard.example
Environment=HOTLOOP_FLOW_STATIONS_TENANT=acme
Environment=HOTLOOP_FLOW_STATIONS_DASHBOARD_TOKEN_FILE=/run/secrets/stations-dashboard-token
Environment=HOTLOOP_FLOW_STATIONS_DEPLOY_TOKEN_FILE=/run/secrets/stations-deploy-token
Secret=hotloop-flow-dashboard-token,type=mount,target=stations-dashboard-token
Secret=hotloop-flow-station-token,type=mount,target=stations-deploy-token
```

Και οι τέσσερις ρυθμίσεις ή καμία: το Flow αρνείται να ξεκινήσει με μόνο μερικές. Δημιουργήστε το token ανάπτυξης με `hotloop-flow token` και δώστε το σε κάθε σταθμό ως API token με `flows.read`, `flows.write` και `status.read`.

**Ένα ζεύγος failover** είναι δύο μονάδες σαν αυτή, η καθεμία με δικό της τόμο και τις ίδιες τρεις γραμμές σε κάθε ενότητα `[Container]` (δείτε [Θερμό εφεδρικό με μίσθωση](/el/flow/failover/)). Το όνομα host της δεύτερης μονάδας είναι δικό της, οπότε οι δύο δεν μοιράζονται ποτέ όνομα κατόχου:

```ini
Environment=HOTLOOP_FLOW_FAILOVER_URL_FILE=/run/secrets/flow-lease-url
Environment=HOTLOOP_FLOW_FAILOVER_NAME=line3
Secret=hotloop-flow-lease-url,type=mount,target=flow-lease-url
```

Η **αναβάθμιση** είναι η αλλαγή της ετικέτας στο `Image=`, μετά `daemon-reload` και `restart`. Οι ροές, τα διαπιστευτήρια και το μυστικό μένουν εκεί που ήταν. Καρφώστε την ετικέτα. Το `:latest` σε ένα εργοστάσιο σημαίνει ότι μαθαίνετε τι άλλαξε όταν χαλάσει.

**Η ενεργοποίηση λειτουργιών** θέλει κι άλλες γραμμές `Environment=`. Είναι οι `HOTLOOP_FLOW_EXEC_ENABLED` και `HOTLOOP_FLOW_EXEC_ALLOWED_COMMANDS`, οι `HOTLOOP_FLOW_DISCOVERY_ENABLED` και `HOTLOOP_FLOW_DISCOVERY_CIDRS`, και τα υπόλοιπα του πίνακα στο [README](/el/flow/configuration/#αντικαταστάσεις-από-μεταβλητές-περιβάλλοντος). Για τις ρυθμίσεις μόνο αρχείου (TTL συνεδρίας, γενιές αντιγράφων, χρονικά όρια), προσαρτήστε ένα αρχείο YAML και δείξτε το `HOTLOOP_FLOW_CONFIG` σε αυτό.

Για ανακάλυψη σε τμήμα OT, το `Network=host` δίνει στο container τις δικές του διεπαφές του μηχανήματος. Ίδιος συμβιβασμός με τη λειτουργία `host` στο Kubernetes: μία εγκατάσταση ανά θύρα.

---

## `podman run`

Για να το δοκιμάσετε, όχι για να τρέξετε μια γραμμή πάνω του:

```bash
podman run --rm -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(podman run --rm ghcr.io/hotloop-io/hotloop-flow:2.23.2 hash-password -password 'something-long')" \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET="$(openssl rand -hex 32)" \
  ghcr.io/hotloop-io/hotloop-flow:2.23.2
```

Μετά ανοίξτε <http://localhost:1880>. Αυτό το μυστικό διαπιστευτηρίων είναι καινούργιο κάθε φορά που τρέχετε την εντολή, οπότε ένα διαπιστευτήριο που αποθηκεύτηκε σε μια εκτέλεση δεν διαβάζεται στην επόμενη. Κάνει για μια ματιά. Γι' αυτόν ακριβώς τον λόγο η εγκατάσταση με Quadlet το κρατά σε μυστικό του Podman.

Η εικόνα είναι distroless χωρίς root και χωρίς shell, οπότε δεν υπάρχει τίποτα για `exec` και τίποτα για να προχωρήσετε από εκεί.

---

## Αντίγραφα ασφαλείας

Ό,τι αξίζει να κρατηθεί βρίσκεται στο `/data`. Αυτά είναι το `flows.json`, το `credentials.json`, τα `flows.json.bak.1` έως `.bak.3`, το log ανάπτυξης στο `deployments/` (ένα αρχείο ανά ανάπτυξη), το ίχνος ελέγχου στο `audit.log`, οι εγγραφές διπλής επαλήθευσης στο `mfa.json` και οι συνεδρίες σύνδεσης στο `sessions.json`. Οι εγγραφές του log και οι εγγραφές επαλήθευσης είναι κρυπτογραφημένες με το ίδιο μυστικό με τα διαπιστευτήρια, και οι συνεδρίες είναι hashes. Το `git-mirror/` είναι απλώς ένας κλώνος, που ξαναχτίζεται από το αποθετήριο αν χαθεί. Κρατήστε αντίγραφο του καταλόγου και του μυστικού διαπιστευτηρίων, **ξεχωριστά**. Το αρχείο διαπιστευτηρίων είναι άχρηστο χωρίς το μυστικό, και αυτό είναι το νόημα. Ένα αντίγραφο που κρατά και τα δύο στο ίδιο μέρος τα παραδίδει και τα δύο σε όποιον το κλέψει.
