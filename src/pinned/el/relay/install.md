---
title: "Εγκατάσταση του Relay με Helm ή Quadlet"
description: "Εκτελέστε το HotLoop Relay σε cluster με Helm, ή σε οικονομικό box ή βιομηχανικό PC ως υπηρεσία systemd με Podman Quadlet. Τα αρχεία unit, ολόκληρα."
sidebar:
  label: "Εγκατάσταση"
---

## Αναβάθμιση ενός Edge Relay που ήδη τρέχει

Το Edge Relay είναι πλέον το HotLoop Relay. Μια εγκατάσταση που ήδη τρέχει συνεχίζει να δουλεύει. Το image `ghcr.io/hotloop-io/hotloop-edge-relay` είναι το ίδιο image, μαζί με το `:stable`. Αναβαθμίστε μια υπάρχουσα έκδοση Helm με το chart `hotloop-edge-relay`, ώστε ο επιλογέας του pod να μείνει ο ίδιος. Μια νέα εγκατάσταση χρησιμοποιεί το `hotloop-relay`. Το `/edge-relay` είναι το ίδιο binary με το `/relay`, και το `HOTLOOP_EDGE_RELAY_*` διαβάζεται όταν η αντίστοιχη μεταβλητή `HOTLOOP_RELAY_*` δεν έχει οριστεί. Το αρχείο Quadlet `edge-relay.container` εγκαθιστά ακόμη το `edge-relay.service`. Μην το εγκαταστήσετε δίπλα στο `relay.container`. Το topic ρυθμίσεων `hotloop/edge-relay-config/<group>/<node>` μένει το ίδιο.

Δύο υποστηριζόμενοι τρόποι, και οι δύο με containers, και οι δύο ξεκινούν στην εκκίνηση και επανεκκινούν όταν πεθάνουν: το Helm chart σε cluster και μια μονάδα Podman Quadlet σε μηχανή που δεν είναι σε ένα. Ένα απλό `podman run` από μια συνεδρία SSH δεν είναι κανένας από τους δύο. Έτσι μια μηχανή edge σταματά αθόρυβα να προωθεί την πρώτη φορά που κάποιος αποσυνδέεται και το container φεύγει μαζί του, και κανείς δεν το προσέχει μέχρι να έχει το historian μια τρύπα. Δεν υπάρχει ούτε διαδρομή Docker.

Όποιον τρόπο κι αν ακολουθήσετε, το relay χρειάζεται δύο πράγματα: έναν broker για να δημοσιεύει και ένα id ομάδας Sparkplug. Η εικόνα κατεβαίνει χωρίς σύνδεση.

:::note[Αν έρχεστε από την 4.17.0 ή την 4.16.0]
Από την 4.17.0, αναβαθμίστε το chart με `--reset-then-reuse-values`, και οι χρήστες Quadlet παίρνουν το νέο `relay.container`, που ακολουθεί το `:stable` αντί να καρφώνει την 4.17.0. Η [Αναβάθμιση από την 4.17.0](/el/gateway/upgrading/#το-relay-και-το-quadlet) έχει το μέρος του relay. Το relay της 4.16.0 δεν μπορούσε να δεχτεί ένα ωθημένο αρχείο συσκευών σε καμία από τις δύο εγκαταστάσεις παρακάτω: η ώθηση πέθαινε σε μια προσάρτηση μόνο για ανάγνωση ενώ το Gateway έλεγε `config pushed`, και το `persistence.enabled=false` δεν ξεκινούσε καν. Η 4.17.0 διόρθωσε και τα δύο, και η [Αναβάθμιση από την 4.16.0](/el/gateway/upgrading/#το-relay) έχει αυτό το μέρος, συμπεριλαμβανομένης της παλιάς ώθησης που ο broker μπορεί να επιστρέψει στην πρώτη εκκίνηση.
:::

## Το αρχείο συσκευών

Και οι δύο τρόποι διαβάζουν το ίδιο έγγραφο: τις συσκευές που θα ερωτηθούν και τα tags που θα διαβαστούν σε αυτές.

```json
{
  "devices": [
    {
      "id": "press-01",
      "name": "Press 1",
      "protocol": "opcua",
      "address": "opc.tcp://press-01.local:4840",
      "enabled": true,
      "pollIntervalMs": 1000
    }
  ],
  "tags": [
    {
      "deviceId": "press-01",
      "name": "Zone1_Temp",
      "address": "ns=2;s=Zone1.Temp",
      "dataType": "float",
      "enabled": true
    }
  ]
}
```

Είναι οι ίδιες μορφές συσκευής και tag που δέχεται το API του Gateway, ελεγμένες με τους ίδιους κανόνες: μια συσκευή χρειάζεται ένα πρωτόκολλο που γνωρίζει το HotLoop, και ένα tag χρειάζεται μια συσκευή που υπάρχει. Επιπλέον το relay απορρίπτει ένα id συσκευής που δηλώθηκε δύο φορές και ένα tag που δείχνει σε συσκευή που δεν δηλώθηκε ποτέ, τα δύο λάθη που κάνει ένα χειροποίητο αρχείο και που μια βάση δεδομένων θα είχε πιάσει για εσάς.

Το τοπικό αρχείο διαβάζεται στην εκκίνηση, και ξανά όταν καθαρίζεται μια ώθηση. Αλλάξτε το, επανεκκινήστε το relay. Δεν παρακολουθείται. Ένα αρχείο συσκευών που ωθείται από ένα Gateway είναι αυτό που ισχύει ζωντανά, και υπερισχύει αυτού όσο υπάρχει.

Το αρχείο μπορεί επίσης να φέρει μια λίστα `discovery` από MQTT brokers που το relay ακούει για συσκευές που ανακοινώνονται μόνες τους, μόνο για ανάγνωση. [Η αναφορά](/el/relay/reference/) έχει τη μορφή.

Το μπλοκ `config` μιας συσκευής μπορεί να περιέχει διαπιστευτήρια, όπως το `username` και το `password` του OPC UA. Βρίσκονται σε αυτό το αρχείο σε καθαρό κείμενο, και το relay δεν έχει API πίσω από το οποίο να τα κρύψει, οπότε έχει σημασία πού βρίσκεται το αρχείο. Και οι δύο διαδρομές παρακάτω το καλύπτουν.

## Helm

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install press-line-3 hotloop/hotloop-relay \
  --version {{hotloop}} --namespace hotloop --create-namespace \
  --set edgePublish.broker=tcp://gateway.plant.local:1883 \
  --set edgePublish.group=Plant1 \
  --set edgePublish.node=press-line-3 \
  -f devices.yaml
```

Τα `edgePublish.broker` και `edgePublish.group` είναι υποχρεωτικά, και το chart αρνείται να αποδοθεί χωρίς αυτά. Ορίστε και το `edgePublish.node`. Αν μείνει κενό, είναι το hostname του pod, και το pod ενός Deployment παίρνει νέο όνομα κάθε φορά που αντικαθίσταται. Μετά το επόμενο drain κόμβου, ο στόλος του Gateway και κάθε host Sparkplug ανάντη βλέπουν έναν ολοκαίνουργιο κόμβο edge, και αυτός που καταχωρίσατε εμφανίζεται εκτός σύνδεσης.

Κωδικός broker: βάλτε τον στο `edgePublish.password`, ή ονομάστε ένα Secret με κλειδί `password` στο `edgePublish.existingSecret`. Ενεργοποιήστε το `edgePublish.tls` αν ο broker μιλά TLS.

Το `devices.yaml` φέρει τις ίδιες δύο λίστες με το αρχείο συσκευών, κάτω από `devices:` και `tags:`:

```yaml
devices:
  - id: press-01
    name: Press 1
    protocol: opcua
    address: "opc.tcp://press-01.local:4840"
    enabled: true
    pollIntervalMs: 1000
tags:
  - deviceId: press-01
    name: Zone1_Temp
    address: "ns=2;s=Zone1.Temp"
    dataType: float
    enabled: true
```

Καταλήγουν σε ένα ConfigMap και στην εγγραφή της έκδοσης Helm, και όποιος μπορεί να διαβάσει ConfigMaps στο namespace μπορεί να τα διαβάσει. Αν μια συσκευή φέρει κωδικό, βάλτε ολόκληρο το αρχείο συσκευών σε ένα Secret κάτω από το κλειδί `devices.json` και ονομάστε αυτό αντί γι' αυτό. Το Secret προσαρτάται στη θέση του ConfigMap, και τα `devices` και `tags` αγνοούνται:

```bash
kubectl -n hotloop create secret generic press-devices --from-file=devices.json
helm upgrade press-line-3 hotloop/hotloop-relay --version {{hotloop}} \
  --reset-then-reuse-values --set devicesSecret=press-devices
```

`--reset-then-reuse-values`, όχι `--reuse-values`. Το απλό αναπαράγει τις τιμές που έχει ήδη η έκδοση και παραλείπει κάθε προεπιλογή που πρόσθεσε ένα νεότερο chart. Εκτελέστε το σε relay εγκατεστημένο στην 4.16.0 και χάνει το `pushedDevicesFile`, οπότε μια ώθηση ξαναπεθαίνει στην προσάρτηση μόνο για ανάγνωση, και τίποτα δεν αποτυγχάνει για να σας προειδοποιήσει.

Οι σημειώσεις εγκατάστασης θα προειδοποιήσουν τότε ότι δεν έχουν ρυθμιστεί συσκευές. Μετρούν τη λίστα `devices` του chart, που αφήσατε κενή. Ελέγξτε το `/status` αντί γι' αυτό:

```bash
kubectl -n hotloop logs deploy/press-line-3
kubectl -n hotloop port-forward svc/press-line-3 8081:8081
curl localhost:8081/status
```

### Η ουρά προώθησης και ο τόμος της

Η ουρά προώθησης ζει σε δικό της PVC, 256Mi από προεπιλογή (`persistence.size`), ώστε οι μετρήσεις στο buffer να επιβιώνουν όταν το pod μετακινείται. Ο ίδιος τόμος κρατά το πιστοποιητικό πελάτη OPC UA και το trust store του στο `/data/opcua-client-pki`, ώστε ένας ασφαλισμένος διακομιστής να εμπιστεύεται το relay μία φορά, όχι μετά από κάθε επανεκκίνηση.

Το `edgePublish.queueMaxBytes` είναι 64 MiB από προεπιλογή (`67108864`), ενώ παλιά ήταν `0`, χωρίς όριο. Πέρα από το πλαφόν, οι παλαιότερες μετρήσεις απορρίπτονται και μετριούνται. Αυτό είναι περίπου 248.000 μετρήσεις, περίπου δύο λεπτά με 2.000 μετρήσεις το δευτερόλεπτο, οπότε υπολογίστε το από τον δικό σας ρυθμό, περίπου 240 byte ανά μέτρηση με σύντομα ονόματα tag (μετρημένο στην ίδια ουρά στο Edge 4.21.1), και κρατήστε το άνετα κάτω από το `persistence.size`. Ορίστε το `0` και είναι πάλι χωρίς όριο: μια αρκετά μεγάλη διακοπή του broker γεμίζει τότε τον τόμο αντί να απορρίπτει παλιές μετρήσεις, ένας γεμάτος τόμος είναι μια δεύτερη διακοπή πάνω στην πρώτη, και οι σημειώσεις εγκατάστασης το λένε. Ένα relay που αναβαθμίστηκε με `--reuse-values` κρατά ό,τι είχε.

Το `persistence.enabled=false` ξεκινά από την 4.17.0 (στην 4.16.0 σκότωνε το relay στην εκκίνηση), με ένα emptyDir στο `/data` περιορισμένο στο `persistence.size`. Μάθετε τι κοστίζει πριν το επιλέξετε: κάθε φορά που αντικαθίσταται το pod (ένα drain κόμβου, μια εκδίωξη, ένα `kubectl delete pod`, ένα `helm upgrade` που το κυλά) χάνει την ουρά προώθησης και κάθε μέτρηση που βρίσκεται σε buffer σε αυτήν, κάθε ωθημένο αρχείο συσκευών (το relay επιστρέφει αθόρυβα στα `devices` του chart) και το πιστοποιητικό πελάτη OPC UA, οπότε κάθε ασφαλισμένος διακομιστής πρέπει να εμπιστευτεί ξανά το relay. Οι σημειώσεις εγκατάστασης τυπώνουν αυτή την προειδοποίηση. Εντάξει για δοκιμή. Για ένα relay του οποίου οι μετρήσεις έχουν σημασία, κρατήστε το PVC.

Ένα ωθημένο αρχείο συσκευών ζει στον ίδιο τόμο, στο `/data/pushed-devices.json` (`pushedDevicesFile` στις τιμές του chart), και υπερισχύει των `devices` του chart όσο υπάρχει, μέσα από επανεκκινήσεις, αναπρογραμματισμούς και ένα `helm upgrade` που αλλάζει τα `devices`. Το relay καταγράφει από ποιο αρχείο ξεκίνησε. Για να επιστρέψετε στη λίστα του chart, καθαρίστε την ώθηση με `DELETE /api/fleet/{id}/config` στο Gateway ενώ το relay είναι συνδεδεμένο, και αυτό περνά στη λίστα του chart επί τόπου. Μια ώθηση ισχύει επίσης ζωντανά, χωρίς επανεκκίνηση.

## Quadlet

Για ένα Pi ή ένα βιομηχανικό PC εκτός οποιουδήποτε cluster. Το Quadlet μετατρέπει το container σε πραγματική υπηρεσία systemd: ξεκινά στην εκκίνηση χωρίς να είναι κανείς συνδεδεμένος, επανεκκινεί όταν πεθαίνει και καταγράφει στο journal. Αυτή η μονάδα εκτελέστηκε σε Podman 4.9.3, και τα κλειδιά της ελέγχθηκαν με το δυαδικό `quadlet` του Podman 5.8.6. Το Raspberry Pi OS Bookworm έρχεται με την 4.3, που δεν έχει καθόλου Quadlet, οπότε χρησιμοποιήστε Trixie ή νεότερο.

Η μονάδα και ο τόμος δεδομένων της βρίσκονται στο `deploy/quadlet/` στο αποθετήριο του HotLoop, δίπλα στο `devices.example.json`. Φτιάξτε πρώτα τους καταλόγους:

```bash
sudo mkdir -p /etc/containers/systemd /etc/relay
```

Αποθηκεύστε αυτό ως `/etc/containers/systemd/relay.container`, και αλλάξτε τον broker, την ομάδα και τον κόμβο για αυτή τη μηχανή:

```ini
[Unit]
Description=HotLoop Relay
Documentation=https://hotloop.io/docs/relay/reference/
After=network-online.target
Wants=network-online.target

[Container]
# Every box tracks :stable, so this line never needs editing.
Image=ghcr.io/hotloop-io/hotloop-relay:stable
AutoUpdate=registry
ContainerName=relay

# The image has no shell or curl, so the binary asks itself. A JSON array,
# not a string, because a string runs through /bin/sh -c and there isn't one.
HealthCmd=["/relay", "--healthcheck"]
HealthInterval=10s
HealthRetries=3
HealthStartPeriod=20s
Notify=healthy
# Podman 4.9 reads Notify=healthy as plain true. Without this line a broken
# release is not rolled back there.
PodmanArgs=--sdnotify=healthy

# The image digest, written by the ExecStartPre below, for the Gateway's fleet list.
EnvironmentFile=/run/relay/relay.env

Environment=HOTLOOP_EDGE_PUBLISH_BROKER=tcp://gateway.example.local:1883
Environment=HOTLOOP_EDGE_PUBLISH_GROUP=Plant1
Environment=HOTLOOP_EDGE_PUBLISH_NODE=press-line-3
# The outage queue's limit, 64 MiB.
Environment=HOTLOOP_EDGE_PUBLISH_QUEUE_MAX_BYTES=67108864
Environment=HOTLOOP_RELAY_DEVICES_FILE=/etc/relay/devices.json
# Where a pushed device file lands, instead of failing on the read-only
# mount below. It wins over the file above for as long as it exists.
Environment=HOTLOOP_RELAY_PUSHED_FILE=/data/pushed-devices.json
Environment=HOTLOOP_LOG_LEVEL=info

# Delete this line if the broker takes anonymous connections.
Secret=relay-broker-password,type=env,target=HOTLOOP_EDGE_PUBLISH_PASSWORD

Volume=/etc/relay/devices.json:/etc/relay/devices.json:ro,Z
Volume=relay-data.volume:/data

# Only reachable from this host, so /status needs no auth.
PublishPort=127.0.0.1:8081:8081

User=65532:65532
ReadOnly=true
Tmpfs=/tmp
NoNewPrivileges=true
DropCapability=all

[Service]
Restart=always
RestartSec=5
# Exit status 75 is a relay stopping because an operator approved an update.
SuccessExitStatus=75

RuntimeDirectory=relay
ExecStartPre=/bin/sh -c '/usr/bin/podman image exists ghcr.io/hotloop-io/hotloop-relay:stable || /usr/bin/podman pull ghcr.io/hotloop-io/hotloop-relay:stable'
ExecStartPre=/bin/sh -c 'echo HOTLOOP_IMAGE_DIGEST=$$(/usr/bin/podman image inspect --format "{{.Digest}}" ghcr.io/hotloop-io/hotloop-relay:stable) > /run/relay/relay.env'

# A bad image fails three healthchecks in about a minute, and then it is rolled back.
TimeoutStartSec=120

[Install]
WantedBy=multi-user.target
```

Και αυτό ως `/etc/containers/systemd/relay-data.volume`. Κρατά την ουρά προώθησης και κάθε ωθημένο αρχείο συσκευών. Είναι επώνυμος τόμος ώστε να επιβιώνει ενός `podman system prune`, και ώστε η ιδιοκτησία του να ταιριάζει με τον χρήστη μη root του container χωρίς chown:

```ini
[Volume]
```

Βάλτε το αρχείο συσκευών στο `/etc/relay/devices.json`, και μετά:

```bash
printf '%s' 'your-broker-password' | \
  sudo podman secret create relay-broker-password -
sudo systemctl daemon-reload
sudo systemctl start relay.service
sudo systemctl status relay.service
curl localhost:8081/status
```

Ο broker δέχεται ανώνυμες συνδέσεις; Παραλείψτε το μυστικό και διαγράψτε τη γραμμή `Secret=`. Σε ένα απομονωμένο δίκτυο OT αυτό είναι πραγματική διάταξη, όχι λάθος που πρέπει να παρακαμφθεί. Το `:Z` στην προσάρτηση του αρχείου συσκευών είναι για το SELinux, και αβλαβές σε διανομή που δεν το έχει.

Για να αλλάξετε συσκευές από τη μηχανή: επεξεργαστείτε το αρχείο και μετά `sudo systemctl restart relay.service`. Ένα αρχείο συσκευών που ωθείται από το Gateway δεν χρειάζεται τίποτα από αυτά, γιατί ισχύει ζωντανά. Όσο υπάρχει μια ώθηση, αυτό είναι που εκτελεί το relay και από το οποίο ξεκινά, οπότε οι αλλαγές σας στο τοπικό αρχείο δεν κάνουν τίποτα μέχρι να καθαρίσετε την ώθηση με `DELETE /api/fleet/{id}/config` στο Gateway. Όταν κάτι φαίνεται λάθος, `sudo journalctl -u relay.service` πριν από οτιδήποτε άλλο. Το relay λέει σε ποιο αρχείο βρίσκεται, και γιατί απέρριψε ένα αρχείο συσκευών ή μια ώθηση, και η ανάγνωση αυτού παίρνει λιγότερο χρόνο από το να αμφισβητείτε το JSON σας.

### Ενημερώσεις

Η μονάδα ακολουθεί το `:stable`, και το Podman την ενημερώνει μόλις ενεργοποιηθεί ο χρονοδιακόπτης του:

```bash
sudo systemctl enable --now podman-auto-update.timer
```

Όταν πυροδοτείται ο χρονοδιακόπτης, το Podman τραβά το `:stable`, και αν το digest άλλαξε, επανεκκινεί τη μονάδα στη νέα εικόνα. Η μονάδα δεν θεωρείται ενεργή μέχρι να περάσει το healthcheck του ίδιου του relay, οπότε αν η νέα εικόνα δεν το περάσει ποτέ, το Podman επαναφέρει την προηγούμενη και την ξεκινά. Μια έκδοση που δεν μπορεί να ξεκινήσει κοστίζει λίγα λεπτά σε μία μηχανή, και όχι ένα relay που μένει εκτός λειτουργίας. Η ουρά προώθησης και ένα ωθημένο αρχείο συσκευών ζουν στον τόμο δεδομένων, που μια νέα εικόνα δεν αγγίζει. Η λίστα στόλου του Gateway δείχνει την έκδοση και το digest εικόνας κάθε relay και καταγράφει μια γραμμή όταν αλλάζει ένα.

Το Podman ενημερώνει κάθε επισημασμένο container στη μηχανή όταν τρέχει, όχι μόνο αυτό. Ένας χώρος που θέλει να αποφασίζει άνθρωπος πότε έχει δύο προαιρετικές ρυθμίσεις, και οι δύο στο `deploy/quadlet/`. Το `relay-hold.conf` κρατά τις ενημερώσεις μέχρι να τις εγκρίνει ένας διαχειριστής στο Gateway με `POST /api/fleet/{id}/update`, και χρειάζεται τον χρονοδιακόπτη απενεργοποιημένο για ολόκληρη τη μηχανή. Το `update-window.conf` αφήνει τον χρονοδιακόπτη να πυροδοτείται μόνο σε ένα παράθυρο, όπως την Κυριακή στις 03:00. Το Gateway δεν μπορεί να σας πει ότι περιμένει μια ενημέρωση, μόνο τι εκτελεί τώρα κάθε relay. Η κράτηση δοκιμάστηκε με μια πραγματική ενημέρωση κρατημένη για 30 δευτερόλεπτα και μετά εγκεκριμένη, και η σελίδα αναφοράς, [Ενημέρωση ενός relay](/el/relay/reference/#ενημέρωση-ενός-relay), έχει ό,τι κάνει και ό,τι δεν μπορεί να κάνει.

## Μετά: διαχειριστείτε το από ένα Gateway

Η διαχείριση στόλου είναι απενεργοποιημένη στο Gateway μέχρι να την ενεργοποιήσετε, επειδή ένα Gateway χωρίς relays δεν έχει broker να στοχεύσει. Ορίστε το `HOTLOOP_FLEET_ENABLED` σε `true` και δείξτε το `HOTLOOP_FLEET_BROKER` στον ίδιο broker στον οποίο δημοσιεύουν τα relays, με `HOTLOOP_FLEET_USER`, `HOTLOOP_FLEET_PASSWORD` και `HOTLOOP_FLEET_TLS` αν τα χρειάζεται. Το chart του Gateway δεν έχει δικές του τιμές στόλου, οπότε μπαίνουν στο `extraEnv` του:

```yaml
extraEnv:
  - name: HOTLOOP_FLEET_ENABLED
    value: "true"
  - name: HOTLOOP_FLEET_BROKER
    value: tcp://gateway.plant.local:1883
```

Μετά καταχωρίστε κάθε relay με την ομάδα και τον κόμβο του. Ένα relay που απλώς εμφανίζεται στον broker δεν είναι μέλος του στόλου μέχρι να το πει κάποιος. Στείλτε με `POST` αυτό στο `/api/fleet` ως χρήστης με `fleet.write`:

```json
{
  "id": "press-line-3",
  "name": "Press line 3",
  "group": "Plant1",
  "nodeId": "press-line-3",
  "statusUrl": "http://press-line-3.hotloop.svc:8081"
}
```

Το `statusUrl` είναι προαιρετικό. Χωρίς αυτό, το Gateway ξέρει συνδεδεμένο και αποσυνδεδεμένο από γεννήσεις και θανάτους. Με αυτό, το Gateway ρωτά επίσης το `/status` του relay για βάθος ουράς και αριθμούς συσκευών, και ένα relay που δεν μπορεί να φτάσει εμφανίζεται ως μη προσβάσιμο, ποτέ ως υγιές μηδέν. Η μονάδα Quadlet παραπάνω δημοσιεύει το 8081 μόνο στο `127.0.0.1`, οπότε ένα Gateway σε άλλη μηχανή δεν μπορεί να φτάσει στο `/status` μέχρι να αλλάξετε το `PublishPort=`, και τότε είναι προσβάσιμο και σε οποιονδήποτε σε αυτό το δίκτυο.

Από εκεί και πέρα το Gateway παρακολουθεί το relay και μπορεί να του στείλει `POST /api/fleet/{id}/rebirth`, `POST /api/fleet/{id}/restart`, `POST /api/fleet/{id}/update` ή `POST /api/fleet/{id}/config`. Το τελευταίο είναι η ώθηση, που ισχύει από την 4.17.0 και δεν ίσχυσε ποτέ στην 4.16.0, και εφαρμόζεται ζωντανά από την 4.18.10. Το `DELETE /api/fleet/{id}/config` καθαρίζει μια ώθηση, και το relay επιστρέφει επί τόπου στο τοπικό του αρχείο. Όλα αυτά είναι API και MCP: δεν υπάρχει οθόνη στόλου στη διεπαφή του Gateway. Πριν βασιστείτε σε οτιδήποτε από αυτά, κλειδώστε το ACL του broker ώστε μόνο το Gateway να μπορεί να δημοσιεύει εντολές και αρχεία συσκευών. [Η επισκόπηση](/el/relay/overview/#ποιος-μπορεί-να-το-διατάξει) εξηγεί γιατί.
