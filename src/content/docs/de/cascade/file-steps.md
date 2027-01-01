---
title: "Dateien in einem Ordner lesen und verschieben"
description: "Dateien lesen, schreiben, auflisten und verschieben, CSV oder Excel erzeugen und ein PDF lesen, alles in einem Verzeichnis Ihrer Wahl und standardmäßig aktiv."
---

Lassen Sie einen Workflow Dateien in einem Verzeichnis Ihrer Wahl bearbeiten. Die Datei-Schritte arbeiten innerhalb von `HOTLOOP_CASCADE_FILES_DIR`, sodass nichts außerhalb dieses Verzeichnisses berührt wird. Sie lesen, schreiben, listen, verschieben und löschen Dateien und erzeugen CSV- oder Excel-Dateien. Außerdem lesen sie Excel und den Text eines PDFs, und ein Trigger löst aus, sobald eine Datei erscheint. Die Schritte sind aktiv: Ohne Angabe arbeiten sie in `files/` im Datenverzeichnis. Das Chart gibt ihnen ein eigenes Volume, das unter `/files` eingehängt ist. Setzen Sie die Variable auf `off`, um sie abzuschalten.
