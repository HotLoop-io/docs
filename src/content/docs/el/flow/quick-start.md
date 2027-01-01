---
title: "Γρήγορη εκκίνηση: το Flow στη θύρα 1880"
description: "Χτίστε ή τρέξτε το HotLoop Flow, ορίστε τον λογαριασμό διαχειριστή και το μυστικό διαπιστευτηρίων που χρειάζεται και ανοίξτε τον επεξεργαστή στη θύρα 1880."
---

Κάντε το Flow να σερβίρει τον επεξεργαστή του στη θύρα 1880, με τον λογαριασμό διαχειριστή και το μυστικό διαπιστευτηρίων που χρειάζεται για να ξεκινήσει. Χτίστε το από τον πηγαίο κώδικα:

```bash
cd web && npm install && npm run build && cd ..
go build -o hotloop-flow ./cmd/hotloop-flow

export HOTLOOP_FLOW_DATA_DIR=./data
export HOTLOOP_FLOW_ADMIN_USER=admin
export HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(./hotloop-flow hash-password -password 'something-long')"
export HOTLOOP_FLOW_CREDENTIAL_SECRET="$(openssl rand -hex 32)"

./hotloop-flow
```

Χτίστε πρώτα τον επεξεργαστή. Το bundle ενσωματώνεται με `go:embed`, οπότε μια μεταγλώττιση Go πετυχαίνει μόνο όταν το bundle υπάρχει. Κάθε δυαδικό που παράγεται έχει μέσα τον επεξεργαστή.

Ή τρέξτε την δημοσιευμένη εικόνα και παραλείψτε τη μεταγλώττιση:

```bash
podman run --rm -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH='<bcrypt hash>' \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET="$(openssl rand -hex 32)" \
  ghcr.io/hotloop-io/hotloop-flow:2.23.2
```

Δημιουργήστε το hash με `podman run --rm ghcr.io/hotloop-io/hotloop-flow:2.23.2 hash-password -password 'something-long'`. Η εικόνα είναι distroless και τρέχει χωρίς root, χωρίς shell μέσα. Δεν υπάρχει τίποτα για να κάνετε `exec` και τίποτα για να μετακινηθείτε από εκεί.

Ανοίξτε το <http://localhost:1880> για να χτίσετε τη ροή στον επεξεργαστή. Ή ρίξτε ένα `flows.json` στον φάκελο δεδομένων και επανεκκινήστε. Ο επεξεργαστής είναι Astro με νησίδες Svelte πάνω σε καμβά από σκέτο TypeScript και native SVG. Χτίζεται σε στατικά αρχεία μέσα στο δυαδικό, οπότε δουλεύει σε μηχάνημα χωρίς ίντερνετ. Διαβασμένο από το `web/dist/_astro` μετά το `npm run build`, το μέγεθός του είναι:

- JS: 62.5 kB συμπιεσμένο με gzip, 190.7 kB minified
- CSS: 6.8 kB συμπιεσμένο με gzip, 30.1 kB minified

## Κάθε εντολή που εκτελεί το δυαδικό

| Εντολή | Τι κάνει |
|---|---|
| `hotloop-flow` | Σερβίρει το runtime, το API διαχείρισης και τον επεξεργαστή. Η προεπιλογή. |
| `hotloop-flow -config <path>` | Το ίδιο, από αρχείο YAML. Διαβάζει επίσης το `HOTLOOP_FLOW_CONFIG`. |
| `hotloop-flow hash-password` | Hash bcrypt για έναν κωδικό πρόσβασης. Δέχεται `-password` ή `HOTLOOP_FLOW_PASSWORD`. Αρνείται οτιδήποτε κάτω από 8 χαρακτήρες. |
| `hotloop-flow import <flows.json>` | Αναφέρει τι θα γινόταν πριν το αναπτύξετε. |
| `hotloop-flow diff <old> <new>` | Diff κόμβο προς κόμβο δύο αρχείων ροής. Επίσης ο οδηγός diff και το difftool του git. |
| `hotloop-flow plugin keygen`, `sign`, `verify` | Φτιάχνει κλειδί εκδότη, υπογράφει ένα [plugin](/el/flow/plugins/) και εκτελεί κάθε έλεγχο που κάνει ένας διακομιστής όταν το φορτώνει, λέγοντας γιατί θα το αρνιόταν. |
| `hotloop-flow test <tests.yaml>` | Εκτελεί [δοκιμές ροών](/el/flow/tests/) εντός διεργασίας. `-junit` για CI/CD. |
| `hotloop-flow deploy -file <flows.json>` | Δείχνει το diff απέναντι σε μια εκτελούμενη εγκατάσταση και μετά αναπτύσσει με σημείωση. Για CI/CD. |
| `hotloop-flow export` | Το εκτελούμενο αρχείο ροής, byte προς byte, ή `-deployment N` από το ιστορικό. |
| `hotloop-flow token` | Ένα νέο token API και το hash που ρυθμίζεται γι' αυτό. |
| `hotloop-flow bench` | Η δοκιμαστική διάταξη που παρήγαγε [τους αριθμούς](/el/flow/overview/#οι-αριθμοί). |
| `hotloop-flow version` | Η έκδοση. |
