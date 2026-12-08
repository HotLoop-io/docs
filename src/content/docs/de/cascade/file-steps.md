---
title: "Die Datei-Schritte"
description: "Schritte zum Lesen, Schreiben, Auflisten und Verschieben von Dateien, für CSV, Excel und PDF, auf ein Verzeichnis begrenzt und aus, bis Sie es festlegen."
---

Die Dateischritte (lesen, schreiben, auflisten, verschieben, löschen, eine CSV- oder Excel-Datei erzeugen, Excel oder den Text eines PDFs lesen und der Trigger für eine Datei, die auftaucht) arbeiten in einem einzigen Verzeichnis, `HOTLOOP_CASCADE_FILES_DIR`, und kommen an nichts außerhalb heran. Sie sind eingeschaltet: Ist keines angegeben, arbeiten sie in `files/` im Datenverzeichnis, und das Chart gibt ihnen ein eigenes Volume, eingehängt unter `/files`. Setzen Sie die Variable auf `off`, um sie auszuschalten.
