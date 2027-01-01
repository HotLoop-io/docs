---
title: "Workflow übernehmen und offene Punkte sehen"
description: "Importieren Sie einen vorhandenen Workflow in Cascade und lesen Sie den Bericht, was übernommen wird und was ausgeschaltet ankommt."
---

Bringen Sie die Workflows, die Sie schon gebaut haben, nach Cascade, mit einem Bericht darüber, was angekommen ist und was Ihre Aufmerksamkeit braucht.

Führen Sie dies aus, um einen Workflow umzuwandeln, der als JSON aus einem anderen Werkzeug exportiert wurde:

```sh
hotloop-cascade workflows convert export.json -o workflow.yaml --report report.json
```

Es übernimmt, was es sicher kennt: die Schritte, die es versteht, und die Feldzugriffe in deren Einstellungen. Alles andere kommt ausgeschaltet an, und die ursprünglichen Einstellungen liegen in den Notizen. Der Bericht führt jeden Fall samt Grund auf. Aus einem JavaScript-Ausdruck wird nie eine Vermutung, was er wohl meinte. Zugangsdaten bringt es nie mit, weil ein Export keine enthält, daher nennt der Bericht, welcher Platz welche braucht. Danach übernimmt `workflows import workflow.yaml` den Workflow.
