---
title: "Οδικός χάρτης του Transmitter"
description: "Τι προσφέρει σήμερα το HotLoop Transmitter, έκδοση προς έκδοση, από το πρώτο μπλοκ δημοσίευσης ως τα delta frames."
---

Τι προσφέρει σήμερα το HotLoop Transmitter, έκδοση προς έκδοση.

## Κυκλοφόρησε στο 1.3.0

* Χρονοσημάνσεις με ακρίβεια χιλιοστού του δευτερολέπτου, από την ώρα υψηλής ανάλυσης του ρολογιού. Το `bHighResTimestamp` επιστρέφει στα ακέραια δευτερόλεπτα.
* Πεδία WSTRING, που αποστέλλονται ως UTF-8 σε Variant και RawData (`AddWString`).
* Κατάσταση ανά πεδίο, ώστε μια τιμή Bad να αποστέλλεται ως Bad (`SetStatus`).
* Πολλά DataSetMessage σε ένα NetworkMessage, με τον πίνακα Sizes, ώστε ένα datagram να μεταφέρει περισσότερους από έναν writer (`AddDataSet`).
* Data Delta Frames και μηνύματα KeepAlive, για να μειωθούν τα byte ενός σχεδόν σταθερού συνόλου δεδομένων. Ενεργοποιείται με τη ρύθμιση `bDeltaFrames`.

## Κυκλοφόρησε στο 1.2.0

* HotLoop Alarms (`alarms/`), μια βιβλιοθήκη που διαβάζει τους ενεργούς, εκκρεμείς και αναγνωρισμένους συναγερμούς του διαχειριστή συναγερμών του CODESYS σε απλές μεταβλητές και εκτελεί την αναγνώριση που γράφει πίσω το HotLoop. Εκτελέστηκε στο πραγματικό runtime 4.22.0.0 και τη διάβασε η λίστα συναγερμών του HotLoop.

## Κυκλοφόρησε στο 1.1.0

* Χρονοσφραγίδες DataSetMessage και NetworkMessage από το ρολόι πραγματικού χρόνου του PLC, ενεργές από προεπιλογή· το `bTimestamp` τις απενεργοποιεί.
* Η βιβλιοθήκη ως `.package` του CODESYS, που εγκαθίσταται μέσω του CODESYS Installer.

## Κυκλοφόρησε στο 1.0.0

* Ένα block publisher, το `FB_HLTX_Publisher`: ένα NetworkMessage ανά διάστημα δημοσίευσης, ένα DataSetMessage, ένα Data Key Frame, UADP πάνω από UDP, από Structured Text πάνω από SysSocket.
* Οι κωδικοποιήσεις πεδίων Variant και RawData.
* Πεδία BOOL, SINT, USINT, INT, UINT, DINT, UDINT, LINT, ULINT, REAL, LREAL, STRING και TIME, και πίνακες όλων εκτός από STRING, και στις δύο κωδικοποιήσεις.
* Προορισμοί unicast και multicast, publisher id, writer group id, dataset writer id, διάστημα δημοσίευσης, έκδοση ομάδας και έκδοση διαμόρφωσης, όλα ως είσοδοι του block.
* Μη μπλοκαριστική αποστολή, φραγμένο κόστος ανά κλήση, μετρητές για απεσταλμένα, απορριφθέντα και παραλειφθέντα, και κατάσταση σφάλματος που δεν προκαλεί ποτέ σφάλμα στην εφαρμογή.
