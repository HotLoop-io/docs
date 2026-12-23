---
title: "Σημειώσεις έκδοσης HotLoop for CODESYS 0.3.15"
description: "Οι χρόνοι σάρωσης του runtime CODESYS σας φτάνουν στο EmberCORE χωρίς αλλαγή στο προφίλ."
sidebar:
  label: "0.3.15"
---

## Τι άλλαξε

- Ο provisioner 0.5.0 κρατά κάθε μεταβλητή HLTX_Task που έχει το PLC, δίπλα στις μεταβλητές του προφίλ.

- Το EmberCORE καταχωρεί τις εργασίες ως χρόνους σάρωσης εκείνου του runtime: τρέχων, μέσος και μεγαλύτερος κύκλος, και jitter.

- Το chart εξακολουθεί να περιβάλλει το HotLoop 4.28.0.

Δείτε πόσο χρόνο παίρνει κάθε εργασία του runtime CODESYS σας. Ένα πρόγραμμα που καλεί το μπλοκ FB_HLTX_TaskInfo του HotLoop Transmitter δείχνει πλέον τους χρόνους σάρωσής του χωρίς επεξεργασία του προφίλ.

Τίποτα να προσθέσετε με το χέρι. Ο provisioner βρίσκει τις μεταβλητές HLTX_Task που εξάγει το PLC και τις κρατά στη συσκευή, και το EmberCORE τις δείχνει. Έτρεξε απέναντι σε πραγματικό runtime CODESYS δίπλα στο HotLoop 4.28.0.

Εγκαταστήστε το από το hotloop.io/hotloop-codesys/ ή από το EmberCORE App Store.
