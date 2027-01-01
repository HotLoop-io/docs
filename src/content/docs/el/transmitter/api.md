---
title: "API του Transmitter: κάθε είσοδος και μέθοδος"
description: "Δείτε κάθε είσοδο, έξοδο και μέθοδο του function block publisher του HotLoop Transmitter και ρυθμίστε τη δημοσίευση χωρίς εικασίες."
---

Όλα βρίσκονται στον χώρο ονομάτων `HLTX`, και το block είναι το `HLTX.FB_HLTX_Publisher`.

## Είσοδοι: ρυθμίστε τον publisher

| Είσοδος | Τύπος | Προεπιλογή | Σημασία |
|---|---|---|---|
| `bEnable` | BOOL | FALSE | TRUE ανοίγει το socket και ξεκινά τη δημοσίευση. FALSE το κλείνει και επιστρέφει το block σε `Disabled`, που καθαρίζει και ένα `ConfigError` |
| `sDestination` | STRING(15) | `127.0.0.1` | διεύθυνση IPv4 με τελείες: ένας host unicast, ή μια ομάδα multicast από 224.0.0.0 έως 239.255.255.255 |
| `uiPort` | UINT | 4840 | θύρα UDP προορισμού. Η 4840 είναι αυτή που καταχωρεί το OPC UA |
| `sLocalAddress` | STRING(15) | κενό | μόνο multicast: η διεύθυνση της διεπαφής από την οποία θα γίνεται η αποστολή. Κενό αφήνει το λειτουργικό σύστημα να επιλέξει |
| `usiMulticastTTL` | USINT | 1 | multicast time to live |
| `uiPublisherId` | UINT | 1 | PublisherId, στέλνεται ως UInt16 |
| `uiWriterGroupId` | UINT | 1 | WriterGroupId |
| `uiDataSetWriterId` | UINT | 1 | DataSetWriterId |
| `tPublishingInterval` | TIME | T#100MS | χρόνος μεταξύ μηνυμάτων. Ελάχιστο T#1MS. Το block μπορεί να στείλει μόνο σε έναν κύκλο, οπότε ο πραγματικός ρυθμός είναι το διάστημα στρογγυλεμένο προς τα πάνω σε ακέραιο αριθμό κύκλων του task που το καλεί |
| `eEncoding` | `E_HLTX_Encoding` | `Variant` | `Variant` ή `RawData`. Αλλάξτε το όσο το block είναι απενεργοποιημένο |
| `udiGroupVersion` | UDINT | 1 | GroupVersion στην κεφαλίδα ομάδας |
| `udiConfigMajor`, `udiConfigMinor` | UDINT | 1, 0 | ConfigurationVersion του DataSet. Αυξήστε το major κάθε φορά που αλλάζει η λίστα πεδίων |
| `bTimestamp` | BOOL | TRUE | σημαίνει κάθε μήνυμα με το ρολόι του PLC, στο NetworkMessage και στο DataSetMessage (με ακρίβεια χιλιοστού του δευτερολέπτου, βλ. `WIRE-FORMAT.md`). Το FALSE στέλνει τα byte της 1.0.0, 17 byte πιο σύντομα |
| `bDeltaFrames` | BOOL | FALSE | Μόνο κωδικοποίηση Variant. Στέλνει ένα Data Delta Frame (μόνο τα πεδία που άλλαξαν, το καθένα με τον δείκτη του) ανάμεσα στα βασικά πλαίσια, και ένα KeepAlive όταν δεν άλλαξε τίποτα. Το FALSE στέλνει κάθε φορά ένα πλήρες βασικό πλαίσιο, που το διαβάζει κάθε συνδρομητής. Ένας συνδρομητής που απορρίπτει τα delta πλαίσια δείχνει την αλλαγή στο επόμενο βασικό πλαίσιο |
| `uiKeyFrameEvery` | UINT | 10 | με το `bDeltaFrames`: ένα πλήρες βασικό πλαίσιο ανά τόσα μηνύματα, ώστε ένας συνδρομητής που ήρθε αργότερα να έχει την πλήρη εικόνα μέσα σε αυτό το διάστημα |
| `bHighResTimestamp` | BOOL | TRUE | σημαίνει με την ώρα του ρολογιού σε χιλιοστά του δευτερολέπτου όταν την έχει το runtime. Το FALSE σημαίνει με ακέραια δευτερόλεπτα, όπως η 1.1.0 |
| `tRetry` | TIME | T#2S | πόσο θα περιμένει πριν ξανανοίξει το socket μετά από δέκα συνεχόμενες αποτυχημένες αποστολές |

## Έξοδοι: διαβάστε την κατάσταση και τους μετρητές του block

| Έξοδος | Τύπος | Σημασία |
|---|---|---|
| `eState` | `E_HLTX_State` | `Disabled`, `Running`, `Backoff` (αναμονή για το επανάνοιγμα του socket) ή `ConfigError` (δείτε `eError`· δεν στέλνεται τίποτα) |
| `eError` | `E_HLTX_Error` | `None`, `NoFields`, `BadInterval`, `BadAddress`, `SocketCreate`, `SocketOption`, `TooBig`, `BadField` |
| `bActive` | BOOL | TRUE όσο φεύγουν μηνύματα |
| `udiSent` | UDINT | μηνύματα που παραδόθηκαν στο δίκτυο |
| `udiSendErrors` | UDINT | αποστολές που το λειτουργικό σύστημα απέρριψε ή έκοψε |
| `udiSkipped` | UDINT | θέσεις δημοσίευσης που χάθηκαν επειδή το task άργησε |
| `uiMessageSize` | UINT | bytes του τελευταίου μηνύματος |
| `diLastSocketResult` | UDINT | ο τελευταίος κωδικός σφάλματος του runtime από κλήση socket, το 0 είναι εντάξει |
| `diLastClockResult` | UDINT | το τελευταίο αποτέλεσμα ανάγνωσης του ρολογιού του PLC για χρονοσφραγίδα, το 0 είναι εντάξει. Όταν δεν είναι 0 το μήνυμα φεύγει χωρίς σφραγίδα |
| `bDeltaActive` | BOOL | TRUE όσο χρησιμοποιούνται delta πλαίσια: το `bDeltaFrames` είναι ενεργό, το DataSet είναι Variant και τα πεδία χωρούν στο αντίγραφο 4096 byte των προηγούμενων τιμών |
| `udiDeltaSent`, `udiKeepAliveSent` | UDINT | Data Delta Frames και μηνύματα KeepAlive που στάλθηκαν |
| `bStampHighRes` | BOOL | TRUE όταν η χρονοσήμανση του τελευταίου μηνύματος έφερε την ώρα του ρολογιού σε χιλιοστά του δευτερολέπτου, FALSE όταν επέστρεψε σε ακέραια δευτερόλεπτα ή έφυγε χωρίς χρονοσήμανση |
| `udiLastCallUs`, `udiMaxCallUs` | UDINT | μικροδευτερόλεπτα που δαπανήθηκαν στην τελευταία κλήση του block, και το μεγαλύτερο από την ενεργοποίηση ή το `Clear()` |
| `udiMaxEncodeUs`, `udiMaxSendUs` | UDINT | ο μεγαλύτερος χρόνος για την κατασκευή ενός μηνύματος και μέσα στην ίδια την κλήση αποστολής, από την ενεργοποίηση ή το `Clear()` |

## Μέθοδοι: προσθέστε τα πεδία που δημοσιεύετε

Προσθέστε τα πεδία μία φορά, πριν από την πρώτη κλήση, με τη σειρά που πρέπει να τα διαβάσει ένας δέκτης. Κάθε μέθοδος επιστρέφει TRUE όταν το πεδίο έγινε δεκτό. Έως 128 πεδία.

| Μέθοδος | Προσθέτει |
|---|---|
| `AddBool(pValue)`, `AddSInt`, `AddUSInt`, `AddInt`, `AddUInt`, `AddDInt`, `AddUDInt`, `AddLInt`, `AddULInt`, `AddReal`, `AddLReal`, `AddTime` | έναν scalar. Το `pValue` είναι `ADR(variable)` |
| `AddString(pValue, uiMaxLen)` | ένα STRING. Το `uiMaxLen` είναι το N του `STRING(N)` |
| `AddWString(pValue, uiMaxLen)` | ένα WSTRING, που αποστέλλεται ως UTF-8. Το `uiMaxLen` είναι το N του `WSTRING(N)` |
| `AddDataSet(uiWriterId, udiConfigMajor)` | ξεκινά ένα ακόμη DataSet στο ίδιο NetworkMessage: τα πεδία που προστίθενται μετά ανήκουν σε αυτό. Σε κάθε διάστημα δημοσίευσης ένα NetworkMessage μεταφέρει τότε ένα DataSetMessage ανά DataSet, ώστε αρκετοί writer να μοιράζονται ένα datagram. Έως 8 DataSet· τα delta πλαίσια είναι απενεργοποιημένα όταν υπάρχουν περισσότερα από ένα |
| `SetStatus(pStatus)` | δίνει στο τελευταίο πεδίο που προστέθηκε μια κατάσταση. Το `pStatus` είναι το `ADR` ενός UDINT που κρατά ένα OPC UA StatusCode. Όσο δεν είναι 0, το πεδίο φεύγει ως αυτό το StatusCode αντί για την τιμή του (κωδικοποίηση Variant) και ο παραλήπτης το διαβάζει ως κακή ποιότητα. Το 0 στέλνει την τιμή. Το RawData δεν έχει κατάσταση, άρα ένας RawData publisher συνεχίζει να στέλνει την τιμή |
| `AddArray(pFirst, eType, uiCount)` | ένας πίνακας `uiCount` στοιχείων οποιουδήποτε τύπου εκτός από STRING και WSTRING. Το `pFirst` είναι το `ADR(array[first])` |
| `AddField(pData, eType, uiCount, uiMaxLen)` | τη γενική μορφή που καλούν οι άλλες |
| `Clear()` | ξεχνά τη λίστα πεδίων και τον μέγιστο χρόνο κλήσης |

Το block κρατά τις διευθύνσεις που του δίνετε, οπότε μετά από online αλλαγή που μετακινεί μεταβλητές, καλέστε `Clear()` και προσθέστε ξανά τα πεδία. Τα WORD, DWORD και LWORD μπαίνουν ως UINT, UDINT και ULINT μέσω της μεθόδου ίδιου μεγέθους.

## Καλέστε το μία φορά ανά κύκλο από ένα task

Καλέστε την παρουσία μία φορά ανά κύκλο από ένα task. Μην καλείτε μία παρουσία από δύο tasks. Αρκετοί publishers σε ένα πρόγραμμα είναι εντάξει και ο καθένας έχει το δικό του socket· δώστε στον καθένα δικό του writer group id και dataset writer id.

## FB_HLTX_TaskInfo: διαβάστε τους χρόνους σάρωσης ενός task

Ένα μπλοκ διαβάζει τα στατιστικά εργασιών του ίδιου του runtime, τους αριθμούς που δείχνει η οθόνη εργασιών του CODESYS, σε απλές μεταβλητές. Ο χρόνος κύκλου μιας εργασίας φτάνει έτσι στο HotLoop, στο EmberCORE και σε κάθε πελάτη OPC UA ως μεταβλητή του προγράμματός σας. Ονομάστε το στιγμιότυπο `HLTX_Task<name>`: το HotLoop το διαβάζει όπως κάθε μεταβλητή, το HotLoop for CODESYS κρατά κάθε μεταβλητή `HLTX_Task` χωρίς αλλαγή στο προφίλ του, και το EmberCORE καταχωρεί την εργασία στους χρόνους σάρωσης εκείνου του runtime.

```iecst
GVL_Scan.HLTX_TaskMain : HLTX.FB_HLTX_TaskInfo;   // export it in the Symbol Configuration

// at the end of the program that runs in the task
GVL_Scan.HLTX_TaskMain();
```

| Έξοδος | Σημασία |
|---|---|
| `sTaskName` | το όνομα της εργασίας στην οποία τρέχει το μπλοκ |
| `udiIntervalUs` | ο ρυθμισμένος χρόνος κύκλου της εργασίας, σε μικροδευτερόλεπτα (0 για ελεύθερη εργασία ή εργασία συμβάντος) |
| `udiCycleUs` | πόση ώρα πήρε το πρόγραμμα στον προηγούμενο κύκλο, σε μικροδευτερόλεπτα |
| `udiAvgUs` | μέσος χρόνος κύκλου από την τελευταία μηδενίση των στατιστικών από το runtime |
| `udiMaxUs` | μεγαλύτερος χρόνος κύκλου από τότε |
| `udiMinUs` | μικρότερος χρόνος κύκλου από τότε |
| `diJitterUs` | το jitter της εργασίας τώρα, σε μικροδευτερόλεπτα, αρνητικό όταν ένας κύκλος ξεκίνησε νωρίς |
| `diJitterMinUs`, `diJitterMaxUs` | μικρότερο και μεγαλύτερο jitter από τότε |
| `udiCycleCount` | κύκλοι που έχει τρέξει η εργασία |
| `bValid` | TRUE μόλις το μπλοκ διαβάσει την εργασία |
| `udiResult` | το δικό του αποτέλεσμα του runtime στην τελευταία ανάγνωση, το 0 είναι εντάξει |

### Μία παρουσία ανά task

Καλέστε ένα στιγμιότυπο ανά εργασία, μία φορά ανά κύκλο, στο τέλος ενός προγράμματος που τρέχει σε αυτή την εργασία, ώστε το `udiCycleUs` να είναι ο κύκλος που μόλις τελείωσε. Διαβάζει μετρητές και δεν γράφει τίποτα στο runtime. Δώστε σε κάθε εργασία το δικό της στιγμιότυπο: ένα στιγμιότυπο που καλείται από δύο εργασίες αναφέρει εκείνη που το κάλεσε τελευταία.
