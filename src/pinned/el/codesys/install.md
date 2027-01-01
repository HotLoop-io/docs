---
title: "HotLoop for CODESYS δίπλα σε runtime"
description: "Εγκαταστήστε το HotLoop for CODESYS από το App Store του EmberCORE ή με Helm, και δείτε τι χρειάζεται ο κόμβος, τι κάνει μόνο του και πώς να το ελέγξετε."
sidebar:
  label: "Εγκατάσταση"
---

Μπορείτε να έχετε οθόνες δίπλα στο runtime CODESYS σας με μία εγκατάσταση. Το HotLoop for CODESYS είναι ένα Helm chart, `hotloop-codesys`, που εγκαθιστά το HotLoop Edge και έναν provisioner στον ίδιο κόμβο με το runtime. Το chart δημοσιεύεται στο `{{codesysChartRepo}}`, με το {{codesys}} το νεότερο, και το image του provisioner κατεβαίνει χωρίς σύνδεση. Στο EmberNET είναι εφαρμογή του App Store, και αλλού είναι Helm σε k3s.

## Ελέγξτε τέσσερα πράγματα στον κόμβο πριν εγκαταστήσετε

- **Ένα runtime CODESYS στον ίδιο κόμβο που δημοσιεύει τον διακομιστή OPC UA του στη θύρα 4840.** Ο εγκαταστάτης βρίσκει τη διεύθυνση του ίδιου του κόμβου από το Kubernetes και διαβάζει το `<node address>:4840`. Το chart του ίδιου του runtime δημοσιεύει αυτή τη θύρα στον host.
- **Ένα Symbol Configuration στο πρόγραμμα του PLC** με ενεργό το *Support OPC UA features*, που απαριθμεί τις μεταβλητές που θέλετε να βλέπετε, ή `{attribute 'symbol' := 'read'}` πάνω τους στη δήλωση. Ένα PLC χωρίς Symbol Configuration απαντά στη ρύθμιση με ένα μήνυμα που σας λέει να προσθέσετε ένα. Αυτή είναι η μόνη αλλαγή στο έργο του PLC.
- **HotLoop {{codesysNeeds}}**, που το chart τυλίγει. Ο συνδέτης CODESYS ήρθε με το HotLoop 4.19.4. Το chart εξαρτάται από το chart `hotloop-edge` στη γραμμή `~{{codesysNeeds}}`.
- **Ένα προφίλ.** Ένα Secret με ένα κλειδί. [Η σελίδα του προφίλ](/el/codesys/profile/) έχει τη μορφή του.

## Από το App Store του EmberCORE

Το chart είναι σημειωμένο για το προσωπικό, οπότε το Store το απαριθμεί για το προσωπικό του EmberNET, που το εγκαθιστά στο tenant του πελάτη. Ρωτήστε όποιον φροντίζει το tenant σας, και το κάνει για εσάς. Το Store γράφει το προφίλ στο namespace του tenant ως `<release>-profile`. Περνά επίσης στο chart τον κόμβο που διαλέξατε και τις ετικέτες του tenant, και το δημόσιο κλειδί του dashboard για τη σύνδεση. Μετά δεν μένει τίποτα να κάνετε.

## Εγκατάσταση με Helm σε k3s

```bash
kubectl -n <namespace> create secret generic <release>-profile --from-file=profile.json
helm repo add hotloop-codesys {{codesysChartRepo}}
helm repo update
helm install <release> hotloop-codesys/hotloop-codesys --version {{codesys}} -n <namespace>
```

Ονομάστε το Secret `<release>-profile`, ή αλλάξτε ό,τι ψάχνει το chart με `profile.existingSecret` (το Secret) και `profile.key` (το κλειδί, `profile.json` από προεπιλογή). Για να καρφώσετε την εγκατάσταση στον κόμβο του runtime, ορίστε `nodeSelector`. Για το HotLoop μόνο του, χωρίς προφίλ, για ρύθμιση με το χέρι, εγκαταστήστε με `--set provisioner.enabled=false`.

## Τρέξτε το runtime στο δίκτυο του κόμβου

Ένα runtime που εγκαταστάθηκε από το chart του με `network.hostNetwork=true` κρατά τη θύρα 8080 του host για το WebVisu, οπότε η σελίδα του HotLoop δεν μπορεί να ακούει κι αυτή στην 8080 εκεί. Το chart κάνει τη σελίδα του HotLoop να ακούει στην 8090 μέσα στο pod. Κρατά το Service στην 8080, οπότε το πλακίδιο του App Store και ο provisioner τη φτάνουν όπως πριν. Εγκαταστήστε με ενεργό το δίκτυο του host και για τα δύο:

```bash
helm install <release> hotloop-codesys/hotloop-codesys --version {{codesys}} -n <namespace> \
  --set hotloop-edge.hostNetwork=true --set hotloop-edge.service.targetPort=8090
```

Οι ακροατές OPC UA PubSub του HotLoop δεσμεύουν μια θύρα UDP αποκλειστικά, οπότε δύο ακροατές στην ίδια θύρα δεν μπορούν να συνδεθούν και οι δύο. Ο εγκαταστάτης αρνείται ένα προφίλ που το ζητά, και λέει γιατί.

## Δείτε την εγκατάσταση να στήνεται μόνη της

1. Το HotLoop Edge ξεκινά σε αυτόν τον κόμβο με SQLite στον αποθηκευτικό χώρο local-path του κόμβου. Χωρίς pod βάσης δεδομένων, μία replica, και η στρατηγική ενημέρωσης είναι `Recreate`.
2. Ο εγκαταστάτης ξεκινά στον ίδιο κόμβο. Διαβάζει το προσαρτημένο προφίλ σε κάθε πέρασμα, οπότε ένα νεότερο προφίλ φτάνει σε μια εγκατάσταση που τρέχει. Περιμένει το HotLoop και το runtime CODESYS του ίδιου του κόμβου, και μετά ρυθμίζει τη συσκευή, τις μεταβλητές, τους συναγερμούς και την οθόνη του προφίλ.
3. Κοιτάζει ξανά κάθε πέντε λεπτά και κρατά τη συσκευή σωστή καθώς αλλάζει το πρόγραμμα του PLC. Οι μεταβλητές που απαριθμεί ένα προφίλ και που το PLC έχει πλέον προστίθενται, και μια που το PLC δεν έχει πια διαβάζεται ως κακή με τον λόγο του διακομιστή.
4. Και τα δύο pods ανέχονται τα `node.kubernetes.io/unreachable` και `not-ready` χωρίς `tolerationSeconds`, ώστε ένας κόμβος που χάνει το control plane του να τα κρατά. Το chart το φέρει μόνο του και δεν εξαρτάται από τη ρύθμιση του cluster.

Ο διακομιστής OPC UA, ο ενσωματωμένος broker, η δημοσίευση edge με store and forward και τα αντίγραφα ασφαλείας είναι όλα ενεργά από την πρώτη εκκίνηση. Κάθε λειτουργία του HotLoop Edge είναι εκεί δίπλα στο runtime, και οι τιμές του `hotloop-edge` αλλάζουν οποιαδήποτε από αυτές.

## Επιβεβαιώστε ότι διαβάζει το PLC σας

```bash
kubectl -n <namespace> logs deploy/<release>-provision
```

Μια καλή εκκίνηση λέει ότι η συσκευή ρυθμίστηκε με τις μεταβλητές της, καμία εγγράψιμη, και ότι δημιουργήθηκαν οι συναγερμοί και η οθόνη. Ανοίξτε την υπηρεσία HotLoop, συνδεθείτε ως `admin` και κοιτάξτε τις Συσκευές και το Glass. Ο κωδικός του admin είναι στο Secret της έκδοσης, όπως σε κάθε chart του HotLoop.

## Συνδέστε ανθρώπους από το dashboard

Από το HotLoop 4.19 το chart του Edge συνδέει ένα άτομο από την υπογεγραμμένη βεβαίωση του dashboard του EmberCORE (οι τιμές `embernetSignin`, τέσσερις μεταβλητές `HOTLOOP_AUTH_ASSERTION_*` και η σημείωση Service `embernet.ai/signin: assertion`). Αυτό το chart τα κληρονομεί όλα από το υπο-chart `hotloop-edge`, και το Store του περνά το δημόσιο κλειδί. Ο provisioner χρησιμοποιεί τον λογαριασμό διαχειριστή του chart, που η τοπική σύνδεση εξακολουθεί να επιτρέπει. Σε δοκιμαστικό cluster μια σωστή βεβαίωση συνέδεσε ένα άτομο ως χειριστή ή διαχειριστή. Μια λάθος εφαρμογή, ένα λάθος tenant, μια ληγμένη, ένας λάθος εκδότης και μια παραποιημένη απορρίφθηκαν η καθεμία.

## Τρέξτε σε bare metal, και αποδοσμένο από το ζωντανό ευρετήριο

Έχει τρέξει σε φυσικό υλικό (2026-11-17), και το chart παράγεται από το ζωντανό ευρετήριο με Helm. [Πού βρίσκεται](/el/codesys/where-it-stands/).

