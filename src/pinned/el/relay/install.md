---
title: "Εγκατάσταση HotLoop Relay με Helm ή Quadlet"
description: "Τρέξτε το HotLoop Relay σε cluster με Helm, ή σε κουτί χαμηλού κόστους ή βιομηχανικό PC με Podman Quadlet, με τα αρχεία μονάδων μαζί."
sidebar:
  label: "Εγκατάσταση"
---

Δύο τρόποι εγκατάστασης κρατούν τις μετρήσεις του μηχανήματός σας προωθημένες όταν πέφτει η σύνδεση. Το HotLoop Relay τρέχει από το Helm chart σε ένα cluster ή από μια μονάδα Podman Quadlet σε κουτί που δεν ανήκει σε cluster. Και τα δύο ξεκινούν με την εκκίνηση και επανεκκινούν όταν πεθάνουν. Ένα απλό `podman run` από συνεδρία SSH είναι γρήγορος τρόπος να δοκιμάσετε το Relay. Το container φεύγει μαζί με τη συνεδρία όταν κάποιος αποσυνδεθεί, και το ιστορικό μένει με ένα κενό που δεν το προσέχει κανείς, οπότε χρησιμοποιήστε Helm ή Quadlet για ένα Relay που μετρά.

Όποιον τρόπο κι αν διαλέξετε, το Relay χρειάζεται δύο πράγματα: έναν broker για να δημοσιεύει και ένα αναγνωριστικό ομάδας Sparkplug. Το image κατεβαίνει χωρίς σύνδεση.

## Αναβαθμίστε ένα υπάρχον Edge Relay επιτόπου

Το Edge Relay είναι πλέον HotLoop Relay. Μια εγκατάσταση που ήδη τρέχει συνεχίζει να δουλεύει. Το image `ghcr.io/hotloop-io/hotloop-edge-relay` είναι το ίδιο image, μαζί με το `:stable`. Αναβαθμίστε ένα υπάρχον Helm release με το chart `hotloop-edge-relay`, ώστε ο selector του pod να μένει ο ίδιος. Μια νέα εγκατάσταση χρησιμοποιεί το `hotloop-relay`. Το εκτελέσιμο `/edge-relay` είναι το ίδιο αρχείο με το `/relay`. Το `HOTLOOP_EDGE_RELAY_*` διαβάζεται όταν το `HOTLOOP_RELAY_*` δεν έχει οριστεί. Το αρχείο Quadlet `edge-relay.container` εξακολουθεί να εγκαθιστά το `edge-relay.service`. Εγκαταστήστε μόνο ένα από τα δύο αρχεία, το `edge-relay.container` ή το `relay.container`. Το θέμα διαμόρφωσης `hotloop/edge-relay-config/<group>/<node>` μένει αμετάβλητο.

:::note[Αν έρχεστε από την 4.17.0 ή την 4.16.0]
Αναβαθμίστε το chart με `--reset-then-reuse-values`, και οι χρήστες Quadlet παίρνουν το νέο `relay.container`, που ακολουθεί το `:stable` αντί να καρφώνει μια έκδοση. Η [Αναβάθμιση από την 4.18.10](/el/gateway/upgrading/#quadlet-και-relay) έχει το μέρος του Relay.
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

Αυτές είναι οι ίδιες μορφές συσκευής και tag που δέχεται το API του Gateway, ελεγμένες με τους ίδιους κανόνες: μια συσκευή χρειάζεται πρωτόκολλο που γνωρίζει το HotLoop, και ένα tag χρειάζεται συσκευή που υπάρχει. Επιπλέον το Relay πιάνει τα δύο λάθη που κάνει ένα αρχείο που επεξεργάζεται με το χέρι και που μια βάση δεδομένων θα είχε πιάσει. Απορρίπτει ένα αναγνωριστικό συσκευής που δηλώθηκε δύο φορές και ένα tag που δείχνει σε συσκευή που δεν δηλώθηκε ποτέ.

Το Relay διαβάζει το τοπικό αρχείο στην εκκίνηση και ξανά όταν καθαριστεί μια αποστολή, οπότε επανεκκινήστε το Relay αφού το αλλάξετε. Ένα αρχείο συσκευών που στέλνεται από Gateway είναι αυτό που εφαρμόζεται ζωντανά, και υπερισχύει του τοπικού αρχείου όσο υπάρχει.

Το αρχείο μπορεί επίσης να φέρει μια λίστα `discovery` με brokers MQTT που ακούει το Relay για συσκευές που δηλώνονται μόνες τους, μόνο για ανάγνωση. Η [αναφορά](/el/relay/reference/) έχει τη μορφή.

Το μπλοκ `config` μιας συσκευής μπορεί να κρατά διαπιστευτήρια, όπως το `username` και το `password` του OPC UA. Βρίσκονται σε αυτό το αρχείο σε απλό κείμενο, και το Relay δεν έχει API πίσω από το οποίο να τα κρύψει, οπότε μετρά πού ζει το αρχείο. Και οι δύο τρόποι παρακάτω το καλύπτουν.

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

Ορίστε τα `edgePublish.broker` και `edgePublish.group`, γιατί το chart αρνείται να αποδοθεί χωρίς αυτά. Ορίστε και το `edgePublish.node`. Αν μείνει κενό, είναι το hostname του pod, και το pod ενός Deployment παίρνει νέο όνομα κάθε φορά που αντικαθίσταται. Μετά το επόμενο drain κόμβου, ο στόλος του Gateway και κάθε host Sparkplug ανάντη θα έβλεπαν έναν ολοκαίνουργιο edge κόμβο, και αυτός που καταχωρίσατε θα φαινόταν εκτός σύνδεσης.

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

Αυτά καταλήγουν σε ένα ConfigMap και στην εγγραφή του Helm release. Όποιος μπορεί να διαβάσει ConfigMaps στο namespace μπορεί να τα διαβάσει. Αν μια συσκευή έχει κωδικό, βάλτε ολόκληρο το αρχείο συσκευών σε ένα Secret με κλειδί `devices.json` και ονομάστε το. Το Secret προσαρτάται στη θέση του ConfigMap, και τα `devices` και `tags` αγνοούνται:

```bash
kubectl -n hotloop create secret generic press-devices --from-file=devices.json
helm upgrade press-line-3 hotloop/hotloop-relay --version {{hotloop}} \
  --reset-then-reuse-values --set devicesSecret=press-devices
```

Χρησιμοποιήστε `--reset-then-reuse-values` και παραλείψτε το `--reuse-values`. Το απλό ξαναπαίζει τις τιμές που ήδη έχει το release και παραλείπει κάθε προεπιλογή που πρόσθεσε ένα νεότερο chart. Σε Relay εγκατεστημένο στην 4.16.0 αφήνει έξω το `pushedDevicesFile`, οπότε μια αποστολή πεθαίνει ξανά στην προσάρτηση μόνο για ανάγνωση, και τίποτα δεν αποτυγχάνει για να σας το πει.

Οι σημειώσεις εγκατάστασης προειδοποιούν μετά ότι δεν έχουν ρυθμιστεί συσκευές, επειδή μετρούν τη λίστα `devices` του chart, που αφήσατε κενή. Ελέγξτε το `/status` αντί γι' αυτό:

```bash
kubectl -n hotloop logs deploy/press-line-3
kubectl -n hotloop port-forward svc/press-line-3 8081:8081
curl localhost:8081/status
```

### Η ουρά προώθησης και ο τόμος της

Η ουρά προώθησης ζει σε δικό της PVC, 256Mi από προεπιλογή (`persistence.size`), οπότε οι μετρήσεις στο buffer επιβιώνουν όταν το pod μετακινείται. Ο ίδιος τόμος κρατά το πιστοποιητικό πελάτη OPC UA και το trust store του στο `/data/opcua-client-pki`. Ένας ασφαλής διακομιστής εμπιστεύεται τότε το Relay μία φορά και όχι μετά από κάθε επανεκκίνηση.

Το `edgePublish.queueMaxBytes` είναι 64 MiB από προεπιλογή (`67108864`), ενώ παλιά ήταν `0`, χωρίς όριο. Πέρα από το όριο οι παλαιότερες μετρήσεις απορρίπτονται και μετριούνται. Είναι περίπου 248.000 μετρήσεις, περίπου δύο λεπτά με 2.000 μετρήσεις το δευτερόλεπτο, οπότε υπολογίστε το από τον δικό σας ρυθμό, περίπου 240 byte ανά μέτρηση με σύντομα ονόματα tag (μετρημένο στην ίδια ουρά στο Edge 4.21.1), και κρατήστε το άνετα κάτω από το `persistence.size`. Ορίστε το σε `0` και είναι πάλι χωρίς όριο: μια αρκετά μεγάλη διακοπή του broker γεμίζει τότε τον τόμο αντί να απορρίπτει παλιές μετρήσεις, ένας γεμάτος τόμος είναι δεύτερη διακοπή πάνω στην πρώτη, και οι σημειώσεις εγκατάστασης το λένε. Ένα Relay που αναβαθμίστηκε με `--reuse-values` κρατά ό,τι είχε.

Μπορείτε να τρέξετε με `persistence.enabled=false` από την 4.17.0 (στην 4.16.0 σκότωνε το Relay στην εκκίνηση). Το Relay χρησιμοποιεί τότε ένα emptyDir στο `/data` με όριο το `persistence.size`. Κάθε αντικατάσταση του pod χάνει την ουρά προώθησης και κάθε μέτρηση που είχε στο buffer. Ένα drain κόμβου, μια εκδίωξη, ένα `kubectl delete pod` και ένα `helm upgrade` που ανανεώνει το pod το αντικαθιστούν όλα. Το νέο pod χάνει επίσης κάθε αρχείο συσκευών που έχει σταλεί, οπότε το Relay γυρίζει στα `devices` του chart, και χάνει το πιστοποιητικό πελάτη OPC UA, οπότε κάθε ασφαλής διακομιστής εμπιστεύεται ξανά το Relay από την αρχή. Οι σημειώσεις εγκατάστασης τυπώνουν αυτή την προειδοποίηση. Αυτό ταιριάζει σε δοκιμή, και ένα Relay του οποίου οι μετρήσεις μετρούν κρατά το PVC.

Ένα αρχείο συσκευών που στάλθηκε ζει στον ίδιο τόμο, στο `/data/pushed-devices.json` (`pushedDevicesFile` στις τιμές του chart). Υπερισχύει των `devices` του chart όσο υπάρχει, μέσα από επανεκκινήσεις, μετακινήσεις και ένα `helm upgrade` που αλλάζει τα `devices`. Το Relay καταγράφει από ποιο αρχείο εκκινήθηκε. Για να γυρίσετε στη λίστα του chart, καθαρίστε την αποστολή με `DELETE /api/fleet/{id}/config` στο Gateway ενώ το Relay είναι συνδεδεμένο, και περνά αμέσως στη λίστα του chart. Μια αποστολή εφαρμόζεται επίσης ζωντανά, χωρίς επανεκκίνηση.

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

Αν ο broker σας δέχεται ανώνυμες συνδέσεις, παραλείψτε το μυστικό και διαγράψτε τη γραμμή `Secret=`, που ταιριάζει σε απομονωμένο δίκτυο OT. Το `:Z` στην προσάρτηση του αρχείου συσκευών είναι για το SELinux, και αβλαβές σε διανομή που δεν το έχει.

Για να αλλάξετε συσκευές από το κουτί, επεξεργαστείτε το αρχείο και τρέξτε `sudo systemctl restart relay.service`. Ένα αρχείο συσκευών που στάλθηκε από το Gateway δεν χρειάζεται τίποτα από αυτά, γιατί εφαρμόζεται ζωντανά. Όσο υπάρχει μια αποστολή, είναι αυτό που τρέχει το Relay και από το οποίο εκκινεί, οπότε οι αλλαγές σας στο τοπικό αρχείο ισχύουν όταν καθαρίσετε την αποστολή με `DELETE /api/fleet/{id}/config` στο Gateway. Όταν κάτι φαίνεται λάθος, τρέξτε πρώτα `sudo journalctl -u relay.service`. Το Relay λέει σε ποιο αρχείο βρίσκεται, και γιατί απέρριψε ένα αρχείο συσκευών ή μια αποστολή, και η ανάγνωσή του παίρνει λιγότερο χρόνο από το να αμφιβάλλετε για το JSON σας.

### Αφήστε το Podman να ενημερώνει το Relay και να επαναφέρει ένα κακό image

Η μονάδα ακολουθεί το `:stable`, και το Podman την ενημερώνει μόλις ενεργοποιηθεί ο χρονοδιακόπτης του:

```bash
sudo systemctl enable --now podman-auto-update.timer
```

Όταν ενεργοποιείται ο χρονιστής, το Podman κατεβάζει το `:stable`, και αν το digest άλλαξε επανεκκινεί τη μονάδα στο νέο image. Η μονάδα δεν είναι ενεργή μέχρι να περάσει το δικό του healthcheck του Relay, οπότε αν το νέο image δεν το περάσει ποτέ, το Podman βάζει πίσω το προηγούμενο και το ξεκινά. Μια έκδοση που δεν μπορεί να ξεκινήσει κοστίζει λίγα λεπτά σε ένα κουτί, και το Relay δεν μένει κάτω. Η ουρά προώθησης και ένα αρχείο συσκευών που στάλθηκε ζουν στον τόμο δεδομένων, που ένα νέο image δεν αγγίζει. Η λίστα στόλου του Gateway δείχνει την έκδοση και το digest του image κάθε Relay και καταγράφει μια γραμμή όταν κάποιο αλλάζει.

Το Podman ενημερώνει κάθε επισημασμένο container του μηχανήματος όταν τρέχει, όχι μόνο αυτό. Μια εγκατάσταση που θέλει ένας άνθρωπος να πει πότε έχει δύο προαιρετικές επιλογές, και οι δύο στο `deploy/quadlet/`. Το `relay-hold.conf` κρατά τις ενημερώσεις μέχρι να τις εγκρίνει ένας διαχειριστής στο Gateway με `POST /api/fleet/{id}/update`, και χρειάζεται τον χρονιστή κλειστό για ολόκληρο το μηχάνημα. Το `update-window.conf` αφήνει τον χρονιστή να ενεργοποιείται μόνο σε ένα παράθυρο, όπως την Κυριακή στις 03:00. Το Gateway απαριθμεί τι τρέχει τώρα κάθε Relay. Η κράτηση έτρεξε με μια πραγματική ενημέρωση που κρατήθηκε 30 δευτερόλεπτα και μετά έγινε δεκτή με έγκριση, και η σελίδα αναφοράς, [Ενημέρωση ενός Relay](/el/relay/reference/#ενημέρωση-ενός-relay), έχει ό,τι κάνει και δεν μπορεί να κάνει.

## Διαχειριστείτε κάθε Relay από ένα Gateway

Η διαχείριση στόλου είναι ενεργή από προεπιλογή στο Gateway. Χωρίς `HOTLOOP_FLEET_BROKER`, ακούει στον ενσωματωμένο broker του ίδιου του Gateway, οπότε ένα Relay που δείχνει στο Gateway εμφανίζεται χωρίς καμία ρύθμιση. Για να χρησιμοποιήσετε άλλον broker, στρέψτε το `HOTLOOP_FLEET_BROKER` στον broker στον οποίο δημοσιεύουν τα Relay, με `HOTLOOP_FLEET_USER`, `HOTLOOP_FLEET_PASSWORD` και `HOTLOOP_FLEET_TLS` αν τα χρειάζεται. Το chart του Gateway δεν έχει δικές του τιμές στόλου, οπότε πηγαίνουν στο `extraEnv` του:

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

Από εκεί και πέρα το Gateway παρακολουθεί το Relay. Μπορεί να στείλει `POST /api/fleet/{id}/rebirth`, `POST /api/fleet/{id}/restart`, `POST /api/fleet/{id}/update` ή `POST /api/fleet/{id}/config`. Το τελευταίο είναι η αποστολή, διαθέσιμη από την 4.17.0 και εφαρμοζόμενη ζωντανά από την 4.18.10. Το `DELETE /api/fleet/{id}/config` καθαρίζει μια αποστολή, και το Relay γυρίζει αμέσως στο τοπικό του αρχείο. Τα οδηγείτε όλα μέσω του API και του MCP. Πριν βασιστείτε σε οτιδήποτε από αυτά, κλειδώστε το ACL του broker ώστε μόνο το Gateway να μπορεί να δημοσιεύει εντολές και αρχεία συσκευών. Η [επισκόπηση](/el/relay/overview/#ποιος-μπορεί-να-το-διατάξει) λέει γιατί.
