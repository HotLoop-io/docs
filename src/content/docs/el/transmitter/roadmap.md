---
title: "Οδικός χάρτης του Transmitter"
description: "Τι προσφέρει σήμερα το HotLoop Transmitter, έκδοση προς έκδοση, από το πρώτο block publisher έως τα delta frames, και τι έρχεται μετά."
---

Κάθε έκδοση του HotLoop Transmitter διευρύνει όσα μπορεί να δημοσιεύσει το PLC σας. Δείτε τι παρέχεται σήμερα, με την πιο πρόσφατη πρώτη, και τι έρχεται μετά.

## 1.3.0: χρονοσφραγίδες χιλιοστού του δευτερολέπτου, WSTRING, κατάσταση ανά πεδίο και delta frames

* Χρονοσημάνσεις με ακρίβεια χιλιοστού του δευτερολέπτου, από την ώρα υψηλής ανάλυσης του ρολογιού. Το `bHighResTimestamp` επιστρέφει στα ακέραια δευτερόλεπτα.
* Πεδία WSTRING, που αποστέλλονται ως UTF-8 σε Variant και RawData (`AddWString`).
* Κατάσταση ανά πεδίο, ώστε μια τιμή Bad να αποστέλλεται ως Bad (`SetStatus`).
* Πολλά DataSetMessage σε ένα NetworkMessage, με τον πίνακα Sizes, ώστε ένα datagram να μεταφέρει περισσότερους από έναν writer (`AddDataSet`).
* Data Delta Frames και μηνύματα KeepAlive, για να μειωθούν τα byte ενός σχεδόν σταθερού συνόλου δεδομένων. Ενεργοποιείται με τη ρύθμιση `bDeltaFrames`.

## 1.2.0: το HotLoop Alarms διαβάζει τους συναγερμούς του ίδιου του PLC σας

* HotLoop Alarms (`alarms/`), μια βιβλιοθήκη που διαβάζει τους ενεργούς, εκκρεμείς και αναγνωρισμένους συναγερμούς του διαχειριστή συναγερμών του CODESYS σε απλές μεταβλητές και εκτελεί την αναγνώριση που γράφει πίσω το HotLoop. Εκτελέστηκε στο πραγματικό runtime 4.22.0.0 και τη διάβασε η λίστα συναγερμών του HotLoop.

## 1.1.0: χρονοσφραγίδες από το ρολόι του PLC και το πακέτο για τον CODESYS Installer

* Χρονοσφραγίδες για DataSetMessage και NetworkMessage από το ρολόι πραγματικού χρόνου του PLC, ενεργές από προεπιλογή. Το `bTimestamp` τις απενεργοποιεί.
* Η βιβλιοθήκη ως `.package` του CODESYS, που εγκαθίσταται μέσω του CODESYS Installer.

## 1.0.0: ένα block publisher, UADP πάνω από UDP, Variant και RawData

* Ένα block publisher, το `FB_HLTX_Publisher`: ένα NetworkMessage ανά διάστημα δημοσίευσης, ένα DataSetMessage, ένα Data Key Frame, UADP πάνω από UDP, από Structured Text πάνω από SysSocket.
* Οι κωδικοποιήσεις πεδίων Variant και RawData.
* Πεδία BOOL, SINT, USINT, INT, UINT, DINT, UDINT, LINT, ULINT, REAL, LREAL, STRING και TIME, και πίνακες όλων εκτός από STRING, και στις δύο κωδικοποιήσεις.
* Προορισμοί unicast και multicast, publisher id, writer group id, dataset writer id, διάστημα δημοσίευσης, έκδοση ομάδας και έκδοση διαμόρφωσης, όλα ως είσοδοι του block.
* Μη μπλοκαριστική αποστολή, φραγμένο κόστος ανά κλήση, μετρητές για απεσταλμένα, απορριφθέντα και παραλειφθέντα, και κατάσταση σφάλματος που δεν προκαλεί ποτέ σφάλμα στην εφαρμογή.

## Επόμενα: arm64, περισσότερα runtimes, CPU big endian και multicast σε ολόκληρο εργοστάσιο

- **Το runtime CODESYS ARM64.** Το Transmitter θα τρέχει ως εφαρμογή σε runtime CODESYS Control for Linux ARM64, φορτωμένη από το IDE σε συσκευή arm64.
- **Περισσότερα runtime και CPU του CODESYS.** Ο εκδότης θα τρέχει σε περισσότερα runtime και οικογένειες επεξεργαστών CODESYS, δίπλα στο runtime Control for Linux SL 4.22.0.0 στο οποίο τρέχει σήμερα.
- **CPU big-endian.** Το Transmitter θα δημοσιεύει σωστές τιμές από επεξεργαστές big-endian.
- **Multicast σε δίκτυο εργοστασίου.** Ο εκδότης θα στέλνει σε μια ομάδα multicast που διαβάζουν δέκτες σε άλλους υπολογιστές και άλλα τμήματα.
- **Ο δικός κόμβος ενός πελάτη.** Το Transmitter θα τρέχει στον κόμβο PLC ενός πελάτη, δημοσιεύοντας τις τιμές εκείνου του εργοστασίου στο HotLoop.
