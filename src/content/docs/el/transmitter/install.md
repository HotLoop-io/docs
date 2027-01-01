---
title: "Εγκατάσταση του HotLoop Transmitter"
description: "Εγκαταστήστε τη βιβλιοθήκη στο αποθετήριο βιβλιοθηκών του CODESYS, προσθέστε την στο έργο σας και λύστε κάθε σφάλμα block με τον πίνακα."
---

Χρειάζεστε CODESYS 3.5 SP22 ή νεότερο και ένα runtime του οποίου ο στόχος διαθέτει τα στοιχεία SysSocket και SysTimeRtc. Τα runtime CODESYS Control για Linux SL έχουν και τα δύο. Το SysTimeRtc είναι νέο στην 1.1.0 και δίνει τη χρονοσφραγίδα.

## Εγκαταστήστε τα πάντα με μία κίνηση μέσω του CODESYS Installer

Από την 1.1.0 η έκδοση περιλαμβάνει και το `HotLoopTransmitter-1.3.0.package`, το οποίο θα βρείτε στη διεύθυνση https://hotloop.io/hotloop-transmitter/1.3.0/HotLoopTransmitter-1.3.0.package. Εγκαταστήστε το με τον CODESYS Installer στο IDE: Tools, CODESYS Installer. Ή παρακάμψτε το παράθυρο και χρησιμοποιήστε τη γραμμή εντολών του, `PackageManagerCLI.exe --profile="<your profile>" --install=<file>.package --targetProfiles="<your profile>"`. Ο Installer τοποθετεί τη βιβλιοθήκη στο αποθετήριο βιβλιοθηκών του προφίλ, κάτω από την εταιρεία HotLoop. Μετά πηγαίνετε στο βήμα 3 παρακάτω. Το πακέτο είναι η ίδια βιβλιοθήκη με το αρχείο `.library`, μέσα σε ένα ZIP που διαβάζει ο Installer, οπότε και οι δύο δρόμοι δίνουν την ίδια βιβλιοθήκη.

## Εγκαταστήστε από το αρχείο της βιβλιοθήκης, βήμα βήμα

1. Κατεβάστε το `HotLoopTransmitter-1.3.0.library` από https://hotloop.io/hotloop-transmitter/1.3.0/HotLoopTransmitter-1.3.0.library και ελέγξτε το με το `SHA256SUMS` στον ίδιο φάκελο (`sha256sum -c SHA256SUMS`).
2. Στο IDE του CODESYS: Tools, Library Repository, Install, επιλέξτε το αρχείο. Είναι πλέον στο αποθετήριο κάτω από την εταιρεία HotLoop.
3. Στο έργο σας ανοίξτε το Library Manager της εφαρμογής, Add Library, και επιλέξτε HotLoop Transmitter. Τα SysSocket, SysTimeRtc και οι βιβλιοθήκες διεπαφής τους έρχονται μαζί ως εξαρτήσεις και δεν χρειάζονται τίποτα από εσάς.
4. Δηλώστε ένα `HLTX.FB_HLTX_Publisher`, προσθέστε τα πεδία σας και καλέστε το σε κάθε κύκλο (το README έχει το παράδειγμα).
5. Κατεβάστε στον ελεγκτή. Ο προορισμός πρέπει να είναι προσβάσιμος από το δίκτυο του ελεγκτή· για multicast οι switches του δικτύου πρέπει να μεταφέρουν την ομάδα.

Το αρχείο `.compiled-library` είναι η ίδια βιβλιοθήκη χωρίς τον πηγαίο κώδικά της. Εγκαταστήστε αυτό για να μένει κρυφό το Structured Text στο Library Manager. Βρίσκεται στον ίδιο φάκελο, ως `HotLoopTransmitter-1.3.0.compiled-library`.

Οποιοσδήποτε UDP listener στη θύρα προορισμού σάς δείχνει τι φτάνει. Ένα μικρό πρόγραμμα Go κάνει καλά τη δουλειά, επειδή ακούει σε μια θύρα ή μπαίνει σε μια ομάδα multicast. Τυπώνει κάθε datagram ως μία γραμμή JSON με το δεκαεξαδικό του.

## Προσθέστε το HotLoop Alarms για τους συναγερμούς του ίδιου του PLC

Από την 1.2.0 ο ίδιος φάκελος περιέχει και τα `HotLoopAlarms-1.0.0.0.library` και `HotLoopAlarms-1.0.0.0.compiled-library`. Είναι η βιβλιοθήκη για τους συναγερμούς του ίδιου του PLC. Εγκαταστήστε όποιο από τα δύο θέλετε με τον ίδιο τρόπο όπως τη βιβλιοθήκη Transmitter και προσθέστε το στο Library Manager της εφαρμογής. Το έργο χρειάζεται ένα Alarm Configuration, και το HotLoop 4.23.6 και νεότερο διαβάζει το block.

## Λύστε ένα σφάλμα block με τον πίνακα

| `eError` | Σημασία | Τι να κάνετε |
|---|---|---|
| `NoFields` | δεν προστέθηκε κανένα πεδίο | καλέστε μια μέθοδο `Add` πριν την ενεργοποίηση |
| `BadInterval` | το `tPublishingInterval` είναι κάτω από 1 ms | ορίστε το |
| `BadAddress` | το `sDestination` δεν είναι διεύθυνση IPv4 με τελείες | διορθώστε το |
| `SocketCreate`, `SocketOption` | το runtime απέρριψε κλήση socket· το `diLastSocketResult` έχει τον κωδικό της | το block ξαναδοκιμάζει μόνο του μετά το `tRetry` |
| `TooBig` | τα πεδία δεν χωρούν σε 1472 bytes | δημοσιεύστε λιγότερα, ή χρησιμοποιήστε δύο publishers με διαφορετικά writer id |
| `BadField` | μια αποθηκευμένη διεύθυνση καθαρίστηκε | `Clear()` και προσθέστε ξανά τα πεδία |
