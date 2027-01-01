---
title: "Jedes Deployment ist ein Protokoll"
description: "Wer, wann, warum und die exakten Bytes jedes Deployments, knotenweise verglichen in API, CLI und git, mit einem Rollback, der Zugangsdaten behält."
---

„Was hat sich geändert, wer hat es geändert, setzt es zurück“ ist das Erste, was jeder fragt, nachdem eine Linie stehen geblieben ist. Drei `.bak`-Dateien beantworten nichts davon. Sie wissen nicht, wer, sie werden nach drei Speichervorgängen überschrieben, und die, die Sie brauchen, ist immer die vierte.

Deshalb schreibt jedes Deployment einen unveränderlichen Eintrag unter `data/deployments/`. Der Eintrag hält fest, wer es bereitgestellt hat, von wo, wann, die hinterlassene Notiz und die Revision, die es ersetzt hat. Das Wer stammt aus dem Token, nie aus dem, was der Client behauptet. Er enthält außerdem die Flow-Datei Byte für Byte und die Zugangsdaten, wie sie nach dem Deployment waren, genauso verschlüsselt wie die Zugangsdatei. Einträge werden nur angehängt. Das Log behält standardmäßig die letzten 100 (`history.retain`, und 0 behält alle). Den neuesten beschneidet es nie, denn der läuft gerade.

```bash
curl -s -H "Authorization: Bearer $TOKEN" http://localhost:1880/deployments
curl -s -H "Authorization: Bearer $TOKEN" http://localhost:1880/deployments/42/flows > flows-42.json
```

Eine Notiz kommt mit dem Deployment, als `"note"` im umhüllten Dokument (`{"rev": ..., "flows": [...], "note": "..."}`). Sie kann auch als Header `HotLoop-Flow-Deployment-Note` mitkommen. Die Dokumentform gibt es, weil ein Browser nichts außerhalb von Latin-1 in einen Header schreibt. Menschen schreiben Notizen in ihrer eigenen Sprache.

Es leistet zwei Dinge, die Sie erst vermissen würden, wenn sie Sie gebissen haben:

- **Eine Handänderung fällt auf.** Jemand kann die Flow-Datei bearbeiten, während der Prozess steht. Ist die Datei auf der Platte nicht das Letzte, was das Log festgehalten hat, schreibt der Start einen `baseline`-Eintrag, der das sagt. Dasselbe beim ersten Start mit bereits vorhandener Flow-Datei. Sonst wird aus einer Handänderung unbemerkt eine Vergangenheit, die niemand aufgeschrieben hat.
- **Ein Log, das sich nicht schreiben lässt, hält die Linie nicht an.** Die Flow-Datei ist dann schon gespeichert. Das Deployment abzulehnen ließe Platte und laufende Flows bis zum nächsten Neustart auseinanderlaufen. Das Deployment läuft weiter, und Antwort und Log sagen beide in Worten, dass dieses keinen Eintrag hat.

Die API gibt die Zugangsdaten eines Eintrags nie heraus, verschlüsselt oder nicht. Sie werden für eine einzige Aufgabe aufbewahrt, sie zurückzuspielen, und ein History-Endpunkt ist kein Weg, sie mitzunehmen.

## Der Diff liest sich wie ein Review

Ein zeilenweiser Diff einer Flow-Datei ist ehrlich und nutzlos. Ziehen Sie einen Knoten um zwanzig Pixel, ist das eine Änderung. Ändern Sie einen Schwellwert, ist das eine Änderung. Der Prüfer kann nicht sagen, welche davon gleich eine Presse anhält. Deshalb vergleicht Flow knotenweise:

```
1 changed, 2 moved

Tab "Line 3" (t1)
  ~ switch "Pressure check" (sw1)
      rules[1].v: "7.5" -> "8.0"
      wire added: port 1 -> change "set alarm" (alarm1)

Moved on the canvas only
  mqtt in "press 01" (in1)
  debug "ok" (ok1)
```

Der Diff listet auf, was hinzugekommen, entfernt und geändert wurde, Eigenschaft für Eigenschaft mit altem und neuem Wert. Er sagt auch, welche Verbindungen sich verschoben haben, nach Ausgangsport. Er hält das **Layout getrennt von der Logik**. Verschieben, Vergrößern oder Ausblenden eines Labels ist „auf der Zeichenfläche verschoben“, nie eine Änderung, sodass Aufräumen wie Aufräumen aussieht. Eine Zugangsdaten-Angabe erscheint als „gesetzt“ oder „geändert“, nie mit ihrem Wert. Änderungen in einem Subflow erscheinen am Subflow, und das Ziehen eines seiner Ports ist ebenfalls Layout.

Überall dieselbe Antwort, aus einem einzigen Paket der Engine:

- `GET /deployments/{from}/diff/{to}` vergleicht zwei Deployments.
- `POST /flows/diff` vergleicht das Laufende mit einem Dokument, das noch niemand bereitgestellt hat, sodass Sie hinschauen können, bevor Sie auf Deploy drücken.
- `hotloop-flow diff old.json new.json` läuft auf der Kommandozeile, mit `-json` für ein Programm, und endet mit 1, wenn etwas abweicht, wie `diff`.
- **In git.** Machen Sie es zum Diff-Treiber von git für Flow-Dateien. Dann geben `git diff`, `git log -p` und `git show` den semantischen Diff statt eines JSON-Blocks aus:

  ```bash
  git config diff.hotloop-flow.command 'hotloop-flow diff'
  echo 'flows.json diff=hotloop-flow' >> .gitattributes
  ```

  Oder als Difftool: `git config difftool.hotloop-flow.cmd 'hotloop-flow diff "$LOCAL" "$REMOTE"'`, dann `git difftool -t hotloop-flow`.

Ein Flow, der mit sich selbst verglichen wird, ist gar keine Änderung, für jedes Dokument, das der Parser akzeptiert.

## Zurücksetzen

```bash
curl -s -X POST -H "Authorization: Bearer $TOKEN" \
  -H "HotLoop-Flow-Deployment-Rev: $CURRENT_REV" \
  -d '{"note":"42 broke the label printer"}' \
  http://localhost:1880/deployments/41/rollback
```

Ein Rollback stellt einen alten Eintrag erneut bereit, **als neuen Eintrag**. Der Verlauf wird nur angehängt, daher bleibt Deployment 41 unberührt. Das Rollback ist ein eigener Eintrag, der „Rollback auf Deployment 41“ sagt, wer es getan hat und warum. Die Flow-Datei kommt Byte für Byte zurück, es ist also dieselbe Revision wie damals.

**Die Zugangsdaten kommen auch zurück.** Jeder Eintrag trägt sie, wie sie waren, sodass ein gelöschter Knoten mit dem Passwort seines Brokers zurückkehrt und sich anmeldet. Das ist gegen einen echten Mosquitto getestet, der anonyme Clients ablehnt. Löschen Sie den Subscriber, stellen Sie bereit, rollen Sie zurück, und er meldet sich wieder an und Nachrichten fließen.

Es lehnt auf drei Arten ab, bevor irgendetwas geschrieben wird. Ein veraltetes `HotLoop-Flow-Deployment-Rev` bekommt dasselbe 409 wie ein Deployment, denn ein Rollback im Wettlauf mit dem Deployment eines anderen bleibt ein Wettlauf. Ein Deployment, das die Aufbewahrung schon entfernt hat, ergibt ein 404. Ein Eintrag, dessen Zugangsdaten sich mit dem aktuellen Credential-Secret nicht entschlüsseln lassen, ergibt ein 422. Flows, die sich nirgends anmelden können, wären ein Rollback, der nur so aussieht, als hätte er funktioniert.

## Im Editor

**Deploy öffnet eine Prüfung statt bereitzustellen.** Die Prüfung zeigt den Diff der Engine gegenüber dem Laufenden, auf der Zeichenfläche gezeichnet und in Worten aufgelistet, mit einem Feld für die Notiz. Grün ist hinzugefügt, Bernstein geändert und Blau nur verschoben. Rote Geister sitzen dort, wo entfernte Knoten und Verbindungen waren. Ein Tab mit einer Änderung bekommt einen Punkt. Der zweite Deploy-Button ist der, der bereitstellt, und die Notiz geht ins Log. Bearbeiten Sie bei offener Prüfung irgendetwas, schließt sie sich. Eine Prüfung von etwas, das Sie inzwischen geändert haben, gibt falsch wieder, was Sie gleich ausliefern.

**Das Verlaufsfenster** listet jedes Deployment mit Wer, Wann und Notiz. *Änderungen* öffnet dieses Deployment auf einer schreibgeschützten Zeichenfläche mit dem Geänderten darauf. Ihre Arbeitskopie liegt darunter und bleibt genau so, wie Sie sie verlassen haben. *Zurückrollen* fragt nach dem Grund, warnt Sie, wenn Sie ungespeicherte Änderungen verwerfen würden, und stellt es bereit.

**Ein Deploy-Konflikt zeigt, was die andere Person getan hat.** Früher war es ein `confirm()` des Browsers, das Sie bat, die Arbeit der anderen zu überschreiben oder Ihre zu verlieren, ohne zu sagen, was deren war. Jetzt steht dort, wer bereitgestellt hat, wann, deren Notiz und deren Änderung Knoten für Knoten. Dann können Sie deren Stand laden, mit Ihrem überschreiben oder weiterbearbeiten.

**Kopieren, Ausschneiden und Einfügen funktionieren wie erwartet und sprechen die Flow-Datei.** Markieren Sie Knoten und drücken Sie Strg+C, um dasselbe JSON in die Zwischenablage zu legen, das jedes andere Flow-Werkzeug liest. Fügen Sie es in einen Chat, ein Ticket oder eine andere Box ein. Einfügen setzt es dorthin, wo Ihr Zeiger steht, jedes Mal mit neuen IDs, sodass zweimaliges Einfügen nie kollidiert. Eine Verbindung zu etwas, das Sie nicht kopiert haben, wird gekappt, statt ins Leere zu zeigen. Ein Konfigurationsknoten, den die Knoten nutzen, kommt mit. Ist dieser Konfigurationsknoten im Ziel-Flow schon vorhanden, teilt sich die Kopie ihn. So vermeiden Sie eine zweite Verbindung zu etwas, das Verbindungen zählt. Zugangsdaten gelangen nie in die Zwischenablage. Ein Passwort im Einfügepuffer ist der Weg, auf dem es in einem Fehlerbericht landet.

**Import und Export** tun dasselbe für eine Auswahl, einen Flow oder alles, mit einem Feld zum Kopieren, einer Download-Schaltfläche und einer Dateiauswahl beim Import. Unbrauchbares bekommt eine Begründung („die ID a kommt zweimal vor“, „Eintrag 1 hat keine ID“), und der Dialog bleibt offen. Ein Knotentyp, den diese Laufzeit nicht kennt, kommt grau und gestrichelt herein, und der Import sagt Ihnen, welche. Ein lauter Bericht ist besser als ein stillschweigend verworfener Knoten.

Ein Bildschirm ist Teil dieser Datei. Die HotLoop-Glass-Bildschirme, die ein Flow zeichnet (`ui_tab`, `ui_group` und die Widgets), sind Knoten im Flow. Die Bildschirme eines Kunden reisen daher mit seinen Flows durch Export und Import. Keiner davon lebt in HotLoop Flow selbst.

**Subflows werden auf einer eigenen Zeichenfläche bearbeitet.** Drücken Sie *+ Subflow*, und er öffnet sich mit seinen Ein- und Ausgangsports. Verbinden Sie sie mit den Knoten darin wie alles andere. *Subflow-Eigenschaften* legt Name, Farbe, Anzahl der Ausgänge und die Eigenschaften fest, die eine Instanz setzen kann. Instanzen in Flows folgen, wenn sich die Form ändert, und die Palette listet jeden Subflow, sodass Sie einen ablegen können. Doppelklicken Sie auf eine Instanz, um ihr einen eigenen Namen und für jede Eigenschaft einen eigenen Wert zu geben. Ein Subflow kann weder in sich selbst noch in einen, der ihn enthält, platziert werden. Ein noch verwendeter kann nicht gelöscht werden. Der Editor sagt das, statt es das nächste Deployment herausfinden zu lassen.

**Auswahl zu Subflow.** Markieren Sie Knoten und drücken Sie *Auswahl zu Subflow*. Sie wandern in einen eigenen Subflow, und eine Instanz nimmt ihren Platz ein. Jede Verbindung, die den Rand der Auswahl kreuzte, wird zu einem Port, sodass der Flow tut, was er tat. Der einzige Eingang ist der einzelne Eingang des Subflows, und jeder Ausgang, der woandershin ging, ist ein Ausgang des Subflows. Ist die Auswahl mit zwei verschiedenen Knoten verbunden, sagt Flow das und ändert nichts, denn beide aus beiden zu speisen wäre ein anderer Flow. Markieren Sie eine Gruppe, und sie kommt mit allem darin mit. Ein Konfigurationsknoten, der zum Flow gehört und nur von der Auswahl genutzt wird, wandert mit in den Subflow. Worauf er zeigt, ebenfalls. Einer, den auch etwas Zurückgebliebenes nutzt, wird stattdessen global. Die beiden Enden teilen weiter die eine Verbindung, sodass die Box nie eine zweite Broker-Verbindung sieht. Umgebungsvariablen, die die verschobenen Knoten lesen (als env typisiert, als `${NAME}` oder `$(NAME)` in einer Zeichenkette oder `env.get`) und die der Flow deklariert, werden zu Eigenschaften des Subflows. Sie leiten an den Flow weiter, sodass der Wert weiter von dort kommt, woher er kam, und die Instanz ihn überschreiben kann. Strg+Z macht alles rückgängig.

**Flows.** Doppelklicken Sie auf einen Tab oder drücken Sie *Flow-Eigenschaften*, um ihn umzubenennen oder zu löschen. Löschen fragt zuerst, dann nimmt es jeden Knoten des Flows mit. Es kappt auch die Verbindungen und Links, die andere Flows dorthin hatten, damit die Datei nicht ins Leere zeigt. Außerdem nimmt es die gelöschten Knoten aus jedem Catch-, Status- oder Complete-Bereich, der sie nannte. Ein Catch oder Status, dessen ganze Liste gelöscht wurde, behält seine letzte ID, denn eine leere Liste bedeutet den ganzen Flow. Ein Knoten wechselt nie hinter Ihrem Rücken vom Beobachten einer Sache zum Beobachten von allem. Strg+Z holt es zurück, bis Sie bereitstellen. Der letzte Flow kann nicht gelöscht werden, denn eine Laufzeit ohne Flow hat keinen Platz für einen Knoten.

**Konfigurationsknoten** stehen in der Palette unter *configuration*. Sie liegen auf keiner Arbeitsfläche, Sie doppelklicken also auf den Typ, füllen den Dialog aus, und er wird der Liste unter *configuration in use* hinzugefügt, wo ein Doppelklick ihn bearbeitet und das Kreuz ihn löscht. Einer, den ein Knoten noch nutzt, lässt sich nicht löschen und sagt, wie viele ihn nutzen. Dorthin schickt Sie „Add one from the palette first“ im Dialog eines Knotens.

**Eine Verbindung löschen.** Alt-Klick. Ein einfacher Klick tut nichts, sodass das Streifen einer Verbindung beim Markieren keinen Flow kaputt machen kann. Strg+Z holt sie zurück.

**Dauerhafte Verbindungen.** Doppelklicken Sie auf eine Verbindung. Haken Sie *Durable* an, und sie wird dicker und blau gezeichnet, und der Knoten, den sie verlässt, bekommt `ew_durable` in der Datei. Die Markierung liegt auf dem Knotenpaar, gilt also für jede Verbindung dazwischen. Es ist Verdrahtung zur Runtime, das Markieren startet den Knoten also nie neu.

**Gruppen.** Strg+G fasst die Auswahl zusammen und Strg+Umschalt+G löst sie auf, während ein Doppelklick auf die Titelleiste sie benennt und einfärbt. Ziehen Sie eine Gruppe, geht alles darin mit. Ziehen Sie einen Knoten hinein, tritt er bei, ziehen Sie ihn heraus, verlässt er sie, und Gruppen lassen sich verschachteln. Das Löschen einer Gruppe löscht ihren Inhalt, und Strg+Z bringt alles zurück.

**Die Suche** (Strg+F oder die Schaltfläche) durchsucht alle Flows und Subflows zugleich. Sie erfasst Namen, Typen, IDs und jede Einstellung, auch eine Zeile mitten in einem Funktionsrumpf. Ein Treffer führt Sie zum richtigen Tab, mit ausgewähltem Knoten und in der Mitte der Ansicht. Auch Konfigurationsknoten tauchen auf, und ihr Treffer öffnet ihren Dialog, da sie keinen Platz auf einer Zeichenfläche haben.

**Debug-Filterung.** Schränken Sie die Seitenleiste auf einen Flow, auf die ausgewählten Knoten, auf ein Wort oder nur auf die Fehler ein. Das gilt für das, was schon im Log steht, und für das, was danach kommt, sodass das Einschränken die Zeile behält, die Sie ansahen.

Jeder Pull Request klickt all das in einem echten Browser durch, gegen das echte Binary mit eingebettetem Editor. Das umfasst jeden Knotendialog, den die Laufzeit anbietet. Die Liste kommt aus `GET /nodes`, sodass ein nächsten Monat hinzugefügter Knoten nächsten Monat im Test ist, ohne dass jemand daran denkt, ihn aufzunehmen. Beim Schreiben dieser Tests fielen zwei Dinge auf, die in Chromium nie funktioniert hatten: der Doppelklick auf einen Knoten, um seinen Dialog zu öffnen, und das Ziehen einer Verbindung auf einen Knoten. Die Zeichenfläche hält den Zeiger während des ganzen Ziehens. Das Ziel des Ereignisses war deshalb immer die Zeichenfläche, und eine über einem Knoten losgelassene Verbindung fand den Knoten nie. Beides so peinlich, wie Fehler in einem visuellen Editor nur sein können. Beides behoben.

## Flows als Code

Im Repository werden Flows geprüft, also sollte das Repository sie auch bereitstellen können. Halten Sie die Flow-Datei in git und richten Sie den Diff-Treiber von oben ein, damit sich der Pull Request wie eine Prüfung liest. Lassen Sie dann den Merge bereitstellen:

```bash
hotloop-flow export -o flows.json          # the live file, byte for byte, to commit
hotloop-flow deploy -file flows.json -note "PR #12: line 3 pressure check"
```

`deploy` gibt den Diff gegenüber dem Laufenden aus, denselben Text wie überall. Dann stellt es gegen die Revision bereit, aus der dieser Diff entstand. Stellt dazwischen jemand bereit, gibt es ein 409 und eine rote Pipeline, kein stilles Überschreiben. `-expect-rev` bindet es an die Revision, gegen die ein geprüfter Plan erstellt wurde. `-dry-run` gibt den Diff aus und stellt nichts bereit. Eine Datei ohne Änderungen stellt nichts bereit und ergänzt nichts im Verlauf. Ein Merge, der die Flows nicht berührt hat, lässt das Log sauber. Ein Knoten, der nicht startet, wird bereitgestellt und lässt den Job trotzdem fehlschlagen, denn der Rest des Flows läuft und jemand muss hinschauen. `export -deployment 41` holt jedes Deployment aus dem Verlauf zurück.

**Eine Pipeline hält nie ein Administratorpasswort.** Sie bekommt ein API-Token:

```bash
hotloop-flow token -name ci
```

gibt einmalig ein Token für den Secret-Speicher Ihrer CI/CD-Pipeline aus und den Hash, den die Laufzeit bekommt: `HOTLOOP_FLOW_DEPLOY_TOKEN_HASH` für ein Deploy-Token oder `auth.tokens` in der Konfigurationsdatei für alles andere. Die Laufzeit hält immer nur den Hash, wie bei einem Passwort. Ein Deploy-Token kann die Flows lesen und bereitstellen, was das Zurückrollen einschließt. Es hat keine Einstellungen, kein Inject und keinen Editor. Beide Befehle lesen das Token aus `HOTLOOP_FLOW_TOKEN` (oder `-token-file`) und die Instanz aus `HOTLOOP_FLOW_URL` (oder `-url`). Ein Token auf der Kommandozeile würde in der Prozessliste und in jedem Log der CI/CD-Pipeline landen, das den Befehl wiedergibt. Dort landet es nie. Der Verlauf zeigt das Token als Bereitsteller, `token:ci`, mit der Notiz, die die Pipeline übergeben hat.

Zugangsdaten reisen nie auf diesem Weg. Sie stehen nicht in der Flow-Datei, ein Deployment aus git lässt also jedes Broker-Passwort genau dort, wo es war.

## Ein git-Spiegel, wenn Sie einen wollen

Das Deployment-Log liegt auf der Box. Ein Repository ist dort, wo alle anderen ohnehin schauen. Es hat eine Webansicht, Blame, Backups und Leute, die es zu lesen wissen. Richten Sie Flow auf eines, und jedes Deployment wird zu einem Commit der Flow-Datei. Der Commit landet auf einem Branch, in den nur Flow schreibt. Er ist **von dem verfasst, der bereitgestellt hat**, zu dem Zeitpunkt, als er es tat, mit seiner Notiz als Nachricht:

```yaml
history:
  git:
    url: https://git.plant.example/line3/flows.git
    branch: main              # one nobody else pushes to
    path: flows.json
    emailDomain: plant.example  # service deploys, the commit is from service@plant.example
```

Das Passwort ist ein Zugriffstoken vom Git-Server. Es kommt aus einem Secret in `HOTLOOP_FLOW_GIT_PASSWORD` und nie in die Datei (`HOTLOOP_FLOW_GIT_URL` und `HOTLOOP_FLOW_GIT_USERNAME` funktionieren auch). Eine URL mit Passwort wird beim Start abgelehnt, sodass die URL immer geloggt werden kann. Flow akzeptiert nur `http://` und `https://`. Das Image hat kein git-Binary für `file://` und keine Schlüssel für `ssh://`, und ein verweigerter Start ist besser als ein Mirror, der bei jedem Push scheitert. Rollbacks und Start-Baselines sagen im Commit, was sie sind. Jeder Commit trägt einen Trailer `Flow-Deployment: N`, und so setzt ein neu gestarteter Prozess, oder einer, dessen Klon gelöscht wurde, genau dort fort, wo das Repository sagt, dass er war, ohne Duplikat.

**Es hält nie ein Deployment auf.** Das Pushen läuft in einer eigenen Goroutine. Ein Git-Server, der ausgefallen, langsam ist oder den Push verweigert, kostet ein Deployment nichts. Die Commits warten in einem lokalen Klon unter `data/git-mirror`. Sie gehen beim nächsten funktionierenden Push hinaus, jede Minute erneut versucht. `GET /deployments` sagt, wie weit der Mirror kam, und den letzten Fehler, und `hotloop_flow_git_mirror_behind_deployments` ist die Zahl, auf die Sie alarmieren sollten. Getestet gegen den Smart-HTTP-Server von git selbst hinter Basic-Authentifizierung. Drei Deployments ergeben drei Commits von drei Autoren. Ein vom Server verweigerter Push wartet und holt auf, sobald er nicht mehr verweigert. Ein Deployment mit einem Git-Server, der zehn Sekunden für sein Nein braucht, kehrt in Millisekunden zurück.

Es ist reines Go (go-git), die Binärdatei bleibt also statisch. Sie kostet etwa 3.8 MB Binärgröße, weshalb es gemessen und nicht angenommen ist. Die Binärdatei hatte vor den Katalogen 48,083,106 Byte.
