---
title: "Zwei Sandboxes in HotLoop Flow"
description: "Wie der Function-Knoten und die WebAssembly-Sandbox abgegrenzt sind, was jede berühren kann und wie ein Plugin in der zweiten läuft."
---

Der Function-Knoten läuft auf dem JavaScript-Interpreter (siehe [Sicherheitslage](/de/flow/security/)). Ein Aufruf kostet 11.6 bis 13.7 µs, ist aber keine Grenze gegenüber dem Speicher. Eine Funktion, die in einer Schleife alloziert, lässt den Go-Heap wachsen, bis der Pod stirbt, und alles, was der JavaScript-Interpreter dagegen tun kann, ist ein Timeout nach der Wanduhr.

Sein linearer Speicher hat eine harte Obergrenze, und ein Gast, der darüber hinaus alloziert, bekommt einen Trap, während der Host unbeeindruckt weiterläuft. Das kostet 184 bis 196 µs pro Aufruf, das Fünfzehn- bis Sechzehnfache eines JavaScript-Interpreter-Aufrufs. Es lohnt sich genau dann, wenn Sie Code ausführen, dem Sie nicht ganz trauen, und sonst nicht.

Ein Flow führt einen WASM-Gast über ein Plugin aus. Ein Plugin ist ein signiertes Modul mit einem Deskriptor, aus dem der Editor seinen Dialog zeichnet, und es erhält Host-Zugriff nur, wenn es danach fragt und Sie Ja sagen. Der Speicher ist pro Knoten begrenzt, und eine Nachricht hat ein Timeout. Ein Gast, der eines von beidem überschreitet, löst einen Trap aus und landet mit dem Grund an einem Catch-Knoten, ohne etwas anderes mitzureißen. Alles steht unter [Plugins ohne npm](/de/flow/plugins/), einschließlich der Frage, wie Sie dem Schlüssel eines Herausgebers vertrauen und was die Ablehnungen sagen. Node-RED braucht dafür npm und eine komplette Node.js-Installation. Flow führt es als Sandbox-Datei aus, die Sie vor dem Laden prüfen können.

Ein Plugin lässt sich statt in JavaScript in Rust, TinyGo, Zig oder AssemblyScript schreiben. Die Signalverarbeitung, die ein OT-Flow wirklich will, läuft dann kompiliert, mit einer Speicherobergrenze, über die sich nicht streiten lässt.

Die Gast-ABI besteht aus drei Exporten, zwei davon Allokator-Hooks, und ist so klein. Jeder Export ist Angriffsfläche und eine Sache mehr, die jeder Gast-Autor richtig machen muss.

| Export | Signatur | Erforderlich |
|---|---|---|
| `hotloop_flow_process` | `(ptr i32, len i32) -> i64` | ja |
| `hotloop_flow_alloc` | `(size i32) -> i32` | ja |
| `hotloop_flow_free` | `(ptr i32, size i32)` | nein |

Das `i64`-Ergebnis packt einen Offset in die oberen 32 Bit und eine Länge in die unteren 32. Es zeigt auf eine JSON-Antwort im eigenen Speicher des Gasts. Alles wird als JSON übergeben, sodass ein Gast in jeder Sprache sie ohne gemeinsamen Schema-Compiler erzeugen kann.

Die Grenzen sind klein. Das läuft auf Edge-Hardware neben den Flows, auf die es wirklich ankommt, also muss ein Knoten, der mehr braucht, das sagen:

| Grenze | der JavaScript-Interpreter | WASM |
|---|---|---|
| Timeout pro Aufruf | 5 s | 5 s |
| Speicherobergrenze | keine durchsetzbar | 16 MiB pro Knoten, sofern das Plugin nichts anderes sagt, höchstens 64 MiB, sofern Sie `plugins.maxMemoryMiB` nicht erhöhen, hart |
| Maximale Ausgabe | 16 MiB | 8 MiB |

Beide Laufzeiten sind reines Go ohne cgo. Holen Sie eine einzige cgo-Abhängigkeit herein, und das statische Binary und das Distroless-Image gehen mit ihr.
