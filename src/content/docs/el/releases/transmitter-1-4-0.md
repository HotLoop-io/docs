---
title: "Σημειώσεις έκδοσης: HotLoop Transmitter 1.4.0"
description: "Δείτε πόσο χρόνο παίρνει κάθε εργασία κάθε runtime CODESYS, από ένα μπλοκ στο πρόγραμμα. Τρέχων, μέσος, μέγιστος και jitter, στην οθόνη στο EmberCORE."
---

## Τι νέο υπάρχει

- Το FB_HLTX_TaskInfo διαβάζει τα στατιστικά μιας εργασίας σε απλές μεταβλητές, τους αριθμούς που δείχνει η οθόνη εργασιών του CODESYS.

- Ονομάστε το στιγμιότυπο `HLTX_Task<name>` και το HotLoop for CODESYS το κρατά χωρίς αλλαγή στο προφίλ του.

- Το EmberCORE καταχωρεί κάθε εργασία στους χρόνους σάρωσης του runtime της: τρέχων, μέσος και μεγαλύτερος κύκλος, και jitter.

- Ένα έργο στο 1.3.0 συμπεριφέρεται όπως πριν. Το μπλοκ υπάρχει μόνο όταν το δηλώσετε.

Τώρα βλέπετε πόσο χρόνο παίρνει κάθε εργασία κάθε runtime CODESYS, χωρίς συνεδρία trace. Ένα μπλοκ βάζει τα στατιστικά εργασιών του ίδιου του runtime σε απλές μεταβλητές, και το HotLoop και το EmberCORE τα διαβάζουν. Ένα έργο στο 1.3.0 στέλνει τα ίδια byte με πριν.

Εγκαταστήστε το νέο `.library`, ή ανοίξτε το `.package` με το CODESYS Installer. Αλλάξτε την έκδοση της βιβλιοθήκης στο Library Manager του έργου σας σε 1.4.0.0 και κάντε compile. Το HotLoop Alarms 1.0.0.0 έρχεται μαζί αμετάβλητο.

Κατεβάστε το `.library`, το `.compiled-library` ή το `.package` του Transmitter. Προσθέστε το `.library` ή το `.compiled-library` του HotLoop Alarms. Και τα δύο είναι στο [hotloop.io/hotloop-transmitter/1.4.0/](https://hotloop.io/hotloop-transmitter/1.4.0/HotLoopTransmitter-1.4.0.library). Ελέγξτε τα αρχεία με το `SHA256SUMS` στον ίδιο φάκελο. Η [σελίδα εγκατάστασης](https://hotloop.io/docs/transmitter/install/) έχει τα υπόλοιπα.
