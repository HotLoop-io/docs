---
title: "Git, Umgebungen und geschützte Instanzen"
description: "Halten Sie die Workflows eines Projekts in einem Git-Repository, nennen Sie eine Instanz Entwicklung oder Produktion und ändern Sie die Produktion nur per Pull."
---

:::note[Enthält auch, was noch kommt]
Ein Teil dieser Seite ist neuer als HotLoop Cascade 1.9.5, die [Versionshinweise](/de/releases/) sagen daher, was Ihre Installation enthält.
:::

Die Workflows eines Projekts können in einem Git-Repository liegen. Sie bauen auf einer Entwicklungsinstanz und pushen, und eine Produktionsinstanz pullt dieselben Workflows. So hat jede Änderung an dem, was auf der Linie läuft, einen Autor, eine Nachricht und einen Commit, den Sie prüfen können. Eine Produktionsinstanz lässt sich schützen, und dann ändern sich ihre Workflows auf keinem anderen Weg.

## Ein Projekt verbinden

Öffnen Sie auf dem Bildschirm Projects ein Projekt und nutzen Sie seine Karte **Git**. Sie fragt nach der Repository-Adresse, dem Branch, einem Ordner im Repository und einer Anmeldung. Über die API ist es `PUT /api/v1/projects/{project}/git`, über MCP `connect_git`.

* Die Adresse ist `https://`, ohne Anmeldung darin. HTTP funktioniert für einen Server in Ihrem eigenen Netzwerk. SSH-Adressen werden abgelehnt.
* Die Anmeldung besteht aus Zugangsdaten vom Typ **Git repository login**. Sie enthält einen Benutzernamen und ein Token oder Passwort, im Tresor versiegelt. Ein Repository, das keine Anmeldung braucht, nimmt keine. Die Zugangsdaten müssen im Projekt liegen oder in es geteilt sein.
* Der Branch ist standardmäßig `main`, und ein Branch, den es noch nicht gibt, wird vom ersten Push angelegt. Der Ordner ist der Ort für die Dateien des Projekts: leer heißt oberste Ebene des Repositorys.
* Jeder Aufruf geht durch die Egress-Richtlinie. Ein Git-Server in Ihrem Werksnetz muss per Hostname oder Adresse in `HOTLOOP_CASCADE_EGRESS_ALLOW` erlaubt sein.

Wird ein Projekt mit einem anderen Repository oder Ordner verbunden, vergisst es, was mit dem alten abgeglichen war.

## Was im Repository liegt

Eine Datei pro Workflow, im Ordner: `oven-setpoint--0197b2a4-....yaml`, der Name des Workflows und seine ID. Die Datei ist der Workflow, wie Cascade ihn speichert. Die ID macht ihn auf jeder Instanz zum selben Workflow. Ein in die Produktion gepullter Workflow behält also seine ID, und ihn im Editor umzubenennen verschiebt seine Datei. Zugangsdaten kommen nie ins Repository, ebenso wenig Variablen, Läufe oder wer Mitglied des Projekts ist. Sie unterscheiden sich zwischen Umgebungen, also verweist ein Workflow auf Zugangsdaten über den Slot, den sie füllen.

Die Eval-Fälle eines Workflows (`docs/AI.md`) reisen daneben als `oven-setpoint--0197b2a4-....eval.jsonl`. Eine geschützte Instanz kann einen Pull zurückhalten, bis die Fälle eines geänderten Workflows das Eval-Gate des Projekts erfüllen.

Eine von Hand geschriebene Datei funktioniert auch. Nennen Sie sie `anything--<a new uuid>.yaml` oder nur `<uuid>.yaml`, und der nächste Pull macht daraus einen Workflow.

## Status, Push und Pull

`GET .../git/status` (`git_status`) stellt jeden Workflow neben das Repository:

| Zustand | Bedeutung |
|---|---|
| synchron | Auf beiden Seiten gleich. |
| nur hier | Nie gepusht. |
| nur im Repository | Nie gepullt. |
| hier geändert | Hier seit dem letzten Abgleich geändert; pushen Sie ihn. |
| im Repository geändert | Dort seit dem letzten Abgleich geändert; pullen Sie ihn. |
| auf beiden Seiten geändert | Ein Konflikt. |
| verschieden, nie abgeglichen | Auf beiden Seiten vorhanden, verschieden und nie abgeglichen. |
| im Repository gelöscht, hier gelöscht | Seit dem letzten Abgleich auf einer Seite weg. |

**Push** (`POST .../git/push`, `git_push`) schreibt jeden Workflow, der noch nicht im Repository ist. Er committet sie als die Person, die gepusht hat, mit der Nachricht, die sie gab, und pusht. Bei einem hier gelöschten Workflow wird die Datei entfernt. Ein erneuter Push ohne Änderung erzeugt keinen Commit. Ein im Repository seit dem letzten Abgleich geänderter Workflow bleibt unberührt und wird gemeldet. Ihn zu pushen würde diese Änderung löschen. Pullen Sie zuerst, oder pushen Sie mit `force`, damit diese Instanz gewinnt.

**Pull** (`POST .../git/pull`, `git_pull`) gleicht das Projekt mit dem Repository ab. Neue Dateien werden zu Workflows, ausgeschaltet, bis jemand sie einschaltet. Geänderte Dateien werden zu neuen Versionen in der Historie des Workflows, mit der Version, die sie ersetzt haben. Dabei geht nichts verloren. Ein hier geänderter und nicht gepushter Workflow bleibt erhalten. Ein Konflikt wird gemeldet und unberührt gelassen, es sei denn, `force` sagt, dass das Repository gewinnt. Ein im Repository gelöschter Workflow wird hier nur gelöscht, wenn Sie `prune` übergeben. Eine neue Version eines aktiven Workflows, die nicht laufen würde, wird abgelehnt und gemeldet, nicht eingesetzt.

Jede Antwort listet jeden Workflow mit dem, was mit ihm geschah. Die Antwort lautet created, updated, deleted, pushed, removed, kept oder refused mit dem Grund.

Pushen und Pullen setzen voraus, dass Sie Workflows im Projekt bearbeiten dürfen (Pullen muss sie anlegen, und `prune` sie löschen). Der Status muss sie lesen, und Verbinden und Trennen brauchen `project.update`. Das Audit-Log hält `git.connected`, `git.pushed`, `git.pulled` und `git.disconnected` fest.

## Umgebungen

Eine Instanz hat einen Namen für das, was sie ist, wie `development` oder `production`. Ein Badge oben auf jedem Bildschirm zeigt ihn. Setzen Sie ihn auf der Seite Settings oder mit `HOTLOOP_CASCADE_ENVIRONMENT` (der Wert `environment` des Charts). Die Variable gewinnt und lässt sich nicht im Editor ändern.

Umgebungen betreibt man mit einem Repository und einem Branch pro Promotionspfad. Die Entwicklungsinstanz pusht auf einen Branch. Ihr bestehender Prozess prüft und mergt die Änderung in Git, und die Produktionsinstanz pullt den Branch, dem sie folgt. Verschiedene Umgebungen haben ihre eigenen Zugangsdaten, Variablen und Projekte, weil diese nicht im Repository liegen.

## Geschützte Instanzen

Eine geschützte Instanz lässt nicht zu, dass ihre Workflows von Hand geändert werden. Der Editor, die API und MCP verweigern das Anlegen, Speichern, Wiederherstellen und Löschen eines Workflows, und die Meldung sagt warum. Der Editor bietet diese Aktionen nicht mehr an. Die Instanz pullt weiterhin aus Git, denn so ändern sich ihre Workflows, und sie pusht nicht dorthin. Alles, was sich zwischen Umgebungen unterscheidet, bleibt offen. Dazu gehören Zugangsdaten, Variablen, das Ausführen von Workflows, das Lesen von Läufen und das Ein- oder Ausschalten eines Workflows.

Ein Eigentümer oder Administrator schaltet sie auf der Seite Settings ein. Oder setzen Sie `HOTLOOP_CASCADE_PROTECTED=true`, das ist der Wert `protected` des Charts. Der Wert des Deployments gehört der Instanz selbst: Keine Einstellung, Route oder kein Werkzeug kann ihn ausschalten.
