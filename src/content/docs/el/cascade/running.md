---
title: "Εκτελέστε το Cascade σε Podman ή k3s"
description: "Εκτελέστε το Cascade με Podman Quadlet ή με Helm στο k3s, πάνω σε SQLite ή Postgres, με τον έλεγχο υγείας των μονάδων και των probes του chart."
---

Διαλέξτε την εγκατάσταση που ταιριάζει στο εργοστάσιό σας: Podman Quadlet σε ένα μηχάνημα ή το Helm chart σε k3s. Σε host με Podman, το `deploy/quadlet` περιέχει μονάδες systemd. Ένα αρχείο και ένας τόμος είναι το Cascade πάνω σε SQLite. Το `deploy/quadlet/postgres` συγκεντρώνει τον διακομιστή, έναν worker και την PostgreSQL σε δικό τους δίκτυο. Και τα δύο ξεκινούν με την εκκίνηση, επανεκκινούν σε αποτυχία και τρέχουν μόνο για ανάγνωση, χωρίς root και χωρίς καμία capability. Το README τα περνά βήμα βήμα.

Για να τραβήξετε μια έκδοση με το χέρι:

```sh
podman pull ghcr.io/hotloop-io/hotloop-cascade:1.9.5
```

Οι μονάδες ακολουθούν το `:stable` και ο χρονοδιακόπτης αυτόματης ενημέρωσης του Podman τις μετακινεί.

Στο k3s, το `charts/hotloop-cascade` είναι το chart του Helm:

```sh
helm install cascade oci://ghcr.io/hotloop-io/charts/hotloop-cascade --version 1.9.5
```

Το chart βάζει στο Service και στα pods του επεξεργαστή τις ετικέτες που διαβάζει ο πίνακας ελέγχου του EmberNET. Έτσι ένα Cascade που εγκαταστάθηκε από το κατάστημα εμφανίζεται στα Running Apps με κουμπί LAUNCH. Ορίστε τα `gui.appName`, `gui.port` και `gui.displayName` για να αλλάξετε ό,τι εμφανίζει.

Αυτό είναι ένα pod πάνω σε SQLite με έναν τόμο. Προσθέστε `--set split=true` με PostgreSQL για να το χωρίσετε σε pods API, webhook και worker που κλιμακώνετε ξεχωριστά. Χρησιμοποιήστε `--set postgresql.enabled=true` για βάση δεδομένων που τρέχει το chart, ή `externalDatabase.existingSecret` για τη δική σας. Το κλειδί που σφραγίζει τα αποθηκευμένα διαπιστευτήρια δημιουργείται στην πρώτη εγκατάσταση. Το κλειδί επιβιώνει της έκδοσης, γιατί ένα κλειδί που χάθηκε θα άφηνε όλα τα διαπιστευτήρια μιας διατηρημένης βάσης χωρίς διέξοδο. Κρατήστε αντίγραφο ασφαλείας.

Το `hotloop-cascade healthcheck` ρωτά το δικό του endpoint υγείας του διακομιστή που τρέχει και τερματίζει με 0 ή 1. Οι μονάδες Quadlet και οι probes του chart χρησιμοποιούν και οι δύο τα endpoints που βρίσκονται πίσω από αυτό.
