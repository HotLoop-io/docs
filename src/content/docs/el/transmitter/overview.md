---
title: "HotLoop Transmitter: επισκόπηση"
description: "Στείλτε τις τιμές του PLC στο δίκτυο ως OPC UA PubSub (UADP) με μία βιβλιοθήκη CODESYS σε Structured Text. Χωρίς άλλη βιβλιοθήκη, χωρίς configurator."
---

Το HotLoop Transmitter βάζει τις τιμές του PLC στο δίκτυο ως OPC UA PubSub, σύμφωνα με το Μέρος 14. Είναι μια βιβλιοθήκη που ρίχνετε μέσα στο έργο CODESYS. Είναι transmitter με την έννοια του βρόχου οργάνων: βάζει την τιμή της διεργασίας στο καλώδιο για να τη διαβάσει οτιδήποτε.

Είναι γραμμένη σε Structured Text πάνω από το UDP του `SysSocket`. Δεν χρειάζεται άλλη βιβλιοθήκη, πρόσθετη άδεια ή configurator. Προσθέτετε τη βιβλιοθήκη και καλείτε ένα function block μία φορά ανά κύκλο. Ένα UADP NetworkMessage φεύγει τότε σε κάθε διάστημα δημοσίευσης, προς μια διεύθυνση unicast ή μια ομάδα multicast.

Λίγες γραμμές Structured Text αρκούν για να τροφοδοτεί ένα PLC CODESYS κάθε συνδρομητή OPC UA PubSub, και το HotLoop. Κάθε μήνυμα φέρει χρονοσφραγίδα από το ρολόι του PLC, και το `bTimestamp` την απενεργοποιεί.

## Τρέχει μέσα στον ίδιο τον κύκλο σάρωσης του PLC, σε Structured Text

Η βιβλιοθήκη τρέχει μέσα στον ίδιο τον κύκλο σάρωσης του PLC, στο runtime IEC 61131-3, και το έργο την αναφέρει. Ένα runtime CODESYS εκτελεί Structured Text, γι' αυτό η βιβλιοθήκη είναι γραμμένη σε αυτό. Τα τεστ και τα εργαλεία γύρω της (το εργαλείο καταγραφής, ο verifier) είναι σε Go.

## Δημοσιεύστε τις πρώτες σας τιμές σε δύο βήματα

1. Εγκαταστήστε το `HotLoopTransmitter-1.3.0.library` από Tools, Library Repository, Install, ή εγκαταστήστε το `HotLoopTransmitter-1.3.0.package` με τον CODESYS Installer. Μετά προσθέστε το στο Library Manager του έργου. Η [σελίδα εγκατάστασης](/el/transmitter/install/) έχει τις λήψεις και τις λεπτομέρειες.
2. Δηλώστε έναν publisher, προσθέστε τις μεταβλητές που θέλετε να δημοσιεύσετε μία φορά στην εκκίνηση, και καλέστε τον σε κάθε κύκλο:

```iecst
PROGRAM PLC_PRG
VAR
    pub : HLTX.FB_HLTX_Publisher;
    bInit : BOOL;
END_VAR

IF NOT bInit THEN
    bInit := TRUE;
    pub.sDestination := '239.0.0.22';        // a unicast host or a multicast group
    pub.uiPort := 4840;
    pub.uiPublisherId := 1;
    pub.uiWriterGroupId := 1;
    pub.uiDataSetWriterId := 1;
    pub.tPublishingInterval := T#100MS;
    pub.AddReal(ADR(GVL.rTemperature));
    pub.AddBool(ADR(GVL.bRunning));
    pub.AddArray(ADR(GVL.aValues), HLTX.E_HLTX_Type.REAL_T, 250);
END_IF
pub.bEnable := TRUE;
pub();
```

Η [σελίδα API](/el/transmitter/api/) απαριθμεί κάθε είσοδο, έξοδο και μέθοδο. Η [σελίδα της μορφής πακέτου](/el/transmitter/wire-format/) δείχνει το πακέτο byte προς byte, με τα τμήματα της προδιαγραφής που ορίζουν κάθε byte.

## Ο κύκλος σας κρατά τον χρόνο του

* Δεν μπλοκάρει ποτέ. Το socket είναι μη μπλοκαριστικό και το μήνυμα χτίζεται σε σταθερό buffer.
* Μία κλήση κοστίζει τη δημιουργία ενός μηνύματος, που πληρώνεται μόνο στους κύκλους που στέλνουν. Σε task 20 ms με δύο publishers και ενεργές χρονοσφραγίδες, προσθέτει κατά μέσο όρο περίπου 9,6 us ανά κύκλο. Οι κύκλοι που στέλνουν προσθέτουν 10 έως 100 us, και ο μεγαλύτερος κύκλος της δοκιμής ήταν 81 us. Ένας φορτωμένος host έχει τεντώσει μία μόνο αποστολή σε χιλιοστά του δευτερολέπτου. Η [σελίδα χρόνων](/el/transmitter/timing/) έχει τους μετρημένους αριθμούς και τα όριά τους.
* Ένα σφάλμα socket, μια λάθος διεύθυνση ή μια υπερβολικά μεγάλη λίστα πεδίων δεν προκαλεί ποτέ σφάλμα στην εφαρμογή. Το block αναφέρει ένα `eState` και ένα `eError`, μετρά την αποτυχία και το πρόγραμμα συνεχίζει να σαρώνει.
* Κάθε μήνυμα χωράει σε ένα πακέτο, το πολύ 1472 byte, οπότε τίποτα δεν κατακερματίζεται. Μια λίστα πεδίων που δεν χωράει βάζει το block σε `ConfigError` και δεν στέλνει τίποτα.

## Απόδειξη: έτρεξε σε CODESYS Control για Linux και σε bare metal

Έτρεξε σε CODESYS Control for Linux SL 4.22.0.0 και σε bare metal (2026-11-17). Η [σελίδα χρόνων](/el/transmitter/timing/) και η [σελίδα αποδείξεων](/el/transmitter/proof/) δείχνουν τι εκτελέστηκε και τι διαβάστηκε πίσω.

Το τρέχετε σε εργοστάσιο; Η σελίδα [Χρήση του HotLoop σε μια επιχείρηση](/el/business/) καλύπτει την αδειοδότηση και πώς θα επικοινωνήσετε μαζί μας.

## Άδεια

Το HotLoop Source License Agreement 1.0, όπως σε κάθε προϊόν HotLoop. Σύμφωνα με το HotLoop Source License Agreement 1.0, είναι δωρεάν στη χρήση και με διαθέσιμο πηγαίο κώδικα. Κάθε έκδοση γίνεται AGPL-3.0 ή νεότερη τέσσερα χρόνια μετά την κυκλοφορία της. Η ενότητα 5 σας επιτρέπει να ενσωματώσετε τη βιβλιοθήκη στα δικά σας έργα PLC και να παραδώσετε ή να πουλήσετε το μεταγλωττισμένο αποτέλεσμα, ποτέ την ίδια τη βιβλιοθήκη. Η [σελίδα της άδειας](https://hotloop.io/license/) έχει το κείμενο.
