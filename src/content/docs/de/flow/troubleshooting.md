---
title: "Flow-Startverweigerung in einer Zeile"
description: "Lesen Sie jede Startverweigerung von Flow, was sie bedeutet und die Lösung in einer Zeile."
---

Über einfache Konfigurationsfehler wie einen YAML-Tippfehler oder einen falschen Port hinaus verweigert Flow den Start aus fünf Gründen. Jede Verweigerung schützt die Anlage. Jede gibt die Lösung aus statt eines Stack-Traces. Wer auf einen CrashLoopBackOff starrt, liest die Antwort im Log.

| Verweigerung | Lösung |
|---|---|
| Die Authentifizierung ist deaktiviert | Konfigurieren Sie einen Benutzer. Oder, wenn das Netzwerk wirklich isoliert ist und Sie das bewusst verantworten, setzen Sie `HOTLOOP_FLOW_INSECURE=true` in der Umgebung. `auth.enabled: false` in der Datei allein reicht nicht. (Bis einschließlich 2.0.4 tat die Variable nichts, und Sie bekamen diese Verweigerung trotzdem. Behoben in 2.0.5.) |
| Die Authentifizierung ist aktiv, aber es gibt keine Benutzer | Setzen Sie `auth.users` oder `HOTLOOP_FLOW_ADMIN_USER` und `HOTLOOP_FLOW_ADMIN_PASSWORD_HASH`. |
| Ein `passwordHash`, der kein bcrypt ist | Führen Sie `hotloop-flow hash-password` aus. Diese Prüfung gibt es, damit ein Klartextpasswort nie versehentlich in einer ConfigMap landet. |
| Kein Zugangsdaten-Geheimnis | Setzen Sie `HOTLOOP_FLOW_CREDENTIAL_SECRET`. Oder `HOTLOOP_FLOW_ALLOW_PLAINTEXT_CREDENTIALS=true`, wenn diese Instanz gar keine Geheimnisse hält. |
| `discovery` oder `exec` aktiv mit leerer Positivliste | Listen Sie auf, was erlaubt ist, oder schalten Sie die Funktion ab. Eine leere Positivliste, großzügig gelesen, ist genau der Weg, auf dem aus einer schmalen Fähigkeit eine Shell wird. |

Ein fehlerhafter Node verhindert nie den Start von Flow. Ein Flow mit einem einzigen defekten Node führt alle anderen Nodes aus und protokolliert den Fehler. 40 von 41 Nodes laufen zu lassen und das zu sagen, ist besser, als eine Linie wegen eines Tippfehlers in einem Dialog stillzulegen. Eine exec-Allowlist, die etwas nennt, das noch nicht im `PATH` liegt, warnt beim Start. Sie wird erneut aufgelöst, sobald ein Flow sie nutzt, da ein eingehängtes Volume sie nach dem Start bringen kann.

Lässt sich die Flow-Datei nicht parsen, probiert Flow die Backups von neu nach alt. Die beschädigte Datei bleibt daneben als `.corrupt` erhalten, und Flow protokolliert genau, auf welches Backup es zurückgegriffen hat. Lässt sich keines parsen, hält es dort an. Es startet nie leer und wirkt gesund, während alle Ihre Flows weg sind. Ein Deployment schreibt die Flow-Datei, *bevor* es die alte Runtime stoppt. Schlägt das Speichern fehl, laufen Ihre bisherigen Flows weiter. Diese Reihenfolge ist Absicht, und ein Test schlägt fehl, wenn jemand sie vertauscht.
