---
title: "Εγκατάσταση HotLoop Relay με Helm ή Quadlet"
description: "Τρέξτε το HotLoop Relay σε cluster με Helm, ή σε κουτί χαμηλού κόστους ή βιομηχανικό PC με Podman Quadlet, με τα αρχεία μονάδων μαζί."
sidebar:
  label: "Εγκατάσταση"
---

Δύο διαδρομές εγκατάστασης κρατούν προωθημένες τις αναγνώσεις του μηχανήματός σας όταν πέφτει το uplink. Το HotLoop Relay τρέχει από το Helm chart σε ένα cluster. Σε ένα κουτί εκτός cluster τρέχει από μια μονάδα Podman Quadlet. Και οι δύο ξεκινούν στην εκκίνηση και επανεκκινούν όταν πεθάνουν. Ένα γυμνό `podman run` από μια συνεδρία SSH είναι ένας γρήγορος τρόπος να δοκιμάσετε το Relay. Το container φεύγει με τη συνεδρία όταν κάποιος αποσυνδεθεί. Ο historian καταλήγει τότε με μια τρύπα που κανείς δεν προσέχει, οπότε χρησιμοποιήστε Helm ή Quadlet για ένα Relay που μετράει.

Όποιον τρόπο κι αν διαλέξετε, το Relay χρειάζεται δύο πράγματα: έναν broker για να δημοσιεύει και ένα αναγνωριστικό ομάδας Sparkplug. Το image κατεβαίνει χωρίς σύνδεση.

## Αναβαθμίστε ένα υπάρχον Edge Relay επιτόπου

Το Edge Relay είναι πλέον HotLoop Relay. Μια εγκατάσταση που ήδη τρέχει συνεχίζει να δουλεύει. Το image `ghcr.io/hotloop-io/hotloop-edge-relay` είναι το ίδιο image, μαζί με το `:stable`. Αναβαθμίστε ένα υπάρχον Helm release με το chart `hotloop-edge-relay`, ώστε ο selector του pod να μένει ο ίδιος. Μια νέα εγκατάσταση χρησιμοποιεί το `hotloop-relay`. Το εκτελέσιμο `/edge-relay` είναι το ίδιο αρχείο με το `/relay`. Το `HOTLOOP_EDGE_RELAY_*` διαβάζεται όταν το `HOTLOOP_RELAY_*` δεν έχει οριστεί. Το αρχείο Quadlet `edge-relay.container` εξακολουθεί να εγκαθιστά το `edge-relay.service`. Εγκαταστήστε μόνο ένα από τα δύο αρχεία, το `edge-relay.container` ή το `relay.container`. Το θέμα διαμόρφωσης `hotloop/edge-relay-config/<group>/<node>` μένει αμετάβλητο.

:::note[Αν έρχεστε από την 4.17.0 ή την 4.16.0]
Αναβαθμίστε το chart με `--reset-then-reuse-values`. Όσοι χρησιμοποιούν Quadlet παίρνουν το νέο `relay.container`, που ακολουθεί το `:stable` αντί να καρφώνει μια έκδοση. Το [Αναβάθμιση από την 4.18.10](/el/gateway/upgrading/#quadlet-και-relay) έχει το μέρος του Relay.
:::

## Περιγράψτε τις συσκευές και τα tag σας σε ένα αρχείο συσκευών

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

Αυτά είναι τα ίδια σχήματα συσκευής και tag που δέχεται το API του Gateway, ελεγμένα με τους ίδιους κανόνες. Μια συσκευή χρειάζεται πρωτόκολλο που γνωρίζει το HotLoop, και ένα tag χρειάζεται συσκευή που υπάρχει. Επιπλέον το Relay πιάνει τα δύο λάθη που κάνει ένα αρχείο γραμμένο στο χέρι και που μια βάση δεδομένων θα έπιανε. Αρνείται ένα id συσκευής που δηλώνεται δύο φορές και ένα tag που δείχνει σε συσκευή που δεν δηλώθηκε ποτέ.

Το Relay διαβάζει το τοπικό αρχείο στην εκκίνηση και ξανά όταν καθαρίζεται μια ώθηση. Κάντε επανεκκίνηση του Relay αφού το αλλάξετε. Ένα αρχείο συσκευών που ωθείται από ένα Gateway εφαρμόζεται ζωντανά. Υπερισχύει του τοπικού αρχείου για όσο υπάρχει.

Το αρχείο μπορεί να φέρει και μια λίστα `discovery` με brokers MQTT. Το Relay τους ακούει, μόνο για ανάγνωση, για συσκευές που δηλώνονται μόνες τους. Η [αναφορά](/el/relay/reference/) έχει τη μορφή.

Το μπλοκ `config` μιας συσκευής μπορεί να κρατά διαπιστευτήρια, όπως ένα `username` και ένα `password` OPC UA. Βρίσκονται σε αυτό το αρχείο σε καθαρό κείμενο. Το Relay δεν έχει API πίσω από το οποίο να τα κρύψει, οπότε μετράει πού βρίσκεται το αρχείο. Και οι δύο διαδρομές παρακάτω το καλύπτουν.

## Εγκατάσταση σε cluster με Helm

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

Ορίστε `edgePublish.broker` και `edgePublish.group`, επειδή το chart αρνείται να αποδώσει χωρίς αυτά. Ορίστε και `edgePublish.node`. Αν μείνει κενό, είναι το hostname του pod, που αλλάζει κάθε φορά που ένα Deployment αντικαθιστά το pod. Μετά το επόμενο node drain, ο στόλος του Gateway και κάθε Sparkplug host πιο πάνω θα έβλεπαν έναν νέο κόμβο edge. Αυτός που καταχωρίσατε θα εμφανιζόταν εκτός σύνδεσης.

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

Αυτά καταλήγουν σε ένα ConfigMap και στο αρχείο έκδοσης του Helm. Όποιος μπορεί να διαβάσει ConfigMaps στο namespace μπορεί να τα διαβάσει. Αν μια συσκευή φέρει κωδικό, βάλτε ολόκληρο το αρχείο συσκευών σε ένα Secret κάτω από το κλειδί `devices.json`. Ονομάστε αντί γι' αυτά το Secret. Το Secret προσαρτάται στη θέση του ConfigMap, και τα `devices` και `tags` αγνοούνται:

```bash
kubectl -n hotloop create secret generic press-devices --from-file=devices.json
helm upgrade press-line-3 hotloop/hotloop-relay --version {{hotloop}} \
  --reset-then-reuse-values --set devicesSecret=press-devices
```

Χρησιμοποιήστε `--reset-then-reuse-values` και αποφύγετε το `--reuse-values`. Το απλό επαναλαμβάνει τις τιμές που έχει ήδη η έκδοση και παραλείπει κάθε προεπιλογή που πρόσθεσε ένα νεότερο chart. Σε ένα Relay που εγκαταστάθηκε με την 4.16.0 χάνει το `pushedDevicesFile`. Μια ώθηση τότε ξαναπεθαίνει στο προσάρτημα μόνο ανάγνωσης, και τίποτα δεν αποτυγχάνει για να σας το πει.

Οι σημειώσεις εγκατάστασης προειδοποιούν τότε ότι δεν έχουν ρυθμιστεί συσκευές. Μετρούν τη λίστα `devices` του chart, που αφήσατε κενή. Ελέγξτε αντί γι' αυτό το `/status`:

```bash
kubectl -n hotloop logs deploy/press-line-3
kubectl -n hotloop port-forward svc/press-line-3 8081:8081
curl localhost:8081/status
```

### Η ουρά προώθησης και ο τόμος της

Η ουρά προώθησης ζει σε δικό της PVC, 256Mi από προεπιλογή (`persistence.size`), οπότε οι μετρήσεις στο buffer επιβιώνουν όταν το pod μετακινείται. Ο ίδιος τόμος κρατά το πιστοποιητικό πελάτη OPC UA και το trust store του στο `/data/opcua-client-pki`. Ένας ασφαλής διακομιστής εμπιστεύεται τότε το Relay μία φορά και όχι μετά από κάθε επανεκκίνηση.

Το `edgePublish.queueMaxBytes` είναι 64 MiB από προεπιλογή (`67108864`), ενώ παλιά ήταν `0`, χωρίς όριο. Πέρα από το όριο οι παλαιότερες αναγνώσεις πετιούνται και μετριούνται. Αυτό είναι περίπου 248.000 αναγνώσεις, ή περίπου δύο λεπτά με 2.000 αναγνώσεις το δευτερόλεπτο. Υπολογίστε το από τον δικό σας ρυθμό. Μια ανάγνωση παίρνει περίπου 240 byte με σύντομα ονόματα tag, μετρημένο στην ίδια ουρά στο Edge 4.21.1. Κρατήστε το άνετα κάτω από το `persistence.size`. Ορίστε το σε `0` και είναι πάλι χωρίς όριο. Μια αρκετά μεγάλη διακοπή του broker τότε γεμίζει τον όγκο αντί να πετά παλιές αναγνώσεις. Ένας γεμάτος όγκος είναι δεύτερη διακοπή πάνω στην πρώτη, και οι σημειώσεις εγκατάστασης το λένε. Ένα Relay που αναβαθμίστηκε με `--reuse-values` κρατά ό,τι είχε.

Μπορείτε να τρέξετε με `persistence.enabled=false` από την 4.17.0 (στην 4.16.0 σκότωνε το Relay στην εκκίνηση). Το Relay τότε χρησιμοποιεί ένα emptyDir στο `/data` με όριο το `persistence.size`. Κάθε αντικατάσταση pod χάνει την ουρά προώθησης και κάθε ανάγνωση που είχε αποθηκευτεί σε αυτήν. Ένα node drain, μια εκδίωξη, ένα `kubectl delete pod` και ένα `helm upgrade` που κυλά το pod το αντικαθιστούν όλα. Η αντικατάσταση χάνει και κάθε αρχείο συσκευών που ωθήθηκε, οπότε το Relay γυρίζει στα `devices` του chart. Χάνει και το πιστοποιητικό πελάτη OPC UA, οπότε κάθε ασφαλής διακομιστής το εμπιστεύεται ξανά από την αρχή. Οι σημειώσεις εγκατάστασης τυπώνουν αυτή την προειδοποίηση. Αυτό ταιριάζει σε μια δοκιμή, και ένα Relay που οι αναγνώσεις του μετράνε κρατά το PVC.

Ένα αρχείο συσκευών που ωθήθηκε ζει στον ίδιο όγκο, στο `/data/pushed-devices.json` (`pushedDevicesFile` στις τιμές του chart). Υπερισχύει των `devices` του chart για όσο υπάρχει. Αυτό ισχύει σε επανεκκινήσεις, μετατοπίσεις και ένα `helm upgrade` που αλλάζει τα `devices`. Το Relay καταγράφει από ποιο αρχείο ξεκίνησε. Για να γυρίσετε στη λίστα του chart, καθαρίστε την ώθηση ενώ το Relay είναι συνδεδεμένο. Στείλτε `DELETE /api/fleet/{id}/config` στο Gateway. Γυρίζει στη λίστα του chart επιτόπου. Μια ώθηση εφαρμόζεται επίσης ζωντανά, χωρίς επανεκκίνηση.

## Εγκατάσταση σε κουτί με Podman Quadlet

Χρησιμοποιήστε το Quadlet σε κουτί χαμηλού κόστους ή βιομηχανικό PC εκτός κάθε cluster. Κάνει το container πραγματική υπηρεσία systemd. Η υπηρεσία ξεκινά με την εκκίνηση χωρίς να είναι κανείς συνδεδεμένος, επανεκκινεί όταν πεθάνει και γράφει στο journal. Αυτή η μονάδα έτρεξε σε Podman 4.9.3, και τα κλειδιά της ελέγχθηκαν με το εκτελέσιμο `quadlet` του Podman 5.8.6. Το Debian Bookworm έρχεται με Podman 4.3, που δεν έχει Quadlet, οπότε χρησιμοποιήστε Trixie ή νεότερο.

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

Και αυτό ως `/etc/containers/systemd/relay-data.volume`. Κρατά την ουρά προώθησης και κάθε αρχείο συσκευών που ωθήθηκε. Επειδή είναι ονομασμένος όγκος, επιβιώνει ενός `podman system prune`. Η ιδιοκτησία του ταιριάζει με τον μη-root χρήστη του container χωρίς chown:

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

Αν ο broker σας δέχεται ανώνυμες συνδέσεις, παραλείψτε το μυστικό και διαγράψτε τη γραμμή `Secret=`, που ταιριάζει σε απομονωμένο δίκτυο OT. Το `:Z` στην προσάρτηση του αρχείου συσκευών είναι για το SELinux, και αβλαβές σε διανομή που δεν το έχει.

Για να αλλάξετε συσκευές από το κουτί, επεξεργαστείτε το αρχείο και τρέξτε `sudo systemctl restart relay.service`. Ένα αρχείο συσκευών που ωθήθηκε από το Gateway δεν χρειάζεται τίποτα από αυτά, επειδή εφαρμόζεται ζωντανά. Όσο υπάρχει μια ώθηση, αυτό τρέχει και από αυτό ξεκινά το Relay. Οι αλλαγές σας στο τοπικό αρχείο ισχύουν αφού καθαρίσετε την ώθηση με `DELETE /api/fleet/{id}/config` στο Gateway. Όταν κάτι φαίνεται λάθος, τρέξτε πρώτα `sudo journalctl -u relay.service`. Το Relay λέει σε ποιο αρχείο βρίσκεται και γιατί απέρριψε ένα αρχείο συσκευών ή μια ώθηση. Η ανάγνωση αυτού παίρνει λιγότερο χρόνο από το να αμφιβάλλετε για το JSON σας.

### Αφήστε το Podman να ενημερώνει το Relay και να επαναφέρει ένα κακό image

Η μονάδα ακολουθεί το `:stable`, και το Podman την ενημερώνει μόλις ενεργοποιηθεί ο χρονοδιακόπτης του:

```bash
sudo systemctl enable --now podman-auto-update.timer
```

Όταν ενεργοποιείται ο χρονιστής, το Podman τραβά το `:stable`, και αν το digest άλλαξε, επανεκκινεί τη μονάδα στη νέα εικόνα. Η μονάδα δεν είναι ενεργή μέχρι να περάσει ο δικός του έλεγχος υγείας του Relay. Αν η νέα εικόνα δεν περάσει ποτέ, το Podman επαναφέρει την προηγούμενη και ξεκινά αυτή. Μια έκδοση που δεν μπορεί να ξεκινήσει κοστίζει λίγα λεπτά σε ένα κουτί, και το Relay δεν μένει κάτω. Η ουρά προώθησης και ένα αρχείο συσκευών που ωθήθηκε ζουν στον όγκο δεδομένων, που μια νέα εικόνα δεν αγγίζει. Η λίστα στόλου του Gateway δείχνει την έκδοση και το digest εικόνας κάθε Relay και καταγράφει μια γραμμή όταν αλλάζει κάποιο.

Το Podman ενημερώνει κάθε container με ετικέτα στο μηχάνημα όταν τρέχει, όχι μόνο αυτό. Ένας χώρος που θέλει ένα άτομο να πει πότε έχει δύο προαιρετικές ρυθμίσεις, και οι δύο στο `deploy/quadlet/`. Το `relay-hold.conf` κρατά τις ενημερώσεις μέχρι ένας διαχειριστής στο Gateway να τις εγκρίνει με `POST /api/fleet/{id}/update`. Χρειάζεται τον χρονιστή κλειστό για ολόκληρο το μηχάνημα. Το `update-window.conf` αφήνει τον χρονιστή να ενεργοποιείται μόνο σε ένα παράθυρο, όπως την Κυριακή στις 03:00. Το Gateway απαριθμεί τι τρέχει τώρα κάθε Relay. Το hold δοκιμάστηκε με μια πραγματική ενημέρωση που κρατήθηκε 30 δευτερόλεπτα και μετά εγκρίθηκε. Η σελίδα αναφοράς [Ενημέρωση ενός Relay](/el/relay/reference/#ενημέρωση-ενός-relay) έχει ό,τι κάνει και ό,τι δεν μπορεί.

## Διαχειριστείτε κάθε Relay από ένα Gateway

Η διαχείριση στόλου είναι ενεργή από προεπιλογή στο Gateway. Χωρίς `HOTLOOP_FLEET_BROKER` ακούει στον ενσωματωμένο broker του ίδιου του Gateway. Ένα Relay που δείχνει στο Gateway εμφανίζεται τότε χωρίς καμία ρύθμιση. Για να χρησιμοποιήσετε άλλον broker, δείξτε το `HOTLOOP_FLEET_BROKER` στον broker στον οποίο δημοσιεύουν τα Relay. Προσθέστε `HOTLOOP_FLEET_USER`, `HOTLOOP_FLEET_PASSWORD` και `HOTLOOP_FLEET_TLS` αν τα χρειάζεται. Το chart του Gateway δεν έχει δικές του τιμές στόλου, οπότε μπαίνουν στο `extraEnv` του:

```yaml
extraEnv:
  - name: HOTLOOP_FLEET_ENABLED
    value: "true"
  - name: HOTLOOP_FLEET_BROKER
    value: tcp://gateway.plant.local:1883
```

Μετά καταχωρίστε κάθε Relay με την ομάδα και τον κόμβο του. Ένα Relay που εμφανίζεται στον broker γίνεται μέλος του στόλου όταν το καταχωρίσετε. Στείλτε με `POST` αυτό στο `/api/fleet` ως χρήστης με `fleet.write`:

```json
{
  "id": "press-line-3",
  "name": "Press line 3",
  "group": "Plant1",
  "nodeId": "press-line-3",
  "statusUrl": "http://press-line-3.hotloop.svc:8081"
}
```

Το `statusUrl` είναι προαιρετικό. Χωρίς αυτό, το Gateway ξέρει συνδεδεμένο και αποσυνδεδεμένο από births και deaths. Με αυτό, το Gateway ρωτά επίσης το `/status` του Relay για βάθος ουράς και αριθμό συσκευών. Ένα Relay που δεν φτάνει εμφανίζεται ως μη προσβάσιμο, ποτέ ως υγιές μηδέν. Η μονάδα Quadlet παραπάνω δημοσιεύει την 8081 στο `127.0.0.1`. Αλλάξτε το `PublishPort=` ώστε ένα Gateway σε άλλο κουτί να φτάνει στο `/status`, και τότε το φτάνει και όποιος βρίσκεται σε εκείνο το δίκτυο.

Από τότε το Gateway παρακολουθεί το Relay. Μπορεί να στείλει `POST /api/fleet/{id}/rebirth`, `POST /api/fleet/{id}/restart`, `POST /api/fleet/{id}/update` ή `POST /api/fleet/{id}/config`. Το τελευταίο είναι η ώθηση, διαθέσιμη από την 4.17.0 και με ζωντανή εφαρμογή από την 4.18.10. Το `DELETE /api/fleet/{id}/config` καθαρίζει μια ώθηση, και το Relay γυρίζει επιτόπου στο τοπικό του αρχείο. Τα οδηγείτε όλα αυτά μέσω του API και του MCP. Πριν στηριχτείτε σε οτιδήποτε από αυτά, κλειδώστε το ACL του broker. Μόνο το Gateway πρέπει να δημοσιεύει εντολές και αρχεία συσκευών. Η [επισκόπηση](/el/relay/overview/#ποιος-μπορεί-να-το-διατάξει) εξηγεί γιατί.
