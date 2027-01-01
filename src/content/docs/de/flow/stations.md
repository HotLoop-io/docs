---
title: "Senden an die Stationen eines Tenants"
description: "Eine Flow-Datei und ihre FlowLab-Diagramme auf jede Flow-Installation eines Tenants, eine nach der anderen, jeweils geprüft und bei Fehlern zurückgesetzt."
---

Ein Tenant in EmberNET kann mehrere HotLoop-Flow-Installationen betreiben, eine je Werk oder Linie. Jede nennen wir eine Station. Diese Seite bringt eine Flow-Datei und damit einen Satz FlowLab-Diagramme auf alle, prüft jede einzelne und setzt eine Station zurück, wenn sie scheitert.

Kurz gesagt: `hotloop-flow stations push -tenant acme -file flows.json` pusht auf die Stationen, die EmberNET für `acme` als laufend anzeigt, eine nach der anderen. Stimmt eine Station danach nicht, geht genau diese Station auf ihren vorherigen Stand zurück und der Push stoppt. Würde die Datei einen laufenden Logger neu starten, passiert nichts, bis Sie den Neustart bestätigt haben.

## Woher die Stationen kommen

Niemand tippt eine Station ein. Die Liste ist die, die das EmberNET-Dashboard für den Tenant als laufend anzeigt, dieselbe wie auf seiner Seite Running Apps. Sie enthält jede laufende App mit dem Label `hotloop-flow`, die zum Tenant gehört. Eine Station wird unter ihrer Flux-Adresse erreicht, wenn das Dashboard eine meldet, sonst unter ihrer Cluster-Adresse. Führen Sie den Push von einem Ort aus, an dem sich diese Adresse auflösen lässt.

Der Tenant wird immer benannt, und ein Push gilt immer nur für diesen einen Tenant. Das Dashboard wird mit Ihrem Dashboard-Token gefragt und hält Sie auf die Tenants, die Sie sehen dürfen. Die Antwort wird noch einmal geprüft: Eine Zeile, die für einen anderen Tenant ankommt, wird verworfen und gezählt, nie verwendet. Ein Tenant ohne laufenden Flow antwortet mit einem Fehler.

## Der Befehl

```bash
hotloop-flow stations list -tenant acme
hotloop-flow stations push -tenant acme -file flows.json -note "new line 3 logger"
```

Die Dashboard-Adresse kommt aus `-dashboard` oder `HOTLOOP_FLOW_DASHBOARD_URL`, ihr Token aus `-dashboard-token-file` oder `HOTLOOP_FLOW_DASHBOARD_TOKEN`. Das Token, das die Stationen akzeptieren, kommt aus `-token-file` oder `HOTLOOP_FLOW_TOKEN`, wie bei `hotloop-flow deploy`. Erzeugen Sie es mit `hotloop-flow token` und geben Sie jeder Station dieses Token als API-Token mit `flows.read`, `flows.write` und `status.read`. Ein einfaches Deploy-Token hat nur die ersten beiden, und die Prüfung braucht das dritte, um die Diagramme jeder Station zu lesen. Die Stationen eines Tenants nehmen dasselbe Token.

| Option | Was sie bewirkt |
|---|---|
| `-dry-run` | Plant jede Station und ändert keine. Zeigt, was live ist, was jede neu starten würde und welche nicht geplant werden konnten. |
| `-confirm-restart` | Sie stimmen zu, dass laufende Logger durch dieses Senden neu gestartet werden dürfen. |
| `-window 02:00-04:00` | Die Stunden, in denen ein Neustart im Voraus erlaubt ist, in `-window-zone` (ein IANA-Name, UTC, wenn weggelassen). Ein Senden innerhalb des Fensters läuft weiter. Es kann über Mitternacht gehen, `22:00-02:00`. |
| `-settle 5s` | Wie lange die Diagramme einer Station zum Starten haben, bevor die Prüfung sie als nicht laufend wertet. |
| `-json` | Der Bericht als JSON. |

Exit-Status 0 heißt, jede Station ist fertig. Status 3 heißt, eine Station ist gescheitert und der Push hat gestoppt, und 4, dass der Push auf Ihre Zustimmung zu Neustarts wartet. Status 5 heißt, Stationen wurden übersprungen, weil sie nicht antworteten oder sich nicht planen lassen.

## Was ein Senden tut

Zuerst plant er alle Stationen, ohne eine zu ändern. Von jeder Station liest er die laufende Flow-Datei und Revision, findet den Deployment-Eintrag, auf den er zurückgehen kann, und listet ihre Diagramme auf. Dann ermittelt er, welche laufenden Logger die Datei neu starten würde. Braucht nichts ein Ja, geht er danach Station für Station in Namensreihenfolge vor.

1. **Deployen** der Datei mit der Revision, die der Plan gesehen hat, sodass ein Deployment, das jemand dazwischen gemacht hat, abgelehnt und nie überschrieben wird. Nur was sich geändert hat, startet neu. Zugangsdaten reisen nie mit. Jede Station behält ihre eigenen Passwörter, und Schreibzugriffe auf ein Gerät bleiben aus, bis jemand an dieser Station sie einschaltet.
2. **Prüfen.** Die Station muss die Revision melden, die alle Stationen haben sollen. Die Revision ergibt sich aus dem Inhalt der Datei, dieselbe Datei ist also überall dieselbe Revision. Der Push nennt sie, bevor er beginnt. Jedes Diagramm der Datei, das von selbst startet, muss auf der Station sein, ohne Problem, und innerhalb der Beruhigungszeit laufen oder beendet sein. Auch ein Knoten, der nicht gestartet ist, lässt die Prüfung scheitern.
3. **Eine Station, die die Prüfung nicht besteht, wird zurückgesetzt.** Sie geht auf das Deployment zurück, auf dem sie war, als eigenes Deployment, und es wird geprüft, dass sie wieder auf ihrer alten Revision ist. Der Push stoppt dort.

Der Bericht sagt, was mit jeder Station geschah:

| Status | Bedeutung |
|---|---|
| `done` | Deployt und die Prüfung bestanden. |
| `unchanged` | Schon auf dieser Revision, und ihre Diagramme sind, wie sie sein sollen. |
| `failed` | Nicht deployt (die Station hat es abgelehnt, oder jemand hat zwischendurch deployt), oder schon auf dieser Revision und nicht in Ordnung. Es wurde nichts geändert. |
| `reverted` | Hat die Prüfung nicht bestanden und ist wieder auf der Revision, die sie hatte. |
| `revert-failed` | Hat die Prüfung nicht bestanden und konnte nicht zurückgesetzt werden. Hier muss ein Mensch ran. |
| `skipped` | Nicht angefasst. Sie hat nicht geantwortet, oder sie hat keinen Deployment-Eintrag ihrer laufenden Revision, sodass ein fehlgeschlagenes Senden dort nicht rückgängig zu machen gewesen wäre. Deployen Sie einmal von Hand dorthin oder reparieren Sie die Verbindung, und senden Sie erneut. |
| `not-started` | Das Senden stoppte vor dieser Station. Sie ist, wie sie war. |
| `planned` | Die Antwort eines Probelaufs. |

Übersprungene Stationen stoppen den Push nicht. Ein Push lässt sich wiederholen: Eine Station, die schon auf der Revision ist, steht als `unchanged`, sodass ein zweiter Push nur fertigstellt, was der erste nicht geschafft hat.

## Neustarts

Ein Diagramm, das von selbst startet, ist ein Logger. Ein geändertes zu deployen startet ihn neu, ein entferntes stoppt ihn. Ein Push, der das mit einem laufenden Logger täte, stoppt, bevor er irgendetwas anfasst. Der Bericht nennt jede Station und jeden Logger. Dann lässt ihn eines von drei Dingen weiterlaufen:

- Sie antworten an der Eingabeaufforderung mit Ja, wenn der Befehl in einem Terminal läuft;
- Sie übergeben `-confirm-restart`;
- die Zeit liegt innerhalb des Fensters, das Sie mit `-window` angegeben haben.

Ohne eines davon startet nichts neu. Ein Diagramm, das sich nicht geändert hat, behält seinen Lauf, und ein neues startet einfach.

## Aus einer Instanz und für einen Agenten

Eine Instanz kann über ihre Admin-API auf die Stationen ihres eigenen Tenants pushen, und die MCP-Tools `list_stations` und `push_to_stations` nutzen diesen Weg. Setzen Sie alle vier davon, in der Konfigurationsdatei unter `stations:` oder per Umgebung. Dann erscheinen die Routen `GET /stations` und `POST /stations/push`. Ohne sie gibt es sie nicht.

| Einstellung | Umgebung | Was es ist |
|---|---|---|
| `stations.dashboardUrl` | `HOTLOOP_FLOW_STATIONS_DASHBOARD_URL` | Das EmberNET-Dashboard, das die Installationen des Tenants kennt. |
| `stations.tenant` | `HOTLOOP_FLOW_STATIONS_TENANT` | Der eine Tenant, für den diese Instanz sendet. Eine Anfrage kann keinen anderen nennen. |
| `stations.dashboardTokenFile` | `HOTLOOP_FLOW_STATIONS_DASHBOARD_TOKEN_FILE` | Eine Datei mit dem Dashboard-Token. |
| `stations.deployTokenFile` | `HOTLOOP_FLOW_STATIONS_DEPLOY_TOKEN_FILE` | Eine Datei mit dem Deploy-Token, das die Stationen akzeptieren. |

Im Chart sind das `stations.dashboardUrl`, `stations.tenant`, `stations.dashboardTokenSecret` und `stations.deployTokenSecret`, jedes Secret mit genau einem Token und als Datei eingehängt. Mit Podman und Quadlet sind es die vier Umgebungsvariablen und die zwei eingehängten Secrets aus [Flow deployen](/de/flow/deploying/). Setzen Sie alle vier oder keine: Ein Chart-Render mit nur einigen wird abgelehnt, ein Start mit nur einigen ebenso.

`POST /stations/push` braucht `flows.write` und nimmt `{flows, note, confirmRestart, window, windowZone, dryRun}`. Lassen Sie `flows` weg, pusht er, was diese Instanz betreibt. Er antwortet mit demselben Bericht plus `ok`, und ein Push steht im Audit-Log als `stations.push`. `GET /stations` braucht `flows.read`. Ein Push, der auf ein Ja wartet, antwortet mit `needsConfirm` true und hat nichts verändert. Senden Sie ihn erneut mit `confirmRestart` oder einem Zeitfenster.

## Wogegen es gelaufen ist

Ein Platzhalter lieferte die Antwort des Dashboards, weil das Dashboard eine angemeldete Person und einen Cluster braucht. Die Form der Dashboard-Liste wurde am echten Dashboard für einen echten Tenant abgelesen. Prüfen Sie mit `stations list` und `-dry-run`, dass die Adresse, die das Dashboard nennt, von dort erreichbar ist, wo Sie den Push ausführen.
