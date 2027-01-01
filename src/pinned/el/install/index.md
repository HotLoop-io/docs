---
title: "Εγκαταστήστε το HotLoop, διαβάστε PLC"
description: "Εγκαταστήστε κάθε προϊόν HotLoop με Helm σε k3s ή Podman Quadlet σε κουτί και αφήστε το να ακολουθεί το tag stable και να ενημερώνεται μόνο του."
sidebar:
  label: "Εγκατάσταση"
---

Θέλετε το HotLoop να διαβάζει τον εξοπλισμό σας χωρίς μακρά εγκατάσταση, και δύο πραγματικοί τρόποι εγκατάστασης σας οδηγούν εκεί. Χρησιμοποιήστε Helm σε k3s ή σε οποιοδήποτε Kubernetes, ή Podman με Quadlet σε ένα κουτί που δεν ανήκει σε cluster. Και οι δύο συνεχίζουν να τρέχουν αφού το shell που τους ξεκίνησε έχει κλείσει. Ένα απλό `podman run` είναι γρήγορος τρόπος για δοκιμή, και η σελίδα του Flow το λέει, αλλά δεν είναι εγκατάσταση.

## Διαλέξτε τον τρόπο εγκατάστασης που ταιριάζει στο κουτί σας

| Έχετε | Χρησιμοποιήστε | Σελίδα |
|---|---|---|
| Ένα cluster k3s ή Kubernetes | Helm | [k3s και Helm](/el/install/helm/) |
| Μια οικονομική πλακέτα ARM, ένα NUC ή ένας μικρός βιομηχανικός υπολογιστής, χωρίς cluster | Podman Quadlet | [Podman Quadlet](/el/install/quadlet/) |
| Όποιο από τα δύο, και θέλετε να ξέρετε πώς συμπεριφέρονται οι ενημερώσεις | | [Ασφαλείς ενημερώσεις](/el/install/auto-update/) |

## Εγκαταστήστε σήμερα οποιοδήποτε από τα οκτώ προϊόντα

| Προϊόν | Τελευταία έκδοση | Helm | Quadlet | Ξεκινήστε από εδώ |
|---|---|---|---|---|
| [HotLoop IoT](/el/iot/overview/) | {{hotloop}} | Ναι | Ναι | [Εγκατάσταση του IoT](/el/iot/install/) |
| [HotLoop Edge](/el/edge/overview/) | {{hotloop}} | Ναι | Ναι | [Εγκατάσταση του Edge](/el/edge/install/) |
| [HotLoop Gateway](/el/gateway/overview/) | {{hotloop}} | Ναι | Ναι | [Εγκατάσταση του Gateway](/el/gateway/install/) |
| [HotLoop Relay](/el/relay/overview/) | {{hotloop}} | Ναι | Ναι | [Εγκατάσταση του Relay](/el/relay/install/) |
| [HotLoop Flow](/el/flow/overview/) | {{flow}} | Ναι | Ναι | [Εγκατάσταση του Flow](/el/flow/install/) |
| [HotLoop Cascade](/el/cascade/overview/) | {{cascade}} | Ναι, χωρίς σύνδεση χρήστη | Ναι, χωρίς σύνδεση χρήστη, δείτε [Cascade με Podman Quadlet](/el/cascade/quadlet/) | [Λειτουργία του Cascade](/el/cascade/running/) |
| [HotLoop for CODESYS](/el/codesys/overview/) | {{codesys}} | Ναι, ή το App Store του EmberCORE | Όχι | [Εγκατάσταση του HotLoop for CODESYS](/el/codesys/install/) |
| [HotLoop Transmitter](/el/transmitter/overview/) | 1.3.0 | Όχι, είναι βιβλιοθήκη CODESYS | Όχι, είναι βιβλιοθήκη CODESYS | [Εγκατάσταση του Transmitter](/el/transmitter/install/) |

Τα HotLoop IoT, Edge, Gateway και Relay βγαίνουν μαζί από ένα tag, άρα μοιράζονται τον ίδιο αριθμό έκδοσης. Τα Flow, Cascade, HotLoop for CODESYS και Transmitter έχουν το καθένα τον δικό του. Οι μονάδες Quadlet των IoT, Edge και Gateway θέλουν Podman 5.0 ή νεότερο, και η μονάδα του Relay δοκιμάστηκε σε Podman 4.9.3. Το Debian Bookworm έρχεται με Podman 4.3, που δεν έχει Quadlet, οπότε ένα κουτί χαμηλού κόστους πρέπει να περάσει σε Trixie ή νεότερο.

## Εγκαταστήστε από το App Store του EmberNET σε 1 λεπτό και 7 δευτερόλεπτα

Στο EmberNET, το App Store είναι η εγκατάσταση. Τρέχει για εσάς το ίδιο Helm chart στον κόμβο που διαλέγετε, οπότε παραλείπετε το chart, το αρχείο τιμών και τη γραμμή εντολών. Το χρονομετρήσαμε σε πραγματικό κόμβο: 1 λεπτό και 7 δευτερόλεπτα από το άνοιγμα του App Store ως τις ζωντανές μετρήσεις στον πίνακα.

<figure>
<video controls preload="none" playsinline width="1920" height="1080" poster="/embernet-install/poster.webp" aria-label="Installing HotLoop Gateway from the EmberNET App Store, start to live data in 1 minute 7 seconds" style="width:100%;height:auto;aspect-ratio:16/9">
<source src="/embernet-install/install-hotloop-on-embernet.mp4" type="video/mp4" />
<source src="/embernet-install/install-hotloop-on-embernet.webm" type="video/webm" />
Το πρόγραμμα περιήγησής σας δεν μπορεί να αναπαραγάγει αυτό το βίντεο. <a href="/embernet-install/install-hotloop-on-embernet.mp4">Κατεβάστε το</a>.
</video>
<figcaption>One take, real time. The clock runs from the moment the App Store opens until HotLoop is reading data, and the wait for the install is shown at four times speed.</figcaption>
</figure>

1. Στο EmberCORE ανοίξτε το **App Store**.

   ![Το EmberCORE App Store με τα φίλτρα Κατηγορία, Εκδότης και Ταξινόμηση](/embernet-install/hotloop-install-01-app-store.webp)

2. Επιλέξτε την κατηγορία **HotLoop** και πατήστε **Ανάπτυξη** στο HotLoop Gateway. Κάθε προϊόν HotLoop έχει τη δική του κάρτα σε αυτή την κατηγορία.

   ![Το App Store φιλτραρισμένο στην κατηγορία HotLoop, με τις κάρτες HotLoop Cascade, Edge, Relay, Flow, Gateway και IoT](/embernet-install/hotloop-install-02-hotloop-apps.webp)

3. Επιλέξτε τον κόμβο και πατήστε ξανά **Ανάπτυξη**.

   ![Το παράθυρο ανάπτυξης του HotLoop Gateway με επιλεγμένο κόμβο](/embernet-install/hotloop-install-03-choose-node.webp)

4. Το EmberCORE επιβεβαιώνει την εγκατάσταση και το HotLoop Gateway εμφανίζεται στις **Εφαρμογές σε λειτουργία** με την έκδοσή του και τη διεύθυνσή του στο Flux.

   ![Το μήνυμα του EmberCORE ότι το HotLoop Gateway εγκαθίσταται στον κόμβο](/embernet-install/hotloop-install-04-installing.webp)

   ![Εφαρμογές σε λειτουργία με το HotLoop Gateway να τρέχει, την έκδοσή του, τη διεύθυνση Flux online και τα κουμπιά Εκκίνηση, Άνοιγμα, Κέλυφος pod, Κέλυφος συσκευής και Αφαίρεση](/embernet-install/hotloop-install-05-running.webp)

5. Πατήστε **Εκκίνηση**. Το EmberCORE σας συνδέει και το HotLoop ανοίγει με την κατάσταση του ίδιου του κουτιού ήδη σε ανάγνωση, οπότε το πρώτο που βλέπετε είναι ζωντανά δεδομένα.

   ![Το HotLoop Gateway ανοιχτό μέσα στο EmberCORE και συνδεδεμένο, με μία συσκευή, 4 στα 4 tags να αναφέρουν και καμία ειδοποίηση, με το Glass στο μενού](/embernet-install/hotloop-install-06-hotloop-signed-in.webp)

6. Καρφιτσώστε τα tags που σας ενδιαφέρουν και γίνονται ζωντανά όργανα στον πίνακα.

   ![Το παράθυρο για το καρφίτσωμα tags στον πίνακα, με τα tags επεξεργαστή, μνήμης και δίσκου του κόμβου](/embernet-install/hotloop-install-07-pin-a-tag.webp)

   ![Ο πίνακας του HotLoop με ζωντανά όργανα για τη χρήση επεξεργαστή, μνήμης και δίσκου του κόμβου, με το Glass στο μενού](/embernet-install/hotloop-install-08-board-live.webp)

Η τεκμηρίωση του EmberNET δείχνει την ίδια εγκατάσταση σελίδα προς σελίδα: [HotLoop Gateway στο EmberNET](https://embernet.ai/docs/app-store/hotloop).

## Προστατέψτε τα δεδομένα σας πριν εξαρτηθεί από αυτά ένα πραγματικό εργοστάσιο

- Διαβάστε [την πύλη εγγραφής](/el/gateway/write-gate/). Είναι ίδια σε κάθε προϊόν, και γι' αυτό τίποτα δεν κινεί μια μηχανή που δεν οπλίσατε.
- Σε κουτί χαμηλού κόστους, βάλτε τη βάση δεδομένων σε USB SSD και όχι στην κάρτα SD. Το ιστορικό γράφει όλη μέρα, κάθε μέρα, και οι κάρτες SD φθείρονται ακριβώς από αυτό.
- Κρατήστε αντίγραφο ασφαλείας του κλειδιού για τους κωδικούς των συσκευών. Βρίσκεται έξω από τη βάση δεδομένων και έξω από ένα αντίγραφο ασφαλείας, άρα είναι μέρος των δεδομένων σας. Η σελίδα [Αντίγραφα ασφαλείας](/el/iot/backup/) εξηγεί πώς.
- Κρατήστε αντίγραφο ασφαλείας πριν ανεβάσετε μια τοποθεσία σε άλλο προϊόν ή αναβαθμίσετε ανάμεσα σε εκδόσεις, και αντιγράψτε το εκτός κουτιού.
