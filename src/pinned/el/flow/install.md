---
title: "Εγκατάσταση του HotLoop Flow με Podman ή Helm"
description: "Τρέξτε το HotLoop Flow με Podman ή Quadlet, σε Kubernetes με Helm, ή από πηγαίο κώδικα. Ξεκινά κλειδωμένο, γι' αυτό ορίστε πρώτα κωδικό διαχειριστή."
sidebar:
  label: "Εγκατάσταση"
---

Ξεκινήστε το HotLoop Flow σε ένα κουτί ή σε ολόκληρο cluster, με τον λογαριασμό διαχειριστή και το μυστικό διαπιστευτηρίων ήδη ορισμένα. Το HotLoop Flow {{flow}} είναι η τρέχουσα έκδοση. Διατίθεται ως `ghcr.io/hotloop-io/hotloop-flow:{{flow}}`, εικόνα για amd64 και arm64 (η εικόνα amd64 μετρήθηκε στα 45.64 MB σύμφωνα με το Podman στην 2.8.0), συν ένα Helm chart και τον πηγαίο κώδικα για να το χτίσετε μόνοι σας.

Η εικόνα είναι distroless, τρέχει ως χρήστης χωρίς δικαιώματα root και δεν έχει shell, οπότε όποιος δεν πρέπει να βρίσκεται εκεί δεν έχει πού να πιαστεί. Διαλέξτε τον δρόμο σας: Podman για ένα κουτί, Quadlet για να γίνει υπηρεσία, Helm για cluster.

Το Flow ξεκινά κλειδωμένο. Χρειάζεται λογαριασμό διαχειριστή, επειδή μια ροή μπορεί να εκτελεί εντολές. Χρειάζεται επίσης ένα μυστικό διαπιστευτηρίων, που κρυπτογραφεί κάθε κωδικό broker και βάσης δεδομένων που αποθηκεύεται με τις ροές σας. Κάθε δρόμος παρακάτω ορίζει και τα δύο.

Το πλαίσιο και τα διαρκή καλώδια ζουν σε ένα αρχείο SQLite, το `state.db`, στον τόμο δεδομένων, οπότε μια επανεκκίνηση τα κρατά. Κρατήστε αυτόν τον τόμο. Με `persistence.enabled` false στο chart, επιβιώνει από επανεκκίνηση container αλλά όχι από αντικατάσταση pod.

## Podman

Φτιάξτε πρώτα ένα hash κωδικού. Η εικόνα δεν έχει shell, οπότε το hashing είναι υποεντολή του ίδιου του εκτελέσιμου. Απορρίπτει οτιδήποτε κάτω από οκτώ χαρακτήρες.

```bash
podman run --rm ghcr.io/hotloop-io/hotloop-flow:{{flow}} hash-password -password 'something-long'
```

Μετά φτιάξτε το μυστικό διαπιστευτηρίων και αποθηκεύστε το κάπου όπου θα το βρίσκετε και σε ένα χρόνο:

```bash
openssl rand -hex 32
```

Μετά εκτελέστε το. Βάλτε και τις δύο τιμές σε απλά εισαγωγικά. Ένα hash bcrypt είναι γεμάτο σύμβολα δολαρίου και το shell σας θα τα έτρωγε αλλιώς.

```bash
podman run -d --name hotloop-flow -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH='<the hash>' \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET='<the secret>' \
  ghcr.io/hotloop-io/hotloop-flow:{{flow}}
```

Ανοίξτε το `http://localhost:1880/` και συνδεθείτε ως `admin`. Το `/health` απαντά με την έκδοση μόλις ξεκινήσει η διεργασία, και το `/ready` λέει αν το runtime ξεκίνησε πραγματικά.

Κρατήστε αυτό το μυστικό. Ό,τι κρυπτογραφεί το Flow στον τόμο διαβάζεται μόνο με αυτό. Δημιουργήστε ξανά το container με άλλο και κάθε αποθηκευμένος κωδικός broker χάνεται. Μοιάζει με καθαρή εκκίνηση μέχρι να σταματήσει το MQTT να πιστοποιείται.

## Quadlet

Για μια υπηρεσία που ξεκινά με την εκκίνηση του συστήματος και επανεκκινείται μόνη της. Χρειάζεται Podman 4.4 ή νεότερο. Βάλτε τα μυστικά σε ένα αρχείο που μπορείτε να διαβάσετε μόνο εσείς:

```bash
mkdir -p ~/.config/hotloop-flow ~/.config/containers/systemd
umask 077
cat > ~/.config/hotloop-flow/hotloop-flow.env <<'EOF'
HOTLOOP_FLOW_ADMIN_USER=admin
HOTLOOP_FLOW_ADMIN_PASSWORD_HASH=<the hash>
HOTLOOP_FLOW_CREDENTIAL_SECRET=<the secret>
EOF
```

Μετά περιγράψτε το container στο systemd. Αποθηκεύστε το ως `~/.config/containers/systemd/hotloop-flow.container`:

```ini
[Unit]
Description=HotLoop Flow
After=network-online.target
Wants=network-online.target

[Container]
Image=ghcr.io/hotloop-io/hotloop-flow:{{flow}}
ContainerName=hotloop-flow
PublishPort=1880:1880
Volume=hotloop-flow-data:/data
EnvironmentFile=%h/.config/hotloop-flow/hotloop-flow.env

[Service]
Restart=always

[Install]
WantedBy=default.target
```

```bash
systemctl --user daemon-reload
systemctl --user start hotloop-flow
```

Μια υπηρεσία χρήστη ξεκινά με την εκκίνηση και επιβιώνει της σύνδεσής σας όταν το lingering είναι ενεργό για τον λογαριασμό σας: `loginctl enable-linger`. Με το lingering ενεργό, συνεχίζει να τρέχει μετά την αποσύνδεση και μετά από επανεκκίνηση.

## Helm

Το chart δουλεύει σε οποιοδήποτε Kubernetes, k3s συμπεριλαμβανομένου.

```bash
helm repo add hotloop-flow https://hotloop.io/hotloop-flow/
helm install line3-flows hotloop-flow/hotloop-flow
```

Το chart δημιουργεί τον κωδικό διαχειριστή και το μυστικό διαπιστευτηρίων στην πρώτη εγκατάσταση. Σε κάθε αναβάθμιση τα διαβάζει ξανά από το υπάρχον Secret, οπότε τα αποθηκευμένα διαπιστευτήριά σας παραμένουν αναγνώσιμα. Οι σημειώσεις εγκατάστασης δείχνουν πώς θα διαβάσετε τον κωδικό. Για την παραπάνω έκδοση:

```bash
kubectl get secret line3-flows-auth -o jsonpath='{.data.admin-password}' | base64 -d
kubectl port-forward svc/line3-flows 1880:8080
```

Ο χρήστης είναι `admin`.

Μία έκδοση είναι μία εγκατάσταση, και το chart καθηλώνει `replicaCount: 1`, που κρατά μία μοναδική πηγή αλήθειας για την εγκατάσταση. Κάθε εγκατάσταση κρατά την κατάσταση των ροών και ζωντανές συνδέσεις με brokers και PLC. Δύο pods πίσω από ένα Service θα εγγράφονταν και θα έγραφαν και τα δύο, και η InfluxDB θα αποθήκευε κάθε μέτρηση δύο φορές. Για να τρέξετε περισσότερες, εγκαταστήστε άλλη έκδοση με δικές της ροές. Δύο εκδόσεις μπορούν επίσης να μοιράζονται μία δουλειά, με μίσθωση που αφήνει μόνο τη μία να γράφει στον εξοπλισμό κάθε φορά, όπως στο [θερμό εφεδρικό με μίσθωση](/el/flow/failover/).

Είναι και μικρό. Το προεπιλεγμένο `resources.preset` είναι `small`, που ζητά 10m CPU και 64Mi μνήμης. Η διεργασία του Flow μέτρησε 16.6 MiB resident σε αδράνεια, οπότε προγραμματίζεται σε edge κόμβο με 64Mi περιθώριο. Το προεπιλεγμένο αίτημα 512Mi του chart του node-red θα έμενε εκεί σε Pending.

Το pod τρέχει ως uid 65532 σε root filesystem μόνο για ανάγνωση, χωρίς κλιμάκωση δικαιωμάτων, με seccomp `RuntimeDefault` και κάθε Linux capability αφαιρεμένη, συμπεριλαμβανομένου του discovery.

Το chart έχει τρεις τρόπους δικτύου:

| Τρόπος | Τι παίρνει | Στιγμιότυπα ανά κόμβο |
|---|---|---|
| `cluster` | Μια ClusterIP, και ό,τι δρομολογεί το σύμπλεγμα. Η προεπιλογή, και η σωστή απάντηση εκτός αν χρειάζεστε το επίπεδο 2. | Απεριόριστα |
| `host` | Οι διεπαφές, ο πίνακας ARP και το πεδίο εκπομπής του host. | Ένα, αφού η θύρα ανήκει στον κόμβο |
| `macvlan` | Δική του MAC και IP στο VLAN-στόχο, πάνω στο τμήμα με τα PLC. Χρειάζεται Multus. | Απεριόριστα |

Το `macvlan` είναι ο λόγος που υπάρχουν οι λειτουργίες, γιατί ένα pod που βλέπει μόνο ό,τι του δρομολογεί το cluster δεν μπορεί να σαρώσει δίκτυο PLC. Κάθε εγκατάσταση έχει τη δική της διεύθυνση, οπότε οι εγκαταστάσεις μοιράζονται ένα τμήμα χωρίς συγκρούσεις θυρών. Το [README του Flow](https://github.com/HotLoop-io/hotloop-flow#deploying-on-kubernetes) καλύπτει πλήρως τις λειτουργίες και τα προφίλ πόρων.

:::note[Πού έχει τρέξει το chart]
Το chart έχει εγκατασταθεί και δοκιμαστεί σε cluster k3s τεσσάρων κόμβων, στην προεπιλεγμένη λειτουργία δικτύου `cluster`. Η δοκιμή κάλυψε τη σύνδεση, μια ροή που αναπτύχθηκε μέσω του API, αυτή η ροή να επιβιώνει από επανεκκίνηση pod, αναβαθμίσεις και ανάπτυξη από το EmberNET App Store μέσω Fleet. Οι λειτουργίες `host` και `macvlan` αποδίδονται, περνούν lint, απορρίπτονται όταν ρυθμιστούν λάθος και έχουν τρέξει σε πραγματικό υλικό (2026-11-17).
:::

## Ένα VLAN ανά καρτέλα

Μια καρτέλα, μια υποροή ή ένας μεμονωμένος κόμβος μπορεί να δεσμεύσει τις συνδέσεις του σε μια διεπαφή δικτύου. Έτσι ένα Flow μπορεί να κρατά μια καρτέλα ανά μηχανή σε ένα κουτί του οποίου η μία θύρα μεταφέρει ένα VLAN για καθεμία, ακόμη και όταν κάθε VLAN έχει το ίδιο υποδίκτυο και τις ίδιες διευθύνσεις συσκευών. Σε μια καρτέλα, ορίστε τη μεταβλητή περιβάλλοντος `FLOW_NETWORK_INTERFACE` και κάθε κόμβος-πελάτης σε αυτήν την κληρονομεί. Ο κόμβος `modbus-server` έχει το ίδιο πεδίο, οπότε δύο διακομιστές μπορούν να ακούν στην ίδια διεύθυνση και θύρα, ένας ανά VLAN.

Το pod πρέπει να βλέπει τη διεπαφή VLAN, οπότε τρέξτε το με το δίκτυο του host: `network.mode: host` στο chart ή `Network=host` σε μονάδα Quadlet. Η δέσμευση ενός socket σε διεπαφή δεν χρειάζεται capability σε Linux 5.7 και νεότερο. Σε παλαιότερο kernel χρειάζεται `CAP_NET_RAW`, και η τιμή του chart `bindToInterface.netRaw` (προεπιλογή `false`) προσθέτει αυτή τη μία capability και τίποτε άλλο. Η απόδειξη στο εργαστήριο χρησιμοποίησε δύο network namespaces που μοιράζονται το `192.168.1.0/24`.

## Από το App Store του EmberNET

Η εκτέλεση του Flow δεν χρειάζεται κανένα βήμα EmberNET. Το chart φέρει τις ετικέτες που ψάχνει το EmberNET App Store, οπότε αν ήδη τρέχετε EmberCORE, το Flow βρίσκεται στον κατάλογό του και εμφανίζεται ως πλακίδιο.

Για ένα tenant στο δικό του cluster, το EmberCORE το αναπτύσσει μέσω Fleet, που απαιτεί EmberCORE 4.9.37 ή νεότερο. Το chart βάζει τις ετικέτες tenant του EmberCORE σε ό,τι δημιουργεί.

Το πλακίδιο που αναπτύσσεται παίρνει σωστό όνομα και εικονίδιο. Το pod και το Service φέρουν την επισημείωση `embernet.ai/app-icon`, που από προεπιλογή δείχνει στο εικονίδιο του ίδιου του chart, οπότε το EmberCORE δεν χρειάζεται ποτέ να μαντέψει εικονίδιο από το όνομα της έκδοσης. Ορίστε `embernet.appIcon` για να χρησιμοποιήσετε το δικό σας και σερβίρετέ το με `Access-Control-Allow-Origin`, αλλιώς το πλακίδιο εμφανίζεται κενό. Η ετικέτα `embernet.ai/app-name` είναι το όνομα του chart. Η εγκατάσταση βρίσκεται στο `app.kubernetes.io/instance` και στο όνομα του Service και κανένας selector δεν άλλαξε, οπότε η αναβάθμιση επί τόπου είναι ασφαλής.

Οι [σημειώσεις έκδοσης](https://hotloop.io/releases/flow/) έχουν κάθε έκδοση πίσω ως την 0.1.0.

## Από τον πηγαίο κώδικα

Χρειάζεστε Go και Node. Ο επεξεργαστής χτίζεται πρώτος και ενσωματώνεται στο εκτελέσιμο με `go:embed`, οπότε κάθε εκτελέσιμο που παράγει ένα build της Go έχει μέσα τον επεξεργαστή.

```bash
git clone https://github.com/HotLoop-io/hotloop-flow.git
cd hotloop-flow
(cd web && npm ci && npm run build)
go build -o hotloop-flow ./cmd/hotloop-flow
```

Ο προεπιλεγμένος κατάλογος δεδομένων είναι το `/data`, που ταιριάζει σε container. Στον φορητό σας, δείξτε τον αλλού:

```bash
export HOTLOOP_FLOW_DATA_DIR=./data
export HOTLOOP_FLOW_ADMIN_USER=admin
export HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(./hotloop-flow hash-password -password 'something-long')"
export HOTLOOP_FLOW_CREDENTIAL_SECRET='<the secret>'
./hotloop-flow
```

## Αν έρχεστε από το Emberwire 0.1.0

Η 2.x είναι καθαρή τομή από την 0.1.0. Οι μεταβλητές `EMBERWIRE_*` είναι πλέον `HOTLOOP_FLOW_*`. Οι δύο τύποι κόμβων ρύθμισης βάσης δεδομένων είναι `hotloop-flow-influxdb` και `hotloop-flow-postgres`, οι μονάδες WASM εξάγουν `hotloop_flow_*`, οι μετρικές είναι `hotloop_flow_*` και η κεφαλίδα ανάπτυξης είναι `HotLoop-Flow-Deployment-Rev`.

Το Flow δεν μπορεί να διαβάσει αρχείο διαπιστευτηρίων από την 0.1.0. Κατά την εκκίνηση κατονομάζει το αρχείο, λέει ότι το έγραψε το Emberwire και σας ζητά να το βάλετε στην άκρη και να εισαγάγετε ξανά τα διαπιστευτήρια. Η εικόνα 0.1.0 υπάρχει ακόμη στο `ghcr.io/embernet-ai/emberwire:0.1.0`, και οι [σημειώσεις έκδοσης](https://hotloop.io/releases/flow/) απαριθμούν κάθε ασυμβατότητα.
